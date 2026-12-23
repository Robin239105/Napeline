import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Field } from "@/components/admin/form";
import { currentUser } from "@/lib/auth";
import { signInAction } from "../_actions/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center bg-oxblood p-5">
      <div className="w-full max-w-md bg-white p-7 sm:p-10">
        <p className="display text-4xl leading-none text-oxblood">Napeline</p>
        <h1 className="mt-6 mb-5 text-xl font-semibold">Sign in to the salon admin</h1>
        <ActionForm action={signInAction} submit="Sign in" className="space-y-4">
          <Field label="Email" name="email" type="email" autoComplete="username" required />
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        </ActionForm>
      </div>
    </main>
  );
}
