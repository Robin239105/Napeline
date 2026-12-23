import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { Check, Clock } from "lucide-react";
import { ActionButton, ActionForm, Checkbox, ConfirmButton, Field, Select, TextArea } from "@/components/admin/form";
import { Empty, PageHeader, Section } from "@/components/admin/ui";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { addReview, deleteReview, setReviewPublished } from "../../_actions/content";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  await requireUser("owner");
  const { locale, timeZone } = getSettings();
  // Unapproved reviews first: they are the ones that need a decision.
  const rows = db.select().from(reviews).orderBy(asc(reviews.published), desc(reviews.createdAt), desc(reviews.id)).all();
  return (
    <>
      <PageHeader title="Reviews" />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          {rows.length === 0 && <Empty>No reviews yet. Clients are asked for one after each visit.</Empty>}
          <ul className="divide-y divide-line border border-line bg-white empty:hidden">
            {rows.map((r) => (
              <li key={r.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 className="font-semibold">{r.name}, {r.rating} out of 5</h2>
                  <p className="inline-flex items-center gap-1.5 text-sm">
                    {r.published ? <><Check aria-hidden size={16} /> On the website</> : <><Clock aria-hidden size={16} /> Not shown</>}
                  </p>
                </div>
                <p className="text-sm text-mute">
                  {[r.service, new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(r.createdAt)].filter(Boolean).join(", ")}
                  {r.bookingId && <>, <Link href={`/admin/bookings/${r.bookingId}`} className="link">from this booking</Link></>}
                </p>
                <p className="mt-2 max-w-[70ch] whitespace-pre-line wrap-anywhere">{r.body}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <ActionButton action={setReviewPublished.bind(null, r.id, !r.published)}>{r.published ? "Hide" : "Approve"}</ActionButton>
                  <ConfirmButton action={deleteReview.bind(null, r.id)} label="Delete" title={`Delete the review from ${r.name}?`} confirm="Delete">
                    <p>This can&apos;t be undone. To take it off the website for now, hide it instead.</p>
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <Section title="Add a review">
          <ActionForm action={addReview} submit="Add review" clearOnSuccess className="space-y-4">
            <p className="text-sm text-mute">For feedback a client gave you in person or by email. Use their own words, with their permission.</p>
            <Field label="Name to show" name="name" />
            <Select label="Rating" name="rating" defaultValue="5" options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} out of 5` }))} />
            <Field label="Service (optional)" name="service" />
            <TextArea label="What they said" name="body" rows={5} />
            <Checkbox name="published" defaultChecked label="Show on the website" />
          </ActionForm>
        </Section>
      </div>
    </>
  );
}
