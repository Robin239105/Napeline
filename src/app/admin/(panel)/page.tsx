import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Empty, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { dashboard } from "../_lib/queries";

export const metadata: Metadata = { title: "Today" };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function TodayPage() {
  const user = await requireUser();
  const settings = getSettings();
  const d = dashboard();
  const time = (minute: number) => formatTime(minute, settings.locale);

  const next = d.today.find((b) => b.status === "confirmed" && b.startMin >= d.now.minute);
  const inChair = d.today.filter((b) => b.status === "confirmed" && b.startMin < d.now.minute && b.endMin > d.now.minute);
  const people = Map.groupBy(d.today, (b) => b.staff);

  const jobs = [
    { n: d.open, text: plural(d.open, "past visit to mark as completed or no-show", "past visits to mark as completed or no-show"), href: "/admin/bookings?attention=open" },
    { n: d.unread, text: plural(d.unread, "unread message", "unread messages"), href: "/admin/messages" },
    ...(user.role === "owner" ? [{ n: d.waiting, text: plural(d.waiting, "review waiting for approval", "reviews waiting for approval"), href: "/admin/reviews" }] : []),
    { n: d.refunds, text: plural(d.refunds, "refund due", "refunds due"), href: "/admin/bookings?attention=refund" },
    { n: d.failed, text: plural(d.failed, "booking with an email that didn't send", "bookings with an email that didn't send"), href: "/admin/bookings?attention=email" },
  ].filter((job) => job.n > 0);

  const change = d.thisWeek - d.lastWeek;
  return (
    <>
      <PageHeader title={formatDate(d.now.date, settings.locale)}>
        <Link href="/admin/bookings/new" className="btn btn-red">
          <Plus aria-hidden size={18} /> New booking
        </Link>
      </PageHeader>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_24rem]">
        <section aria-labelledby="appointments" className="min-w-0">
          <h2 id="appointments" className="mb-3 text-lg font-semibold">{plural(d.today.length, "appointment today", "appointments today")}</h2>
          {next ? (
            <Link href={`/admin/bookings/${next.id}`} className="mb-4 flex flex-wrap items-baseline gap-x-5 gap-y-1 bg-sky p-5 hover:bg-[#b5cee0]">
              <span className="font-medium">Next up</span>
              <span className="display text-3xl tabular-nums">{time(next.startMin)}</span>
              <span className="min-w-0">
                <span className="font-semibold">{next.client}</span>, {next.service} with {next.staff}
              </span>
            </Link>
          ) : (
            d.today.length > 0 && <p className="mb-4 bg-sky-soft p-5">{inChair.length ? "The last appointments of the day are under way." : "That's everyone for today."}</p>
          )}
          {d.today.length === 0 && <Empty>Nobody is booked in today. <Link href="/admin/diary" className="link text-ink">Open the diary</Link></Empty>}
          <div className="border border-line bg-white empty:hidden">
            {[...people].map(([name, rows]) => (
              <section key={name} className="border-b border-line p-4 last:border-0 sm:px-5 md:grid md:grid-cols-[9rem_1fr] md:gap-4">
                <h3 className="py-2 font-semibold">{name}</h3>
                <ul className="divide-y divide-line">
                  {rows.map((b) => (
                    <li key={b.id}>
                      <Link href={`/admin/bookings/${b.id}`} className="-mx-2 flex min-h-11 flex-wrap items-center gap-x-4 px-2 py-2 hover:bg-sky-soft">
                        <span className="w-18 tabular-nums">{time(b.startMin)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="font-medium">{b.client}</span>
                          <span className="block text-sm text-mute">{b.service}, {formatDuration(b.endMin - b.startMin)}</span>
                        </span>
                        <StatusBadge status={b.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section aria-labelledby="jobs" className="border border-line bg-white p-5">
            <h2 id="jobs" className="mb-2 text-lg font-semibold">To do</h2>
            {jobs.length === 0 && <p className="text-mute">Nothing needs your attention.</p>}
            <ul className="divide-y divide-line">
              {jobs.map((job) => (
                <li key={job.href}>
                  <Link href={job.href} className="flex min-h-11 items-center justify-between gap-3 py-2 hover:underline">
                    {job.text} <ArrowRight aria-hidden size={16} className="shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="week" className="border border-line bg-white p-5">
            <h2 id="week" className="text-lg font-semibold">Booked this week</h2>
            <p className="display mt-1 text-4xl tabular-nums">{formatMoney(d.thisWeek, settings)}</p>
            <p className="mt-1 text-mute">
              {change === 0 ? "The same as last week" : `${formatMoney(Math.abs(change), settings)} ${change > 0 ? "more" : "less"} than last week`} ({formatMoney(d.lastWeek, settings)}). Monday to Sunday, without cancellations and no-shows.
            </p>
          </section>

          <DayChart days={d.days} today={d.now.date} locale={settings.locale} />
        </div>
      </div>
    </>
  );
}

/** Each bar is a link to that day, with its count printed above, so nothing depends on hovering. */
function DayChart({ days, today, locale }: { days: { date: string; n: number }[]; today: string; locale: string }) {
  const most = Math.max(1, ...days.map((d) => d.n));
  return (
    <section aria-labelledby="per-day" className="border border-line bg-white p-5">
      <h2 id="per-day" className="text-lg font-semibold">Appointments per day</h2>
      <p className="mb-4 text-sm text-mute">
        <span className="sm:hidden">This week</span>
        <span className="hidden sm:inline">Last week and this week</span>
      </p>
      <ol className="flex">
        {days.map(({ date, n }, i) => (
          <li key={date} className={`flex-1 ${i < 7 ? "hidden sm:block" : ""} ${i === 7 ? "sm:ml-2 sm:border-l sm:border-line sm:pl-2" : ""}`}>
            <Link
              href={`/admin/diary?date=${date}`}
              prefetch={false}
              aria-label={`${formatDate(date, locale)}${date === today ? ", today" : ""}: ${plural(n, "appointment", "appointments")}`}
              className={`block pt-1 text-center text-xs tabular-nums hover:bg-sky-soft ${date === today ? "bg-sky-soft font-bold" : ""}`}
            >
              <span aria-hidden className="flex h-28 flex-col justify-end border-b border-[#8b9aa6] px-px">
                <span>{n}</span>
                <span className="rounded-t-sm bg-oxblood" style={{ height: `${(n / most) * 80}%` }} />
              </span>
              <span aria-hidden className="block py-1 leading-tight">
                {formatDate(date, locale, { weekday: "narrow" })}
                <span className="block">{Number(date.slice(8))}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
