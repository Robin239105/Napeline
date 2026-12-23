import { describe, expect, it } from "vitest";
import { fits, freeStarts, intersect } from "./slots";
import { nowIn } from "../time";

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

describe("nowIn", () => {
  it("follows the salon's clock through daylight saving", () => {
    expect(nowIn("Europe/London", Date.parse("2026-01-10T10:00:00Z"))).toEqual({ date: "2026-01-10", minute: 600 });
    expect(nowIn("Europe/London", Date.parse("2026-07-10T23:30:00Z"))).toEqual({ date: "2026-07-11", minute: 30 });
  });
});
