import Link from "next/link";
import { addTimeOff, deleteTimeOff } from "@/app/admin/_actions/team";
import type { upcomingTimeOff } from "@/app/admin/_lib/queries";
import { formatDate, formatTime } from "@/lib/format";
import { ActionForm, ConfirmButton, DateField, Field, TimeField } from "./form";

/** Shared by a person's time off and whole-salon closures (staffId null). */
export function TimeOff({ staffId, rows, locale, today }: { staffId: number | null; rows: ReturnType<typeof upcomingTimeOff>; locale: string; today: string }) {
  const day = (date: string) => formatDate(date, locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return (
    <>
      {rows.length === 0 && <p className="text-mute">Nothing coming up.</p>}
      <ul className="divide-y divide-line">
        {rows.map((row) => {
          const dates = row.startDate === row.endDate ? day(row.startDate) : `${day(row.startDate)} to ${day(row.endDate)}`;
          const params = new URLSearchParams({ status: "confirmed", from: row.startDate, to: row.endDate, ...(staffId ? { staff: String(staffId) } : {}) });
          return (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
              <div>
                <p className="font-medium">{dates}</p>
                <p className="text-sm text-mute">
                  {row.startMin === null || row.endMin === null ? "All day" : `${formatTime(row.startMin, locale)} to ${formatTime(row.endMin, locale)}${row.startDate === row.endDate ? "" : " each day"}`}
                  {row.reason && `, ${row.reason}`}
                </p>
                {row.clashes > 0 && (
                  <Link href={`/admin/bookings?${params}`} className="link inline-flex min-h-11 items-center text-sm font-medium text-red">
                    {row.clashes} {row.clashes === 1 ? "appointment" : "appointments"} still booked in this time
                  </Link>
                )}
              </div>
              <ConfirmButton action={deleteTimeOff.bind(null, row.id)} label="Remove" title={`Remove ${dates}?`} confirm="Remove">
                <p>These times open up for booking again.</p>
              </ConfirmButton>
            </li>
          );
        })}
      </ul>
      <ActionForm action={addTimeOff.bind(null, staffId)} submit={staffId ? "Add time off" : "Add closure"} clearOnSuccess className="mt-5 border-t border-line pt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField label="First day" name="startDate" min={today} />
          <DateField label="Last day" name="endDate" min={today} placeholder="Same day" optional hint="Leave empty for one day." />
          <TimeField label="From" name="startTime" optional hint="Leave both times empty for whole days." />
          <TimeField label="Until" name="endTime" optional />
          <Field label="Reason" name="reason" hint={staffId ? "Shown in the diary, not to clients." : "Shown in the diary, like Bank holiday."} className="sm:col-span-2" />
        </div>
      </ActionForm>
    </>
  );
}
