"use client";

import { Popover } from "@base-ui/react/popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { createContext, useContext, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Dropdown, popupClass, triggerClass, useFormValue, type DropdownProps } from "@/components/dropdown";
import { formatDate, formatTime } from "@/lib/format";
import { addDays, fromHHMM, nowIn, toHHMM, weekdayOf } from "@/lib/time";

const Salon = createContext({ locale: "en-GB", timeZone: "Europe/London" });

export function SalonRegion({ locale, timeZone, children }: { locale: string; timeZone: string; children: ReactNode }) {
  return <Salon value={useMemo(() => ({ locale, timeZone }), [locale, timeZone])}>{children}</Salon>;
}

const STEP = 15;

/** Every quarter hour as "HH:MM", plus the saved time if it falls between them. */
export function TimeSelect({ optional, value, defaultValue, ...props }: Omit<DropdownProps, "options" | "search"> & { optional?: boolean }) {
  const { locale } = useContext(Salon);
  const saved = value ?? defaultValue;
  const options = useMemo(() => {
    const minutes = new Set(Array.from({ length: 1440 / STEP }, (_, i) => i * STEP));
    if (saved) minutes.add(fromHHMM(saved));
    const times = [...minutes].sort((a, b) => a - b).map((m) => ({ value: toHHMM(m), label: formatTime(m, locale) }));
    return optional ? [{ value: "", label: "Not set" }, ...times] : times;
  }, [locale, optional, saved]);
  return <Dropdown placeholder="Time" {...props} value={value} defaultValue={defaultValue} options={options} />;
}

export type DatePickerProps = Omit<DropdownProps, "options" | "search"> & {
  min?: string;
  /** Offers a button that empties the date. */
  optional?: boolean;
};

const monthStart = (date: string) => `${date.slice(0, 7)}-01`;

function addMonths(date: string, by: number) {
  const first = new Date(`${monthStart(date)}T00:00:00Z`);
  first.setUTCMonth(first.getUTCMonth() + by);
  const start = first.toISOString().slice(0, 10);
  first.setUTCMonth(first.getUTCMonth() + 1, 0);
  return `${start.slice(0, 8)}${String(Math.min(Number(date.slice(8)), first.getUTCDate())).padStart(2, "0")}`;
}

/** A date field with its own calendar. Values are ISO dates. */
export function DatePicker({ name, value: controlled, defaultValue, onChange, min, optional, placeholder = "Choose a date", className = "", ...trigger }: DatePickerProps) {
  const { locale, timeZone } = useContext(Salon);
  const { value, set, input } = useFormValue({ value: controlled, defaultValue, onChange });
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState("");
  const grid = useRef<HTMLTableElement>(null);
  const today = nowIn(timeZone).date;
  const clamp = (date: string) => (min && date < min ? min : date);

  const pick = (date: string) => {
    set(date);
    setOpen(false);
  };
  const focusDay = (date: string) => {
    const next = clamp(date);
    setCursor(next);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-date="${next}"]`)?.focus());
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const weekday = (weekdayOf(cursor) + 6) % 7;
    const next = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => addDays(cursor, -weekday),
      End: () => addDays(cursor, 6 - weekday),
      PageUp: () => addMonths(cursor, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(cursor, event.shiftKey ? 12 : 1),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    focusDay(next());
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setCursor(clamp(value || today));
        setOpen(next);
      }}
    >
      <Popover.Trigger {...trigger} className={`${triggerClass} ${className}`}>
        <span suppressHydrationWarning className={`min-w-0 truncate ${value ? "" : "text-mute"}`}>
          {value ? formatDate(value, locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : placeholder}
        </span>
        <CalendarDays aria-hidden="true" size={19} className="shrink-0" />
      </Popover.Trigger>
      <input ref={input} type="hidden" name={name} value={value} />
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" className="z-60 outline-none">
          <Popover.Popup aria-label="Choose a date" initialFocus={() => grid.current?.querySelector<HTMLElement>('[tabindex="0"]') ?? true} className={`${popupClass} w-[21rem] max-w-(--available-width) p-3 outline-none`}>
            {cursor && (
              <>
                <div className="flex items-center justify-between">
                  <button type="button" aria-label="Previous month" disabled={Boolean(min) && monthStart(cursor) <= min!} onClick={() => setCursor(clamp(addMonths(cursor, -1)))} className="grid size-11 place-items-center rounded-full hover:bg-sky-soft disabled:opacity-30"><ChevronLeft aria-hidden="true" size={20} /></button>
                  <p aria-live="polite" className="display text-xl">{formatDate(cursor, locale, { month: "long", year: "numeric" })}</p>
                  <button type="button" aria-label="Next month" onClick={() => setCursor(addMonths(cursor, 1))} className="grid size-11 place-items-center rounded-full hover:bg-sky-soft"><ChevronRight aria-hidden="true" size={20} /></button>
                </div>
                <Month {...{ grid, cursor, value, today, min, locale, pick, onKeyDown }} />
                <div className="mt-2 flex justify-between border-t border-line px-1 pt-1">
                  <button type="button" disabled={Boolean(min) && today < min!} onClick={() => pick(today)} className="link min-h-11 px-2 disabled:opacity-40">Today</button>
                  {optional && value && <button type="button" onClick={() => pick("")} className="link min-h-11 px-2">Clear</button>}
                </div>
              </>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Month({ grid, cursor, value, today, min, locale, pick, onKeyDown }: {
  grid: React.RefObject<HTMLTableElement | null>; cursor: string; value: string; today: string; min?: string; locale: string; pick: (date: string) => void; onKeyDown: (event: KeyboardEvent) => void;
}) {
  const first = monthStart(cursor);
  const start = addDays(first, -((weekdayOf(first) + 6) % 7));
  const next = monthStart(addMonths(first, 1));
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d))).filter((week) => week[0] < next);
  return (
    <table ref={grid} role="grid" onKeyDown={onKeyDown} aria-label={formatDate(cursor, locale, { month: "long", year: "numeric" })} className="mt-1 w-full table-fixed text-center tabular-nums">
      <thead>
        <tr>{weeks[0].map((d) => <th key={d} scope="col" className="pb-1 text-sm font-normal text-mute"><abbr title={formatDate(d, locale, { weekday: "long" })} className="no-underline">{formatDate(d, locale, { weekday: "short" })}</abbr></th>)}</tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0]}>
            {week.map((d) => (
              <td key={d} role="gridcell" aria-selected={d === value} className="p-0">
                {d.slice(0, 7) === first.slice(0, 7) && (
                  <button
                    type="button"
                    data-date={d}
                    tabIndex={d === cursor ? 0 : -1}
                    disabled={Boolean(min) && d < min!}
                    aria-current={d === today ? "date" : undefined}
                    aria-label={formatDate(d, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                    onClick={() => pick(d)}
                    className={`h-11 w-full rounded-lg disabled:text-mute disabled:opacity-45 ${d === value ? "bg-oxblood font-semibold text-white" : `enabled:hover:bg-sky-soft ${d === today ? "font-semibold text-red underline underline-offset-4" : ""}`}`}
                  >
                    {Number(d.slice(8))}
                  </button>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
