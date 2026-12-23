import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { BookBand, PageIntro } from "@/components/ui";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Questions about booking, deposits and visits",
  description: "How deposits work, how to move or cancel, patch tests, running late, children, accessibility and more.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const s = getSettings();
  const groups: { title: string; items: [string, string][] }[] = [
    { title: "Booking and paying", items: [
      ...(s.depositPercent > 0 ? [["Why do you take a deposit?", `It keeps your chair for you and is fair to the person whose time you've booked. It's ${s.depositPercent}% of the price and comes straight off your bill.`] as [string, string]] : []),
      ["How do I move or cancel?", `Use the link in your confirmation email, or the Find my booking page. It's free up to ${s.cancelWindowHours} hours before.`],
      ["What happens if I cancel late?", `Inside ${s.cancelWindowHours} hours we can't refund the deposit, because we usually can't fill the time. If something serious has happened, call us. We're human.`],
      ["Will you remind me?", "Yes. You get a confirmation straight away and an email reminder before your visit."],
      ["How do I pay the rest?", "In the salon on the day, by card, phone or cash."],
    ] },
    { title: "Before you come", items: [
      ["Do I need a patch test?", "For hair colour, brow tints and lash lifts, yes, at least 48 hours before your first visit. It's free and you don't need an appointment."],
      ["Should I wash my hair first?", "For most cuts it doesn't matter. For curl cuts, come with it dry, loose and free of heavy product. For colour, a day or two unwashed is ideal."],
      ["I don't know what to book.", "Send us a message with a photo of your hair now and one of what you'd like. We'll tell you which service fits and how long it takes."],
    ] },
    { title: "On the day", items: [
      ["What if I'm running late?", "Call us. Up to ten minutes is usually fine. Beyond that we may need to shorten the service or find another time so the next person isn't kept waiting."],
      ["Can I bring my child?", "Of course. Children are welcome in the chair or waiting with you. Under-16s need an adult with them."],
      ["Can I have a quiet appointment?", "Yes. Mention it in the booking notes and we'll keep chat to the essentials."],
      ["What if I'm not happy?", "Tell us on the day or within seven days and we'll put it right at no charge."],
    ] },
  ];
  return (
    <>
      <PageIntro trail={[{ name: "Questions", href: "/faq" }]} title="Things people ask us"><p>If yours isn&apos;t here, <Link href="/contact" className="link">send us a message</Link>.</p></PageIntro>
      <div className="wrap grid gap-16 pb-24">
        {groups.map((g) => (
          <section key={g.title} className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16"><h2 className="display text-heading">{g.title}</h2>
            <div className="border-t border-ink/20">{g.items.map(([q, a]) => (
              <details key={q} className="group border-b border-ink/20"><summary className="flex list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden"><h3 className="display text-[1.4rem] leading-tight">{q}</h3><span aria-hidden="true" className="relative size-5 shrink-0 before:absolute before:inset-x-0 before:top-[9px] before:h-0.5 before:bg-red after:absolute after:inset-y-0 after:left-[9px] after:w-0.5 after:bg-red after:transition-transform group-open:after:scale-y-0" /></summary><p className="max-w-[62ch] pb-6 text-mute">{a}</p></details>
            ))}</div>
          </section>
        ))}
      </div>
      <BookBand title="Ready when you are" />
      <JsonLd data={{ "@type": "FAQPage", mainEntity: groups.flatMap((g) => g.items).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
    </>
  );
}
