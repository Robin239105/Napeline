"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { saveHours } from "@/app/admin/_actions/team";
import { TimeSelect } from "./date-time";
import { ActionForm, useFormState } from "./form";

type Shift = { key: number; weekday: number; start: string; end: string };
const DAYS = [1, 2, 3, 4, 5, 6, 0];
const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function HoursForm({ staffId, initial, opening }: { staffId: number; initial: Omit<Shift, "key">[]; opening: string[] }) {
  const [shifts, setShifts] = useState<Shift[]>(() => initial.map((s, key) => ({ ...s, key })));
  return (
    <ActionForm action={saveHours.bind(null, staffId)} submit="Save hours">
      <input type="hidden" name="shifts" value={JSON.stringify(shifts.map(({ weekday, start, end }) => ({ weekday, start, end })))} />
      <div className="divide-y divide-line border-y border-line">
        {DAYS.map((day) => <Day key={day} day={day} shifts={shifts} setShifts={setShifts} opening={opening[day]} />)}
      </div>
    </ActionForm>
  );
}

function Day({ day, shifts, setShifts, opening }: { day: number; shifts: Shift[]; setShifts: (shifts: Shift[]) => void; opening: string }) {
  const error = useFormState().fields?.[`day${day}`];
  const mine = shifts.filter((s) => s.weekday === day);
  const change = (key: number, value: Partial<Shift>) => setShifts(shifts.map((s) => (s.key === key ? { ...s, ...value } : s)));
  const add = () => {
    const last = mine.at(-1);
    setShifts([...shifts, { key: Math.max(-1, ...shifts.map((s) => s.key)) + 1, weekday: day, start: last ? last.end : "09:00", end: last ? "" : "17:00" }]);
  };
  return (
    <fieldset className="min-w-0 py-3">
      <legend className="float-left mb-1 w-full font-medium">
        {NAMES[day]}
        <span className="ml-3 text-sm font-normal text-mute">{opening}</span>
      </legend>
      <div className="clear-both space-y-2">
        {mine.map((s, i) => (
          <div key={s.key} className="flex items-center gap-1.5 sm:gap-2">
            <TimeSelect aria-label={`${NAMES[day]}, shift ${i + 1} starts`} aria-invalid={error ? true : undefined} value={s.start} onChange={(start) => change(s.key, { start })} className="min-w-0 max-w-40 flex-1" />
            <span>to</span>
            <TimeSelect aria-label={`${NAMES[day]}, shift ${i + 1} finishes`} aria-invalid={error ? true : undefined} value={s.end} onChange={(end) => change(s.key, { end })} className="min-w-0 max-w-40 flex-1" />
            <button type="button" aria-label={`Remove ${NAMES[day]}, shift ${i + 1}`} className="grid size-11 shrink-0 place-items-center hover:bg-sky-soft" onClick={() => setShifts(shifts.filter((o) => o.key !== s.key))}>
              <X aria-hidden size={18} />
            </button>
          </div>
        ))}
        <button type="button" className="link inline-flex min-h-11 items-center gap-1.5 text-sm" onClick={add} aria-label={`Add a shift on ${NAMES[day]}`}>
          <Plus aria-hidden size={16} /> {mine.length ? "Add another shift" : "Day off. Add a shift"}
        </button>
        {error && <p className="text-sm font-medium text-red">{error}</p>}
      </div>
    </fieldset>
  );
}
