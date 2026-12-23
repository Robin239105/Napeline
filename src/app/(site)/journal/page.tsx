import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Photo, PostTeaser } from "@/components/ui";
import { listPosts } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Journal: hair, barbering and beauty advice",
  description: "Straight answers from working stylists, barbers and beauty artists on colour care, fades, curls, brows and scalp health.",
  alternates: { canonical: "/journal" },
};

export default function JournalPage() {
  const [lead, ...rest] = listPosts();
  const { locale } = getSettings();
  return (
    <>
      <PageIntro trail={[{ name: "Journal", href: "/journal" }]} title="Advice from the chair"><p>The things we end up explaining every week, written down by the people who do the work.</p></PageIntro>
      <div className="wrap pb-24">
        {lead ? (
          <article className="group relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-12">
            <div className="relative aspect-[4/3] overflow-hidden"><Photo src={lead.image} alt={lead.imageAlt} sizes="(min-width: 1024px) 56vw, 100vw" preload /></div>
            <div><h2 className="display text-title"><Link href={`/journal/${lead.slug}`} className="after:absolute after:inset-0 group-hover:underline">{lead.title}</Link></h2><p className="mt-4 text-lead text-mute">{lead.excerpt}</p><p className="mt-4 text-mute"><time dateTime={lead.publishedOn}>{formatDate(lead.publishedOn, locale, { day: "numeric", month: "long", year: "numeric" })}</time></p></div>
          </article>
        ) : <p>No articles yet. Check back soon.</p>}
        <div className="mt-20 grid gap-x-10 gap-y-14 sm:grid-cols-2">{rest.map((p) => <PostTeaser key={p.id} post={p} locale={locale} sizes="(min-width: 640px) 47vw, 100vw" />)}</div>
      </div>
    </>
  );
}
