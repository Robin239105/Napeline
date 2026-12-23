import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { businessId, JsonLd } from "@/components/json-ld";
import { Prose } from "@/components/prose";
import { BookBand, Crumbs, Photo, PostTeaser } from "@/components/ui";
import { getPost } from "@/lib/content";
import { DEPARTMENTS } from "@/lib/departments";
import { formatDate } from "@/lib/format";
import { siteUrl } from "@/lib/payments";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const found = getPost((await params).slug);
  if (!found) return {};
  const { post, author } = found;
  return { title: post.title, description: post.excerpt, alternates: { canonical: `/journal/${post.slug}` }, openGraph: { type: "article", title: post.title, description: post.excerpt, publishedTime: post.publishedOn, authors: author ? [author.name] : undefined, images: post.image ? [post.image] : undefined } };
}

export default async function PostPage({ params }: PageProps<"/journal/[slug]">) {
  const found = getPost((await params).slug);
  if (!found) notFound();
  const { post, author, more } = found;
  const { locale } = getSettings();
  return (
    <>
      <article className="wrap pt-8 pb-20">
        <Crumbs trail={[{ name: "Journal", href: "/journal" }, { name: post.title, href: `/journal/${post.slug}` }]} />
        <h1 className="display mt-8 max-w-[20ch] text-title text-oxblood lg:mt-12">{post.title}</h1>
        <p className="mt-5 text-mute">{author && <>By {author.active ? <Link href={`/team/${author.slug}`} className="link text-ink">{author.name}</Link> : author.name}, {author.role.toLowerCase()}. </>}<time dateTime={post.publishedOn}>{formatDate(post.publishedOn, locale, { day: "numeric", month: "long", year: "numeric" })}</time></p>
        {post.image && <div className="relative mt-10 aspect-[16/10] overflow-hidden lg:aspect-[2/1]"><Photo src={post.image} alt={post.imageAlt} sizes="(min-width: 1440px) 82rem, 100vw" preload /></div>}
        <div className="mx-auto mt-12 max-w-[42rem]"><p className="display mb-8 text-heading">{post.excerpt}</p><Prose text={post.body} /></div>
      </article>
      <BookBand title={`Rather have us do it?`} href={`/${post.category}`} label={`See ${DEPARTMENTS[post.category].name.toLowerCase()} services`} />
      {more.length > 0 && <section aria-labelledby="more" className="wrap py-20"><h2 id="more" className="display text-heading">Read next</h2><div className="mt-8 grid gap-10 sm:grid-cols-2">{more.map((p) => <PostTeaser key={p.id} post={p} locale={locale} sizes="(min-width: 640px) 47vw, 100vw" />)}</div></section>}
      <JsonLd data={{ "@type": "BlogPosting", headline: post.title, description: post.excerpt, datePublished: post.publishedOn, image: post.image ? siteUrl() + post.image : undefined, mainEntityOfPage: `${siteUrl()}/journal/${post.slug}`, author: author ? { "@type": "Person", name: author.name, url: `${siteUrl()}/team/${author.slug}` } : { "@id": businessId() }, publisher: { "@id": businessId() } }} />
    </>
  );
}
