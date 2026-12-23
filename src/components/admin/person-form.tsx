import { savePerson } from "@/app/admin/_actions/team";
import { CATEGORIES, type Staff } from "@/db/schema";
import { ActionForm, Checkbox, Field, ImageField, TextArea } from "./form";
import { Section } from "./ui";

export function PersonForm({ person, services, serviceIds }: { person?: Staff; services: { id: number; name: string; category: string }[]; serviceIds: number[] }) {
  return (
    <ActionForm action={savePerson.bind(null, person?.id ?? null)} submit={person ? "Save profile" : "Add to the team"}>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Section title="Profile">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" defaultValue={person?.name} />
            <Field label="Job title" name="role" defaultValue={person?.role} />
            <TextArea label="About them" name="bio" rows={5} defaultValue={person?.bio} className="sm:col-span-2" />
            <TextArea label="Known for" name="specialities" rows={3} defaultValue={person?.specialities.join("\n")} hint="One per line." className="sm:col-span-2" />
            <Field label="Web address" name="slug" defaultValue={person?.slug} hint={person ? "Changing this breaks links people have saved." : "Leave empty to make one from the name."} className="sm:col-span-2" />
            <Checkbox name="active" defaultChecked={person?.active ?? true} label="Working here" hint="Untick to take them off the website and stop new bookings." className="sm:col-span-2" />
          </div>
        </Section>
        <div className="space-y-6">
          <Section title="Photo">
            <ImageField label="Portrait" name="photo" altName="photoAlt" value={person?.photo ?? ""} alt={person?.photoAlt ?? ""} />
          </Section>
          <Section title="Services they do">
            {CATEGORIES.map((category) => (
              <fieldset key={category} className="mb-3">
                <legend className="text-sm text-mute capitalize">{category}</legend>
                <div className="grid sm:grid-cols-2">
                  {services.filter((s) => s.category === category).map((s) => (
                    <Checkbox key={s.id} name="serviceIds" value={s.id} defaultChecked={serviceIds.includes(s.id)} label={s.name} />
                  ))}
                </div>
              </fieldset>
            ))}
          </Section>
        </div>
      </div>
    </ActionForm>
  );
}
