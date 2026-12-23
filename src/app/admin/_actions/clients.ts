"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { db } from "@/db";
import { bookings, customers, messages, notifications, reviews } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { checkbox, email, failure, fieldError, gone, idSchema, optional, optionalPhone, required, saved } from "../_lib/input";
import { isRemoved, REMOVED_DOMAIN } from "../_lib/queries";

const clientForm = z.object({ name: required("Enter the client's name.", 100), email, phone: optionalPhone, marketing: checkbox });

export async function updateClient(id: number, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const clientId = idSchema.parse(id);
  const input = clientForm.safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  if (isRemoved(input.data.email)) return fieldError("email", "Please use a real address.");
  const row = db.select().from(customers).where(eq(customers.id, clientId)).get();
  if (!row || isRemoved(row.email)) return gone;
  const other = db.select({ name: customers.name }).from(customers).where(and(eq(customers.email, input.data.email), ne(customers.id, clientId))).get();
  if (other) return fieldError("email", `${other.name} already uses this email.`);
  db.update(customers).set(input.data).where(eq(customers.id, clientId)).run();
  return saved();
}

export async function saveClientNotes(id: number, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const input = z.object({ notes: optional(4000) }).safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  const row = db.select().from(customers).where(eq(customers.id, idSchema.parse(id))).get();
  if (!row || isRemoved(row.email)) return gone;
  db.update(customers).set(input.data).where(eq(customers.id, row.id)).run();
  return saved("Notes saved");
}

/** Bookings stay for the accounts, so the person is blanked out rather than deleted. */
export async function removeClientData(id: number): Promise<FormState> {
  await requireUser("owner");
  const clientId = idSchema.parse(id);
  const problem = db.transaction(
    (tx): FormState | null => {
      const client = tx.select().from(customers).where(eq(customers.id, clientId)).get();
      if (!client || isRemoved(client.email)) return gone;
      const theirs = tx.select().from(bookings).where(eq(bookings.customerId, clientId)).all();
      if (theirs.some((b) => b.status === "confirmed" || b.status === "pending")) {
        return { error: "They still have an open appointment. Cancel it or mark it as completed first." };
      }
      if (theirs.some((b) => b.depositStatus === "refund_due")) return { error: "They are still owed a refund. Settle that first." };
      const ids = theirs.map((b) => b.id);
      tx.update(bookings).set({ note: "" }).where(eq(bookings.customerId, clientId)).run();
      tx.delete(notifications).where(and(inArray(notifications.bookingId, ids), eq(notifications.status, "scheduled"))).run();
      tx.update(reviews).set({ name: "A client" }).where(inArray(reviews.bookingId, ids)).run();
      tx.delete(messages).where(eq(messages.email, client.email)).run();
      tx.update(customers)
        .set({ name: "Removed client", email: `client-${clientId}${REMOVED_DOMAIN}`, phone: "", notes: "", marketing: false })
        .where(eq(customers.id, clientId))
        .run();
      return null;
    },
    { behavior: "immediate" },
  );
  return problem ?? saved("Personal data removed");
}
