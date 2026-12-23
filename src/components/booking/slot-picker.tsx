"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { getAvailability, type Now } from "@/lib/booking/availability";
import { formatDate, formatTime } from "@/lib/format";
import { addDays } from "@/lib/time";

export type Choice = { date: string; start: number; staffIds: number[] };

const DAYS = 14;
const PARTS = [
  { label: "Morning", from: 0, to: 720 },
  { label: "Afternoon", from: 720, to: 1020 },
  { label: "Evening", from: 1020, to: 1440 },
];

/** Two weeks of days, then the free times on the chosen day. */
export function SlotPicker({ staffIds, duration, now, lastDate, locale, initialDate, value, onChange }: {
  staffIds: number[]; duration: number; now: Now; lastDate: string; locale: string; initialDate?: string; value: Choice | null; onChange: (choice: Choice | null) => void;
}) {
  const today = now.date;
  const [from, setFrom] = useState(() => {
    if (!initialDate || initialDate <= today || initialDate > lastDate) return today;
    const ahead = Math.round((Date.parse(initialDate) - Date.parse(today)) / 86_400_000);
    return addDays(today, Math.floor(ahead / DAYS) * DAYS);
  });
  const [picked, setPicked] = useState<string | null>(initialDate ?? null);
  const slots = useMemo(() => getAvailability({ staffIds, from, days: DAYS, duration, now }), [staffIds, from, duration, now]);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(from, i)).filter((d) => d <= lastDate);
  const day = picked && slots[picked]?.length ? picked : (days.find((d) => slots[d].length) ?? null);
  const times = (day && slots[day]) || [];
  const page = (by: number) => {
    setFrom(addDays(from, by * DAYS));
    setPicked(null);
    onChange(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="display text-2xl">{formatDate(from, locale, { month: "long", year: "numeric" })}</p>
        <div className="flex gap-2">
          <button type="button" className="grid size-11 place-items-center rounded-full border-[1.5px] border-current disabled:opacity-30" disabled={from <= today} onClick={() => page(-1)} aria-label="Earlier dates"><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="grid size-11 place-items-center rounded-full border-[1.5px] border-current disabled:opacity-30" disabled={addDays(from, DAYS) > lastDate} onClick={() => page(1)} aria-label="Later dates"><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>

      <div role="group" aria-label="Day" className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((d) => {
          const count = slots[d].length;
          const selected = d === day;
          return (
            <button key={d} type="button" disabled={!count} aria-pressed={selected} aria-label={`${formatDate(d, locale)}, ${count ? `${count} times free` : "full or closed"}`}
              onClick={() => { setPicked(d); onChange(null); }}
              className={`grid min-h-16 justify-items-center rounded-lg py-2 leading-tight transition-colors ${selected ? "bg-oxblood text-white" : count ? "bg-white hover:bg-sky" : "text-mute"}`}>
              <span className="text-sm">{formatDate(d, locale, { weekday: "short" })}</span>
              <span className={`display text-2xl ${!count ? "line-through decoration-1" : ""}`}>{Number(d.slice(8))}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 min-h-48" aria-live="polite">
        {!day ? (
          <p>Nothing free in these two weeks. Try later dates, or choose anyone who&apos;s free.</p>
        ) : (
          <>
            <h3 className="display text-2xl">{formatDate(day, locale)}</h3>
            {PARTS.map((part) => {
              const inPart = times.filter((t) => t.start >= part.from && t.start < part.to);
              return inPart.length > 0 && (
                <fieldset key={part.label} className="mt-4">
                  <legend className="text-mute">{part.label}</legend>
                  <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2">
                    {inPart.map((t) => {
                      const selected = value?.date === day && value.start === t.start;
                      return (
                        <button key={t.start} type="button" aria-pressed={selected} onClick={() => onChange({ date: day, start: t.start, staffIds: t.staffIds })}
                          className={`min-h-11 rounded-lg border-[1.5px] font-medium tabular-nums transition-colors ${selected ? "border-oxblood bg-oxblood text-white" : "border-[#8b9aa6] bg-white hover:border-oxblood hover:bg-sky-soft"}`}>
                          {formatTime(t.start, locale)}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
