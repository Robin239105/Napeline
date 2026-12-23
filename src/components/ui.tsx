import Image from "next/image";
import Link from "next/link";
import type { Post, Service } from "@/db/schema";
import { formatDate, formatDuration, formatMoney } from "@/lib/format";
import type { SettingsData } from "@/lib/settings-schema";
import { breadcrumbSchema, JsonLd } from "./json-ld";

type Money = Pick<SettingsData, "locale" | "currency">;

/** Fills its positioned parent. */
export function Photo({ src, alt, sizes, preload, className = "" }: { src: string; alt: string; sizes: string; preload?: boolean; className?: string }) {
  if (!src) return <div className="absolute inset-0 bg-sky" />;
  return <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className={`object-cover ${className}`} />;
}

export function priceLabel(service: Pick<Service, "price" | "priceFrom">, money: Money) {
  return `${service.priceFrom ? "from " : ""}${formatMoney(service.price, money)}`;
}

/** The salon's menu: every line is a link to that service. */
export function PriceList({ services, money }: { services: Service[]; money: Money }) {
  return (
    <ul className="border-t border-ink/20">
      {services.map((s) => (
        <li key={s.id} className="border-b border-ink/20">
          <Link href={`/services/${s.slug}`} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-5 transition-[padding,background-color] duration-300 ease-comb hover:bg-sky-soft hover:px-4 sm:grid-cols-[minmax(0,17rem)_1fr_auto]">
            <span className="display text-[1.6rem] leading-tight">{s.name}</span>
            <span className="order-last col-span-2 text-mute sm:order-none sm:col-span-1">{s.summary}</span>
            <span className="text-right tabular-nums"><span className="block font-semibold">{priceLabel(s, money)}</span><span className="block text-[0.95rem] text-mute">{formatDuration(s.durationMin)}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export type Crumb = { name: string; href: string };

export function Crumbs({ trail }: { trail: Crumb[] }) {
  const all = [{ name: "Home", href: "/" }, ...trail];
  return (
    <nav aria-label="Breadcrumb" className="text-[0.95rem]">
      <ol className="flex flex-wrap gap-x-2">
        {all.map((c, i) => (
          <li key={c.href} className="flex gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i < all.length - 1 ? <Link href={c.href} className="hover:underline">{c.name}</Link> : <span aria-current="page">{c.name}</span>}
          </li>
        ))}
      </ol>
      <JsonLd data={breadcrumbSchema(all)} />
    </nav>
  );
}

export function PageIntro({ trail, title, children }: { trail: Crumb[]; title: string; children?: React.ReactNode }) {
  return (
    <div className="wrap pt-8 pb-12 lg:pb-16">
      <Crumbs trail={trail} />
      <h1 className="display mt-8 max-w-[17ch] text-title text-oxblood lg:mt-12">{title}</h1>
      {children && <div className="mt-6 max-w-[58ch] text-lead text-mute">{children}</div>}
    </div>
  );
}

export function PostTeaser({ post, locale, sizes }: { post: Post; locale: string; sizes: string }) {
  return (
    <article className="group relative">
      <div className="relative aspect-[4/3] overflow-hidden"><Photo src={post.image} alt="" sizes={sizes} className="transition-transform duration-700 ease-comb group-hover:scale-[1.04]" /></div>
      <h3 className="display mt-4 text-[1.6rem] leading-[1.12]"><Link href={`/journal/${post.slug}`} className="after:absolute after:inset-0 group-hover:underline">{post.title}</Link></h3>
      <p className="mt-2 text-mute">{post.excerpt}</p>
      <p className="mt-2 text-[0.95rem] text-mute"><time dateTime={post.publishedOn}>{formatDate(post.publishedOn, locale, { day: "numeric", month: "long", year: "numeric" })}</time></p>
    </article>
  );
}

export function BookBand({ title, href = "/book", label = "Book an appointment", children }: { title: string; href?: string; label?: string; children?: React.ReactNode }) {
  return (
    <section className="bg-sky">
      <div className="wrap flex flex-col gap-8 py-14 md:flex-row md:items-end md:justify-between lg:py-20">
        <div><h2 className="display max-w-[20ch] text-title">{title}</h2>{children && <p className="mt-4 max-w-[52ch] text-lead">{children}</p>}</div>
        <Link href={href} className="btn btn-red shrink-0 px-8 text-lg">{label}</Link>
      </div>
    </section>
  );
}
