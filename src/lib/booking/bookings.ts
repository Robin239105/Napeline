import { randomBytes, randomInt } from "node:crypto";
import { and, desc, eq, inArray, isNull, lte, or } from "drizzle-orm";
import { db, type Tx } from "@/db";
import {
  bookingItems,
  bookings,
  customers,
  notifications,
  reviews,
  services,
  staff,
  type Booking,
  type NotificationKind,
} from "@/db/schema";
import { paymentMode, siteUrl, stripe } from "@/lib/payments";
import { readSettings } from "@/lib/settings";
import { toInstant } from "@/lib/time";
import { eligibleStaff, getBasket, pickStaff, slotStillFree } from "./availability";

/** Stripe sessions live at least 30 minutes, so holds outlast them slightly. */
const HOLD_MS = { stripe: 35 * 60_000, demo: 15 * 60_000 };
const STRIPE_SESSION_SECONDS = 31 * 60;

export class BookingError extends Error {}

// No 0/O or 1/I, so a reference survives being read over the phone.
const REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newRef = () => "NL-" + Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join("");

export function depositFor(total: number, percent: number) {
  return Math.min(total, Math.round((total * percent) / 100));
}

export const startInstant = (b: Pick<Booking, "date" | "startMin">, timeZone: string) =>
  toInstant(b.date, b.startMin, timeZone);

function notify(tx: Tx, bookingId: number, kind: NotificationKind, sendAt = Date.now()) {
  tx.insert(notifications).values({ bookingId, kind, sendAt }).run();
}

/** Replaces unsent reminders so they always match the booking's current time. */
function scheduleReminders(tx: Tx, booking: Booking) {
  clearScheduled(tx, booking.id);
  const { reminderHours, timeZone } = readSettings();
  const start = startInstant(booking, timeZone);
  for (const hours of reminderHours) {
    const sendAt = start - hours * 3_600_000;
    if (sendAt > Date.now()) notify(tx, booking.id, "reminder", sendAt);
  }
}

function clearScheduled(tx: Tx, bookingId: number) {
  tx.delete(notifications).where(and(eq(notifications.bookingId, bookingId), eq(notifications.kind, "reminder"), eq(notifications.status, "scheduled"))).run();
}

export type NewBooking = {
  serviceId: number;
  addonIds: number[];
  staffId: number | null;
  date: string;
  start: number;
  customer: { name: string; email: string; phone: string; marketing: boolean };
  note: string;
  source: "online" | "admin";
};

/** Re-checks the slot and writes the booking in one write transaction, so a chair can't be sold twice. */
export function createBooking(input: NewBooking): Booking {
  const settings = readSettings();
  const mode = paymentMode();
  return db.transaction(
    (tx) => {
      const basket = getBasket(input.serviceId, input.addonIds, tx);
      if (!basket) throw new BookingError("That service is no longer available. Please choose another.");
      const staffId = pickStaff(
        {
          staffIds: eligibleStaff(input.serviceId, input.staffId, tx),
          duration: basket.duration,
          buffer: basket.buffer,
          desk: input.source === "admin",
        },
        input.date,
        input.start,
        tx,
      );
      if (staffId === null) throw new BookingError("That time has just been taken. Please pick another.");

      const email = input.customer.email.trim().toLowerCase();
      const { name, phone, marketing } = input.customer;
      const known = tx.select().from(customers).where(eq(customers.email, email)).get();
      // An anonymous web visitor may opt in, but never overwrite a stored client's name or number.
      const customer = known
        ? tx
            .update(customers)
            .set({ marketing: known.marketing || marketing, ...(input.source === "admin" || !known.phone ? { phone: phone || known.phone } : {}) })
            .where(eq(customers.id, known.id))
            .returning()
            .get()
        : tx.insert(customers).values({ name, email, phone, marketing }).returning().get();

      const deposit = input.source === "admin" ? 0 : depositFor(basket.total, settings.depositPercent);
      const needsPayment = deposit > 0 && mode !== "none";
      const endMin = input.start + basket.duration;
      const booking = tx
        .insert(bookings)
        .values({
          ref: newRef(),
          token: randomBytes(24).toString("base64url"),
          customerId: customer.id,
          staffId,
          serviceId: basket.service.id,
          date: input.date,
          startMin: input.start,
          endMin,
          blockedUntilMin: endMin + basket.buffer,
          status: needsPayment ? "pending" : "confirmed",
          total: basket.total,
          deposit: needsPayment ? deposit : 0,
          depositStatus: needsPayment ? "unpaid" : "none",
          holdExpiresAt: needsPayment ? Date.now() + HOLD_MS[mode] : null,
          note: input.note,
          source: input.source,
        })
        .returning()
        .get();
      tx.insert(bookingItems)
        .values(
          [basket.service, ...basket.addons].map((s) => ({ bookingId: booking.id, name: s.name, price: s.price, durationMin: s.durationMin })),
        )
        .run();
      if (!needsPayment) {
        notify(tx, booking.id, "confirmation");
        scheduleReminders(tx, booking);
      }
      return booking;
    },
    { behavior: "immediate" },
  );
}

