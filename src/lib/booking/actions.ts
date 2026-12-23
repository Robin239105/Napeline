"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { mailConfigured, renderMail, sendMail } from "@/lib/mail";
import { paymentMode, siteUrl } from "@/lib/payments";
import { allow } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/format";
import { isIsoDate, nowIn } from "@/lib/time";
import { BookingError, cancelBooking, confirmDeposit, confirmedBookingsFor, createBooking, depositUrl, getBookingByToken, rescheduleBooking } from "./bookings";

export type Result = { error?: string; fields?: Record<string, string>; done?: string };

const TOO_MANY = "That's a lot of tries in a short time. Please wait a few minutes, or give us a call.";
const id = z.number().int().positive();
const slot = { staffId: id.nullable(), date: z.string().refine(isIsoDate), start: z.number().int().min(0).max(1439) };

const bookingInput = z.object({
  serviceId: id,
  addonIds: z.array(id).max(10),
  ...slot,
  name: z.string().trim().min(2, "Please tell us your name").max(80, "That name is a little long for us"),
  email: z.email("Please check this email address").max(160),
  phone: z.string().trim().regex(/^[+()\d\s.-]{7,25}$/, "Please enter a phone number we can reach you on"),
  note: z.string().trim().max(600, "Please keep this under 600 characters"),
  marketing: z.boolean(),
  agreed: z.literal(true, "Please confirm you've read the booking policy"),
});

export async function book(input: z.input<typeof bookingInput>): Promise<Result> {
  const parsed = bookingInput.safeParse(input);
  if (!parsed.success) {
    return { error: "Please check the highlighted details.", fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  if (!(await allow("book", 8, 10 * 60_000))) return { error: TOO_MANY };
  const { name, email, phone, marketing, note, serviceId, addonIds, staffId, date, start } = parsed.data;
  let destination: string;
  try {
    const booking = createBooking({ serviceId, addonIds, staffId, date, start, note, customer: { name, email, phone, marketing }, source: "online" });
    destination = booking.status === "pending" ? await depositUrl(booking) : `/booking/${booking.token}`;
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    console.error("Booking failed", error);
    return { error: "Something went wrong at our end and nothing was charged. Please try again or call us." };
  }
  redirect(destination);
}

export async function payDemoDeposit(token: string) {
  if (paymentMode() !== "demo") return;
  const details = getBookingByToken(token);
  if (details) await confirmDeposit(details.booking.id, null);
  redirect(`/booking/${token}`);
}

/** Runs a change on the booking the token unlocks, turning expected refusals into messages. */
async function withBooking(token: string, change: (bookingId: number) => unknown): Promise<Result> {
  const details = getBookingByToken(token);
  if (!details) return { error: "We couldn't find that booking." };
  try {
    await change(details.booking.id);
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    throw error;
  }
  refresh();
  return {};
}

export async function cancelMyBooking(token: string) {
  return withBooking(token, (bookingId) => cancelBooking(bookingId, "client"));
}

const moveInput = z.object(slot);
export async function moveMyBooking(token: string, input: z.input<typeof moveInput>): Promise<Result> {
  const to = moveInput.safeParse(input);
  if (!to.success) return { error: "Please pick a time." };
  const result = await withBooking(token, (bookingId) => rescheduleBooking(bookingId, to.data, "client"));
  return result.error ? result : { done: "Your appointment has moved." };
}

const reviewInput = z.object({ rating: z.coerce.number().int().min(1).max(5), body: z.string().trim().min(10).max(800) });
export async function leaveReview(token: string, _: Result, form: FormData): Promise<Result> {
  const input = reviewInput.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Please choose a rating and write a sentence or two." };
  const details = getBookingByToken(token);
  if (details?.booking.status !== "completed") return { error: "Reviews open after your visit." };
  const [first, ...rest] = details.customer.name.split(" ");
  const name = rest.length ? `${first} ${rest.at(-1)![0].toUpperCase()}.` : first;
  db.insert(reviews).values({ ...input.data, bookingId: details.booking.id, name, service: details.service.name }).onConflictDoNothing().run();
  refresh();
  return { done: "Thank you." };
}

export async function emailMyBookings(_: Result, form: FormData): Promise<Result> {
  const email = z.email().safeParse(String(form.get("email") ?? "").trim());
  if (!email.success) return { error: "Please check this email address." };
  if (!(await allow("find-booking", 5, 15 * 60_000))) return { error: TOO_MANY };
  const s = getSettings();
  if (!mailConfigured()) return { error: `Email isn't connected on this site yet. Please call ${s.phone} and we'll look it up.` };

  const today = nowIn(s.timeZone).date;
  const upcoming = confirmedBookingsFor(email.data).filter((b) => b.booking.date >= today);
  if (upcoming.length) {
    // Not awaited: response time must not reveal whether the address is known.
    void sendMail({
      to: email.data,
      subject: `Your bookings at ${s.salonName}`,
      ...renderMail({
        heading: "Your upcoming bookings",
        lines: upcoming.map((b) => `${b.service.name}, ${formatDate(b.booking.date, s.locale)} at ${formatTime(b.booking.startMin, s.locale)}: ${siteUrl()}/booking/${b.booking.token}`),
      }),
    }).catch((error) => console.error("Could not send booking links", error));
  }
  return { done: "If there's an upcoming booking under that address, a link is on its way. Check your spam folder if it doesn't arrive in a few minutes." };
}
