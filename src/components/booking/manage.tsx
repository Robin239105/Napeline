"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { cancelMyBooking, leaveReview, moveMyBooking, type Result } from "@/lib/booking/actions";
import { SubmitButton } from "../submit-button";
import { SlotPicker, type Choice } from "./slot-picker";

export function ManageBooking({ token, canMove, refundNote, today, lastDate, locale, person }: {
  token: string; canMove: boolean; refundNote: string; today: string; lastDate: string; locale: string; person: { id: number; name: string } | null;
}) {
  const [moving, setMoving] = useState(false);
  const [anyone, setAnyone] = useState(person === null);
  const [slot, setSlot] = useState<Choice | null>(null);
  const [result, setResult] = useState<Result>({});
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-3">
        {canMove && <button type="button" className="btn btn-line" aria-expanded={moving} onClick={() => { setMoving(!moving); setResult({}); }}>{moving ? "Keep this time" : "Change the time"}</button>}
        <button type="button" className="btn btn-line" onClick={() => dialog.current?.showModal()}>Cancel booking</button>
      </div>
      <p role="status" className="mt-4 font-semibold empty:hidden">{result.done}</p>
      {result.error && <p role="alert" className="mt-4 border-l-4 border-red bg-white p-4 font-medium">{result.error}</p>}

      {moving && (
        <div className="mt-8 border-t border-ink/20 pt-8">
          {person && <label className="mb-6 flex items-center gap-3"><input type="checkbox" className="size-6 accent-oxblood" checked={anyone} onChange={(e) => { setAnyone(e.target.checked); setSlot(null); }} />Show times with anyone, not only {person.name}</label>}
          <SlotPicker query={new URLSearchParams({ booking: token, ...(!anyone && person && { staff: String(person.id) }) }).toString()} today={today} lastDate={lastDate} locale={locale} value={slot} onChange={setSlot} />
          <button type="button" className="btn btn-red mt-6 px-8" disabled={!slot || pending} onClick={() => startTransition(async () => {
            const answer = await moveMyBooking(token, { staffId: anyone ? null : person!.id, date: slot!.date, start: slot!.start });
            setResult(answer);
            if (!answer.error) { setMoving(false); setSlot(null); }
          })}>{pending ? "Moving…" : "Move my appointment"}</button>
        </div>
      )}

      <dialog ref={dialog} aria-labelledby="cancel-title" className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-white p-6 text-ink backdrop:bg-oxblood-deep/70">
        <h2 id="cancel-title" className="display text-3xl">Cancel this appointment?</h2>
        <p className="mt-3 text-mute">{refundNote}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-red" disabled={pending} onClick={() => startTransition(async () => { setResult(await cancelMyBooking(token)); dialog.current?.close(); })}>{pending ? "Cancelling…" : "Cancel appointment"}</button>
          <button type="button" className="btn btn-line" onClick={() => dialog.current?.close()}>Keep it</button>
        </div>
      </dialog>
    </div>
  );
}

export function ReviewForm({ token }: { token: string }) {
  const [state, action] = useActionState(leaveReview.bind(null, token), {});
  const [rating, setRating] = useState(0);
  return (
    <form action={action} className="mt-6 grid gap-5">
      <fieldset>
        <legend className="font-semibold">Your rating</legend>
        <div className="mt-2 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-11 place-items-center rounded text-red has-focus-visible:outline-3 has-focus-visible:outline-red">
              <input type="radio" name="rating" value={n} required checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
              <span className="sr-only">{n} out of 5</span><Star aria-hidden="true" className="size-8" fill={n <= rating ? "currentColor" : "none"} />
            </label>
          ))}
        </div>
      </fieldset>
      <label className="font-semibold">What would you tell a friend?<textarea name="body" required minLength={10} maxLength={800} rows={4} className="field mt-1.5 font-normal" /></label>
      {state.error && <p role="alert" className="font-medium text-red-deep">{state.error}</p>}
      <div><SubmitButton pendingLabel="Sending…">Send review</SubmitButton></div>
    </form>
  );
}