/** Where the client goes to pay: Stripe Checkout, or the demo page. */
export async function depositUrl(booking: Booking) {
  if (paymentMode() !== "stripe") return `/book/pay/${booking.token}`;
  const settings = readSettings();
  const details = getBookingDetails(booking.id)!;
  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      customer_email: details.customer.email,
      client_reference_id: booking.ref,
      metadata: { bookingId: String(booking.id) },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: settings.currency.toLowerCase(),
            unit_amount: booking.deposit,
            product_data: { name: `Deposit: ${details.service.name}`, description: `Booking ${booking.ref} at ${settings.salonName}` },
          },
        },
      ],
      expires_at: Math.floor(Date.now() / 1000) + STRIPE_SESSION_SECONDS,
      success_url: `${siteUrl()}/booking/${booking.token}?paid=1`,
      cancel_url: `${siteUrl()}/booking/${booking.token}`,
    },
    { idempotencyKey: `checkout-${booking.token}` },
  );
  db.update(bookings).set({ stripeSessionId: session.id }).where(eq(bookings.id, booking.id)).run();
  return session.url!;
}

/**
 * Idempotent: webhook and return page may both call this.
 * If payment lands after the hold lapsed and the chair is gone, the money is owed back.
 */
export async function confirmDeposit(bookingId: number, paymentIntent: string | null) {
  const result = db.transaction(
    (tx) => {
      const booking = tx.select().from(bookings).where(eq(bookings.id, bookingId)).get();
      if (!booking || booking.depositStatus !== "unpaid") return booking;
      const paid = { stripePaymentIntent: paymentIntent, holdExpiresAt: null };
      // An unpaid booking is only ever cancelled by its hold lapsing, or by the client or desk.
      if (booking.status === "pending" && slotStillFree(booking, tx)) {
        const confirmed = tx.update(bookings).set({ ...paid, status: "confirmed", depositStatus: "paid" }).where(eq(bookings.id, bookingId)).returning().get();
        notify(tx, bookingId, "confirmation");
        scheduleReminders(tx, confirmed);
        return confirmed;
      }
      notify(tx, bookingId, "cancelled");
      return tx.update(bookings).set({ ...paid, status: "cancelled", depositStatus: "refund_due" }).where(eq(bookings.id, bookingId)).returning().get();
    },
    { behavior: "immediate" },
  );
  if (result?.depositStatus === "refund_due") await settleRefund(result.id);
  return result;
}

/** Asks Stripe directly, so a return from checkout never depends on webhook timing. */
export async function syncStripePayment(booking: Booking) {
  if (booking.depositStatus !== "unpaid" || !booking.stripeSessionId) return booking;
  const session = await stripe().checkout.sessions.retrieve(booking.stripeSessionId);
  if (session.payment_status !== "paid") return booking;
  return (await confirmDeposit(booking.id, String(session.payment_intent))) ?? booking;
}

/** Sends owed money back. Left as refund_due on failure; the worker and the admin can retry. */
export async function settleRefund(bookingId: number) {
  const booking = db.select().from(bookings).where(eq(bookings.id, bookingId)).get();
  if (booking?.depositStatus !== "refund_due") return;
  if (booking.stripePaymentIntent) {
    await stripe().refunds.create({ payment_intent: booking.stripePaymentIntent }, { idempotencyKey: `refund-${booking.id}` });
  }
  db.update(bookings).set({ depositStatus: "refunded" }).where(eq(bookings.id, bookingId)).run();
}

/** Whether the client is still early enough to move the booking or get the deposit back. */
export function insideFreeWindow(booking: Pick<Booking, "date" | "startMin">) {
  const { cancelWindowHours, timeZone } = readSettings();
  return startInstant(booking, timeZone) - Date.now() >= cancelWindowHours * 3_600_000;
}

const hasStarted = (b: Booking) => startInstant(b, readSettings().timeZone) <= Date.now();

export async function cancelBooking(bookingId: number, by: "client" | "salon") {
  const updated = db.transaction(
    (tx) => {
      const booking = tx.select().from(bookings).where(eq(bookings.id, bookingId)).get();
      if (!booking || !["pending", "confirmed"].includes(booking.status)) throw new BookingError("This booking can no longer be cancelled.");
      if (by === "client" && hasStarted(booking)) throw new BookingError("This appointment has already started. Please call us.");
      clearScheduled(tx, bookingId);
      if (booking.status === "confirmed") notify(tx, bookingId, "cancelled");
      const refund = by === "salon" || insideFreeWindow(booking);
      const depositStatus = booking.depositStatus === "paid" ? (refund ? "refund_due" : "forfeited") : booking.depositStatus;
      return tx.update(bookings).set({ status: "cancelled", depositStatus, holdExpiresAt: null }).where(eq(bookings.id, bookingId)).returning().get();
    },
    { behavior: "immediate" },
  );
  // The cancellation stands even if the refund call fails; processDue retries it.
  await settleRefund(bookingId).catch((error) => console.error(`Refund for ${updated.ref} failed`, error));
}

