import type { Metadata } from "next";
import { TimeOff } from "@/components/admin/time-off";
import { PageHeader, Section } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { salonNow, upcomingTimeOff } from "../../_lib/queries";

export const metadata: Metadata = { title: "Closures" };

export default async function ClosuresPage() {
  await requireUser("owner");
  return (
    <>
      <PageHeader title="Closures" />
      <p className="mb-5 max-w-2xl">Holidays and other days the whole salon is shut. Nobody can book in these times. Regular opening hours are in Settings.</p>
      <Section title="Coming up" className="max-w-3xl">
        <TimeOff staffId={null} rows={upcomingTimeOff(null)} locale={getSettings().locale} today={salonNow().date} />
      </Section>
    </>
  );
}
