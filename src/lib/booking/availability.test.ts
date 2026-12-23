import { describe, expect, it } from "vitest";
import { team } from "@/content/team";
import { getAvailability } from "./availability";

const now = { date: "2026-12-21", minute: 600 };
const everyone = team.map((p) => p.id);
const query = { staffIds: everyone, from: now.date, days: 14, duration: 60, now };

describe("getAvailability", () => {
  it("gives the same diary every time", () => {
    expect(getAvailability(query)).toEqual(getAvailability(query));
  });
  it("closes on Sundays and holidays, in any year", () => {
    const days = getAvailability(query);
    for (const date of ["2026-12-25", "2026-12-26", "2026-12-27", "2027-01-01"]) expect(days[date]).toEqual([]);
    expect(days["2026-12-22"].length).toBeGreaterThan(0);
  });
  it("never offers the past, short notice or dates beyond the diary", () => {
    expect(getAvailability({ ...query, from: "2026-12-14", days: 7 })["2026-12-18"]).toEqual([]);
    expect(getAvailability(query)[now.date].every((s) => s.start >= 720)).toBe(true);
    expect(getAvailability({ ...query, from: "2027-05-04", days: 1 })["2027-05-04"]).toEqual([]);
  });
  it("leaves every person something in the next two weeks, and never their whole day", () => {
    for (const p of team) {
      const days = Object.values(getAvailability({ ...query, staffIds: [p.id], duration: 45 })).filter((d) => d.length);
      expect(days.length, p.name).toBeGreaterThan(3);
      expect(days.every((d) => d.length < 34), p.name).toBe(true);
    }
  });
});
