import type { Metadata } from "next";
import { asc, desc } from "drizzle-orm";
import { Mail, MailOpen } from "lucide-react";
import { ActionButton, ConfirmButton } from "@/components/admin/form";
import { Empty, PageHeader, smallButton } from "@/components/admin/ui";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { deleteMessage, setMessageRead } from "../../_actions/content";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  await requireUser();
  const { locale, timeZone, salonName } = getSettings();
  const rows = db.select().from(messages).orderBy(asc(messages.read), desc(messages.createdAt)).limit(200).all();
  return (
    <>
      <PageHeader title="Messages" />
      {rows.length === 0 && <Empty>No messages. Anything sent from the contact page lands here.</Empty>}
      <ul className="divide-y divide-line border border-line bg-white empty:hidden">
        {rows.map((m) => (
          <li key={m.id} className={`p-4 sm:p-5 ${m.read ? "" : "bg-sky-soft"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="font-semibold wrap-anywhere">{m.topic}, from {m.name}</h2>
              <p className="inline-flex items-center gap-1.5 text-sm">
                {m.read ? <><MailOpen aria-hidden size={16} /> Read</> : <><Mail aria-hidden size={16} /> Unread</>}
              </p>
            </div>
            <p className="text-sm wrap-anywhere text-mute">
              {[m.email, m.phone, new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone }).format(m.createdAt)].filter(Boolean).join(", ")}
            </p>
            <p className="mt-2 max-w-[70ch] whitespace-pre-line wrap-anywhere">{m.body}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Your message to ${salonName}`)}`} className={smallButton}>Reply by email</a>
              <ActionButton action={setMessageRead.bind(null, m.id, !m.read)}>{m.read ? "Mark as unread" : "Mark as read"}</ActionButton>
              <ConfirmButton action={deleteMessage.bind(null, m.id)} label="Delete" title={`Delete the message from ${m.name}?`} confirm="Delete">
                <p>This can&apos;t be undone.</p>
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
