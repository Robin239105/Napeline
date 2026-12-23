import { describe, expect, it } from "vitest";
import { fits, freeStarts, intersect } from "./slots";
import { nowIn, toInstant } from "../time";

const base = { shifts: [{ start: 540, end: 720 }], busy: [], duration: 60, buffer: 0 };

describe("freeStarts", () => {
  it("offers every quarter hour that finishes inside the shift", () => {
    expect(freeStarts(base)).toEqual([540, 555, 570, 585, 600, 615, 630, 645, 660]);
  });
  it("keeps clean-down clear of the next appointment", () => {
    const busy = [{ start: 660, end: 720 }];
    expect(fits(600, { ...base, busy })).toBe(true);
    expect(fits(600, { ...base, busy, buffer: 10 })).toBe(false);
  });
  it("allows clean-down to run past closing", () => {
    expect(fits(660, { ...base, buffer: 15 })).toBe(true);
  });
  it("starts right after the previous client", () => {
    expect(freeStarts({ ...base, busy: [{ start: 540, end: 600 }] })[0]).toBe(600);
  });
  it("respects notice and closed days", () => {
    expect(freeStarts({ ...base, notBefore: 601 })[0]).toBe(615);
    expect(freeStarts({ ...base, shifts: [] })).toEqual([]);
  });
  it("clips shifts to opening hours", () => {
    expect(intersect(base.shifts, [{ start: 600, end: 1000 }])).toEqual([{ start: 600, end: 720 }]);
  });
});

describe("toInstant", () => {
  it("follows daylight saving", () => {
    expect(new Date(toInstant("2026-01-10", 600, "Europe/London")).toISOString()).toBe("2026-01-10T10:00:00.000Z");
    expect(new Date(toInstant("2026-07-10", 600, "Europe/London")).toISOString()).toBe("2026-07-10T09:00:00.000Z");
    expect(new Date(toInstant("2026-03-29", 600, "Europe/London")).toISOString()).toBe("2026-03-29T09:00:00.000Z");
    expect(new Date(toInstant("2026-07-10", 600, "America/New_York")).toISOString()).toBe("2026-07-10T14:00:00.000Z");
  });
  it("round-trips through the salon clock", () => {
    expect(nowIn("Asia/Dubai", toInstant("2026-05-01", 5, "Asia/Dubai"))).toEqual({ date: "2026-05-01", minute: 5 });
  });
});
