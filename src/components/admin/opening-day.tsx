"use client";

import { useState } from "react";
import { TimeSelect } from "./date-time";
import { Checkbox, useFormState } from "./form";

export function OpeningDay({ day, name, open: initial, opens, closes }: { day: number; name: string; open: boolean; opens: string; closes: string }) {
  const [open, setOpen] = useState(initial);
  const error = useFormState().fields?.[`opens${day}`];
  return (
    <div role="group" aria-label={name} className="py-2 sm:grid sm:grid-cols-[9rem_1fr] sm:items-center">
      <Checkbox name={`open${day}`} checked={open} onChange={(e) => setOpen(e.target.checked)} label={name} />
      {open ? (
        <div className="flex items-center gap-2">
          <TimeSelect name={`opens${day}`} defaultValue={opens} aria-label={`${name} opens`} aria-invalid={error ? true : undefined} className="min-w-0 max-w-40 flex-1" />
          <span>to</span>
          <TimeSelect name={`closes${day}`} defaultValue={closes} aria-label={`${name} closes`} aria-invalid={error ? true : undefined} className="min-w-0 max-w-40 flex-1" />
        </div>
      ) : (
        <p className="text-mute">Closed</p>
      )}
      {error && <p className="mt-1 text-sm font-medium text-red sm:col-start-2">{error}</p>}
    </div>
  );
}
