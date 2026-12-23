"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { db, type Tx } from "@/db";
import { sessions, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { saveSettings } from "@/lib/settings";
import { settingsSchema } from "@/lib/settings-schema";
import { email, endTime, failure, fieldError, gone, idSchema, password, required, saved, time } from "../_lib/input";

/** What to say instead of the schema's technical messages. */
const MESSAGES: Record<string, string> = {
  salonName: "Enter the salon's name, up to 60 characters.",
  announcement: "Please keep this under 160 characters.",
  email: "Enter a full email address, like hello@example.com.",
  phone: "Enter a phone number.",
  street: "Enter the street address.",
  city: "Enter the town or city.",
  postcode: "Please keep this under 20 characters.",
  country: "Use the two-letter code, like GB or FR.",
  latitude: "Enter a number from -90 to 90.",
  longitude: "Enter a number from -180 to 180.",
  timeZone: "Choose a time zone.",
  currency: "Choose a currency.",
  locale: "Use a code like en-GB or fr-FR.",
  depositPercent: "Enter a whole number from 0 to 100.",
  cancelWindowHours: "Enter a whole number from 0 to 336.",
  leadMinutes: "Enter a whole number from 0 to 10080.",
  maxAdvanceDays: "Enter a whole number from 1 to 365.",
  reminderHours: "Enter up to four whole numbers from 1 to 336, separated by commas.",
};
const SOCIAL = "Paste the full link, starting with https://";

const number = (value: FormDataEntryValue | null) => (typeof value === "string" && value.trim() ? Number(value) : NaN);

function isLocale(value: string) {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(value).length > 0;
  } catch {
    return false;
  }
}

export async function updateSettings(_prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const fields: Record<string, string> = {};
  const openingHours = Array.from({ length: 7 }, (_, day) => {
    if (data.get(`open${day}`) !== "on") return null;
    const open = time.safeParse(data.get(`opens${day}`));
    const close = endTime.safeParse(data.get(`closes${day}`));
    if (open.success && close.success && close.data > open.data) return { open: open.data, close: close.data };
    fields[`opens${day}`] = "Enter an opening time and a later closing time.";
    return null;
  });
  const input = settingsSchema.safeParse({
    ...Object.fromEntries(data),
    openingHours,
    latitude: number(data.get("latitude")),
    longitude: number(data.get("longitude")),
    depositPercent: number(data.get("depositPercent")),
    cancelWindowHours: number(data.get("cancelWindowHours")),
    leadMinutes: number(data.get("leadMinutes")),
    maxAdvanceDays: number(data.get("maxAdvanceDays")),
    reminderHours: String(data.get("reminderHours") ?? "").split(",").filter((part) => part.trim()).map(Number),
  });
  if (!input.success) for (const issue of input.error.issues) fields[String(issue.path[0])] ??= MESSAGES[String(issue.path[0])] ?? SOCIAL;
  // The schema checks only the shape of these two, and a bad value would break every price and date on the site.
  if (!isLocale(String(data.get("locale")).trim())) fields.locale = MESSAGES.locale;
  if (!Intl.supportedValuesOf("currency").includes(String(data.get("currency")))) fields.currency = MESSAGES.currency;
  if (!input.success || Object.keys(fields).length) return { error: "Not saved. Please check the marked fields.", fields };
  saveSettings({ ...input.data, reminderHours: [...new Set(input.data.reminderHours)].sort((a, b) => b - a) });
  return saved("Settings saved");
}

/* Logins */

const role = z.enum(["owner", "desk"], "Choose what they can do.");
const otherOwners = (tx: Tx, id: number) => tx.select({ n: count() }).from(users).where(and(eq(users.role, "owner"), ne(users.id, id))).get()!.n;

export async function addUser(_prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const input = z.object({ name: required("Enter their name.", 80), email, role, password }).safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  const { password: plain, ...row } = input.data;
  if (db.select().from(users).where(eq(users.email, row.email)).get()) return fieldError("email", "This email already has a login.");
  db.insert(users).values({ ...row, passwordHash: await hashPassword(plain) }).run();
  return saved(`${row.name} can sign in now`);
}

export async function changeRole(id: number, _prev: FormState, data: FormData): Promise<FormState> {
  await requireUser("owner");
  const userId = idSchema.parse(id);
  const input = z.object({ role }).safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  const problem = db.transaction(
    (tx): FormState | null => {
      if (input.data.role !== "owner" && !otherOwners(tx, userId)) return { error: "The salon needs at least one owner. Make someone else an owner first." };
      return tx.update(users).set(input.data).where(eq(users.id, userId)).run().changes ? null : gone;
    },
    { behavior: "immediate" },
  );
  return problem ?? saved();
}

export async function resetPassword(id: number, _prev: FormState, data: FormData): Promise<FormState> {
  const me = await requireUser("owner");
  const userId = idSchema.parse(id);
  if (userId === me.id) return { error: "Use Change my password for your own login." };
  const input = z.object({ password }).safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  const passwordHash = await hashPassword(input.data.password);
  const changes = db.transaction((tx) => {
    tx.delete(sessions).where(eq(sessions.userId, userId)).run();
    return tx.update(users).set({ passwordHash }).where(eq(users.id, userId)).run().changes;
  });
  return changes ? saved("Password changed. They've been signed out.") : gone;
}

export async function removeUser(id: number): Promise<FormState> {
  const me = await requireUser("owner");
  const userId = idSchema.parse(id);
  if (userId === me.id) return { error: "You can't remove your own login. Ask another owner." };
  const problem = db.transaction(
    (tx): FormState | null => {
      if (!otherOwners(tx, userId)) return { error: "The salon needs at least one owner." };
      tx.delete(sessions).where(eq(sessions.userId, userId)).run();
      tx.delete(users).where(eq(users.id, userId)).run();
      return null;
    },
    { behavior: "immediate" },
  );
  return problem ?? saved("Removed");
}
