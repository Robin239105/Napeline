import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { notifications, sessions } from "@/db/schema";
import { getBookingDetails, refundsDue, releaseExpiredHolds, settleRefund } from "./booking/bookings";
import { bookingMail, mailConfigured, sendMail } from "./mail";

const MAX_ATTEMPTS = 4;
const RETRY_MS = 5 * 60_000;

/** Sends everything that has fallen due. Each row is claimed first, so overlapping runs never send twice. */
export async function sendDueNotifications(now = Date.now()) {
  const due = db
    .update(notifications)
    .set({ status: "sending" })
    .where(and(eq(notifications.status, "scheduled"), lte(notifications.sendAt, now)))
    .returning()
    .all();
  for (const n of due) {
    const done = (set: Partial<typeof notifications.$inferInsert>) =>
      db.update(notifications).set({ processedAt: Date.now(), ...set }).where(eq(notifications.id, n.id)).run();
    if (!mailConfigured()) {
      done({ status: "logged" });
      continue;
    }
    try {
      const details = getBookingDetails(n.bookingId)!;
      await sendMail({ to: details.customer.email, ...bookingMail(n.kind, details) });
      done({ status: "sent", error: null });
    } catch (error) {
      const attempts = n.attempts + 1;
      const failed = attempts >= MAX_ATTEMPTS;
      done({ status: failed ? "failed" : "scheduled", attempts, sendAt: failed ? n.sendAt : now + RETRY_MS * attempts, error: String(error).slice(0, 300) });
    }
  }
  return due.length;
}

async function tick() {
  releaseExpiredHolds();
  db.delete(sessions).where(lte(sessions.expiresAt, Date.now())).run();
  for (const { id } of refundsDue()) await settleRefund(id).catch((e) => console.error(`Refund for booking ${id} failed`, e));
  await sendDueNotifications();
}

const globalWorker = globalThis as unknown as { __salonWorker?: NodeJS.Timeout };

/** Runs inside the web server: one Node process owns the SQLite file, so no external cron is needed. */
export function startWorker() {
  if (globalWorker.__salonWorker) return;
  // A crash mid-send leaves rows claimed; hand them back on boot.
  db.update(notifications).set({ status: "scheduled" }).where(eq(notifications.status, "sending")).run();
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    await tick().catch((error) => console.error("Background work failed", error));
    running = false;
  };
  globalWorker.__salonWorker = setInterval(run, 30_000);
  void run();
}
