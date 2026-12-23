"use client";

import { useEffect, useId, useState } from "react";
import { DateField, useFormState } from "./form";

type Result = { key: string; slots?: { start: number; label: string }[]; error?: string };

/** Date plus the live free times for whatever `query` describes (service and add-ons, or a booking to move). */
export function TimePicker({ query, date: initialDate, start: initialStart, today }: { query: string | null; date: string; start?: number; today: string }) {
  const state = useFormState();
  const errorId = useId();
  const [date, setDate] = useState(initialDate);
  const [start, setStart] = useState(initialStart);
  const [result, setResult] = useState<Result>({ key: "" });
  const key = query && date ? `${query}&date=${date}` : "";

  // Also refetches after each submit, so a time someone else just took disappears.
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/admin/times?${key}`, { signal: controller.signal })
      .then(async (response) => setResult({ key, ...(await response.json()) }))
      .catch(() => controller.signal.aborted || setResult({ key, error: "We couldn't load the times. Please try again." }));
    return () => controller.abort();
  }, [key, state]);

  const ready = result.key === key;
  const error = state.fields?.start;
  return (
    <div className="space-y-4">
      <DateField label="Date" name="date" min={today} value={date} onChange={setDate} className="max-w-60" />
      <fieldset aria-describedby={error ? `${errorId}-error` : undefined} data-invalid={error ? true : undefined}>
        <legend className="mb-1.5 font-medium">Time</legend>
        <div aria-live="polite">
          {!key && <p className="text-mute">Choose a service and a date to see free times.</p>}
          {key && !ready && <p className="text-mute">Loading times…</p>}
          {key && ready && result.error && <p className="text-red">{result.error}</p>}
          {key && ready && result.slots?.length === 0 && <p>No free times on this day. Try another date or person.</p>}
        </div>
        {key && ready && !!result.slots?.length && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
            {result.slots.map((slot) => (
              <label
                key={slot.start}
                className="grid min-h-11 place-items-center rounded-md border border-[#8b9aa6] tabular-nums hover:bg-sky-soft has-checked:border-oxblood has-checked:bg-oxblood has-checked:font-semibold has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-red"
              >
                <input type="radio" name="start" value={slot.start} checked={start === slot.start} onChange={() => setStart(slot.start)} className="sr-only" />
                {slot.label}
              </label>
            ))}
          </div>
        )}
        {error && (
          <p id={`${errorId}-error`} className="mt-1.5 text-sm font-medium text-red">
            {error}
          </p>
        )}
      </fieldset>
    </div>
  );
}
