import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { BookingForm } from "@/components/admin/booking-forms";
import { PageHeader } from "@/components/admin/ui";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDuration, formatMoney } from "@/lib/format";
import { mailConfigured } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { idSchema, isoDate } from "../../../_lib/input";
import { allLinks, allServices, allStaff, isRemoved, salonNow } from "../../../_lib/queries";

export const metadata: Metadata = { title: "New booking" };

const presetSchema = z.object({
  date: isoDate.optional().catch(undefined),
  start: z.coerce.number().int().min(0).max(1439).optional().catch(undefined),
  staff: idSchema.optional().catch(undefined),
  client: idSchema.optional().catch(undefined),
});

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  await requireUser();
  const settings = getSettings();
  const preset = presetSchema.parse(await searchParams);
  const today = salonNow().date;
  const links = allLinks();
  const row = preset.client ? db.select().from(customers).where(eq(customers.id, preset.client)).get() : undefined;

  return (
    <>
      <PageHeader title="New booking" back={{ href: "/admin/diary", label: "Diary" }} />
      <BookingForm
        today={today}
        emails={mailConfigured()}
        services={allServices()
          .filter((s) => s.active)
          .map((s) => ({ id: s.id, name: s.name, category: s.category, isAddon: s.isAddon, detail: `${formatDuration(s.durationMin)}, ${s.priceFrom ? "from " : ""}${formatMoney(s.price, settings)}` }))}
        team={allStaff()
          .filter((s) => s.active)
          .map((s) => ({ id: s.id, name: s.name, serviceIds: links.filter((l) => l.staffId === s.id).map((l) => l.serviceId) }))}
        preset={{
          date: preset.date && preset.date >= today ? preset.date : today,
          start: preset.start,
          staffId: preset.staff,
          client: row && !isRemoved(row.email) ? { id: row.id, name: row.name, email: row.email, phone: row.phone } : undefined,
        }}
      />
    </>
  );
}
