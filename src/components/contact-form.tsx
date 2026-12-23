"use client";

import { useActionState } from "react";
import { checkForm } from "@/lib/form-check";
import { Dropdown } from "./dropdown";
import { SampleNote } from "./sample-note";

const TOPICS = ["A booking", "Colour or a big change", "Weddings and groups", "Working with us", "Something else"];
type State = { done?: boolean; fields?: Record<string, string>; values?: Record<string, string> };

function send(_: State, form: FormData): State {
  const fields = checkForm(form, ["name", "email", "topic", "body"]);
  if (!Object.keys(fields).length) return { done: true };
  return { fields, values: Object.fromEntries([...form].map(([k, v]) => [k, String(v)])) };
}

export function ContactForm() {
  const [state, action] = useActionState(send, {});
  if (state.done) return <div role="status" className="bg-sky p-6"><p className="display text-2xl">Thank you, that&apos;s everything we need</p><div className="mt-2"><SampleNote /></div></div>;
  const props = (name: string) => ({ id: `c-${name}`, name, className: "field mt-1.5", defaultValue: state.values?.[name], "aria-invalid": Boolean(state.fields?.[name]), "aria-describedby": state.fields?.[name] ? `c-${name}-error` : undefined });
  const error = (name: string) => state.fields?.[name] && <p id={`c-${name}-error`} className="mt-1 font-medium text-red-deep">{state.fields[name]}</p>;
  return (
    // The key remounts the fields after a failed send, so they start from what was entered.
    <form action={action} noValidate key={JSON.stringify(state.values)} className="grid gap-5 sm:grid-cols-2">
      <div><label htmlFor="c-name" className="font-semibold">Name</label><input {...props("name")} autoComplete="name" required />{error("name")}</div>
      <div><label htmlFor="c-email" className="font-semibold">Email</label><input {...props("email")} type="email" autoComplete="email" required />{error("email")}</div>
      <div><label htmlFor="c-phone" className="font-semibold">Phone (optional)</label><input {...props("phone")} type="tel" autoComplete="tel" />{error("phone")}</div>
      <div><label htmlFor="c-topic" className="font-semibold">What&apos;s it about?</label><Dropdown {...props("topic")} className="mt-1.5" options={TOPICS.map((t) => ({ value: t, label: t }))} />{error("topic")}</div>
      <div className="sm:col-span-2"><label htmlFor="c-body" className="font-semibold">Message</label><textarea {...props("body")} rows={6} required />{error("body")}</div>
      {state.fields && <p role="alert" className="font-medium text-red-deep sm:col-span-2">Please check the highlighted fields.</p>}
      <div><button className="btn btn-red px-8">Send message</button></div>
    </form>
  );
}
