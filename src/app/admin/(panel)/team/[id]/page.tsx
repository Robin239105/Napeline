import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, count, eq } from "drizzle-orm";
import { ConfirmButton } from "@/components/admin/form";
import { HoursForm } from "@/components/admin/hours-form";
import { PersonForm } from "@/components/admin/person-form";
import { TimeOff } from "@/components/admin/time-off";
import { PageHeader, SavedNotice, Section, smallButton } from "@/components/admin/ui";
import { db } from "@/db";
import { bookings, staff, staffHours } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { toHHMM } from "@/lib/time";
import { deletePerson } from "../../../_actions/team";
import { pageId } from "../../../_lib/input";
import { allLinks, allServices, salonNow, upcomingFor, upcomingTimeOff } from "../../../_lib/queries";

export const metadata: Metadata = { title: "Team member" };

export default async function PersonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireUser("owner");
  const id = await pageId(params);
  const person = db.select().from(staff).where(eq(staff.id, id)).get();
  if (!person) notFound();
  const { locale, openingHours } = getSettings();
  const today = salonNow().date;
  const hours = db.select().from(staffHours).where(eq(staffHours.staffId, id)).orderBy(asc(staffHours.weekday), asc(staffHours.startMin)).all();
  const used = db.select({ n: count() }).from(bookings).where(eq(bookings.staffId, id)).get()!.n;
  const upcoming = upcomingFor(id);

  return (
    <>
      <PageHeader title={person.name} back={{ href: "/admin/team", label: "Team" }}>
        {person.active && <Link href={`/team/${person.slug}`} className={smallButton}>See them on the website</Link>}
      </PageHeader>
      <SavedNotice show={(await searchParams).saved === "1"}>Added. Now set their hours below so people can book them.</SavedNotice>
      {!person.active && upcoming > 0 && (
        <p className="mb-6 border-2 border-red bg-white p-4">
          {person.name} isn&apos;t working here but still has {upcoming} upcoming {upcoming === 1 ? "appointment" : "appointments"}.{" "}
          <Link href={`/admin/bookings?status=confirmed&staff=${id}&from=${today}`} className="link">Move or cancel {upcoming === 1 ? "it" : "them"}</Link>
        </p>
      )}
      <div className="mb-6 grid items-start gap-6 xl:grid-cols-2">
        <Section title="Weekly hours">
          <p className="mb-4 text-sm text-mute">Leave a gap between two shifts for a break. Bookings already made don&apos;t move when hours change.</p>
          <HoursForm
            staffId={id}
            initial={hours.map((h) => ({ weekday: h.weekday, start: toHHMM(h.startMin), end: toHHMM(h.endMin % 1440) }))}
            opening={openingHours.map((o) => (o ? `Salon ${formatTime(o.open, locale)} to ${formatTime(o.close, locale)}` : "Salon closed"))}
          />
        </Section>
        <Section title="Time off">
          <TimeOff staffId={id} rows={upcomingTimeOff(id)} locale={locale} today={today} />
        </Section>
      </div>
      <PersonForm person={person} services={allServices().filter((s) => !s.isAddon)} serviceIds={allLinks().filter((l) => l.staffId === id).map((l) => l.serviceId)} />
      <div className="mt-10 border-t border-line pt-5">
        {used ? (
          <p className="text-mute">{person.name} has {used} {used === 1 ? "booking" : "bookings"} on record, so they can&apos;t be deleted. Untick &ldquo;Working here&rdquo; instead.</p>
        ) : (
          <ConfirmButton action={deletePerson.bind(null, id)} label="Delete" title={`Delete ${person.name}?`} confirm="Delete">
            <p>This removes their profile, hours and time off. It can&apos;t be undone.</p>
          </ConfirmButton>
        )}
      </div>
    </>
  );
}
