import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { and, count, desc, eq, gte, lte, or } from "drizzle-orm";
import { Plus } from "lucide-react";
import { z } from "zod";
import { DateField, Field, Select } from "@/components/admin/form";
import { Empty, PageHeader, Pager, STATUS_LABEL, StatusBadge } from "@/components/admin/ui";
import { db } from "@/db";
import { BOOKING_STATUSES, bookings, customers } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney, formatTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { idSchema, isoDate } from "../../_lib/input";
import { allStaff, bookingRows, clientMatches, mailFailed, refMatches, toCloseOut } from "../../_lib/queries";

export const metadata: Metadata = { title: "Bookings" };

const PAGE_SIZE = 30;
const ATTENTION = { open: "Past visits to mark as completed or no-show", refund: "Refunds due", email: "Bookings with an email that didn't send" };

// Anything unreadable in the address bar is ignored rather than failing the page.
const filters = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(BOOKING_STATUSES).optional().catch(undefined),
  staff: idSchema.optional().catch(undefined),
  from: isoDate.optional().catch(undefined),
  to: isoDate.optional().catch(undefined),
  attention: z.enum(["open", "refund", "email"]).optional().catch(undefined),
  page: idSchema.catch(1),
});

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  await requireUser();
  const settings = getSettings();
  const f = filters.parse(await searchParams);
  const where = and(
    f.q ? or(refMatches(f.q), clientMatches(f.q)) : undefined,
    f.status ? eq(bookings.status, f.status) : undefined,
    f.staff ? eq(bookings.staffId, f.staff) : undefined,
    f.from ? gte(bookings.date, f.from) : undefined,
    f.to ? lte(bookings.date, f.to) : undefined,
    f.attention && { open: toCloseOut(), refund: eq(bookings.depositStatus, "refund_due"), email: mailFailed }[f.attention],
  );
  const total = db.select({ n: count() }).from(bookings).innerJoin(customers, eq(customers.id, bookings.customerId)).where(where).get()!.n;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  const rows = bookingRows().where(where).orderBy(desc(bookings.date), desc(bookings.startMin), desc(bookings.id)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE).all();

  const pageHref = (to: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...f, page: to })) if (value) params.set(key, String(value));
    return `/admin/bookings?${params}`;
  };
  const filtered = Boolean(where);

  return (
    <>
      <PageHeader title="Bookings">
        <Link href="/admin/bookings/new" className="btn btn-red"><Plus aria-hidden size={18} /> New booking</Link>
      </PageHeader>
      <Form key={JSON.stringify(f)} action="/admin/bookings" className="mb-6 grid grid-cols-2 items-end gap-3 border border-line bg-white p-4 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
        <Field label="Search" name="q" type="search" defaultValue={f.q} placeholder="Reference, name, email or phone" className="col-span-2 lg:col-span-1" />
        <Select label="Status" name="status" defaultValue={f.status} options={[{ value: "", label: "Any" }, ...BOOKING_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))]} />
        <Select label="With" name="staff" defaultValue={f.staff ? String(f.staff) : ""} options={[{ value: "", label: "Anyone" }, ...allStaff().map((s) => ({ value: String(s.id), label: s.name }))]} />
        <DateField label="From" name="from" defaultValue={f.from} placeholder="Any date" optional />
        <DateField label="To" name="to" defaultValue={f.to} placeholder="Any date" optional />
        {f.attention && <input type="hidden" name="attention" value={f.attention} />}
        <button className="btn btn-line col-span-2 lg:col-span-1">Search</button>
      </Form>
      <p className="mb-3">
        {f.attention && <strong className="font-semibold">{ATTENTION[f.attention]}. </strong>}
        <span className="tabular-nums">{total}</span> {total === 1 ? "booking" : "bookings"}
        {filtered && <> found. <Link href="/admin/bookings" className="link">Show all</Link></>}
      </p>
      {rows.length === 0 ? (
        <Empty>No bookings match. Try fewer filters.</Empty>
      ) : (
        <BookingList rows={rows} settings={settings} />
      )}
      <Pager page={page} pages={pages} href={pageHref} />
    </>
  );
}

function BookingList({ rows, settings }: { rows: ReturnType<ReturnType<typeof bookingRows>["all"]>; settings: ReturnType<typeof getSettings> }) {
  return (
    <div className="border border-line bg-white">
      <table className="w-full max-md:block">
        <thead className="max-md:sr-only">
          <tr className="border-b border-line text-left text-sm text-mute [&>th]:px-4 [&>th]:py-2.5 [&>th]:font-medium">
            <th scope="col">When</th><th scope="col">Client</th><th scope="col">Service</th><th scope="col">With</th><th scope="col">Status</th><th scope="col" className="text-right">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line max-md:block">
          {rows.map((b) => (
            <tr key={b.id} className="relative hover:bg-sky-soft max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-4 max-md:px-4 max-md:py-3 md:[&>td]:px-4 md:[&>td]:py-3">
              <td className="tabular-nums md:whitespace-nowrap">
                {formatDate(b.date, settings.locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, {formatTime(b.startMin, settings.locale)}
              </td>
              <td className="max-md:col-start-1 max-md:row-start-1">
                {/* The link covers its row, giving a large target without repeating it in each cell. */}
                <Link href={`/admin/bookings/${b.id}`} prefetch={false} className="font-semibold after:absolute after:inset-0">{b.client}</Link>
                <span className="block text-sm text-mute tabular-nums">{b.ref}</span>
              </td>
              <td className="max-md:col-span-2 max-md:text-sm">{b.service}</td>
              <td className="max-md:text-sm">{b.staff}</td>
              <td className="max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end">
                <StatusBadge status={b.status} />
                {b.depositStatus === "refund_due" && <span className="block text-sm font-medium text-red">Refund due</span>}
              </td>
              <td className="text-right tabular-nums max-md:col-start-2 max-md:row-start-2">{formatMoney(b.total, settings)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
