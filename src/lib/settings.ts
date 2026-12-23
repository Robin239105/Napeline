import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { settingsSchema, type SettingsData } from "./settings-schema";

export function readSettings(): SettingsData {
  const row = db.select().from(settings).where(eq(settings.id, 1)).get();
  if (!row) throw new Error("The salon has no settings yet. Run: npm run setup");
  return row.data;
}

/** One read per request. */
export const getSettings = cache(readSettings);

export function saveSettings(data: SettingsData) {
  const parsed = settingsSchema.parse(data);
  db.insert(settings).values({ id: 1, data: parsed }).onConflictDoUpdate({ target: settings.id, set: { data: parsed } }).run();
}
