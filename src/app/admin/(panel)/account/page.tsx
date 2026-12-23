import type { Metadata } from "next";
import { ActionForm, Field } from "@/components/admin/form";
import { PageHeader, Section } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { changeOwnPassword } from "../../_actions/auth";

export const metadata: Metadata = { title: "Change my password" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Change my password" />
      <Section title={user.email} className="max-w-xl">
        <ActionForm action={changeOwnPassword} submit="Change password" className="space-y-4" clearOnSuccess>
          <Field label="Current password" name="current" type="password" autoComplete="current-password" />
          <Field label="New password" name="next" type="password" autoComplete="new-password" hint="At least 10 characters." />
          <Field label="New password again" name="repeat" type="password" autoComplete="new-password" />
        </ActionForm>
      </Section>
    </>
  );
}
