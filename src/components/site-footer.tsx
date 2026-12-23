import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import type { Salon } from "@/content/salon";
import { salonNow } from "@/lib/booking/availability";
import { CookieSettingsButton } from "./cookie-banner";
import { Hours } from "./hours";
import { LogoMark } from "./logo";
import { SOCIALS, SocialIcon } from "./social-icon";

const COLUMNS = [
  { title: "Services", links: [["Hair", "/hair"], ["Barber", "/barber"], ["Beauty", "/beauty"], ["Full price list", "/services"]] },
  { title: "Your visit", links: [["Book an appointment", "/book"], ["Contact", "/contact"], ["Questions", "/faq"], ["Changes and cancellations", "/legal/booking-policy"]] },
  { title: "The salon", links: [["About", "/about"], ["Team", "/team"], ["Lookbook", "/lookbook"], ["Journal", "/journal"]] },
] as const;
const LEGAL = [["Privacy", "/legal/privacy"], ["Cookies", "/legal/cookies"], ["Terms", "/legal/terms"], ["Accessibility", "/legal/accessibility"]] as const;
const SOCIAL_NAMES = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", pinterest: "Pinterest", youtube: "YouTube" };

export function SiteFooter({ settings: s }: { settings: Salon }) {
  const contact = [
    { icon: MapPin, label: [s.street, s.city, s.postcode].filter(Boolean).join(", "), href: "/contact" },
    { icon: Phone, label: s.phone, href: `tel:${s.phone.replace(/\s/g, "")}` },
    { icon: Mail, label: s.email, href: `mailto:${s.email}` },
  ];
  return (
    <footer className="on-dark bg-oxblood text-white">
      {/* The barber pole, laid on its side. */}
      <div aria-hidden="true" className="h-2.5 bg-[repeating-linear-gradient(-45deg,var(--color-red)_0_1.25rem,var(--color-porcelain)_1.25rem_2.5rem,var(--color-sky)_2.5rem_3.75rem,var(--color-porcelain)_3.75rem_5rem)]" />

      <div className="wrap flex flex-col gap-8 pt-14 pb-10 md:flex-row md:items-center md:justify-between lg:pt-20 lg:pb-14">
        <Link href="/" aria-label={`${s.salonName}, home`} className="display inline-flex items-center gap-[0.22em] self-start text-[clamp(3.25rem,2.2rem+4.4vw,6rem)] leading-none">
          <LogoMark className="size-[0.8em] shrink-0" strand="var(--color-sky)" />{s.salonName}
        </Link>
        <ul className="flex justify-between gap-2 sm:justify-start">
          {SOCIALS.filter((k) => s[k]).map((k) => (
            <li key={k}><a href={s[k]} rel="noopener me" target="_blank" aria-label={`${s.salonName} on ${SOCIAL_NAMES[k]}`} className="grid size-12 place-items-center rounded-full border border-white/30 transition-colors hover:border-sky hover:bg-sky hover:text-oxblood"><SocialIcon name={k} /></a></li>
          ))}
        </ul>
      </div>

      <div className="wrap">
        <div className="grid grid-cols-2 gap-x-6 gap-y-11 border-t border-white/20 py-12 md:grid-cols-6 lg:grid-cols-[repeat(3,auto)_minmax(0,17rem)_auto] lg:justify-between lg:gap-x-8 lg:py-16">
          {COLUMNS.map((c, i) => (
            <nav key={c.title} aria-label={c.title} className={`md:col-span-2 lg:col-span-1 ${i === 2 ? "max-md:col-span-2" : ""}`}>
              <h2 className="display text-[1.4rem] text-sky">{c.title}</h2>
              <ul className={`mt-3 grid ${i === 2 ? "max-md:grid-cols-2 max-md:gap-x-6" : ""}`}>
                {c.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-block py-1.5 decoration-sky underline-offset-4 hover:underline">{label}</Link></li>)}
              </ul>
            </nav>
          ))}
          <section aria-label="Find us" className="col-span-2 md:col-span-3 lg:col-span-1">
            <h2 className="display text-[1.4rem] text-sky">Find us</h2>
            <address className="mt-3 not-italic">
              <ul>
                {contact.map(({ icon: Icon, label, href }) => (
                  <li key={href}><a href={href} className="flex gap-3 py-1.5 decoration-sky underline-offset-4 hover:underline"><Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sky" strokeWidth={1.75} /><span className="min-w-0 wrap-anywhere">{label}</span></a></li>
                ))}
              </ul>
            </address>
          </section>
          <section aria-label="Opening hours" className="col-span-2 md:col-span-3 lg:col-span-1">
            <h2 className="display text-[1.4rem] text-sky">Opening hours</h2>
            <div className="mt-4 max-lg:[&_dd]:text-right"><Hours settings={s} /></div>
          </section>
        </div>
      </div>

      <div className="bg-oxblood-deep">
        <div className="wrap flex flex-col items-center gap-x-10 gap-y-3 py-6 text-center text-[0.95rem] lg:flex-row lg:justify-between lg:text-left">
          <p>© {salonNow().date.slice(0, 4)} {s.salonName}. All rights reserved. <span className="inline-block">Developed By <a href="https://alaminrobin.com" target="_blank" rel="noopener" className="inline-block py-1 font-semibold text-sky underline underline-offset-4 hover:no-underline">Al Amin Robin</a></span></p>
          <ul className="flex flex-wrap justify-center gap-x-6 max-lg:order-first">
            {LEGAL.map(([label, href]) => <li key={href}><Link href={href} className="inline-block py-1.5 underline-offset-4 hover:underline">{label}</Link></li>)}
            <li><CookieSettingsButton className="py-1.5 underline-offset-4 hover:underline" /></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
