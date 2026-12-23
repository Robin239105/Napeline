import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, Plus } from "lucide-react";
import { OrderButtons } from "@/components/admin/order-buttons";
import { Empty, PageHeader, Thumb } from "@/components/admin/ui";
import { db } from "@/db";
import { staffHours } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { movePerson } from "../../_actions/team";
import { allStaff } from "../../_lib/queries";

export const metadata: Metadata = { title: "Team" };

const DAYS = [["Mon", 1], ["Tue", 2], ["Wed", 3], ["Thu", 4], ["Fri", 5], ["Sat", 6], ["Sun", 0]] as const;

export default async function TeamPage() {
  await requireUser("owner");
  const team = allStaff();
  const hours = db.select().from(staffHours).all();
  return (
    <>
      <PageHeader title="Team">
        <Link href="/admin/team/new" className="btn btn-red"><Plus aria-hidden size={18} /> New team member</Link>
      </PageHeader>
      {team.length === 0 && <Empty>Add your first team member to start taking bookings.</Empty>}
      <ul className="divide-y divide-line border border-line bg-white empty:hidden">
        {team.map((s, i) => {
          const days = DAYS.filter(([, day]) => hours.some((h) => h.staffId === s.id && h.weekday === day)).map(([name]) => name);
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
              <Thumb src={s.photo} className="size-14" />
              <div className="min-w-0 flex-1 basis-40">
                <Link href={`/admin/team/${s.id}`} className="inline-flex min-h-11 items-center font-semibold hover:underline">{s.name}</Link>
                {!s.active && <span className="ml-3 inline-flex items-center gap-1 text-sm text-mute"><EyeOff aria-hidden size={14} /> Not working here</span>}
                <p className="text-sm text-mute">{s.role}</p>
              </div>
              <p className={`text-sm ${days.length ? "" : "font-medium text-red"}`}>{days.length ? days.join(", ") : "No hours yet"}</p>
              <OrderButtons id={s.id} name={s.name} first={i === 0} last={i === team.length - 1} move={movePerson} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
