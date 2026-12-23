import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";

// A throwaway database: these tests never touch data/.
process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), "napeline-"));
process.env.DEMO_PAYMENTS = "true";
delete process.env.STRIPE_SECRET_KEY;

const { db } = await import("@/db");
const t = await import("@/db/schema");
const b = await import("@/lib/booking/bookings");
const { getAvailability } = await import("@/lib/booking/availability");
const { sendDueNotifications } = await import("@/lib/worker");

// Monday 5 October 2026, 08:00 in London.
const NOW = Date.parse("2026-10-05T07:00:00Z");
const day = { open: 540, close: 1080 };

beforeAll(() => {
  migrate(db, { migrationsFolder: "drizzle" });
  db.insert(t.settings).values({ id: 1, data: {
    salonName: "Test", announcement: "", email: "a@example.com", phone: "12345", street: "1", city: "London", postcode: "", country: "GB", latitude: 0, longitude: 0,
    timeZone: "Europe/London", currency: "GBP", locale: "en-GB", openingHours: [null, day, day, day, day, day, null], depositPercent: 25, cancelWindowHours: 24, leadMinutes: 120,
    maxAdvanceDays: 30, reminderHours: [48, 3], instagram: "", tiktok: "", facebook: "", pinterest: "", youtube: "",
  } }).run();
  db.insert(t.services).values([
    { slug: "cut", category: "hair", name: "Cut", summary: "", durationMin: 60, bufferMin: 10, price: 6000 },
    { slug: "mask", category: "hair", name: "Mask", summary: "", durationMin: 15, price: 1000, isAddon: true },
    { slug: "towel", category: "barber", name: "Towel", summary: "", durationMin: 15, price: 1000, isAddon: true },
  ]).run();
  for (const name of ["ana", "bo"]) {
    const { id } = db.insert(t.staff).values({ slug: name, name, role: "" }).returning().get();
    db.insert(t.staffServices).values({ staffId: id, serviceId: 1 }).run();
    db.insert(t.staffHours).values([1, 2, 3, 4, 5, 6].map((weekday) => ({ staffId: id, weekday, startMin: 540, endMin: 1080 }))).run();
  }
});
beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  db.delete(t.bookings).run();
  db.delete(t.timeOff).run();
});

const request = (over: object = {}) => ({
  serviceId: 1, addonIds: [], staffId: 1, date: "2026-10-08", start: 600, note: "", source: "online" as const,
  customer: { name: "Client", email: "Client@Example.com", phone: "0123456", marketing: false }, ...over,
});
const get = (id: number) => db.select().from(t.bookings).where(eq(t.bookings.id, id)).get()!;
const queued = (id: number) => db.select().from(t.notifications).where(eq(t.notifications.bookingId, id)).all().map((n) => n.kind);

it("never sells the same chair twice, clean-down included", () => {
  b.createBooking(request());
  expect(() => b.createBooking(request())).toThrow(b.BookingError);
  expect(() => b.createBooking(request({ start: 660 }))).toThrow(b.BookingError);
  expect(b.createBooking(request({ start: 675 })).staffId).toBe(1);
});

it("gives 'anyone' to whoever is free, then says no", () => {
  const ids = [b.createBooking(request({ staffId: null })), b.createBooking(request({ staffId: null }))].map((x) => x.staffId);
  expect(ids.sort()).toEqual([1, 2]);
  expect(() => b.createBooking(request({ staffId: null }))).toThrow(b.BookingError);
});

it("refuses closed days, short notice, far dates, the past and add-ons from another department", () => {
  for (const over of [{ date: "2026-10-10" }, { date: "2026-10-05", start: 540 }, { date: "2026-12-01" }, { date: "2026-10-02" }, { date: "nonsense" }, { start: 1050 }, { addonIds: [3] }, { serviceId: 2 }]) {
    expect(() => b.createBooking(request(over)), JSON.stringify(over)).toThrow(b.BookingError);
  }
});

