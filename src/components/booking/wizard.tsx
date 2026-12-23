"use client";

import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import type { Category } from "@/content/types";
import type { Now } from "@/lib/booking/availability";
import { checkForm } from "@/lib/form-check";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { SampleNote } from "../sample-note";
import { SlotPicker, type Choice } from "./slot-picker";

export type WizardService = { id: number; category: Category; name: string; summary: string; price: number; priceFrom: boolean; durationMin: number; staffIds: number[] };
export type WizardAddon = Pick<WizardService, "id" | "category" | "name" | "summary" | "price" | "durationMin">;
export type WizardStaff = { id: number; name: string; role: string; photo: string };

type Props = {
  services: WizardService[]; addons: WizardAddon[]; team: WizardStaff[]; departments: { id: Category; name: string }[];
  settings: { locale: string; currency: string; cancelWindowHours: number };
  now: Now; lastDate: string;
  initial: { serviceId: number | null; staffId: number | null; date?: string };
};

const STEPS = ["Service", "Person", "Time", "Details"];

function Option({ selected, onSelect, name, type = "radio", children }: { selected: boolean; onSelect: () => void; name: string; type?: "radio" | "checkbox"; children: React.ReactNode }) {
  return (
    <label className="grid grid-cols-[1fr_1.5rem] items-center gap-4 rounded-lg border-[1.5px] border-line bg-white px-4 py-3.5 transition-colors hover:border-oxblood has-checked:border-oxblood has-checked:bg-sky-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-red">
      <input type={type} name={name} checked={selected} onChange={onSelect} className="sr-only" />
      <span>{children}</span>
      <span aria-hidden="true" className={`grid size-6 place-items-center border-[1.5px] ${type === "radio" ? "rounded-full" : "rounded"} ${selected ? "border-oxblood bg-oxblood text-white" : "border-[#8b9aa6]"}`}>{selected && <Check className="size-4" strokeWidth={3} />}</span>
    </label>
  );
}

function Field({ label, name, error, hint, ...input }: { label: string; error?: string; hint?: string } & React.ComponentProps<"input"> & { name: string }) {
  const described = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={name} className="font-semibold">{label}</label>
      {hint && <p id={`${name}-hint`} className="text-[0.95rem] text-mute">{hint}</p>}
      <input id={name} name={name} className="field mt-1.5" aria-invalid={Boolean(error)} aria-describedby={described} {...input} />
      {error && <p id={`${name}-error`} className="mt-1 font-medium text-red-deep">{error}</p>}
    </div>
  );
}

