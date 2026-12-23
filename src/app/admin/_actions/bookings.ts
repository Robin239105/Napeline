"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { db } from "@/db";
import { bookings, customers, notifications } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { cancelBooking, createBooking, finishBooking, rescheduleBooking, settleRefund, startInstant } from "@/lib/booking/bookings";
import { mailConfigured } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { bookingFailure, email, failure, fieldError, gone, idSchema, isoDate, optional, optionalId, optionalPhone, required, saved } from "../_lib/input";
import { isRemoved } from "../_lib/queries";

const slot = {
  staffId: optionalId,
  date: isoDate,
  start: z.string({ error: "Choose a time." }).regex(/^\d{1,4}$/, "Choose a time.").transform(Number),
};
const newBooking = z.object({
  serviceId: idSchema,
  addonIds: z.array(idSchema).max(20),
  ...slot,
  note: optional(1000),
});
const newClient = z.object({
  name: required("Enter the client's name.", 100),
  email,
  phone: optionalPhone,
  marketing: z.literal("on").optional().transform(Boolean),
});

export async function createDeskBooking(_prev: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const raw = Object.fromEntries(data);
  const input = newBooking.safeParse({ ...raw, addonIds: data.getAll("addonIds") });
  const existing = data.get("clientType") === "existing";

  let customer: z.infer<typeof newClient> | undefined;
  let clientProblem: FormState | undefined;
  if (existing) {
    const id = idSchema.safeParse(data.get("customerId"));
    const row = id.success ? db.select().from(customers).where(eq(customers.id, id.data)).get() : undefined;
    if (row && !isRemoved(row.email)) customer = { name: row.name, email: row.email, phone: row.phone, marketing: false };
    else clientProblem = fieldError("customerId", "Find the client and choose them.");
  } else {
    const parsed = newClient.safeParse(raw);
    if (!parsed.success) clientProblem = failure(parsed.error);
    else {
      const known = db.select({ name: customers.name }).from(customers).where(eq(customers.email, parsed.data.email)).get();
      if (known) clientProblem = fieldError("email", `${known.name} already uses this email. Choose "Existing client" to book them in.`);
      else customer = parsed.data;
    }
  }
  if (!input.success || !customer) {
    const slotProblem = input.success ? undefined : failure(input.error);
    return { error: "Not booked. Please check the marked fields.", fields: { ...slotProblem?.fields, ...clientProblem?.fields } };
  }

  let id: number;
  try {
    id = createBooking({ ...input.data, customer, source: "admin" }).id;
  } catch (error) {
    return bookingFailure(error);
  }
  redirect(`/admin/bookings/${id}?saved=1`);
}

export async function moveBooking(id: number, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const bookingId = idSchema.parse(id);
  const input = z.object(slot).safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  const now = db.select().from(bookings).where(eq(bookings.id, bookingId)).get();
  if (now && now.staffId === input.data.staffId && now.date === input.data.date && now.startMin === input.data.start) {
    return fieldError("start", "That's when they're booked already. Choose a different time.");
  }
  try {
    rescheduleBooking(bookingId, input.data, "salon");
  } catch (error) {
    return bookingFailure(error);
  }
  return saved(mailConfigured() ? "Moved. The client will get an email with the new time." : "Moved. Email isn't connected, so please tell the client yourself.");
}

export async function cancelDeskBooking(id: number): Promise<FormState> {
  await requireUser();
  try {
    await cancelBooking(idSchema.parse(id), "salon");
  } catch (error) {
    return bookingFailure(error);
  }
  return saved("Cancelled");
}

export async function closeOutBooking(id: number, outcome: "completed" | "no_show"): Promise<FormState> {
  await requireUser();
  const bookingId = idSchema.parse(id);
  const result = z.enum(["completed", "no_show"]).parse(outcome);
  const booking = db.select().from(bookings).where(eq(bookings.id, bookingId)).get();
  if (!booking) return gone;
  if (startInstant(booking, getSettings().timeZone) > Date.now()) return { error: "This appointment hasn't started yet." };
  try {
    finishBooking(bookingId, result);
  } catch (error) {
    return bookingFailure(error);
  }
  return saved();
}

export async function retryRefund(id: number): Promise<FormState> {
  await requireUser();
  const bookingId = idSchema.parse(id);
  try {
    await settleRefund(bookingId);
  } catch (error) {
    console.error(`Refund for booking ${bookingId} failed`, error);
    return { error: "The refund didn't go through. Check the payment in Stripe, then try again." };
  }
  return saved("Refunded");
}

/** Puts a failed email back in the queue; the background worker sends it within a minute. */
export async function resendEmail(id: number): Promise<FormState> {
  await requireUser();
  const { changes } = db
    .update(notifications)
    .set({ status: "scheduled", attempts: 0, error: null, sendAt: Date.now() })
    .where(and(eq(notifications.id, idSchema.parse(id)), eq(notifications.status, "failed")))
    .run();
  return changes ? saved("Sending") : gone;
}
