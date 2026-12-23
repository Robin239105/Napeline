"use client";

import Link from "next/link";
import { useActionState } from "react";
import { sendMessage } from "@/lib/contact-actions";
import { CONTACT_TOPICS } from "@/lib/contact-topics";
import { Dropdown } from "./dropdown";
import { SubmitButton } from "./submit-button";

export function ContactForm() {
  const [state, action] = useActionState(sendMessage, {});
  if (state.done) return <div role="status" className="bg-sky p-6"><p className="display text-2xl">Got it, thank you</p><p className="mt-2">Someone from the front desk will reply within one working day.</p></div>;
  const props = (name: string) => ({ id: `c-${name}`, name, className: "field mt-1.5", defaultValue: state.values?.[name], "aria-invalid": Boolean(state.fields?.[name]), "aria-describedby": state.fields?.[name] ? `c-${name}-error` : undefined });
  const error = (name: string) => state.fields?.[name] && <p id={`c-${name}-error`} className="mt-1 font-medium text-red-deep">{state.fields[name]}</p>;
  return (
    // The key remounts the fields after a failed send, so they start from what was entered.
    <form action={action} noValidate key={JSON.stringify(state.values)} className="grid gap-5 sm:grid-cols-2">
      <div><label htmlFor="c-name" className="font-semibold">Name</label><input {...props("name")} autoComplete="name" required />{error("name")}</div>
      <div><label htmlFor="c-email" className="font-semibold">Email</label><input {...props("email")} type="email" autoComplete="email" required />{error("email")}</div>
      <div><label htmlFor="c-phone" className="font-semibold">Phone (optional)</label><input {...props("phone")} type="tel" autoComplete="tel" />{error("phone")}</div>
      <div><label htmlFor="c-topic" className="font-semibold">What&apos;s it about?</label><Dropdown {...props("topic")} className="mt-1.5" options={CONTACT_TOPICS.map((t) => ({ value: t, label: t }))} />{error("topic")}</div>
      <div className="sm:col-span-2"><label htmlFor="c-body" className="font-semibold">Message</label><textarea {...props("body")} rows={6} required />{error("body")}</div>
      {state.error && <p role="alert" className="font-medium text-red-deep sm:col-span-2">{state.error}</p>}
      <p className="text-[0.95rem] text-mute sm:col-span-2">We use this only to answer you. See our <Link href="/legal/privacy" className="link">privacy notice</Link>.</p>
      <div><SubmitButton pendingLabel="Sending…">Send message</SubmitButton></div>
    </form>
  );
}
