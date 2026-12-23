import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { Check, PencilLine, Plus } from "lucide-react";
import { Empty, PageHeader, Thumb } from "@/components/admin/ui";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Journal" };

export default async function JournalPage() {
  await requireUser("owner");
  const { locale } = getSettings();
  const rows = db.select().from(posts).orderBy(desc(posts.publishedOn), desc(posts.id)).all();
  return (
    <>
      <PageHeader title="Journal">
        <Link href="/admin/journal/new" className="btn btn-red"><Plus aria-hidden size={18} /> New article</Link>
      </PageHeader>
      {rows.length === 0 && <Empty>No articles yet.</Empty>}
      <ul className="divide-y divide-line border border-line bg-white empty:hidden">
        {rows.map((post) => (
          <li key={post.id}>
            <Link href={`/admin/journal/${post.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-sky-soft">
              <Thumb src={post.image} className="h-14 w-18" />
              <span className="min-w-0 flex-1 basis-48">
                <span className="block font-semibold">{post.title}</span>
                <span className="block text-sm text-mute"><span className="capitalize">{post.category}</span>, {formatDate(post.publishedOn, locale, { day: "numeric", month: "long", year: "numeric" })}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm">
                {post.published ? <><Check aria-hidden size={16} /> Published</> : <><PencilLine aria-hidden size={16} /> Draft</>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
