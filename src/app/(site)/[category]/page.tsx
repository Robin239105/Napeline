import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookBand, Crumbs, Photo, PriceList } from "@/components/ui";
import { CATEGORIES, type Category } from "@/content/types";
import { listLooks, listServices } from "@/lib/content";
import { DEPARTMENTS } from "@/lib/departments";
import { salon } from "@/content/salon";

const parse = (value: string) => CATEGORIES.find((c) => c === value) as Category | undefined;

export const generateStaticParams = () => CATEGORIES.map((category) => ({ category }));

export async function generateMetadata({ params }: PageProps<"/[category]">): Promise<Metadata> {
  const category = parse((await params).category);
  if (!category) return {};
  const d = DEPARTMENTS[category];
  return { title: d.seoTitle, description: d.description, alternates: { canonical: `/${category}` }, openGraph: { title: d.seoTitle, description: d.description, images: [d.image] } };
}

export default async function DepartmentPage({ params }: PageProps<"/[category]">) {
  const category = parse((await params).category);
  if (!category) notFound();
  const d = DEPARTMENTS[category];
  const s = salon;
  const looks = listLooks().filter((l) => l.look.category === category).slice(0, 3);
  return (
    <>
      <div className="grid lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col px-[clamp(1.25rem,4vw,4rem)] pt-8 pb-14 lg:pb-20">
          <Crumbs trail={[{ name: d.name, href: `/${category}` }]} />
          <div className="mt-auto pt-14"><h1 className="display text-title text-oxblood">{d.title}</h1><p className="mt-6 max-w-[52ch] text-lead text-mute">{d.intro}</p></div>
        </div>
        <div className="relative min-h-[26rem] lg:min-h-[40rem]"><Photo src={d.image} alt={d.alt} sizes="(min-width: 1024px) 45vw, 100vw" preload /></div>
      </div>
      <section aria-labelledby="menu" className="wrap grid gap-10 py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div><h2 id="menu" className="display text-heading">Services and prices</h2><div className="mt-8 border-l-4 border-red pl-5"><h3 className="font-semibold">{d.note.heading}</h3><p className="mt-1 max-w-[40ch] text-mute">{d.note.body}</p></div></div>
        <PriceList services={listServices(category)} money={s} />
      </section>
      {looks.length > 0 && (
        <section aria-labelledby="recent" className="wrap pb-20"><h2 id="recent" className="display text-heading">From the lookbook</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">{looks.map(({ look }) => <figure key={look.id}><div className="relative aspect-[3/4] overflow-hidden"><Photo src={look.image} alt={look.imageAlt} sizes="(min-width: 640px) 31vw, 100vw" /></div><figcaption className="mt-2">{look.title}</figcaption></figure>)}</div>
        </section>
      )}
      <BookBand title={`Book ${d.name.toLowerCase()}`} />
    </>
  );
}
