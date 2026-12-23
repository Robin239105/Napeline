import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { and, asc, count, eq, inArray, max, sql } from "drizzle-orm";
import { z } from "zod";
import { Field } from "@/components/admin/form";
import { Empty, PageHeader, Pager } from "@/components/admin/ui";
import { db } from "@/db";
import { bookings, customers } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { idSchema } from "../../_lib/input";
import { clientMatches, notRemoved } from "../../_lib/queries";

export const metadata: Metadata = { title: "Clients" };

const PAGE_SIZE = 40;
const filters = z.object({ q: z.string().trim().max(100).catch(""), page: idSchema.catch(1) });

export default async function ClientsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  await requireUser();
  const { locale } = getSettings();
  const { q, page: asked } = filters.parse(await searchParams);
  const where = and(notRemoved, q ? clientMatches(q) : undefined);
  const total = db.select({ n: count() }).from(customers).where(where).get()!.n;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(asked, pages);
  const rows = db
    .select({ id: customers.id, name: customers.name, email: customers.email, phone: customers.phone, visits: count(bookings.id), last: max(bookings.date) })
    .from(customers)
    .leftJoin(bookings, and(eq(bookings.customerId, customers.id), inArray(bookings.status, ["completed"])))
    .where(where)
    .groupBy(customers.id)
    .orderBy(asc(sql`lower(${customers.name})`), asc(customers.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE)
    .all();

  return (
    <>
      <PageHeader title="Clients" />
      <Form key={q} action="/admin/clients" className="mb-6 flex max-w-xl items-end gap-3">
        <Field label="Find a client" name="q" type="search" defaultValue={q} placeholder="Name, email or phone" className="min-w-0 flex-1" />
        <button className="btn btn-line">Search</button>
      </Form>
      <p className="mb-3"><span className="tabular-nums">{total}</span> {total === 1 ? "client" : "clients"}{q && <> found. <Link href="/admin/clients" className="link">Show all</Link></>}</p>
      {rows.length === 0 ? (
        <Empty>{q ? "Nobody matches that search." : "Clients appear here after their first booking."}</Empty>
      ) : (
        <ul className="divide-y divide-line border border-line bg-white">
          {rows.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clients/${c.id}`} prefetch={false} className="grid gap-x-6 px-4 py-3 hover:bg-sky-soft sm:px-5 md:grid-cols-[1.2fr_1.6fr_1fr_1.2fr]">
                <span className="font-semibold">{c.name}</span>
                <span className="wrap-anywhere">{c.email}</span>
                <span className="tabular-nums">{c.phone}</span>
                <span className="text-sm text-mute md:text-right">
                  {c.visits === 0 ? "No visits yet" : `${c.visits} ${c.visits === 1 ? "visit" : "visits"}, last ${formatDate(c.last!, locale, { day: "numeric", month: "short", year: "numeric" })}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pages={pages} href={(to) => `/admin/clients?${new URLSearchParams({ q, page: String(to) })}`} />
    </>
  );
}