it("prices from the database and holds until the deposit is paid", async () => {
  const booking = b.createBooking(request({ addonIds: [2] }));
  expect(booking).toMatchObject({ total: 7000, deposit: 1750, status: "pending", endMin: 675 });
  expect(queued(booking.id)).toEqual([]);
  await b.confirmDeposit(booking.id, null);
  await b.confirmDeposit(booking.id, null);
  expect(get(booking.id)).toMatchObject({ status: "confirmed", depositStatus: "paid" });
  expect(queued(booking.id)).toEqual(["confirmation", "reminder", "reminder"]);
});

it("frees lapsed holds, and refunds a late payment when the chair has gone", async () => {
  const late = b.createBooking(request());
  vi.setSystemTime(NOW + 16 * 60_000);
  const quick = b.createBooking(request());
  await b.confirmDeposit(late.id, null);
  expect(get(late.id)).toMatchObject({ status: "cancelled", depositStatus: "refunded" });
  expect(get(quick.id).status).toBe("pending");
  vi.setSystemTime(NOW + 40 * 60_000);
  expect(b.releaseExpiredHolds()).toBe(1);
});

it("refunds early cancellations, keeps late deposits and always refunds when the salon cancels", async () => {
  const make = async (start: number) => {
    const x = b.createBooking(request({ start }));
    await b.confirmDeposit(x.id, null);
    return x.id;
  };
  const [early, late, salon] = [await make(600), await make(720), await make(840)];
  await b.cancelBooking(early, "client");
  vi.setSystemTime(Date.parse("2026-10-07T18:00:00Z"));
  await b.cancelBooking(late, "client");
  await b.cancelBooking(salon, "salon");
  expect([early, late, salon].map((id) => get(id).depositStatus)).toEqual(["refunded", "forfeited", "refunded"]);
  expect(queued(early)).toEqual(["confirmation", "cancelled"]);
});

it("moves a booking onto overlapping time and reschedules its reminders", async () => {
  const x = b.createBooking(request());
  await b.confirmDeposit(x.id, null);
  b.rescheduleBooking(x.id, { staffId: 1, date: "2026-10-08", start: 630 }, "client");
  expect(get(x.id)).toMatchObject({ startMin: 630, endMin: 690, blockedUntilMin: 700 });
  const reminders = db.select().from(t.notifications).where(eq(t.notifications.bookingId, x.id)).all().filter((n) => n.kind === "reminder");
  expect(reminders.map((r) => new Date(r.sendAt).toISOString())).toEqual(["2026-10-06T09:30:00.000Z", "2026-10-08T06:30:00.000Z"]);
  vi.setSystemTime(Date.parse("2026-10-08T00:00:00Z"));
  expect(() => b.rescheduleBooking(x.id, { staffId: 1, date: "2026-10-09", start: 600 }, "client")).toThrow(b.BookingError);
});

it("blocks time off and salon closures", () => {
  db.insert(t.timeOff).values([{ staffId: 1, startDate: "2026-10-08", endDate: "2026-10-08", startMin: 540, endMin: 720 }, { staffId: null, startDate: "2026-10-09", endDate: "2026-10-09" }]).run();
  const days = getAvailability({ staffIds: [1], from: "2026-10-08", to: "2026-10-09", duration: 60, buffer: 10 });
  expect(days["2026-10-08"][0].start).toBe(720);
  expect(days["2026-10-09"]).toEqual([]);
});

it("processes each due message once", async () => {
  const x = b.createBooking(request());
  await b.confirmDeposit(x.id, null);
  const sent = await Promise.all([sendDueNotifications(), sendDueNotifications()]);
  expect(sent.reduce((a, c) => a + c)).toBe(1);
});

it("does not let a stranger rename an existing client", () => {
  b.createBooking(request());
  b.createBooking(request({ start: 720, customer: { name: "Someone Else", email: "client@example.com", phone: "999999999", marketing: false } }));
  expect(db.select().from(t.customers).all()).toMatchObject([{ name: "Client", phone: "0123456" }]);
});
