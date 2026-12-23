import "server-only";
import { and, asc, desc, eq, gte, isNull, lte, ne } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { looks, posts, reviews, services, staff, staffHours, staffServices, timeOff, type Category } from "@/db/schema";
import { getSettings } from "./settings";
import { addDays, nowIn, weekdayOf } from "./time";
import { eligibleStaff, getAvailability } from "./booking/availability";

/** Bookable services in menu order. */
export const listServices = cache((category?: Category) =>
  db
    .select()
    .from(services)
    .where(and(eq(services.active, true), eq(services.isAddon, false), category && eq(services.category, category)))
    .orderBy(asc(services.sort), asc(services.name))
    .all(),
);

export const listAddons = cache(() =>
  db.select().from(services).where(and(eq(services.active, true), eq(services.isAddon, true))).orderBy(asc(services.sort)).all(),
);

export const getService = cache((slug: string) =>
  db.select().from(services).where(and(eq(services.slug, slug), eq(services.active, true), eq(services.isAddon, false))).get(),
);

/** Opening hours on a date, or null when the salon is shut that day, holidays included. */
export function hoursOn(date: string) {
  const holiday = db.select({ id: timeOff.id }).from(timeOff).where(and(isNull(timeOff.staffId), isNull(timeOff.startMin), lte(timeOff.startDate, date), gte(timeOff.endDate, date))).get();
  return holiday ? null : getSettings().openingHours[weekdayOf(date)] ?? null;
}

export const listStaff = cache(() => db.select().from(staff).where(eq(staff.active, true)).orderBy(asc(staff.sort)).all());

export const getStaffMember = cache((slug: string) => {
  const member = db.select().from(staff).where(and(eq(staff.slug, slug), eq(staff.active, true))).get();
  if (!member) return null;
  const ids = new Set(db.select().from(staffServices).where(eq(staffServices.staffId, member.id)).all().map((s) => s.serviceId));
  const days = new Set(db.select().from(staffHours).where(eq(staffHours.staffId, member.id)).all().map((h) => h.weekday));
  return { member, services: listServices().filter((s) => ids.has(s.id)), days };
});

/** service id → ids of the people who offer it */
export const staffByService = cache(() => {
  const active = new Set(listStaff().map((s) => s.id));
  const map: Record<number, number[]> = {};
  for (const row of db.select().from(staffServices).all()) if (active.has(row.staffId)) (map[row.serviceId] ??= []).push(row.staffId);
  return map;
});

export const listLooks = cache(() =>
  db
    .select({ look: looks, service: { slug: services.slug, name: services.name, active: services.active }, staff: { slug: staff.slug, name: staff.name, active: staff.active } })
    .from(looks)
    .leftJoin(services, eq(services.id, looks.serviceId))
    .leftJoin(staff, eq(staff.id, looks.staffId))
    .where(eq(looks.active, true))
    .orderBy(asc(looks.sort))
    .all(),
);

export const listReviews = cache(() => db.select().from(reviews).where(eq(reviews.published, true)).orderBy(desc(reviews.createdAt), asc(reviews.id)).all());

export const listPosts = cache(() =>
  db.select().from(posts).where(eq(posts.published, true)).orderBy(desc(posts.publishedOn)).all(),
);

export const getPost = cache((slug: string) => {
  const row = db.select({ post: posts, author: staff }).from(posts).leftJoin(staff, eq(staff.id, posts.staffId)).where(and(eq(posts.slug, slug), eq(posts.published, true))).get();
  if (!row) return null;
  const more = db.select().from(posts).where(and(eq(posts.published, true), ne(posts.id, row.post.id))).orderBy(desc(posts.publishedOn)).limit(2).all();
  return { ...row, more };
});

/** The next few openings for a service, for "next free" hints. */
export function nextOpenings(service: { id: number; durationMin: number; bufferMin: number }, limit = 3) {
  const from = nowIn(getSettings().timeZone).date;
  const days = getAvailability({
    staffIds: eligibleStaff(service.id, null), from, to: addDays(from, 13), duration: service.durationMin, buffer: service.bufferMin,
  });
  return Object.entries(days).flatMap(([date, slots]) => slots.slice(0, 1).map((s) => ({ date, start: s.start, staffId: s.staffIds[0] }))).slice(0, limit);
}
