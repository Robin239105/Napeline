import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { DateJump, FreeTime, NowLine } from "@/components/admin/diary-parts";
import { PageHeader, STATUS_ICON, STATUS_LABEL, smallButton } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { addDays } from "@/lib/time";
import { layOutDay } from "../../_lib/day";
import { isoDate } from "../../_lib/input";
import { diaryDay, salonNow, type BookingRow } from "../../_lib/queries";

export const metadata: Metadata = { title: "Diary" };

const PX_PER_MINUTE = 1.6;
const BLOCK: Record<BookingRow["status"], string> = {
  confirmed: "bg-sky hover:bg-[#b5cee0]",
  pending: "border border-dashed border-ink bg-white hover:bg-sky-soft",
  completed: "border border-[#8b9aa6] bg-white hover:bg-sky-soft",
  no_show: "border border-dashed border-mute bg-white text-mute line-through hover:bg-sky-soft",
  cancelled: "hidden",
};

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ date?: string | string[] }> }) {
  await requireUser();
  const { timeZone, locale, openingHours } = getSettings();
  const now = salonNow();
  const asked = isoDate.safeParse((await searchParams).date);
  const date = asked.success ? asked.data : now.date;
  const { from, to, columns, closed } = layOutDay(date, diaryDay(date), openingHours, now);

  const time = (minute: number) => formatTime(minute, locale);
  const at = (minute: number) => `${((minute - from) / (to - from)) * 100}%`;
  const tall = (span: { start: number; end: number }) => `${((span.end - span.start) / (to - from)) * 100}%`;
  const book = (staffId: number) => `/admin/bookings/new?date=${date}&staff=${staffId}`;
  const hours = Array.from({ length: (to - from) / 60 }, (_, i) => from + i * 60);

  return (
    <>
      <PageHeader title={date === now.date ? "Today's diary" : "Diary"}>
        <Link href={`/admin/bookings/new?date=${date < now.date ? now.date : date}`} className="btn btn-red">
          <Plus aria-hidden size={18} /> New booking
        </Link>
      </PageHeader>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href={`/admin/diary?date=${addDays(date, -1)}`} aria-label="Previous day" className={smallButton}>
          <ChevronLeft aria-hidden size={18} />
        </Link>
        <Link href="/admin/diary" className={smallButton} aria-current={date === now.date ? "date" : undefined}>Today</Link>
        <Link href={`/admin/diary?date=${addDays(date, 1)}`} aria-label="Next day" className={smallButton}>
          <ChevronRight aria-hidden size={18} />
        </Link>
        <DateJump date={date} />
        <h2 className="w-full text-lg font-semibold sm:ml-2 sm:w-auto">{formatDate(date, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2>
        {closed && <p className="font-medium">The salon is closed on this day.</p>}
      </div>

      {/* Phones: one list per person */}
      <div className="space-y-5 md:hidden">
        {columns.map((person) => {
          const entries = [
            ...person.appointments.map((a) => ({ start: a.startMin, node: <AppointmentLink key={`a${a.id}`} a={a} time={time} /> })),
            ...person.free.map((f) => ({
              start: f.start,
              node: (
                <Link key={`f${f.start}`} href={`${book(person.id)}&start=${f.start}`} className="flex min-h-11 items-center justify-between px-4 py-2 text-mute">
                  <span className="tabular-nums">Free {time(f.start)} to {time(f.end)}</span>
                  <span className="link text-ink">Book</span>
                </Link>
              ),
            })),
            ...person.unavailable.map((u) => ({
              start: u.start,
              node: <p key={`u${u.start}-${u.end}-${u.label}`} className="bg-line/50 px-4 py-2 text-sm tabular-nums">{time(u.start)} to {time(u.end)}, {u.label}</p>,
            })),
          ].sort((a, b) => a.start - b.start);
          return (
            <section key={person.id} aria-labelledby={`person-${person.id}`} className="border border-line bg-white">
              <h3 id={`person-${person.id}`} className="border-b border-line px-4 py-3 font-semibold">{person.name}</h3>
              <div className="divide-y divide-line">{entries.map((e) => e.node)}</div>
            </section>
          );
        })}
      </div>

      {/* Larger screens: a column per person against the clock */}
      <div className="hidden overflow-x-auto border border-line bg-white md:block" tabIndex={0} role="region" aria-label="Day view">
        <div className="min-w-max">
          <div className="flex border-b border-line">
            <div className="w-16 shrink-0" />
            {columns.map((person) => (
              <h3 key={person.id} className="min-w-32 flex-1 border-l border-line px-2 py-2.5 leading-tight font-semibold">
                {person.name}
                <span className="block text-sm font-normal text-mute">{person.appointments.length === 1 ? "1 appointment" : `${person.appointments.length} appointments`}</span>
              </h3>
            ))}
          </div>
          <div className="relative flex" style={{ height: (to - from) * PX_PER_MINUTE }}>
            <div aria-hidden className="relative w-16 shrink-0">
              {hours.map((h) => (
                <span key={h} className="absolute right-2 text-sm text-mute tabular-nums" style={{ top: at(h) }}>{time(h)}</span>
              ))}
            </div>
            {columns.map((person) => (
              <div key={person.id} className="relative min-w-32 flex-1 border-l border-line">
                {person.unavailable.map((u) => (
                  <div key={`${u.start}-${u.end}-${u.label}`} className="absolute inset-x-0 overflow-hidden bg-[#e3e8ec] px-2 py-1 text-sm text-mute" style={{ top: at(u.start), height: tall(u) }}>{u.label}</div>
                ))}
                {hours.map((h) => <div key={h} aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ top: at(h) }} />)}
                {person.free.map((f) => (
                  <FreeTime key={f.start} {...f} top={at(f.start)} height={tall(f)} href={book(person.id)} label={`Book ${person.name}, free ${time(f.start)} to ${time(f.end)}`} />
                ))}
                {person.appointments.map((a) => {
                  const Icon = STATUS_ICON[a.status];
                  return (
                    <Link
                      key={a.id}
                      href={`/admin/bookings/${a.id}`}
                      prefetch={false}
                      className={`absolute inset-x-1 overflow-hidden rounded-sm px-2 py-1 text-sm leading-snug focus-visible:z-10 ${BLOCK[a.status]}`}
                      style={{ top: at(a.startMin), height: `calc(${tall({ start: a.startMin, end: a.endMin })} - 2px)` }}
                    >
                      <span className="flex items-center justify-between gap-1 tabular-nums">
                        {time(a.startMin)}
                        <Icon aria-hidden size={14} className="shrink-0" />
                        <span className="sr-only">{STATUS_LABEL[a.status]}</span>
                      </span>
                      <span className="block truncate font-semibold">{a.client}</span>
                      <span className="block truncate">{a.service}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
            {date === now.date && <NowLine timeZone={timeZone} date={now.date} minute={now.minute} from={from} to={to} />}
          </div>
        </div>
      </div>
      <p className="mt-3 hidden text-sm text-mute md:block">Click any white space to book that time. Grey is breaks, days off and closures.</p>
    </>
  );
}

function AppointmentLink({ a, time }: { a: BookingRow; time: (minute: number) => string }) {
  const Icon = STATUS_ICON[a.status];
  return (
    <Link href={`/admin/bookings/${a.id}`} className="flex gap-4 bg-sky-soft px-4 py-3">
      <span className="w-18 shrink-0 font-semibold tabular-nums">{time(a.startMin)}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{a.client}</span>
        <span className="block text-sm">{a.service}</span>
      </span>
      <Icon aria-hidden size={18} className="mt-1 shrink-0" />
      <span className="sr-only">{STATUS_LABEL[a.status]}</span>
    </Link>
  );
}
