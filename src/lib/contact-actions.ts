"use server";

import { z } from "zod";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { CONTACT_TOPICS } from "./contact-topics";
import { allow } from "./rate-limit";

export type ContactState = { error?: string; fields?: Record<string, string>; values?: Record<string, string>; done?: boolean };

const input = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(80),
  email: z.email("Please check this email address").max(160),
  phone: z.string().trim().max(25),
  topic: z.enum(CONTACT_TOPICS, "Please choose a topic"),
  body: z.string().trim().min(10, "Please add a little more detail").max(3000, "Please keep this under 3,000 characters"),
});

export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  const values = Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string"));
  const parsed = input.safeParse(values);
  if (!parsed.success) return { error: "Please check the highlighted fields.", values, fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  if (!(await allow("contact", 4, 15 * 60_000))) return { error: "That's a lot of messages in a short time. Please call us instead.", values };
  db.insert(messages).values(parsed.data).run();
  return { done: true };
}
