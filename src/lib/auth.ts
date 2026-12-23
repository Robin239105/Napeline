import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users, type User } from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";

const COOKIE = "napeline_session";
const SESSION_MS = 14 * 24 * 3_600_000;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

// Compared against when the email is unknown, so timing doesn't reveal which accounts exist.
const decoy = hashPassword(randomBytes(16).toString("hex"));

export async function signIn(email: string, password: string) {
  const user = db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).get();
  const valid = await verifyPassword(password, user?.passwordHash ?? (await decoy));
  if (!user || !valid) return false;
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_MS;
  db.insert(sessions).values({ tokenHash: digest(token), userId: user.id, expiresAt }).run();
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://"),
    path: "/",
    expires: expiresAt,
  });
  return true;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db.delete(sessions).where(eq(sessions.tokenHash, digest(token))).run();
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, digest(token)), gt(sessions.expiresAt, Date.now())))
    .get();
  return row?.user ?? null;
});

/** Call at the top of every admin page and every admin action: layouts alone don't protect actions. */
export async function requireUser(role?: "owner") {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (role === "owner" && user.role !== "owner") redirect("/admin");
  return user;
}
