"use server";

import { redirect } from "next/navigation";
import { and, asc, eq, max, ne } from "drizzle-orm";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { db } from "@/db";
import { CATEGORIES, looks, messages, posts, reviews, services, staff } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { checkbox, chooseSlug, failure, gone, idSchema, imageNeedsAlt, imagePath, isoDate, moved, optional, optionalId, required, saved, slug, slugTaken, stepSchema } from "../_lib/input";

const category = z.enum(CATEGORIES, "Choose a department.");

/* Lookbook */

const lookForm = z.object({
  title: required("Give this look a title.", 80),
  category,
  image: imagePath.refine(Boolean, "Add a photo."),
  imageAlt: required(imageNeedsAlt),
  serviceId: optionalId,
  staffId: optionalId,
  active: checkbox,
});

export async function saveLook(id: number | null, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const lookId = idSchema.nullable().parse(id);
  const input = lookForm.safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  const missing = missingLinks(input.data);
  if (missing) return missing;
  if (lookId) return db.update(looks).set(input.data).where(eq(looks.id, lookId)).run().changes ? saved() : gone;
  const last = db.select({ sort: max(looks.sort) }).from(looks).get()?.sort ?? -1;
  const row = db.insert(looks).values({ ...input.data, sort: last + 1 }).returning().get();
  redirect(`/admin/lookbook/${row.id}?saved=1`);
}

/** A person or service picked from a stale form may have been deleted since. */
function missingLinks({ serviceId, staffId }: { serviceId?: number | null; staffId: number | null }): FormState | null {
  const fields: Record<string, string> = {};
  if (serviceId && !db.select().from(services).where(eq(services.id, serviceId)).get()) fields.serviceId = "This service was deleted.";
  if (staffId && !db.select().from(staff).where(eq(staff.id, staffId)).get()) fields.staffId = "This person was deleted.";
  return Object.keys(fields).length ? { error: "Not saved. Please check the marked fields.", fields } : null;
}

export async function moveLook(id: number, step: -1 | 1): Promise<FormState> {
  await requireUser("owner");
  const lookId = idSchema.parse(id);
  const direction = stepSchema.parse(step);
  db.transaction((tx) => {
    const rows = tx.select({ id: looks.id, sort: looks.sort }).from(looks).orderBy(asc(looks.sort), asc(looks.id)).all();
    for (const { id: rowId, sort } of moved(rows, lookId, direction)) tx.update(looks).set({ sort }).where(eq(looks.id, rowId)).run();
  });
  return saved();
}

export async function deleteLook(id: number): Promise<FormState> {
  await requireUser("owner");
  db.delete(looks).where(eq(looks.id, idSchema.parse(id))).run();
  redirect("/admin/lookbook");
}

/* Journal */

const postForm = z
  .object({
    title: required("Enter a title.", 120),
    slug,
    excerpt: required("Write a line or two that sums it up.", 300),
    body: required("Write the article.", 50_000),
    category,
    image: imagePath,
    imageAlt: optional(200),
    staffId: optionalId,
    published: checkbox,
    publishedOn: isoDate,
  })
  .refine((v) => !v.image || v.imageAlt, { path: ["imageAlt"], message: imageNeedsAlt });

export async function savePost(id: number | null, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const postId = idSchema.nullable().parse(id);
  const input = postForm.safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  const missing = missingLinks(input.data);
  if (missing) return missing;
  const address = chooseSlug(input.data.slug, input.data.title, (s) => Boolean(db.select().from(posts).where(and(eq(posts.slug, s), postId ? ne(posts.id, postId) : undefined)).get()));
  if (!address) return slugTaken;
  const row = { ...input.data, body: input.data.body.replace(/\r\n/g, "\n"), slug: address };
  if (postId) return db.update(posts).set(row).where(eq(posts.id, postId)).run().changes ? saved() : gone;
  const created = db.insert(posts).values(row).returning().get();
  redirect(`/admin/journal/${created.id}?saved=1`);
}

export async function deletePost(id: number): Promise<FormState> {
  await requireUser("owner");
  db.delete(posts).where(eq(posts.id, idSchema.parse(id))).run();
  redirect("/admin/journal");
}

/* Reviews */

const reviewForm = z.object({
  name: required("Enter the name to show, like Hannah W.", 60),
  rating: z.enum(["1", "2", "3", "4", "5"], "Choose a rating.").transform(Number),
  service: optional(80),
  body: required("Enter what they said.", 2000),
  published: checkbox,
});

export async function addReview(_prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const input = reviewForm.safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  db.insert(reviews).values(input.data).run();
  return saved("Review added");
}

export async function setReviewPublished(id: number, published: boolean): Promise<FormState> {
  await requireUser("owner");
  const { changes } = db.update(reviews).set({ published: z.boolean().parse(published) }).where(eq(reviews.id, idSchema.parse(id))).run();
  return changes ? saved() : gone;
}

export async function deleteReview(id: number): Promise<FormState> {
  await requireUser("owner");
  db.delete(reviews).where(eq(reviews.id, idSchema.parse(id))).run();
  return saved("Deleted");
}

/* Messages: the desk handles these too */

export async function setMessageRead(id: number, read: boolean): Promise<FormState> {
  await requireUser();
  const { changes } = db.update(messages).set({ read: z.boolean().parse(read) }).where(eq(messages.id, idSchema.parse(id))).run();
  return changes ? saved() : gone;
}

export async function deleteMessage(id: number): Promise<FormState> {
  await requireUser();
  db.delete(messages).where(eq(messages.id, idSchema.parse(id))).run();
  return saved("Deleted");
}
