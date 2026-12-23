export type Span = { start: number; end: number };

export const SLOT_STEP = 15;

/** Parts of `a` that also fall inside `b`. */
export function intersect(a: Span[], b: Span[]): Span[] {
  return a.flatMap((x) =>
    b
      .map((y) => ({ start: Math.max(x.start, y.start), end: Math.min(x.end, y.end) }))
      .filter((s) => s.end > s.start),
  );
}

type Request = {
  /** When the stylist is working. */
  shifts: Span[];
  /** Existing appointments (including clean-down) and time off. */
  busy: Span[];
  duration: number;
  /** Clean-down after this appointment. It may run past the end of a shift. */
  buffer: number;
  /** Earliest allowed start, in minutes from midnight. */
  notBefore?: number;
};

export function fits(start: number, { shifts, busy, duration, buffer, notBefore = 0 }: Request) {
  const end = start + duration;
  return (
    start >= notBefore &&
    shifts.some((s) => start >= s.start && end <= s.end) &&
    !busy.some((b) => start < b.end && end + buffer > b.start)
  );
}

export function freeStarts(request: Request) {
  const starts = new Set<number>();
  for (const shift of request.shifts) {
    for (let t = Math.ceil(shift.start / SLOT_STEP) * SLOT_STEP; t + request.duration <= shift.end; t += SLOT_STEP) {
      if (fits(t, request)) starts.add(t);
    }
  }
  return [...starts].sort((a, b) => a - b);
}
