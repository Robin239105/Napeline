"use server";

import { redirect } from "next/navigation";
import { and, asc, count, eq, max, ne } from "drizzle-orm";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { db } from "@/db";
import { bookings, CATEGORIES, services, staff, staffServices } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { checkbox, chooseSlug, failure, fieldError, gone, idSchema, imageNeedsAlt, imagePath, lines, moved, optional, required, saved, slug, slugTaken, stepSchema, toMinor, whole } from "../_lib/input";

const serviceForm = z
  .object({
    kind: z.enum(["service", "addon"]),
    name: required("Enter a name.", 80),
    slug,
    category: z.enum(CATEGORIES, "Choose a department."),
    summary: required("Write one short line about it.", 200),
    description: optional(5000),
    includes: lines,
    aftercare: optional(3000),
    durationMin: whole(0, 600),
    bufferMin: whole(0, 120).default(0),
    priceFrom: checkbox,
    image: imagePath,
    imageAlt: optional(200),
    featured: checkbox,
    active: checkbox,
    staffIds: z.array(idSchema).max(200),
  })
  .refine((v) => !v.image || v.imageAlt, { path: ["imageAlt"], message: imageNeedsAlt })
  .refine((v) => v.kind === "addon" || v.durationMin >= 5, { path: ["durationMin"], message: "A service needs at least 5 minutes." });

export async function saveService(id: number | null, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const serviceId = idSchema.nullable().parse(id);
  const input = serviceForm.safeParse({ ...Object.fromEntries(data), staffIds: data.getAll("staffIds") });
  const { currency } = getSettings();
  const price = toMinor(String(data.get("price") ?? ""), currency);
  const badPrice = price === null ? fieldError("price", `Enter a price in ${currency}, numbers only, like 45 or 45.50.`) : null;
  if (!input.success) {
    const problem = failure(input.error);
    return { ...problem, fields: { ...problem.fields, ...badPrice?.fields } };
  }
  if (price === null) return badPrice!;
  const { kind, staffIds, slug: typedSlug, ...fields } = input.data;

  const result = db.transaction((tx): FormState | number => {
    const address = chooseSlug(typedSlug, fields.name, (s) => Boolean(tx.select().from(services).where(and(eq(services.slug, s), serviceId ? ne(services.id, serviceId) : undefined)).get()));
    if (!address) return slugTaken;
    const row = { ...fields, slug: address, price, isAddon: kind === "addon" };
    let savedId = serviceId;
    if (savedId) {
      if (!tx.update(services).set(row).where(eq(services.id, savedId)).run().changes) return gone;
    } else {
      const last = tx.select({ sort: max(services.sort) }).from(services).get()?.sort ?? -1;
      savedId = tx.insert(services).values({ ...row, sort: last + 1 }).returning().get().id;
    }
    tx.delete(staffServices).where(eq(staffServices.serviceId, savedId)).run();
    const known = new Set(tx.select({ id: staff.id }).from(staff).all().map((s) => s.id));
    const links = kind === "service" ? [...new Set(staffIds)].filter((s) => known.has(s)).map((staffId) => ({ staffId, serviceId: savedId })) : [];
    if (links.length) tx.insert(staffServices).values(links).run();
    return savedId;
  });
  if (typeof result !== "number") return result;
  if (serviceId === null) redirect(`/admin/services/${result}?saved=1`);
  return saved();
}

export async function setServiceActive(id: number, active: boolean): Promise<FormState> {
  await requireUser("owner");
  const { changes } = db.update(services).set({ active: z.boolean().parse(active) }).where(eq(services.id, idSchema.parse(id))).run();
  return changes ? saved() : gone;
}

export async function moveService(id: number, step: -1 | 1): Promise<FormState> {
  await requireUser("owner");
  const row = db.select().from(services).where(eq(services.id, idSchema.parse(id))).get();
  if (!row) return gone;
  const direction = stepSchema.parse(step);
  db.transaction((tx) => {
    const peers = tx
      .select({ id: services.id, sort: services.sort })
      .from(services)
      .where(and(eq(services.category, row.category), eq(services.isAddon, row.isAddon)))
      .orderBy(asc(services.sort), asc(services.id))
      .all();
    for (const { id: rowId, sort } of moved(peers, row.id, direction)) tx.update(services).set({ sort }).where(eq(services.id, rowId)).run();
  });
  return saved();
}

export async function deleteService(id: number): Promise<FormState> {
  await requireUser("owner");
  const serviceId = idSchema.parse(id);
  const used = db.select({ n: count() }).from(bookings).where(eq(bookings.serviceId, serviceId)).get()!.n;
  if (used) return { error: "This service has bookings, so it can only be hidden." };
  db.delete(services).where(eq(services.id, serviceId)).run();
  redirect("/admin/services");
}
