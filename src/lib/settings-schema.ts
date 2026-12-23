import { z } from "zod";

const optionalUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const settingsSchema = z.object({
  salonName: z.string().trim().min(1).max(60),
  announcement: z.string().trim().max(160),
  email: z.email(),
  phone: z.string().trim().min(5).max(30),
  street: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(80),
  postcode: z.string().trim().max(20),
  /** ISO 3166-1 alpha-2 */
  country: z.string().trim().length(2).toUpperCase(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timeZone: z.string().refine(isTimeZone, "Unknown time zone"),
  currency: z.string().trim().length(3).toUpperCase(),
  locale: z.string().trim().min(2).max(12),
  /** Index 0 = Sunday. null = closed. */
  openingHours: z
    .array(
      z
        .object({ open: z.number().int().min(0).max(1440), close: z.number().int().min(0).max(1440) })
        .refine((h) => h.close > h.open, "Closing time must be after opening time")
        .nullable(),
    )
    .length(7),
  depositPercent: z.number().int().min(0).max(100),
  cancelWindowHours: z.number().int().min(0).max(336),
  leadMinutes: z.number().int().min(0).max(10080),
  maxAdvanceDays: z.number().int().min(1).max(365),
  reminderHours: z.array(z.number().int().min(1).max(336)).max(4),
  instagram: optionalUrl,
  tiktok: optionalUrl,
  facebook: optionalUrl,
  pinterest: optionalUrl,
  youtube: optionalUrl,
});

export type SettingsData = z.infer<typeof settingsSchema>;
