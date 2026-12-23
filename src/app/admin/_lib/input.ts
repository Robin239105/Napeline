import "server-only";
import { notFound } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { BookingError } from "@/lib/booking/bookings";
import { currencyDigits } from "@/lib/format";
import { fromHHMM, isIsoDate } from "@/lib/time";

const pickOne = "Choose one from the list.";
export const idSchema = z.coerce.number<string | number>(pickOne).int(pickOne).positive(pickOne).max(2 ** 31, pickOne);
export const optionalId = z.union([z.literal("").transform(() => null), idSchema]);

export async function pageId(params: Promise<{ id: string }>) {
  const id = idSchema.safeParse((await params).id);
  return id.success ? id.data : notFound();
}

export const required = (message: string, max = 200) =>
  z.string({ error: message }).trim().min(1, message).max(max, `Please keep this under ${max} characters.`);
export const optional = (max = 200) => z.string().trim().max(max, `Please keep this under ${max} characters.`).default("");
export const whole = (min: number, max: number) => {
  const error = `Enter a whole number from ${min} to ${max}.`;
  return z.string({ error }).trim().regex(/^\d+$/, error).transform(Number).pipe(z.number().min(min, error).max(max, error));
};
export const checkbox = z.literal("on").optional().transform(Boolean);
export const lines = z.string().max(4000, "That list is too long.").default("").transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean));
export const isoDate = z.string({ error: "Choose a date." }).refine(isIsoDate, "Choose a date.");
export const time = z.string({ error: "Enter a time." }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time.").transform(fromHHMM);
/** Midnight typed as a finish means the end of the day. */
export const endTime = time.transform((minute) => minute || 1440);
export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a full email address, like name@example.com.").max(200));
export const phone = z.string().trim().regex(/^[+()\d\s.-]{5,30}$/, "Enter a phone number, digits only.");
export const optionalPhone = z.union([z.literal(""), phone], { error: "Enter a phone number, digits only." });
export const password = z.string().min(10, "Use at least 10 characters.").max(200, "Please keep this under 200 characters.");
export const imagePath = z
  .string()
  .regex(/^(\/images\/[a-z0-9-]+\.jpg|\/media\/[a-f0-9]{32}\.webp)?$/, "Please upload the photo again.")
  .default("");

export const imageNeedsAlt = "Describe what the photo shows.";

/** Turns zod issues into messages keyed by input name; nested keys join with dots. */
export function failure(error: z.ZodError): FormState {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return { error: "Not saved. Please check the marked fields.", fields };
}
export const fieldError = (name: string, message: string): FormState => ({ error: "Not saved. Please check the marked fields.", fields: { [name]: message } });
export const gone: FormState = { error: "This no longer exists. It may have been deleted by someone else." };

export function saved(ok = "Saved"): FormState {
  refresh();
  return { ok };
}

/** BookingError messages are written for people; anything else is a real fault. */
export function bookingFailure(error: unknown): FormState {
  if (error instanceof BookingError) return { error: error.message };
  throw error;
}

/** "68.50" → 6850. Null when it isn't a price in this currency. */
export function toMinor(value: string, currency: string) {
  const digits = currencyDigits(currency);
  const match = /^(\d{1,7})(?:[.,](\d+))?$/.exec(value.trim());
  if (!match || (match[2]?.length ?? 0) > digits) return null;
  return Number(match[1]) * 10 ** digits + Number((match[2] ?? "").padEnd(digits, "0") || 0);
}
export function toMajor(minor: number, currency: string) {
  const digits = currencyDigits(currency);
  return (minor / 10 ** digits).toFixed(minor % 10 ** digits ? digits : 0);
}

const slugify = (text: string) =>
  text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "page";
export const slug = z.string().trim().toLowerCase().regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Use small letters, numbers and hyphens only.").max(80).default("");

/** A typed address must be free; a blank one is made from the name, numbered if needed. */
export function chooseSlug(typed: string, name: string, taken: (slug: string) => boolean) {
  if (typed) return taken(typed) ? null : typed;
  const base = slugify(name);
  let candidate = base;
  for (let n = 2; taken(candidate); n++) candidate = `${base}-${n}`;
  return candidate;
}
export const slugTaken = fieldError("slug", "Another page already uses this address.");

/** New sort values after moving one row a place up or down, reusing the existing values where they are distinct. */
export function moved(rows: { id: number; sort: number }[], id: number, step: -1 | 1) {
  const from = rows.findIndex((r) => r.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= rows.length) return [];
  const distinct = rows.every((r, i) => i === 0 || r.sort > rows[i - 1].sort);
  const order = rows.map((r) => r.id);
  [order[from], order[to]] = [order[to], order[from]];
  return order.map((rowId, i) => ({ id: rowId, sort: distinct ? rows[i].sort : i }));
}
export const stepSchema = z.union([z.literal(-1), z.literal(1)]);
