"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { FormState } from "@/components/admin/form-state";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { requireUser, signIn, signOut } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow } from "@/lib/rate-limit";
import { failure, fieldError, password, required } from "../_lib/input";

const credentials = z.object({ email: z.string().max(200), password: z.string().max(200) });
const wrong: FormState = { error: "That email and password don't match. Please try again." };

export async function signInAction(_prev: FormState, data: FormData): Promise<FormState> {
  if (!(await allow("admin-login", 10, 15 * 60_000))) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  const input = credentials.safeParse(Object.fromEntries(data));
  if (!input.success || !(await signIn(input.data.email, input.data.password))) return wrong;
  redirect("/admin");
}

export async function signOutAction() {
  await signOut();
  redirect("/admin/login");
}

const passwordForm = z.object({ current: required("Enter your current password."), next: password, repeat: z.string() }).refine((v) => v.next === v.repeat, {
  path: ["repeat"],
  message: "This doesn't match the new password.",
});

export async function changeOwnPassword(_prev: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await allow("admin-password", 10, 15 * 60_000))) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  const input = passwordForm.safeParse(Object.fromEntries(data));
  if (!input.success) return failure(input.error);
  if (!(await verifyPassword(input.data.current, user.passwordHash))) return fieldError("current", "That isn't your current password.");
  const passwordHash = await hashPassword(input.data.next);
  db.transaction((tx) => {
    tx.update(users).set({ passwordHash }).where(eq(users.id, user.id)).run();
    tx.delete(sessions).where(eq(sessions.userId, user.id)).run();
  });
  // Every device was signed out; this one gets a fresh session.
  await signIn(user.email, input.data.next);
  return { ok: "Password changed. Other devices are signed out." };
}
