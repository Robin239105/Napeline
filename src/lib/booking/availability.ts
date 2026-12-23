import { salon } from "@/content/salon";
import { team } from "@/content/team";
import { addDays, nowIn, weekdayOf } from "@/lib/time";
import { freeStarts, intersect, type Span } from "./slots";

/** Clean-down after every appointment, in minutes. */
const BUFFER = 10;

export type Slot = { start: number; staffIds: number[] };
export type Now = { date: string; minute: number };

export const salonNow = (): Now => nowIn(salon.timeZone);

/** Opening hours on a date, or null when the salon is shut that day, holidays included. */
export const hoursOn = (date: string) => (salon.holidays.includes(date.slice(5)) ? null : salon.openingHours[weekdayOf(date)]);

/** The sample diary: made-up appointments that stay the same for a given person and day. */
function appointments(staffId: number, date: string, shifts: Span[]): Span[] {
  let seed = (Date.parse(date) / 86_400_000) * 31 + staffId * 7919;
  const random = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9;
    return ((seed ^ (seed >>> 13)) >>> 0) / 2 ** 32;
  };
  return shifts.flatMap(({ start, end }) => {
    const taken: Span[] = [];
    for (let t = start; t < end; ) {
      const length = 45 + 15 * Math.floor(random() * 4);
      if (random() < 0.3) taken.push({ start: t, end: Math.min(t + length, end) });
      t += length;
    }
    return taken;
  });
}

/** Every free start per date, with the people who could take it. */
export function getAvailability({ staffIds, from, days, duration, now }: { staffIds: number[]; from: string; days: number; duration: number; now: Now }) {
  const lastDate = addDays(now.date, salon.maxAdvanceDays);
  const people = team.filter((p) => staffIds.includes(p.id));
  const result: Record<string, Slot[]> = {};
  for (let date = from; date < addDays(from, days); date = addDays(date, 1)) {
    const open = hoursOn(date);
    const byStart = new Map<number, number[]>();
    if (open && date >= now.date && date <= lastDate) {
      // Notice can spill past midnight, so measure it from today's midnight.
      const daysAhead = Math.round((Date.parse(date) - Date.parse(now.date)) / 86_400_000);
      const notBefore = Math.max(0, now.minute + salon.leadMinutes - daysAhead * 1440);
      for (const person of people) {
        if (!person.days.includes(weekdayOf(date))) continue;
        const shifts = intersect(person.shifts, [{ start: open.open, end: open.close }]);
        const busy = appointments(person.id, date, shifts);
        for (const start of freeStarts({ shifts, busy, duration, buffer: BUFFER, notBefore })) byStart.set(start, [...(byStart.get(start) ?? []), person.id]);
      }
    }
    result[date] = [...byStart].sort((a, b) => a[0] - b[0]).map(([start, ids]) => ({ start, staffIds: ids }));
  }
  return result;
}
