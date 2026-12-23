import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { businessId, JsonLd } from "@/components/json-ld";
import { Crumbs, Photo, priceLabel, PriceList } from "@/components/ui";
import { getService, listServices, listStaff, nextOpenings, staffByService } from "@/lib/content";
import { DEPARTMENTS } from "@/lib/departments";
import { currencyDigits, formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { siteUrl } from "@/lib/payments";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const service = getService((await params).slug);
  if (!service) return {};
  const s = getSettings();
  const title = `${service.name} in ${s.city}, ${priceLabel(service, s)}`;
  return { title, description: service.summary, alternates: { canonical: `/services/${service.slug}` }, openGraph: { title, description: service.summary, images: service.image ? [service.image] : undefined } };
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const service = getService((await params).slug);
  if (!service) notFound();
  const s = getSettings();
  const d = DEPARTMENTS[service.category];
  const people = listStaff().filter((p) => staffByService()[service.id]?.includes(p.id));
  const openings = nextOpenings(service);
  const others = listServices(service.category).filter((x) => x.id !== service.id).slice(0, 3);
  return (
    <>
      <div className="wrap grid gap-10 pt-8 pb-16 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div className="flex flex-col">
          <Crumbs trail={[{ name: d.name, href: `/${service.category}` }, { name: service.name, href: `/services/${service.slug}` }]} />
          <h1 className="display mt-8 text-title text-oxblood lg:mt-14">{service.name}</h1>
          <p className="mt-5 max-w-[46ch] text-lead text-mute">{service.summary}</p>
          <p className="display mt-8 text-heading">{priceLabel(service, s)}<span className="text-mute">, {formatDuration(service.durationMin)}</span></p>
          <p className="mt-6"><Link href={`/book?service=${service.slug}`} className="btn btn-red px-8 text-lg">Book this</Link></p>
          {openings.length > 0 && (
            <div className="mt-10 border-t border-ink/20 pt-5"><h2 className="font-semibold">Next free</h2>
              <ul className="mt-2 grid gap-1">{openings.map((o) => <li key={o.date}><Link className="link inline-block py-1" href={`/book?service=${service.slug}&date=${o.date}`}>{formatDate(o.date, s.locale)}, from {formatTime(o.start, s.locale)}</Link></li>)}</ul>
            </div>
          )}
        </div>
        <div className="relative min-h-[22rem] overflow-hidden lg:min-h-[42rem]"><Photo src={service.image} alt={service.imageAlt} sizes="(min-width: 1024px) 52vw, 100vw" preload /></div>
      </div>
      <div className="bg-white">
        <div className="wrap grid gap-14 py-16 lg:grid-cols-[1.4fr_1fr] lg:gap-24 lg:py-24">
          <section><h2 className="display text-heading">What to expect</h2><div className="mt-5 grid max-w-[62ch] gap-4 text-lead">{service.description.split(/\n\s*\n/).map((p) => <p key={p}>{p}</p>)}</div></section>
          <div className="grid content-start gap-10">
            {service.includes.length > 0 && <section><h2 className="display text-2xl">Included</h2><ul className="mt-3">{service.includes.map((i) => <li key={i} className="border-b border-line py-2.5">{i}</li>)}</ul></section>}
            {service.aftercare && <section><h2 className="display text-2xl">Before and after</h2><p className="mt-3">{service.aftercare}</p></section>}
          </div>
        </div>
      </div>
      {people.length > 0 && (
        <section aria-labelledby="who" className="wrap py-16 lg:py-24"><h2 id="who" className="display text-heading">Who can look after you</h2>
          <ul className="mt-8 flex flex-wrap gap-x-10 gap-y-8">
            {people.map((p) => <li key={p.id} className="group relative flex items-center gap-4"><span className="relative size-24 overflow-hidden rounded-full bg-sky"><Photo src={p.photo} alt="" sizes="96px" className="object-[55%_20%]" /></span><span><Link href={`/team/${p.slug}`} className="display text-2xl after:absolute after:inset-0 group-hover:underline">{p.name}</Link><span className="block text-mute">{p.role}</span></span></li>)}
          </ul>
        </section>
      )}
      <section className="bg-sky-soft"><div className="wrap grid gap-6 py-14 md:grid-cols-2 lg:py-20"><h2 className="display text-heading">Your deposit and your time</h2><p className="max-w-[56ch]">{s.depositPercent > 0 && `You pay ${s.depositPercent}% (${formatMoney(Math.round((service.price * s.depositPercent) / 100), s)}) to hold your place, and it comes off the bill. `}Move or cancel free up to {s.cancelWindowHours} hours before. <Link href="/legal/booking-policy" className="link">Read the booking policy</Link></p></div></section>
      {others.length > 0 && <section aria-labelledby="also" className="wrap py-16 lg:py-24"><h2 id="also" className="display mb-6 text-heading">Also in {d.name.toLowerCase()}</h2><PriceList services={others} money={s} /></section>}
      <JsonLd data={{ "@type": "Service", name: service.name, serviceType: service.name, description: service.summary, url: `${siteUrl()}/services/${service.slug}`, provider: { "@id": businessId() }, areaServed: s.city,
        offers: { "@type": "Offer", url: `${siteUrl()}/book?service=${service.slug}`, priceSpecification: { "@type": "PriceSpecification", priceCurrency: s.currency, [service.priceFrom ? "minPrice" : "price"]: service.price / 10 ** currencyDigits(s.currency) } } }} />
    </>
  );
}
