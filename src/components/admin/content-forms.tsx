import { saveLook, savePost } from "@/app/admin/_actions/content";
import type { Look, Post } from "@/db/schema";
import { ActionForm, Checkbox, DateField, Field, ImageField, Select, TextArea } from "./form";
import { Section } from "./ui";

type Option = { id: number; name: string };
const withNone = (none: string, list: Option[]) => [{ value: "", label: none }, ...list.map((o) => ({ value: String(o.id), label: o.name }))];
export const DEPARTMENT_OPTIONS = [{ value: "hair", label: "Hair" }, { value: "barber", label: "Barber" }, { value: "beauty", label: "Beauty" }];

const Department = ({ value }: { value?: string }) => (
  <Select label="Department" name="category" defaultValue={value ?? "hair"} options={DEPARTMENT_OPTIONS} />
);

export function LookForm({ look, services, team }: { look?: Look; services: Option[]; team: Option[] }) {
  return (
    <ActionForm action={saveLook.bind(null, look?.id ?? null)} submit={look ? "Save changes" : "Add to the lookbook"}>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Section title="Photo">
          <ImageField label="Photo" name="image" altName="imageAlt" value={look?.image ?? ""} alt={look?.imageAlt ?? ""} />
        </Section>
        <Section title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" name="title" defaultValue={look?.title} className="sm:col-span-2" />
            <Department value={look?.category} />
            <Select label="Service" name="serviceId" defaultValue={String(look?.serviceId ?? "")} hint="Lets people book this look." options={withNone("None", services)} />
            <Select label="Done by" name="staffId" defaultValue={String(look?.staffId ?? "")} options={withNone("Nobody named", team)} />
            <Checkbox name="active" defaultChecked={look?.active ?? true} label="Show on the website" className="sm:col-span-2" />
          </div>
        </Section>
      </div>
    </ActionForm>
  );
}

export function PostForm({ post, team, today }: { post?: Post; team: Option[]; today: string }) {
  return (
    <ActionForm action={savePost.bind(null, post?.id ?? null)} submit={post ? "Save changes" : "Save article"}>
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_28rem]">
        <Section title="Article">
          <div className="space-y-4">
            <Field label="Title" name="title" defaultValue={post?.title} />
            <TextArea label="Summary" name="excerpt" rows={2} defaultValue={post?.excerpt} hint="Shown in the list and in search results." />
            <TextArea
              label="Article"
              name="body"
              rows={22}
              defaultValue={post?.body}
              hint={'Leave an empty line between paragraphs. Start a line with "## " for a heading or "- " for a list item. Put **two stars** around words to make them bold.'}
            />
          </div>
        </Section>
        <div className="space-y-6">
          <Section title="Publishing">
            <div className="space-y-4">
              <Checkbox name="published" defaultChecked={post?.published} label="Published" hint="Untick to keep it as a draft only the team can see." />
              <DateField label="Date" name="publishedOn" defaultValue={post?.publishedOn ?? today} />
              <Department value={post?.category} />
              <Select label="Written by" name="staffId" defaultValue={String(post?.staffId ?? "")} options={withNone("The salon", team)} />
              <Field label="Web address" name="slug" defaultValue={post?.slug} hint={post ? "Changing this breaks links people have saved." : "Leave empty to make one from the title."} />
            </div>
          </Section>
          <Section title="Photo">
            <ImageField label="Main photo" name="image" altName="imageAlt" value={post?.image ?? ""} alt={post?.imageAlt ?? ""} />
          </Section>
        </div>
      </div>
    </ActionForm>
  );
}
