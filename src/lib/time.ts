/* Wall-clock helpers. Appointment dates are ISO strings, times are minutes from midnight. */

export const isIsoDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value;

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** The salon's current date and minute of day. */
export function nowIn(timeZone: string, at = Date.now()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** Converts a salon wall-clock time to an instant, respecting daylight saving. */
export function toInstant(date: string, minute: number, timeZone: string) {
  const wall = Date.parse(`${date}T00:00:00Z`) + minute * 60_000;
  const offsetAt = (instant: number) => {
    const local = nowIn(timeZone, instant);
    return Date.parse(`${local.date}T00:00:00Z`) + local.minute * 60_000 - Math.floor(instant / 60_000) * 60_000;
  };
  // Two passes settle the offset when the guess lands across a clock change.
  const guess = wall - offsetAt(wall);
  return wall - offsetAt(guess);
}

export const pad = (n: number) => String(n).padStart(2, "0");

/** 570 → "09:30", how time fields submit their value. */
export const toHHMM = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

export function fromHHMM(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
