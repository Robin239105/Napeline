"use client";

import { useEffect, useState } from "react";
import { createDeskBooking, moveBooking } from "@/app/admin/_actions/bookings";
import { ActionForm, Checkbox, Field, Select, TextArea, useFormState } from "./form";
import { TimePicker } from "./time-picker";
import { Section } from "./ui";

type ServiceOption = { id: number; name: string; category: string; isAddon: boolean; detail: string };
type StaffOption = { id: number; name: string; serviceIds: number[] };
type Client = { id: number; name: string; email: string; phone: string };

const staffOptions = (team: { id: number; name: string }[]) => [{ value: "", label: "Anyone who is free" }, ...team.map((s) => ({ value: String(s.id), label: s.name }))];
const CATEGORY_LABEL: Record<string, string> = { hair: "Hair", barber: "Barber", beauty: "Beauty" };

export function BookingForm({ services, team, today, emails, preset }: { emails: boolean; services: ServiceOption[]; team: StaffOption[]; today: string; preset: { date: string; start?: number; staffId?: number; client?: Client } }) {
  const [serviceId, setServiceId] = useState(0);
  const [addonIds, setAddonIds] = useState<number[]>([]);
  const [staffId, setStaffId] = useState(preset.staffId ?? 0);

  // Arriving from someone's column in the diary narrows the menu to what they do.
  const person = team.find((s) => s.id === preset.staffId);
  const bookable = services.filter((s) => !s.isAddon && (!person || person.serviceIds.includes(s.id)));
  const service = services.find((s) => s.id === serviceId);
  const addons = services.filter((s) => s.isAddon && s.category === service?.category);
  const able = team.filter((s) => !service || s.serviceIds.includes(service.id));
  const chosenStaff = able.some((s) => s.id === staffId) ? staffId : 0;

  const query = service && new URLSearchParams([["service", String(serviceId)], ["staff", chosenStaff ? String(chosenStaff) : ""], ...addonIds.map((id) => ["addon", String(id)])]).toString();

  return (
    <ActionForm action={createDeskBooking} submit="Book appointment">
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Section title="Appointment">
          <div className="space-y-4">
            <Select
              label="Service"
              name="serviceId"
              value={serviceId ? String(serviceId) : ""}
              onChange={(value) => {
                setServiceId(Number(value));
                setAddonIds([]);
              }}
              hint={person && `Showing what ${person.name} does.`}
              placeholder="Choose a service"
              options={Object.entries(CATEGORY_LABEL).flatMap(([category, group]) => bookable.filter((s) => s.category === category).map((s) => ({ value: String(s.id), label: `${s.name} (${s.detail})`, group })))}
            />
            {addons.length > 0 && (
              <fieldset>
                <legend className="font-medium">Add-ons</legend>
                {addons.map((s) => (
                  <Checkbox
                    key={s.id}
                    name="addonIds"
                    value={s.id}
                    checked={addonIds.includes(s.id)}
                    onChange={(e) => setAddonIds(e.target.checked ? [...addonIds, s.id] : addonIds.filter((id) => id !== s.id))}
                    label={`${s.name} (${s.detail})`}
                  />
                ))}
              </fieldset>
            )}
            <Select label="With" name="staffId" value={chosenStaff ? String(chosenStaff) : ""} onChange={(value) => setStaffId(Number(value))} options={staffOptions(able)} />
            <TimePicker query={query ?? null} date={preset.date} start={preset.start} today={today} />
          </div>
        </Section>
        <Section title="Client">
          <ClientFields client={preset.client} />
          <TextArea label="Note" name="note" hint="Allergies, inspiration, anything the team should know. The client may see this." className="mt-4" />
        </Section>
      </div>
      <p className="mt-6 text-mute">Desk bookings don&apos;t take a deposit. {emails ? "The client gets a confirmation email and reminders." : "Email isn't connected yet, so the client won't get a confirmation."}</p>
    </ActionForm>
  );
}

function ClientFields({ client }: { client?: Client }) {
  const [type, setType] = useState<"existing" | "new">("existing");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; clients: Client[] }>({ q: "", clients: [] });
  const [chosen, setChosen] = useState(client);
  const error = useFormState().fields?.customerId;
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/admin/find-clients?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((r) => r.json())
        .then((r: { clients?: Client[] }) => setFound({ q: term, clients: r.clients ?? [] }))
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  return (
    <>
      <fieldset className="mb-4 flex flex-wrap gap-x-6">
        <legend className="sr-only">Is this client new?</legend>
        {(["existing", "new"] as const).map((value) => (
          <label key={value} className="flex min-h-11 items-center gap-2.5">
            <input type="radio" name="clientType" value={value} checked={type === value} onChange={() => setType(value)} className="size-5 accent-oxblood" />
            {value === "existing" ? "Existing client" : "New client"}
          </label>
        ))}
      </fieldset>
      {type === "new" ? (
        <div className="space-y-4">
          <Field label="Name" name="name" autoComplete="off" />
          <Field label="Email" name="email" type="email" autoComplete="off" hint="Confirmation and reminders go here." />
          <Field label="Phone (optional)" name="phone" type="tel" autoComplete="off" />
          <Checkbox name="marketing" label="They asked to hear about news and offers" />
        </div>
      ) : chosen ? (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-sky-soft p-4">
          <input type="hidden" name="customerId" value={chosen.id} />
          <p className="min-w-0 wrap-anywhere">
            <span className="block font-semibold">{chosen.name}</span>
            <span className="block text-sm">{chosen.email}</span>
            <span className="block text-sm">{chosen.phone}</span>
          </p>
          <button type="button" className="link min-h-11" onClick={() => setChosen(undefined)}>Choose someone else</button>
        </div>
      ) : (
        <>
          <Field
            label="Find a client"
            name="customerId"
            type="search"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            hint="Type part of a name, email or phone number."
          />
          <div aria-live="polite">
            {term.length >= 2 && found.q === term && found.clients.length === 0 && !error && <p className="mt-3">Nobody matches. Add them as a new client.</p>}
          </div>
          {term.length >= 2 && found.clients.length > 0 && (
            <ul className="mt-3 divide-y divide-line border border-line">
              {found.clients.map((c) => (
                <li key={c.id}>
                  <button type="button" className="block min-h-11 w-full px-4 py-2 text-left wrap-anywhere hover:bg-sky-soft" onClick={() => setChosen(c)}>
                    <span className="font-medium">{c.name}</span> <span className="block text-sm text-mute">{[c.email, c.phone].filter(Boolean).join(", ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

export function MoveForm({ bookingId, team, staffId, date, start, today }: { bookingId: number; team: { id: number; name: string }[]; staffId: number; date: string; start: number; today: string }) {
  const [person, setPerson] = useState(team.some((s) => s.id === staffId) ? String(staffId) : "");
  return (
    <ActionForm action={moveBooking.bind(null, bookingId)} submit="Move appointment" className="space-y-4">
      <Select label="With" name="staffId" value={person} onChange={setPerson} className="max-w-sm" options={staffOptions(team)} />
      <TimePicker query={`booking=${bookingId}&staff=${person}`} date={date < today ? today : date} start={start} today={today} />
    </ActionForm>
  );
}
