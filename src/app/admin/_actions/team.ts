"use server";

import { redirect } from "next/navigation";
import { and, asc, count, eq, max, ne } from "drizzle-orm";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { db } from "@/db";
import { bookings, services, staff, staffHours, staffServices, timeOff } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { checkbox, chooseSlug, endTime, failure, fieldError, gone, idSchema, imageNeedsAlt, imagePath, isoDate, lines, moved, optional, required, saved, slug, slugTaken, stepSchema, time } from "../_lib/input";
import { clashes } from "../_lib/queries";

const personForm = z
  .object({
    name: required("Enter their name.", 80),
    slug,
    role: required("Enter their job title.", 80),
    bio: optional(3000),
    specialities: lines,
    photo: imagePath,
    photoAlt: optional(200),
    active: checkbox,
    serviceIds: z.array(idSchema).max(500),
  })
  .refine((v) => !v.photo || v.photoAlt, { path: ["photoAlt"], message: imageNeedsAlt });

export async function savePerson(id: number | null, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const staffId = idSchema.nullable().parse(id);
  const input = personForm.safeParse({ ...Object.fromEntries(data), serviceIds: data.getAll("serviceIds") });
  if (!input.success) return failure(input.error);
  const { serviceIds, slug: typedSlug, ...fields } = input.data;

  const result = db.transaction((tx): FormState | number => {
    const address = chooseSlug(typedSlug, fields.name, (s) => Boolean(tx.select().from(staff).where(and(eq(staff.slug, s), staffId ? ne(staff.id, staffId) : undefined)).get()));
    if (!address) return slugTaken;
    const row = { ...fields, slug: address };
    let savedId = staffId;
    if (savedId) {
      if (!tx.update(staff).set(row).where(eq(staff.id, savedId)).run().changes) return gone;
    } else {
      const last = tx.select({ sort: max(staff.sort) }).from(staff).get()?.sort ?? -1;
      savedId = tx.insert(staff).values({ ...row, sort: last + 1 }).returning().get().id;
    }
    tx.delete(staffServices).where(eq(staffServices.staffId, savedId)).run();
    const known = new Set(tx.select({ id: services.id }).from(services).where(eq(services.isAddon, false)).all().map((s) => s.id));
    const links = [...new Set(serviceIds)].filter((s) => known.has(s)).map((serviceId) => ({ staffId: savedId, serviceId }));
    if (links.length) tx.insert(staffServices).values(links).run();
    return savedId;
  });
  if (typeof result !== "number") return result;
  if (staffId === null) redirect(`/admin/team/${result}?saved=1`);
  return saved();
}

export async function movePerson(id: number, step: -1 | 1): Promise<FormState> {
  await requireUser("owner");
  const staffId = idSchema.parse(id);
  const direction = stepSchema.parse(step);
  db.transaction((tx) => {
    const rows = tx.select({ id: staff.id, sort: staff.sort }).from(staff).orderBy(asc(staff.sort), asc(staff.id)).all();
    for (const { id: rowId, sort } of moved(rows, staffId, direction)) tx.update(staff).set({ sort }).where(eq(staff.id, rowId)).run();
  });
  return saved();
}

export async function deletePerson(id: number): Promise<FormState> {
  await requireUser("owner");
  const staffId = idSchema.parse(id);
  const used = db.select({ n: count() }).from(bookings).where(eq(bookings.staffId, staffId)).get()!.n;
  if (used) return { error: "They have bookings, so they can only be switched off." };
  db.delete(staff).where(eq(staff.id, staffId)).run();
  redirect("/admin/team");
}

const shiftList = z.array(z.object({ weekday: z.number().int().min(0).max(6), start: z.string(), end: z.string() })).max(42);

/** The whole week arrives as JSON in one field, because days hold any number of shifts. */
export async function saveHours(id: number, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const staffId = idSchema.parse(id);
  let shifts: z.infer<typeof shiftList>;
  try {
    shifts = shiftList.parse(JSON.parse(String(data.get("shifts"))));
  } catch {
    return { error: "We couldn't read those hours. Please reload the page and try again." };
  }
  const fields: Record<string, string> = {};
  const rows: { staffId: number; weekday: number; startMin: number; endMin: number }[] = [];
  for (const shift of shifts) {
    const start = time.safeParse(shift.start);
    const end = endTime.safeParse(shift.end);
    const day = `day${shift.weekday}`;
    if (!start.success || !end.success) fields[day] = "Fill in a start and finish for each shift.";
    else if (end.data <= start.data) fields[day] = "Each shift must finish after it starts.";
    else if (rows.some((r) => r.weekday === shift.weekday && start.data < r.endMin && end.data > r.startMin)) fields[day] = "These shifts overlap.";
    else rows.push({ staffId, weekday: shift.weekday, startMin: start.data, endMin: end.data });
  }
  if (Object.keys(fields).length) return { error: "Not saved. Please check the marked days.", fields };
  if (!db.select().from(staff).where(eq(staff.id, staffId)).get()) return gone;
  db.transaction((tx) => {
    tx.delete(staffHours).where(eq(staffHours.staffId, staffId)).run();
    if (rows.length) tx.insert(staffHours).values(rows).run();
  });
  return saved("Hours saved");
}

const timeOffForm = z
  .object({
    startDate: isoDate,
    endDate: z.string().default(""),
    startTime: z.union([z.literal("").transform(() => null), time], { error: "Enter a time." }).default(null),
    endTime: z.union([z.literal("").transform(() => null), endTime], { error: "Enter a time." }).default(null),
    reason: optional(100),
  })
  .transform((v) => ({ ...v, endDate: v.endDate || v.startDate }))
  .refine((v) => isoDate.safeParse(v.endDate).success && v.endDate >= v.startDate, { path: ["endDate"], message: "The last day can't be before the first." })
  .refine((v) => (v.startTime === null) === (v.endTime === null), { path: ["endTime"], message: "Fill in both times, or leave both empty for whole days." })
  .refine((v) => v.startTime === null || v.endTime === null || v.endTime > v.startTime, { path: ["endTime"], message: "This must be after the start time." });

/** staffId null closes the whole salon. */
export async function addTimeOff(staffId: number | null, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const person = idSchema.nullable().parse(staffId);
  const input = timeOffForm.safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  if (person && !db.select().from(staff).where(eq(staff.id, person)).get()) return gone;
  const { startDate, endDate, reason, startTime, endTime: finish } = input.data;
  if (Date.parse(endDate) - Date.parse(startDate) > 366 * 86_400_000) return fieldError("endDate", "Please add at most a year at a time.");
  const row = { staffId: person, startDate, endDate, startMin: startTime, endMin: finish, reason };
  db.insert(timeOff).values(row).run();
  const n = clashes(row);
  return saved(n ? `Added. ${n} booked ${n === 1 ? "appointment falls" : "appointments fall"} in this time and still ${n === 1 ? "needs" : "need"} moving.` : "Added");
}

export async function deleteTimeOff(id: number): Promise<FormState> {
  await requireUser("owner");
  db.delete(timeOff).where(eq(timeOff.id, idSchema.parse(id))).run();
  return saved();
}
