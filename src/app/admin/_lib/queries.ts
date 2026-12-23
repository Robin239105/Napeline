import "server-only";
import { and, asc, count, eq, gt, gte, inArray, isNull, like, lt, lte, ne, not, or, sql, sum, type SQLWrapper } from "drizzle-orm";
import { db } from "@/db";
import { bookings, customers, messages, notifications, reviews, services, staff, staffHours, staffServices, timeOff } from "@/db/schema";
import { addDays, nowIn, weekdayOf } from "@/lib/time";
import { getSettings } from "@/lib/settings";

/** Rows whose personal data was removed keep a unique placeholder address. */
export const REMOVED_DOMAIN = "@removed.invalid";
export const isRemoved = (email: string) => email.endsWith(REMOVED_DOMAIN);

export const salonNow = () => nowIn(getSettings().timeZone);

/** Matches text anywhere, treating % and _ as ordinary characters. */
const contains = (column: SQLWrapper, term: string) => sql`${column} like ${`%${term.replace(/[\\%_]/g, "\\$&")}%`} escape '\\'`;

export function clientMatches(q: string) {
  const digits = q.replace(/[\s().-]/g, "");
  return or(
    contains(customers.name, q),
    contains(customers.email, q),
    /^\+?\d{3,}$/.test(digits) ? contains(sql`replace(replace(replace(${customers.phone}, ' ', ''), '-', ''), '.', '')`, digits) : undefined,
  );
}
export const notRemoved = not(like(customers.email, `%${REMOVED_DOMAIN}`));
export const refMatches = (q: string) => contains(sql`${bookings.ref}`, q);

/** One line per booking, for lists. */
export const bookingRows = () =>
  db
    .select({
      id: bookings.id,
      ref: bookings.ref,
      date: bookings.date,
      startMin: bookings.startMin,
      endMin: bookings.endMin,
      blockedUntilMin: bookings.blockedUntilMin,
      status: bookings.status,
      total: bookings.total,
      depositStatus: bookings.depositStatus,
      staffId: bookings.staffId,
      client: customers.name,
      service: services.name,
      staff: staff.name,
    })
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .innerJoin(staff, eq(staff.id, bookings.staffId))
    .$dynamic();
export type BookingRow = ReturnType<ReturnType<typeof bookingRows>["all"]>[number];

/** Confirmed visits whose time has passed but nobody marked completed or no-show. */
export function toCloseOut() {
  const now = salonNow();
  return and(eq(bookings.status, "confirmed"), or(lt(bookings.date, now.date), and(eq(bookings.date, now.date), lte(bookings.endMin, now.minute))));
}
export const mailFailed = inArray(bookings.id, db.select({ id: notifications.bookingId }).from(notifications).where(eq(notifications.status, "failed")));

const total = (rows: { n: number } | undefined) => rows?.n ?? 0;
const onTheBooks = inArray(bookings.status, ["confirmed", "completed"]);

export function dashboard() {
  const now = salonNow();
  const monday = addDays(now.date, -((weekdayOf(now.date) + 6) % 7));
  const lastMonday = addDays(monday, -7);
  const value = (from: string) =>
    Number(db.select({ v: sum(bookings.total) }).from(bookings).where(and(onTheBooks, gte(bookings.date, from), lt(bookings.date, addDays(from, 7)))).get()?.v ?? 0);
  const perDay = new Map(
    db
      .select({ date: bookings.date, n: count() })
      .from(bookings)
      .where(and(inArray(bookings.status, ["confirmed", "completed", "no_show"]), gte(bookings.date, lastMonday), lt(bookings.date, addDays(monday, 7))))
      .groupBy(bookings.date)
      .all()
      .map((r) => [r.date, r.n]),
  );
  return {
    now,
    today: diaryBookings(now.date),
    unread: total(db.select({ n: count() }).from(messages).where(eq(messages.read, false)).get()),
    waiting: total(db.select({ n: count() }).from(reviews).where(eq(reviews.published, false)).get()),
    refunds: total(db.select({ n: count() }).from(bookings).where(eq(bookings.depositStatus, "refund_due")).get()),
    failed: total(db.select({ n: count() }).from(bookings).where(mailFailed).get()),
    open: total(db.select({ n: count() }).from(bookings).where(toCloseOut()).get()),
    thisWeek: value(monday),
    lastWeek: value(lastMonday),
    days: Array.from({ length: 14 }, (_, i) => addDays(lastMonday, i)).map((date) => ({ date, n: perDay.get(date) ?? 0 })),
  };
}

/** Everything that holds a chair on this date. */
export const diaryBookings = (date: string) =>
  bookingRows()
    .where(and(eq(bookings.date, date), ne(bookings.status, "cancelled"), or(ne(bookings.status, "pending"), gt(bookings.holdExpiresAt, Date.now()))))
    .orderBy(asc(bookings.startMin))
    .all();

export function diaryDay(date: string) {
  const rows = diaryBookings(date);
  const team = db.select({ id: staff.id, name: staff.name, active: staff.active }).from(staff).orderBy(asc(staff.sort), asc(staff.id)).all();
  return {
    rows,
    // Someone who has left still shows while they have appointments to move.
    team: team.filter((s) => s.active || rows.some((r) => r.staffId === s.id)),
    hours: db.select().from(staffHours).where(eq(staffHours.weekday, weekdayOf(date))).all(),
    off: db.select().from(timeOff).where(and(lte(timeOff.startDate, date), gte(timeOff.endDate, date))).all(),
  };
}

type Window = { staffId: number | null; startDate: string; endDate: string; startMin: number | null; endMin: number | null };

/** Live appointments that sit inside a stretch of time off or a closure. */
export const clashes = (w: Window) =>
  total(
    db
      .select({ n: count() })
      .from(bookings)
      .where(
        and(
          inArray(bookings.status, ["pending", "confirmed"]),
          gte(bookings.date, w.startDate),
          lte(bookings.date, w.endDate),
          gte(bookings.date, salonNow().date),
          w.staffId === null ? undefined : eq(bookings.staffId, w.staffId),
          lt(bookings.startMin, w.endMin ?? 1440),
          gt(bookings.endMin, w.startMin ?? 0),
        ),
      )
      .get(),
  );

export const upcomingFor = (staffId: number) => clashes({ staffId, startDate: "0000-01-01", endDate: "9999-12-31", startMin: null, endMin: null });

export const upcomingTimeOff = (staffId: number | null) =>
  db
    .select()
    .from(timeOff)
    .where(and(staffId === null ? isNull(timeOff.staffId) : eq(timeOff.staffId, staffId), gte(timeOff.endDate, salonNow().date)))
    .orderBy(asc(timeOff.startDate))
    .all()
    .map((row) => ({ ...row, clashes: clashes(row) }));

export const allStaff = () => db.select().from(staff).orderBy(asc(staff.sort), asc(staff.id)).all();
export const allServices = () => db.select().from(services).orderBy(asc(services.isAddon), asc(services.sort), asc(services.id)).all();
export const allLinks = () => db.select().from(staffServices).all();
