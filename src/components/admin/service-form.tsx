"use client";

import { useState } from "react";
import { saveService } from "@/app/admin/_actions/services";
import type { Service } from "@/db/schema";
import { DEPARTMENT_OPTIONS } from "./content-forms";
import { ActionForm, Checkbox, Field, ImageField, Select, TextArea } from "./form";
import { Section } from "./ui";

/** Add-ons have no page of their own, so choosing that kind drops the fields only a page needs. */
export function ServiceForm({ service, price, currency, team, staffIds }: { service?: Service; price?: string; currency: string; team: { id: number; name: string }[]; staffIds: number[] }) {
  const [kind, setKind] = useState(service?.isAddon ? "addon" : "service");
  const page = kind === "service";
  return (
    <ActionForm action={saveService.bind(null, service?.id ?? null)} submit={service ? "Save changes" : "Add to the menu"}>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Section title="The basics">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Type" name="kind" value={kind} onChange={setKind} hint={page ? "Has its own page and can be booked." : "Extends another service in the same department."} options={[{ value: "service", label: "Service" }, { value: "addon", label: "Add-on" }]} />
            <Select label="Department" name="category" defaultValue={service?.category ?? "hair"} options={DEPARTMENT_OPTIONS} />
            <Field label="Name" name="name" defaultValue={service?.name} className="sm:col-span-2" />
            <Field label="Short summary" name="summary" defaultValue={service?.summary} hint="One line, shown on the menu." className="sm:col-span-2" />
            <Field label={`Price (${currency})`} name="price" inputMode="decimal" defaultValue={price} />
            <Field label={page ? "Length (minutes)" : "Extra time (minutes)"} name="durationMin" inputMode="numeric" defaultValue={service?.durationMin} />
            <Checkbox name="priceFrom" defaultChecked={service?.priceFrom} label={'Show as "from" this price'} />
            {page && <Field label="Clean-down (minutes)" name="bufferMin" inputMode="numeric" defaultValue={service?.bufferMin ?? 0} hint="Kept free afterwards. Clients don't see it." />}
          </div>
          <div className="mt-4 border-t border-line pt-3">
            <Checkbox name="active" defaultChecked={service?.active ?? true} label="On the menu" hint="Untick to hide it from the website and the desk." />
            {page && <Checkbox name="featured" defaultChecked={service?.featured} label="Feature on the home page" />}
          </div>
        </Section>
        {page && (
          <Section title="Who does this">
            {staffIds.length === 0 && <p className="mb-2">Nobody yet. Clients can&apos;t book it until you choose someone.</p>}
            <div className="grid sm:grid-cols-2">
              {team.map((s) => <Checkbox key={s.id} name="staffIds" value={s.id} defaultChecked={staffIds.includes(s.id)} label={s.name} />)}
            </div>
          </Section>
        )}
        {page && (
          <Section title="On its page">
            <div className="space-y-4">
              <TextArea label="Description" name="description" rows={6} defaultValue={service?.description} hint="Leave an empty line between paragraphs." />
              <TextArea label="What's included" name="includes" rows={4} defaultValue={service?.includes.join("\n")} hint="One per line." />
              <TextArea label="Aftercare" name="aftercare" rows={4} defaultValue={service?.aftercare} />
              <Field label="Web address" name="slug" defaultValue={service?.slug} hint={service ? "Changing this breaks links people have saved." : "Leave empty to make one from the name."} />
            </div>
          </Section>
        )}
        {page && (
          <Section title="Photo">
            <ImageField label="Photo" name="image" altName="imageAlt" value={service?.image ?? ""} alt={service?.imageAlt ?? ""} />
          </Section>
        )}
      </div>
    </ActionForm>
  );
}
