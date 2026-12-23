"use client";

import { useActionState } from "react";
import { emailMyBookings } from "@/lib/booking/actions";
import { SubmitButton } from "./submit-button";

export function FindBookingForm() {
  const [state, action] = useActionState(emailMyBookings, {});
  return (
    <form action={action} className="grid max-w-xl gap-4">
      <label className="font-semibold">Email you booked with<input name="email" type="email" autoComplete="email" required className="field mt-1.5 font-normal" /></label>
      <div><SubmitButton pendingLabel="Looking…">Email me my link</SubmitButton></div>
      <p role="status" className="bg-sky p-4 empty:hidden">{state.done}</p>
      <p role="alert" className="border-l-4 border-red bg-white p-4 empty:hidden">{state.error}</p>
    </form>
  );
}