export function rescheduleBooking(bookingId: number, to: { staffId: number | null; date: string; start: number }, by: "client" | "salon") {
  return db.transaction(
    (tx) => {
      const booking = tx.select().from(bookings).where(eq(bookings.id, bookingId)).get();
      if (booking?.status !== "confirmed") throw new BookingError("Only confirmed bookings can be moved.");
      if (by === "client" && !insideFreeWindow(booking)) throw new BookingError("It's too close to your appointment to move it online. Please call us.");
      const duration = booking.endMin - booking.startMin;
      const buffer = booking.blockedUntilMin - booking.endMin;
      const staffId = pickStaff(
        { staffIds: eligibleStaff(booking.serviceId, to.staffId, tx), duration, buffer, excludeBookingId: bookingId, desk: by === "salon" },
        to.date,
        to.start,
        tx,
      );
      if (staffId === null) throw new BookingError("That time isn't available. Please pick another.");
      const moved = tx
        .update(bookings)
        .set({ staffId, date: to.date, startMin: to.start, endMin: to.start + duration, blockedUntilMin: to.start + duration + buffer })
        .where(eq(bookings.id, bookingId))
        .returning()
        .get();
      notify(tx, bookingId, "rescheduled");
      scheduleReminders(tx, moved);
      return moved;
    },
    { behavior: "immediate" },
  );
}

/** The desk closes out an appointment after it happens. */
export function finishBooking(bookingId: number, outcome: "completed" | "no_show") {
  db.transaction((tx) => {
    const booking = tx.select().from(bookings).where(eq(bookings.id, bookingId)).get();
    if (booking?.status !== "confirmed") throw new BookingError("Only confirmed bookings can be closed out.");
    clearScheduled(tx, bookingId);
    const depositStatus = outcome === "no_show" && booking.depositStatus === "paid" ? "forfeited" : booking.depositStatus;
    tx.update(bookings).set({ status: outcome, depositStatus }).where(eq(bookings.id, bookingId)).run();
    if (outcome === "completed") notify(tx, bookingId, "review_request", Date.now() + 2 * 3_600_000);
  });
}

const LATE_WEBHOOK_GRACE_MS = 24 * 3_600_000;

/**
 * Closes bookings whose deposit was never paid. Their slot is already free once the hold lapses.
 * Those sent to Stripe wait a day, so a delayed webhook can still confirm them.
 */
export function releaseExpiredHolds(now = Date.now()) {
  return db
    .update(bookings)
    .set({ status: "cancelled", holdExpiresAt: null })
    .where(
      and(
        eq(bookings.status, "pending"),
        or(
          and(isNull(bookings.stripeSessionId), lte(bookings.holdExpiresAt, now)),
          lte(bookings.holdExpiresAt, now - LATE_WEBHOOK_GRACE_MS),
        ),
      ),
    )
    .run().changes;
}

export const refundsDue = () => db.select({ id: bookings.id }).from(bookings).where(eq(bookings.depositStatus, "refund_due")).all();

const detailQuery = () =>
  db
    .select({ booking: bookings, customer: customers, staff, service: services })
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(staff, eq(staff.id, bookings.staffId))
    .innerJoin(services, eq(services.id, bookings.serviceId));

export function getBookingDetails(bookingId: number) {
  const row = detailQuery().where(eq(bookings.id, bookingId)).get();
  if (!row) return null;
  return {
    ...row,
    items: db.select().from(bookingItems).where(eq(bookingItems.bookingId, bookingId)).orderBy(bookingItems.id).all(),
    review: db.select().from(reviews).where(eq(reviews.bookingId, bookingId)).get() ?? null,
  };
}
export type BookingDetails = NonNullable<ReturnType<typeof getBookingDetails>>;

export function getBookingByToken(token: string) {
  const row = db.select({ id: bookings.id }).from(bookings).where(eq(bookings.token, token)).get();
  return row ? getBookingDetails(row.id) : null;
}

/** Confirmed bookings for an email, newest first. Used only to email links, never to display them. */
export const confirmedBookingsFor = (email: string) =>
  detailQuery()
    .where(and(eq(customers.email, email.trim().toLowerCase()), inArray(bookings.status, ["confirmed"])))
    .orderBy(desc(bookings.date), desc(bookings.startMin))
    .limit(10)
    .all();
