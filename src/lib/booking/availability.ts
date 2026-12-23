import { and, eq, gt, gte, inArray, isNull, lte, ne, or } from "drizzle-orm";
import { db, type Db, type Tx } from "@/db";
import { bookings, services, staff, staffHours, staffServices, timeOff, type Service } from "@/db/schema";
import { readSettings } from "@/lib/settings";
import type { SettingsData } from "@/lib/settings-schema";
import { addDays, isIsoDate, nowIn, weekdayOf } from "@/lib/time";
import { fits, freeStarts, intersect, type Span } from "./slots";

type Conn = Db | Tx;

/** A booking occupies its chair unless it was cancelled or its unpaid hold ran out. */
const occupiesChair = (now: number) =>
  and(ne(bookings.status, "cancelled"), or(ne(bookings.status, "pending"), gt(bookings.holdExpiresAt, now)));

export type Basket = { service: Service; addons: Service[]; duration: number; buffer: number; total: number };

/** Resolves ids to a bookable service plus add-ons from the same department. */
export function getBasket(serviceId: number, addonIds: number[], conn: Conn = db): Basket | null {
  const ids = [...new Set([serviceId, ...addonIds])];
  const rows = conn.select().from(services).where(and(inArray(services.id, ids), eq(services.active, true))).all();
  const service = rows.find((r) => r.id === serviceId && !r.isAddon);
  const addons = rows.filter((r) => r.isAddon && r.category === service?.category);
  if (!service || addons.length !== ids.length - 1) return null;
  const all = [service, ...addons];
  return {
    service,
    addons,
    duration: all.reduce((n, s) => n + s.durationMin, 0),
    buffer: Math.max(...all.map((s) => s.bufferMin)),
    total: all.reduce((n, s) => n + s.price, 0),
  };
}

export function eligibleStaff(serviceId: number, staffId: number | null, conn: Conn = db) {
  return conn
    .select({ id: staff.id })
    .from(staff)
    .innerJoin(staffServices, eq(staffServices.staffId, staff.id))
    .where(
      and(eq(staffServices.serviceId, serviceId), eq(staff.active, true), staffId === null ? undefined : eq(staff.id, staffId)),
    )
    .orderBy(staff.sort)
    .all()
    .map((s) => s.id);
}

export type DayQuery = {
  staffIds: number[];
  from: string;
  to: string;
  duration: number;
  buffer: number;
  /** Ignore this booking's own slot when moving it. */
  excludeBookingId?: number;
  /** The front desk may book outside the online notice window, but never in the past. */
  desk?: boolean;
};

/** Working hours, commitments and earliest start for each stylist and day in a range. */
function loadDays(q: DayQuery, conn: Conn, settings: SettingsData, now: number) {
  const today = nowIn(settings.timeZone, now);
  const lead = q.desk ? 0 : settings.leadMinutes;
  const lastDate = addDays(today.date, settings.maxAdvanceDays);
  const inRange = q.staffIds.length > 0;

  const hours = inRange ? conn.select().from(staffHours).where(inArray(staffHours.staffId, q.staffIds)).all() : [];
  const off = inRange
    ? conn
        .select()
        .from(timeOff)
        .where(
          and(
            lte(timeOff.startDate, q.to),
            gte(timeOff.endDate, q.from),
            or(isNull(timeOff.staffId), inArray(timeOff.staffId, q.staffIds)),
          ),
        )
        .all()
    : [];
  const taken = inRange
    ? conn
        .select()
        .from(bookings)
        .where(
          and(
            inArray(bookings.staffId, q.staffIds),
            gte(bookings.date, q.from),
            lte(bookings.date, q.to),
            occupiesChair(now),
            q.excludeBookingId ? ne(bookings.id, q.excludeBookingId) : undefined,
          ),
        )
        .all()
    : [];

  return function day(staffId: number, date: string) {
    const weekday = weekdayOf(date);
    const open = settings.openingHours[weekday];
    const bookable = date >= today.date && (q.desk || date <= lastDate) && open;
    const shifts: Span[] = bookable
      ? intersect(
          hours.filter((h) => h.staffId === staffId && h.weekday === weekday).map((h) => ({ start: h.startMin, end: h.endMin })),
          [{ start: open.open, end: open.close }],
        )
      : [];
    const dayTaken = taken.filter((b) => b.staffId === staffId && b.date === date);
    const busy: Span[] = [
      ...dayTaken.map((b) => ({ start: b.startMin, end: b.blockedUntilMin })),
      ...off
        .filter((o) => (o.staffId === null || o.staffId === staffId) && o.startDate <= date && o.endDate >= date)
        .map((o) => ({ start: o.startMin ?? 0, end: o.endMin ?? 1440 })),
    ];
    // Lead time can spill past midnight, so measure it from today's midnight.
    const daysAhead = Math.round((Date.parse(date) - Date.parse(today.date)) / 86_400_000);
    const notBefore = Math.max(0, today.minute + lead - daysAhead * 1440);
    return { request: { shifts, busy, duration: q.duration, buffer: q.buffer, notBefore }, load: dayTaken.length };
  };
}

export type Slot = { start: number; staffIds: number[] };

/** Every free start per date, with the stylists who could take it, least busy first. */
export function getAvailability(q: DayQuery, conn: Conn = db, now = Date.now()): Record<string, Slot[]> {
  if (!isIsoDate(q.from) || !isIsoDate(q.to)) return {};
  const day = loadDays(q, conn, readSettings(), now);
  const result: Record<string, Slot[]> = {};
  for (let date = q.from; date <= q.to; date = addDays(date, 1)) {
    const byStart = new Map<number, number[]>();
    const team = q.staffIds.map((id) => ({ id, ...day(id, date) })).sort((a, b) => a.load - b.load);
    for (const member of team) {
      for (const start of freeStarts(member.request)) byStart.set(start, [...(byStart.get(start) ?? []), member.id]);
    }
    result[date] = [...byStart].sort((a, b) => a[0] - b[0]).map(([start, staffIds]) => ({ start, staffIds }));
  }
  return result;
}

/** The first listed stylist, least busy first, who can start then; null when nobody can. */
export function pickStaff(q: Omit<DayQuery, "from" | "to">, date: string, start: number, conn: Conn, now = Date.now()) {
  if (!isIsoDate(date) || !Number.isInteger(start)) return null;
  const day = loadDays({ ...q, from: date, to: date }, conn, readSettings(), now);
  const free = q.staffIds.map((id) => ({ id, ...day(id, date) })).filter((m) => fits(start, m.request));
  return free.sort((a, b) => a.load - b.load)[0]?.id ?? null;
}

/** True when nobody else holds any part of this booking's slot. */
export function slotStillFree(b: { id: number; staffId: number; date: string; startMin: number; blockedUntilMin: number }, conn: Conn, now = Date.now()) {
  return !conn
    .select()
    .from(bookings)
    .where(and(eq(bookings.staffId, b.staffId), eq(bookings.date, b.date), ne(bookings.id, b.id), occupiesChair(now)))
    .all()
    .some((o) => b.startMin < o.blockedUntilMin && b.blockedUntilMin > o.startMin);
}
