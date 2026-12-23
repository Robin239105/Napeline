import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/components/hero";
import { FrontDoor } from "@/components/home/front-door";
import { ShadeMirror } from "@/components/home/shade-mirror";
import { TimeComb } from "@/components/home/time-comb";
import { Voices } from "@/components/home/voices";
import { Photo, PostTeaser, priceLabel } from "@/components/ui";
import { CATEGORIES } from "@/db/schema";
import { hoursOn, listPosts, listReviews, listServices, listStaff, nextOpenings } from "@/lib/content";
import { DEPARTMENTS } from "@/lib/departments";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { nowIn } from "@/lib/time";

export const metadata: Metadata = {
  title: { absolute: "Napeline | Hair salon, barber and beauty studio in London" },
  description: "Hair, barbering and beauty under one roof in East London. Choose a service, pick your person and book a time online in about a minute.",
  alternates: { canonical: "/" },
};

export default function Home() {
  const s = getSettings();
  const services = listServices();
  const team = listStaff();
  const reviews = listReviews();
  const featured = services.filter((x) => x.featured);
  const today = nowIn(s.timeZone).date;
  const hours = hoursOn(today);
  const colour = services.find((x) => x.slug === "full-colour");
  const openings = featured.flatMap((service) => nextOpenings(service, 1).map((o) => ({ ...o, service, person: team.find((p) => p.id === o.staffId) }))).slice(0, 4);

  return (
    <>
      <Hero services={services} city={s.city} />

      {openings.length > 0 && (
        <section aria-labelledby="next-free" className="on-dark bg-oxblood text-white max-lg:border-t max-lg:border-white/20">
          <div className="wrap grid gap-x-10 gap-y-4 py-8 lg:grid-cols-[auto_1fr] lg:items-center">
            <h2 id="next-free" className="display text-[1.75rem] leading-tight">Next free</h2>
            <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
              {openings.map((o) => (
                <li key={o.service.id} className="border-white/20 max-sm:border-t">
                  <Link href={`/book?service=${o.service.slug}&staff=${o.person?.slug ?? ""}&date=${o.date}`} className="group block py-3">
                    <span className="block font-semibold tabular-nums group-hover:underline">{o.date === today ? "Today" : formatDate(o.date, s.locale, { weekday: "short", day: "numeric", month: "short" })}, {formatTime(o.start, s.locale)}</span>
                    <span>{o.service.name} with {o.person?.name.split(" ")[0]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <FrontDoor departments={CATEGORIES.flatMap((c) => {
        const prices = services.filter((x) => x.category === c).map((x) => x.price);
        return prices.length ? [{ slug: c, name: DEPARTMENTS[c].name, image: DEPARTMENTS[c].image, alt: DEPARTMENTS[c].alt, from: formatMoney(Math.min(...prices), s) }] : [];
      })} />

      <ShadeMirror service={colour ? { slug: colour.slug, name: colour.name, price: priceLabel(colour, s), duration: formatDuration(colour.durationMin) } : null} />

      <section aria-labelledby="fair" className="on-dark grid bg-[#7a0d20] text-white lg:grid-cols-[1fr_34vw]">
        <div className="px-[clamp(1.25rem,4vw,4rem)] py-20 lg:py-28 min-[90rem]:pl-[max(4rem,calc((100vw-90rem)/2+4rem))]">
          <h2 id="fair" className="display max-w-[14ch] text-title">Priced by time, never by gender</h2>
          <p className="mt-6 mb-12 max-w-[50ch] text-lead">A 45-minute cut costs the same whoever is in the chair. So start with the time you have, and slide the comb to see what fits.</p>
          <TimeComb services={services.map((x) => ({ slug: x.slug, name: x.name, price: priceLabel(x, s), minutes: x.durationMin }))} />
        </div>
        <div className="relative max-lg:hidden"><Photo src="/images/look-7.jpg" alt="Woman with a full, rounded afro and black blazer against a deep red background" sizes="34vw" className="object-[50%_20%]" /></div>
      </section>

      <section aria-labelledby="team" className="overflow-hidden bg-white py-20 lg:py-28">
        <div className="wrap flex flex-wrap items-end justify-between gap-6">
          <h2 id="team" className="display max-w-[16ch] text-title text-oxblood">Find someone who gets your hair</h2>
          <Link href="/team" className="link font-semibold">Meet the whole team</Link>
        </div>
        <ul tabIndex={0} aria-label="Team members" className="mt-8 flex snap-x scroll-px-[clamp(1.25rem,4vw,4rem)] gap-5 overflow-x-auto px-[clamp(1.25rem,4vw,4rem)] pt-4 pb-20 [scrollbar-color:var(--color-oxblood)_var(--color-sky-soft)] [scrollbar-width:thin] lg:gap-8">
          {team.map((p) => (
            <li key={p.id} className="curve-item w-[72vw] max-w-[23rem] shrink-0 snap-center">
              <div className="curve group relative">
                <div className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-sky"><Photo src={p.photo} alt={p.photoAlt} sizes="(min-width: 512px) 23rem, 72vw" className="object-[55%_25%] transition-transform duration-1000 ease-comb group-hover:scale-[1.06]" /></div>
                <h3 className="display mt-5 text-center text-[2rem] leading-tight"><Link href={`/team/${p.slug}`} className="after:absolute after:inset-0 group-hover:underline">{p.name}</Link></h3>
                <p className="mt-1 text-center text-mute">{p.role}</p>
                {p.specialities.length > 0 && <p className="text-center text-mute">{p.specialities.slice(0, 2).join(", ")}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {reviews.length > 0 && (
        <section aria-labelledby="reviews" className="bg-sky-soft py-20 lg:py-28">
          <div className="wrap">
            <h2 id="reviews" className="sr-only">What clients say</h2>
            <Voices reviews={reviews.slice(0, 6).map(({ id, name, rating, body, service }) => ({ id, name, rating, body, service }))} />
          </div>
        </section>
      )}

      <section aria-labelledby="journal" className="wrap py-20 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6"><h2 id="journal" className="display text-title text-oxblood">Advice from the chair</h2><Link href="/journal" className="link font-semibold">Read the journal</Link></div>
        <div className="mt-10 grid gap-10 md:grid-cols-3">{listPosts().slice(0, 3).map((p) => <PostTeaser key={p.id} post={p} locale={s.locale} sizes="(min-width: 768px) 31vw, 100vw" />)}</div>
      </section>

      <section aria-labelledby="visit" className="overflow-hidden bg-sky text-oxblood">
        <div className="wrap grid gap-x-[6vw] lg:grid-cols-[7fr_5fr]">
          <div className="py-20 lg:py-28">
            <h2 id="visit" className="display text-hero">Your chair&apos;s ready</h2>
            <p className="mt-8 text-lead text-ink">{[s.street, s.city, s.postcode].filter(Boolean).join(", ")}<br /><strong>{hours ? `Open today, ${formatTime(hours.open, s.locale)} to ${formatTime(hours.close, s.locale)}` : "Closed today, but you can book any time"}</strong></p>
            <ol className="mt-10 grid gap-x-8 gap-y-5 text-ink sm:grid-cols-3">
              {[
                ["Choose", "Pick a service and a person, or let us match you with whoever is free first."],
                ["Hold your time", s.depositPercent > 0 ? `A ${s.depositPercent}% deposit keeps your chair and comes off the bill. Move or cancel free up to ${s.cancelWindowHours} hours before.` : `Your chair is yours straight away. Move or cancel free up to ${s.cancelWindowHours} hours before.`],
                ["Turn up", "We email a reminder before your visit, with a link to change it if life gets in the way."],
              ].map(([title, body]) => <li key={title} className="border-t-2 border-oxblood pt-4"><h3 className="display text-2xl text-oxblood">{title}</h3><p className="mt-1.5">{body}</p></li>)}
            </ol>
            <p className="mt-10 flex flex-wrap gap-3"><Link href="/book" className="btn btn-red px-8 text-lg">Book an appointment</Link><Link href="/contact" className="btn btn-line px-8 text-lg">Get directions</Link></p>
          </div>
          <div className="reveal relative aspect-[4/5] w-full max-w-[34rem] self-end justify-self-center overflow-hidden rounded-t-full lg:aspect-auto lg:h-[88%]"><Photo src="/images/salon-detail.jpg" alt="Empty grey salon chair on a marble floor in front of a tall arched mirror" sizes="(min-width: 1024px) 38vw, 92vw" /></div>
        </div>
      </section>
    </>
  );
}
