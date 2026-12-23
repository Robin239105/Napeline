import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prose } from "@/components/prose";
import { Crumbs } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { legalPages } from "@/lib/legal";
import { salon } from "@/content/salon";

const find = (slug: string) => {
  const pages = legalPages(salon);
  return Object.hasOwn(pages, slug) ? pages[slug] : null;
};

export const generateStaticParams = () => Object.keys(legalPages(salon)).map((slug) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = find(slug);
  return page ? { title: page.title, description: page.description, alternates: { canonical: `/legal/${slug}` } } : {};
}

export default async function LegalPage({ params }: PageProps<"/legal/[slug]">) {
  const { slug } = await params;
  const page = find(slug);
  if (!page) notFound();
  return (
    <div className="wrap pt-8 pb-24">
      <Crumbs trail={[{ name: page.title, href: `/legal/${slug}` }]} />
      <h1 className="display mt-8 max-w-[18ch] text-title text-oxblood lg:mt-12">{page.title}</h1>
      <p className="mt-4 mb-12 text-mute">Last updated {formatDate(page.updated, salon.locale, { day: "numeric", month: "long", year: "numeric" })}</p>
      <Prose text={page.body} />
    </div>
  );
}
