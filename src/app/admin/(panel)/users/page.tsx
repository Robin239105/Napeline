import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { ActionForm, ConfirmButton, Field, Select } from "@/components/admin/form";
import { PageHeader, Section } from "@/components/admin/ui";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { addUser, changeRole, removeUser, resetPassword } from "../../_actions/salon";

export const metadata: Metadata = { title: "Logins" };

const ROLE_HINT = "Desk covers the diary, bookings, clients and messages. Owner covers everything.";

const ROLES = [{ value: "desk", label: "Desk" }, { value: "owner", label: "Owner" }];

export default async function UsersPage() {
  const me = await requireUser("owner");
  const rows = db.select({ id: users.id, name: users.name, email: users.email, role: users.role }).from(users).orderBy(asc(users.name)).all();
  return (
    <>
      <PageHeader title="Logins" />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_24rem]">
        <ul className="min-w-0 divide-y divide-line border border-line bg-white">
          {rows.map((u) => (
            <li key={u.id} className="p-4 sm:p-5">
              <h2 className="font-semibold">{u.name}{u.id === me.id && " (you)"}</h2>
              <p className="wrap-anywhere">{u.email}</p>
              <p className="text-sm text-mute">{u.role === "owner" ? "Owner" : "Desk"}</p>
              {u.id === me.id ? (
                <Link href="/admin/account" className="link inline-flex min-h-11 items-center">Change my password</Link>
              ) : (
                <details>
                  <summary className="link inline-flex min-h-11 items-center">Change or remove</summary>
                  <div className="grid items-start gap-8 pt-3 md:grid-cols-2">
                    <ActionForm action={changeRole.bind(null, u.id)} submit="Change access">
                      <Select label="Access" name="role" defaultValue={u.role} hint={ROLE_HINT} options={ROLES} />
                    </ActionForm>
                    <ActionForm action={resetPassword.bind(null, u.id)} submit="Set password" clearOnSuccess>
                      <Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters. Signs them out everywhere." />
                    </ActionForm>
                    <div>
                      <ConfirmButton action={removeUser.bind(null, u.id)} label="Remove login" title={`Remove ${u.name}'s login?`} confirm="Remove login">
                        <p>They&apos;re signed out straight away and can&apos;t get back in.</p>
                      </ConfirmButton>
                    </div>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
        <Section title="Add a login">
          <ActionForm action={addUser} submit="Add login" clearOnSuccess className="space-y-4">
            <Field label="Name" name="name" autoComplete="off" />
            <Field label="Email" name="email" type="email" autoComplete="off" />
            <Select label="Access" name="role" defaultValue="desk" hint={ROLE_HINT} options={ROLES} />
            <Field label="Password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters. Ask them to change it once they're in." />
          </ActionForm>
        </Section>
      </div>
    </>
  );
}
