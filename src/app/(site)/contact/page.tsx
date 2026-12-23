import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { Hours } from "@/components/hours";
import { SalonMap } from "@/components/map";
import { PageIntro, Photo } from "@/components/ui";
import { formatTime } from "@/lib/format";
import { salon } from "@/content/salon";
import { hoursOn, salonNow } from "@/lib/booking/availability";

export const metadata: Metadata = {
  title: "Contact, opening hours and directions",
  description: "Find Napeline in East London. Opening hours, phone, email, map and a message form for groups, weddings and questions.",
  alternates: { canonical: "/contact" },
};

// "Open now" has to be right to the minute.
export const dynamic = "force-dynamic";

export default function ContactPage() {
  const s = salon;
  const now = salonNow();
  const today = hoursOn(now.date);
  const open = today && now.minute >= today.open && now.minute < today.close;
  const address = [s.street, s.city, s.postcode].filter(Boolean).join(", ");
  return (
    <>
      <PageIntro trail={[{ name: "Contact", href: "/contact" }]} title="Call, write or just walk in"><p>{open ? `We're open now, until ${formatTime(today.close, s.locale)}.` : today && now.minute < today.open ? `We open today at ${formatTime(today.open, s.locale)}.` : "We're closed right now, but online booking never sleeps."}</p></PageIntro>
      <div className="wrap grid gap-14 pb-20 lg:grid-cols-[1fr_1.5fr] lg:gap-24">
        <div className="grid content-start gap-10">
          <section><h2 className="display text-2xl">Find us</h2><address className="mt-3 not-italic">{s.street}<br />{[s.city, s.postcode].filter(Boolean).join(" ")}</address><p className="mt-3"><a className="link inline-block py-1 text-lead font-semibold" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a><br /><a className="link inline-block py-1" href={`mailto:${s.email}`}>{s.email}</a></p></section>
          <section><h2 className="display text-2xl">Opening hours</h2><div className="mt-3"><Hours settings={s} /></div></section>
          <section><h2 className="display text-2xl">Good to know</h2><p className="mt-3 max-w-[42ch] text-mute">Step-free entrance. Assistance dogs welcome. If you&apos;re running late, call us and we&apos;ll do what we can.</p></section>
        </div>
        <section><h2 className="display mb-6 text-heading">Send a message</h2><ContactForm /></section>
      </div>
      <div className="wrap grid gap-5 pb-24 lg:grid-cols-2">
        <SalonMap latitude={s.latitude} longitude={s.longitude} address={address} />
        <div className="relative min-h-[26rem] max-lg:order-first"><Photo src="/images/contact.jpg" alt="Salon reception desk with fresh flowers, styling chairs and arched mirrors" sizes="(min-width: 1024px) 48vw, 100vw" /></div>
      </div>
    </>
  );
}
