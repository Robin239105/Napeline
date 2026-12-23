import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { EyeOff, Plus } from "lucide-react";
import { OrderButtons } from "@/components/admin/order-buttons";
import { Empty, PageHeader, Thumb } from "@/components/admin/ui";
import { db } from "@/db";
import { looks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { moveLook } from "../../_actions/content";
import { allStaff } from "../../_lib/queries";

export const metadata: Metadata = { title: "Lookbook" };

export default async function LookbookPage() {
  await requireUser("owner");
  const rows = db.select().from(looks).orderBy(asc(looks.sort), asc(looks.id)).all();
  const names = new Map(allStaff().map((s) => [s.id, s.name]));
  return (
    <>
      <PageHeader title="Lookbook">
        <Link href="/admin/lookbook/new" className="btn btn-red"><Plus aria-hidden size={18} /> New look</Link>
      </PageHeader>
      {rows.length === 0 && <Empty>No looks yet. Add a photo of your best work.</Empty>}
      <ul className="divide-y divide-line border border-line bg-white empty:hidden">
        {rows.map((look, i) => (
          <li key={look.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
            <Thumb src={look.image} className="h-20 w-16" />
            <div className="min-w-0 flex-1 basis-40">
              <Link href={`/admin/lookbook/${look.id}`} className="inline-flex min-h-11 items-center font-semibold hover:underline">{look.title}</Link>
              {!look.active && <span className="ml-3 inline-flex items-center gap-1 text-sm text-mute"><EyeOff aria-hidden size={14} /> Hidden</span>}
              <p className="text-sm text-mute"><span className="capitalize">{look.category}</span>{look.staffId && `, by ${names.get(look.staffId)}`}</p>
            </div>
            <OrderButtons id={look.id} name={look.title} first={i === 0} last={i === rows.length - 1} move={moveLook} />
          </li>
        ))}
      </ul>
    </>
  );
}