export function BookingWizard({ services, addons, team, departments, settings, now, lastDate, initial }: Props) {
  const [step, setStep] = useState(initial.serviceId ? (initial.staffId ? 2 : 1) : 0);
  const [serviceId, setServiceId] = useState(initial.serviceId);
  const [department, setDepartment] = useState<Category>(services.find((s) => s.id === initial.serviceId)?.category ?? "hair");
  const [addonIds, setAddonIds] = useState<number[]>([]);
  const [staffId, setStaffId] = useState(initial.staffId);
  const [slot, setSlot] = useState<Choice | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [bookedFor, setBookedFor] = useState<string | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const still = useReducedMotion();

  const service = services.find((s) => s.id === serviceId);
  const extras = addons.filter((a) => a.category === service?.category);
  const chosenExtras = extras.filter((a) => addonIds.includes(a.id));
  const items = service ? [service, ...chosenExtras] : [];
  const total = items.reduce((n, i) => n + i.price, 0);
  const minutes = items.reduce((n, i) => n + i.durationMin, 0);
  const people = team.filter((p) => service?.staffIds.includes(p.id));
  const person = team.find((p) => p.id === (staffId ?? slot?.staffIds[0]));
  const money = (n: number) => formatMoney(n, settings);

  const toTop = () =>
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    });
  const go = (to: number) => {
    setStep(to);
    setErrors({});
    toTop();
  };
  const chooseService = (id: number) => {
    setServiceId(id);
    setAddonIds([]);
    setSlot(null);
    if (staffId && !services.find((s) => s.id === id)!.staffIds.includes(staffId)) setStaffId(null);
  };
  const submit = (form: FormData) => {
    const wrong = checkForm(form, ["name", "email", "phone", "agreed"]);
    setErrors(wrong);
    const [first] = Object.keys(wrong);
    if (first) return document.getElementsByName(first)[0]?.focus();
    setBookedFor(String(form.get("name")).trim().split(" ")[0]);
    toTop();
  };

  const ready = [Boolean(service), true, Boolean(slot), true][step];
  const headings = ["What are you having done?", "Who would you like?", "When suits you?", "Last bit: your details"];

  if (bookedFor && service && slot && person) {
    return (
      <div className="wrap grid gap-10 pt-10 pb-20 lg:grid-cols-[1fr_26rem] lg:items-start lg:gap-16 lg:pt-16 lg:pb-28">
        <div>
          <h1 ref={top} tabIndex={-1} className="display max-w-[14ch] text-title text-oxblood outline-none">See you on {formatDate(slot.date, settings.locale, { day: "numeric", month: "long" })}, {bookedFor}</h1>
          <p className="mt-6 max-w-[46ch] text-lead">You&apos;re with {person.name} at {formatTime(slot.start, settings.locale)}. Come as you are, and allow a few minutes to settle in.</p>
          <p className="mt-8 flex flex-wrap gap-3"><Link href="/contact" className="btn btn-red px-8">Get directions</Link><Link href="/lookbook" className="btn btn-line px-8">Browse the lookbook</Link></p>
          <div className="mt-10"><SampleNote /></div>
        </div>
        <section aria-label="Your booking" className="bg-sky p-6 lg:p-8">
          <div className="flex items-center gap-4"><span className="relative size-20 shrink-0 overflow-hidden rounded-full bg-white"><Image src={person.photo} alt="" fill sizes="80px" className="object-cover object-[55%_20%]" /></span><p><span className="display block text-2xl leading-tight">{person.name}</span>{person.role}</p></div>
          <p className="mt-6 border-t border-ink/25 pt-4 font-semibold">{formatDate(slot.date, settings.locale)} at {formatTime(slot.start, settings.locale)}</p>
          <p>{formatDuration(minutes)}</p>
          <ul className="mt-4 grid gap-1.5">{items.map((i) => <li key={i.id} className="flex justify-between gap-4"><span>{i.name}</span><span className="tabular-nums">{money(i.price)}</span></li>)}</ul>
          <p className="mt-4 flex justify-between gap-4 border-t border-ink/25 pt-4 font-semibold tabular-nums"><span>To pay on the day{service.priceFrom && ", from"}</span><span>{money(total)}</span></p>
        </section>
      </div>
    );
  }

  return (
    <div className="wrap grid gap-10 pt-8 pb-20 lg:grid-cols-[1fr_22rem] lg:gap-16 lg:pt-12">
      <div className="min-w-0">
        <ol className="flex flex-wrap gap-x-6 gap-y-1">
          {STEPS.map((label, i) => (
            <li key={label}>
              <button type="button" disabled={i >= step} aria-current={i === step ? "step" : undefined} onClick={() => go(i)}
                className="border-b-2 border-transparent py-2 font-medium text-mute enabled:text-ink enabled:hover:border-sky aria-[current=step]:border-red aria-[current=step]:text-ink">
                {i + 1}. {label}
              </button>
            </li>
          ))}
        </ol>
        <h1 ref={top} tabIndex={-1} className="display mt-6 text-title text-oxblood outline-none">{headings[step]}</h1>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className="mt-8" initial={{ opacity: 0, x: still ? 0 : 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: still ? 0 : -24 }} transition={{ duration: 0.22, ease: [0.22, 0.8, 0.24, 1] }}>
            {step === 0 && (
              <>
                <div role="group" aria-label="Department" className="flex flex-wrap gap-2">
                  {departments.map((d) => <button key={d.id} type="button" aria-pressed={department === d.id} onClick={() => setDepartment(d.id)} className="btn btn-line aria-pressed:border-oxblood aria-pressed:bg-oxblood aria-pressed:text-white">{d.name}</button>)}
                </div>
                <fieldset className="mt-6 grid gap-2.5">
                  <legend className="sr-only">Service</legend>
                  {services.filter((s) => s.category === department).map((s) => (
                    <Option key={s.id} name="service" selected={s.id === serviceId} onSelect={() => chooseService(s.id)}>
                      <span className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="display text-[1.4rem] leading-tight">{s.name}</span><span className="tabular-nums"><strong className="font-semibold">{s.priceFrom && "from "}{money(s.price)}</strong> <span className="text-mute">{formatDuration(s.durationMin)}</span></span></span>
                      <span className="mt-1 block text-[0.95rem] text-mute">{s.summary}</span>
                    </Option>
                  ))}
                </fieldset>
                {service && service.category === department && extras.length > 0 && (
                  <fieldset className="mt-10">
                    <legend className="display text-2xl">Add a little extra?</legend>
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {extras.map((a) => (
                        <Option key={a.id} type="checkbox" name="addon" selected={addonIds.includes(a.id)} onSelect={() => { setSlot(null); setAddonIds(addonIds.includes(a.id) ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id]); }}>
                          <span className="block font-semibold">{a.name}, {money(a.price)}</span><span className="text-[0.95rem] text-mute">{a.summary}</span>
                        </Option>
                      ))}
                    </div>
                  </fieldset>
                )}
              </>
            )}

            {step === 1 && (
              <fieldset className="grid gap-2.5">
                <legend className="sr-only">Person</legend>
                <Option name="staff" selected={staffId === null} onSelect={() => { setStaffId(null); setSlot(null); }}>
                  <span className="display block text-[1.4rem] leading-tight">Anyone who&apos;s free</span><span className="text-[0.95rem] text-mute">The most times to choose from</span>
                </Option>
                {people.map((p) => (
                  <Option key={p.id} name="staff" selected={p.id === staffId} onSelect={() => { setStaffId(p.id); setSlot(null); }}>
                    <span className="flex items-center gap-4"><span className="relative size-16 shrink-0 overflow-hidden rounded-full bg-sky">{p.photo && <Image src={p.photo} alt="" fill sizes="64px" className="object-cover object-[55%_20%]" />}</span><span><span className="display block text-[1.4rem] leading-tight">{p.name}</span><span className="text-[0.95rem] text-mute">{p.role}</span></span></span>
                  </Option>
                ))}
              </fieldset>
            )}

            {step === 2 && service && (
              <SlotPicker staffIds={staffId ? [staffId] : service.staffIds} duration={minutes} now={now} lastDate={lastDate} locale={settings.locale} initialDate={slot?.date ?? initial.date} value={slot} onChange={setSlot} />
            )}

            {step === 3 && (
              <form id="details" noValidate onSubmit={(e) => { e.preventDefault(); submit(new FormData(e.currentTarget)); }} className="grid max-w-xl gap-6">
                <Field label="Name" name="name" autoComplete="name" required error={errors.name} />
                <Field label="Email" name="email" type="email" autoComplete="email" required hint="Where a confirmation would go" error={errors.email} />
                <Field label="Phone" name="phone" type="tel" autoComplete="tel" required  error={errors.phone} />
                <div>
                  <label htmlFor="note" className="font-semibold">Anything we should know? (optional)</label>
                  <p id="note-hint" className="text-[0.95rem] text-mute">Allergies, access needs, or if you&apos;d prefer a quiet appointment</p>
                  <textarea id="note" name="note" rows={3} maxLength={600} aria-describedby="note-hint" className="field mt-1.5" />
                </div>
                <div className="grid gap-3">
                  <label className="grid grid-cols-[1.5rem_1fr] gap-3"><input type="checkbox" name="agreed" required aria-invalid={Boolean(errors.agreed)} className="mt-0.5 size-6 accent-oxblood" /><span>I&apos;ve read the <Link href="/legal/booking-policy" target="_blank" className="link">booking policy</Link>. I can move or cancel free up to {settings.cancelWindowHours} hours before.</span></label>
                  {errors.agreed && <p className="font-medium text-red-deep">{errors.agreed}</p>}
                </div>
              </form>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <aside aria-label="Your booking" className="max-lg:contents lg:sticky lg:top-28 lg:self-start">
        <div className="bg-sky p-6">
          <h2 className="display text-2xl">Your booking</h2>
          {service ? (
            <>
              <ul className="mt-4 grid gap-1.5">{items.map((i) => <li key={i.id} className="flex justify-between gap-4"><span>{i.name}</span><span className="tabular-nums">{money(i.price)}</span></li>)}</ul>
              <p className="mt-4">{formatDuration(minutes)}{step > 0 && ` with ${person?.name ?? "anyone who's free"}`}</p>
              {slot && <p className="font-semibold">{formatDate(slot.date, settings.locale)} at {formatTime(slot.start, settings.locale)}</p>}
              <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-1 border-t border-ink/25 pt-4 tabular-nums">
                <dt className="font-semibold">Total{service.priceFrom && " from"}</dt><dd className="text-right font-semibold">{money(total)}</dd>
                <dt className="col-span-2">Pay in the salon on the day</dt>
              </dl>
            </>
          ) : <p className="mt-3">Pick a service to see the price and length here.</p>}
        </div>
        {Object.keys(errors).length > 0 && <p role="alert" className="border-l-4 border-red bg-white p-4 font-medium lg:mt-4">Please check the highlighted details.</p>}
        <div className="z-10 grid gap-2 max-lg:sticky max-lg:bottom-0 max-lg:-mx-5 max-lg:bg-porcelain max-lg:px-5 max-lg:py-3 lg:mt-4">
          {step < 3 ? (
            <button type="button" disabled={!ready} onClick={() => go(step + 1)} className="btn btn-red w-full text-lg disabled:bg-[#8d7a80] disabled:opacity-100">{["Choose a person", "Choose a time", slot ? "Continue" : "Pick a time to continue"][step]}</button>
          ) : (
            <button form="details" className="btn btn-red w-full text-lg">Confirm booking</button>
          )}
          {step > 0 && <button type="button" onClick={() => go(step - 1)} className="btn w-full hover:underline max-lg:hidden">Back</button>}
        </div>
      </aside>
    </div>
  );
}
