import Link from "next/link";
import type { SettingsData } from "@/lib/settings-schema";
import { nowIn } from "@/lib/time";
import { CookieSettingsButton } from "./cookie-banner";
import { Hours } from "./hours";
import { LogoMark } from "./logo";
import { SOCIALS, SocialIcon } from "./social-icon";

const COLUMNS = [
  { title: "Services", links: [["Hair", "/hair"], ["Barber", "/barber"], ["Beauty", "/beauty"], ["Full price list", "/services"]] },
  { title: "Your visit", links: [["Book an appointment", "/book"], ["Find my booking", "/find-booking"], ["Questions", "/faq"], ["Deposits and cancellations", "/legal/booking-policy"]] },
  { title: "Salon", links: [["Team", "/team"], ["Lookbook", "/lookbook"], ["Journal", "/journal"], ["About", "/about"], ["Contact", "/contact"]] },
] as const;
const LEGAL = [["Privacy", "/legal/privacy"], ["Cookies", "/legal/cookies"], ["Terms", "/legal/terms"], ["Accessibility", "/legal/accessibility"]] as const;
const SOCIAL_NAMES = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", pinterest: "Pinterest", youtube: "YouTube" };

export function SiteFooter({ settings: s }: { settings: SettingsData }) {
  return (
    <footer className="on-dark bg-oxblood text-white">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 py-14 sm:grid-cols-6 sm:gap-y-12 sm:py-16 xl:grid-cols-[repeat(5,auto)] xl:justify-between xl:py-20">
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title} className={`${c.title === "Salon" ? "col-span-2" : ""} sm:col-span-2 xl:col-span-1`}>
            <h2 className="display text-xl">{c.title}</h2>
            <ul className={`mt-3 grid ${c.title === "Salon" ? "max-sm:grid-cols-2 max-sm:gap-x-6" : ""}`}>
              {c.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-block py-1.5 hover:underline">{label}</Link></li>)}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 xl:col-span-1">
          <h2 className="display text-xl">Find us</h2>
          <address className="mt-4 flex flex-wrap justify-between gap-x-4 gap-y-2 not-italic sm:grid">
            <p className="grid gap-1"><span>{s.street}</span><span>{[s.city, s.postcode].filter(Boolean).join(" ")}</span></p>
            <p className="grid gap-1">
              <a className="hover:underline" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>
              <a className="wrap-anywhere hover:underline" href={`mailto:${s.email}`}>{s.email}</a>
            </p>
          </address>
        </div>
        <div className="col-span-2 sm:col-span-4 xl:col-span-1">
          <h2 className="display text-xl">Hours</h2>
          <div className="mt-4 max-xl:[&_dd]:text-right"><Hours settings={s} /></div>
        </div>
      </div>
      <div className="wrap overflow-hidden">
        <p aria-hidden="true" className="display flex items-end gap-[0.08em] text-[clamp(3.5rem,20.5vw,20rem)] leading-[0.78] text-sky select-none">
          <LogoMark className="size-[0.62em] shrink-0" strand="var(--color-red)" />{s.salonName}
        </p>
      </div>
      <div className="bg-oxblood-deep">
        <div className="wrap grid gap-y-4 py-6 text-[0.95rem] lg:grid-cols-[1fr_auto] lg:items-center">
          <ul className="grid grid-cols-2 gap-x-6 sm:flex sm:flex-wrap sm:justify-between lg:justify-start">
            {LEGAL.map(([label, href]) => <li key={href}><Link href={href} className="inline-block py-1.5 hover:underline">{label}</Link></li>)}
            <li><CookieSettingsButton className="py-1.5 hover:underline" /></li>
          </ul>
          <ul className="-mx-2.5 flex justify-between border-y border-white/15 py-2 sm:mx-0 sm:justify-center sm:gap-6 lg:-mr-2.5 lg:gap-1 lg:border-0 lg:py-0">
            {SOCIALS.filter((k) => s[k]).map((k) => (
              <li key={k}><a href={s[k]} rel="noopener me" target="_blank" aria-label={`${s.salonName} on ${SOCIAL_NAMES[k]}`} className="grid size-11 place-items-center rounded-full hover:bg-white/10"><SocialIcon name={k} /></a></li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-x-6 lg:col-span-2">
            <p className="py-1.5">© {nowIn(s.timeZone).date.slice(0, 4)} {s.salonName}</p>
            <p>Developed By <a href="https://alaminrobin.com" target="_blank" rel="noopener" className="inline-block py-1.5 font-semibold underline underline-offset-4 hover:no-underline">Al Amin Robin</a></p>
          </div>
        </div>
      </div>
    </footer>
  );
}
