"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { formatDate, formatTime } from "@/lib/format";
import { addDays } from "@/lib/time";

type Slots = Record<string, { start: number; staffIds: number[] }[]>;
export type Choice = { date: string; start: number; staffIds: number[] };

const DAYS = 14;
const PARTS = [
  { label: "Morning", from: 0, to: 720 },
  { label: "Afternoon", from: 720, to: 1020 },
  { label: "Evening", from: 1020, to: 1440 },
];

/** Two weeks of days, then the free times on the chosen day. `query` identifies what is being booked. */
export function SlotPicker({ query, today, lastDate, locale, initialDate, value, onChange }: {
  query: string; today: string; lastDate: string; locale: string; initialDate?: string; value: Choice | null; onChange: (choice: Choice | null) => void;
}) {
  const [from, setFrom] = useState(() => {
    if (!initialDate || initialDate <= today || initialDate > lastDate) return today;
    const ahead = Math.round((Date.parse(initialDate) - Date.parse(today)) / 86_400_000);
    return addDays(today, Math.floor(ahead / DAYS) * DAYS);
  });
  const [picked, setPicked] = useState<string | null>(initialDate ?? null);
  const [attempt, setAttempt] = useState(0);
  const key = `${query}&from=${from}#${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; slots: Slots | null } | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/availability?${key.split("#")[0]}`, { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((slots: Slots) => setLoaded({ key, slots }))
      .catch(() => abort.signal.aborted || setLoaded({ key, slots: null }));
    return () => abort.abort();
  }, [key]);

  const loading = loaded?.key !== key;
  const slots = loading ? null : loaded.slots;
  const days = Array.from({ length: DAYS }, (_, i) => addDays(from, i)).filter((d) => d <= lastDate);
  const day = picked && slots?.[picked]?.length ? picked : (days.find((d) => slots?.[d]?.length) ?? null);
  const times = (day && slots?.[day]) || [];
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

      <div role="group" aria-label="Day" className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2" aria-busy={loading}>
        {days.map((d) => {
          const count = slots?.[d]?.length ?? 0;
          const selected = d === day;
          return (
            <button key={d} type="button" disabled={!count} aria-pressed={selected} aria-label={`${formatDate(d, locale)}, ${loading ? "loading" : count ? `${count} times free` : "full or closed"}`}
              onClick={() => { setPicked(d); onChange(null); }}
              className={`grid min-h-16 justify-items-center rounded-lg py-2 leading-tight transition-colors ${selected ? "bg-oxblood text-white" : count ? "bg-white hover:bg-sky" : "text-mute"}`}>
              <span className="text-sm">{formatDate(d, locale, { weekday: "short" })}</span>
              <span className={`display text-2xl ${!count && !loading ? "line-through decoration-1" : ""}`}>{Number(d.slice(8))}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 min-h-48" aria-live="polite">
        {loading ? (
          <p className="text-mute">Checking the diary…</p>
        ) : !slots ? (
          <p>We couldn&apos;t load the diary. <button type="button" className="link font-semibold" onClick={() => setAttempt(attempt + 1)}>Try again</button></p>
        ) : !day ? (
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
