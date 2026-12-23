import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ActionForm, Checkbox, ConfirmButton, Field, TextArea } from "@/components/admin/form";
import { PageHeader, Section, StatusBadge } from "@/components/admin/ui";
import { db } from "@/db";
import { bookings, customers } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney, formatTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { removeClientData, saveClientNotes, updateClient } from "../../../_actions/clients";
import { pageId } from "../../../_lib/input";
import { bookingRows, isRemoved } from "../../../_lib/queries";

export const metadata: Metadata = { title: "Client" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = await pageId(params);
  const client = db.select().from(customers).where(eq(customers.id, id)).get();
  if (!client) notFound();
  const settings = getSettings();
  const visits = bookingRows().where(eq(bookings.customerId, id)).orderBy(desc(bookings.date), desc(bookings.startMin)).all();
  const completed = visits.filter((v) => v.status === "completed");
  const missed = visits.filter((v) => v.status === "no_show").length;
  const removed = isRemoved(client.email);

  return (
    <>
      <PageHeader title={client.name} back={{ href: "/admin/clients", label: "Clients" }}>
        {!removed && <Link href={`/admin/bookings/new?client=${id}`} className="btn btn-red">Book {client.name.split(" ")[0]} in</Link>}
      </PageHeader>
      <dl className="mb-6 flex flex-wrap gap-x-12 gap-y-3 border-y border-line py-4 [&_dd]:text-xl [&_dd]:font-semibold [&_dd]:tabular-nums [&_dt]:text-sm [&_dt]:text-mute">
        <div><dt>Visits</dt><dd>{completed.length}</dd></div>
        <div><dt>Spent</dt><dd>{formatMoney(completed.reduce((n, v) => n + v.total, 0), settings)}</dd></div>
        <div><dt>No-shows</dt><dd>{missed}</dd></div>
        <div><dt>Client since</dt><dd>{new Intl.DateTimeFormat(settings.locale, { month: "long", year: "numeric", timeZone: settings.timeZone }).format(client.createdAt)}</dd></div>
      </dl>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem]">
        <Section title="Appointments" className="min-w-0">
          {visits.length === 0 && <p className="text-mute">No appointments yet.</p>}
          <ul className="divide-y divide-line">
            {visits.map((v) => (
              <li key={v.id}>
                <Link href={`/admin/bookings/${v.id}`} prefetch={false} className="-mx-2 flex flex-wrap items-center gap-x-5 px-2 py-2.5 hover:bg-sky-soft">
                  <span className="min-w-0 flex-1 basis-56">
                    <span className="font-medium">{v.service}</span> with {v.staff}
                    <span className="block text-sm text-mute tabular-nums">
                      {formatDate(v.date, settings.locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, {formatTime(v.startMin, settings.locale)}
                    </span>
                  </span>
                  <StatusBadge status={v.status} />
                  <span className="tabular-nums">{formatMoney(v.total, settings)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        {removed ? (
          <p className="border border-line bg-white p-5 text-mute">Personal data for this client was removed at their request. Their past appointments stay for your accounts.</p>
        ) : (
          <div className="space-y-6">
            <Section title="Private notes">
              <ActionForm action={saveClientNotes.bind(null, id)} submit="Save notes">
                <TextArea label="Only the team sees these" name="notes" rows={5} defaultValue={client.notes} hint="Colour formulas, allergies, how they like their coffee." />
              </ActionForm>
            </Section>
            <Section title="Contact details">
              <ActionForm action={updateClient.bind(null, id)} className="space-y-4">
                <Field label="Name" name="name" defaultValue={client.name} />
                <Field label="Email" name="email" type="email" defaultValue={client.email} />
                <Field label="Phone" name="phone" type="tel" defaultValue={client.phone} />
                <Checkbox name="marketing" defaultChecked={client.marketing} label="Happy to hear about news and offers" />
              </ActionForm>
            </Section>
            {user.role === "owner" && (
              <Section title="Delete personal data">
                <p className="mb-4">If a client asks you to forget them, this removes everything that identifies them.</p>
                <ConfirmButton action={removeClientData.bind(null, id)} label="Delete personal data" title={`Forget ${client.name}?`} confirm="Delete personal data">
                  <p>This removes their name, email, phone number, notes on their bookings, private notes and contact messages. Reviews they left stay, shown as &ldquo;A client&rdquo;.</p>
                  <p>Their past appointments stay without a name for your accounts. This can&apos;t be undone.</p>
                </ConfirmButton>
              </Section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
