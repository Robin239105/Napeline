import { intersect, type Span } from "@/lib/booking/slots";
import type { SettingsData } from "@/lib/settings-schema";
import { weekdayOf } from "@/lib/time";
import type { diaryDay } from "./queries";

/** What is left of `spans` once `cuts` are taken out. */
export function subtract(spans: Span[], cuts: Span[]): Span[] {
  return [...cuts]
    .sort((a, b) => a.start - b.start)
    .reduce(
      (left, cut) =>
        left.flatMap((s) =>
          [
            { start: s.start, end: Math.min(s.end, cut.start) },
            { start: Math.max(s.start, cut.end), end: s.end },
          ].filter((part) => part.end > part.start),
        ),
      spans,
    );
}

/** Lays one diary day out as columns of appointments, free time and unavailable time. */
export function layOutDay(date: string, day: ReturnType<typeof diaryDay>, openingHours: SettingsData["openingHours"], now: { date: string; minute: number }) {
  const open = openingHours[weekdayOf(date)];
  const from = Math.floor(Math.min(open?.open ?? 540, ...day.rows.map((r) => r.startMin)) / 60) * 60;
  const to = Math.ceil(Math.max(open?.close ?? 1080, ...day.rows.map((r) => r.endMin)) / 60) * 60;
  const whole: Span[] = [{ start: from, end: to }];

  const columns = day.team.map((person) => {
    const appointments = day.rows.filter((r) => r.staffId === person.id);
    const shifts = open
      ? intersect(day.hours.filter((h) => h.staffId === person.id).map((h) => ({ start: h.startMin, end: h.endMin })), [{ start: open.open, end: open.close }])
      : [];
    const first = Math.min(...shifts.map((s) => s.start));
    const last = Math.max(...shifts.map((s) => s.end));
    const off = day.off
      .filter((o) => o.staffId === null || o.staffId === person.id)
      .flatMap((o) =>
        intersect([{ start: o.startMin ?? 0, end: o.endMin ?? 1440 }], whole).map((s) => ({ ...s, label: o.reason || (o.staffId === null ? "Salon closed" : "Time off") })),
      );
    const away = subtract(whole, [...shifts, ...off]).map((s) => ({
      ...s,
      label: !open ? "Closed" : s.start >= first && s.end <= last ? "Break" : "Not working",
    }));
    const past = date < now.date ? 1440 : date === now.date ? now.minute : 0;
    const free = person.active
      ? subtract(shifts, [...off, ...appointments.map((a) => ({ start: a.startMin, end: a.blockedUntilMin })), { start: 0, end: past }])
          // Appointments start on the quarter hour, so free time does too.
          .map((s) => ({ ...s, start: Math.ceil(s.start / 15) * 15 }))
          .filter((s) => s.end - s.start >= 15)
      : [];
    return { ...person, appointments, unavailable: [...away, ...off], free };
  });
  return { from, to, columns, closed: !open };
}
