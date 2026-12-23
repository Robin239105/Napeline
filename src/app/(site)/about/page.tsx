import type { Metadata } from "next";
import { BookBand, PageIntro, Photo } from "@/components/ui";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "About the salon",
  description: "Why Napeline puts hair, barbering and beauty under one roof, prices by time instead of gender, and finishes every cut at the nape.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const s = getSettings();
  return (
    <>
      <PageIntro trail={[{ name: "About", href: "/about" }]} title="Named after the part you never see"><p>The nape is where a cut ends. It&apos;s the last line we check, and the one most people forget. We think that&apos;s a good way to judge a salon.</p></PageIntro>
      <div className="relative h-[56vw] max-h-[46rem] min-h-[22rem]"><Photo src="/images/salon-interior.jpg" alt="Row of taupe salon chairs facing arched mirrors on slatted wood panels" sizes="100vw" preload /></div>
      <section className="wrap grid gap-10 py-20 lg:grid-cols-2 lg:gap-24 lg:py-28">
        <h2 className="display text-title text-oxblood">One place for all of it</h2>
        <div className="grid max-w-[60ch] gap-5 text-lead">
          <p>Salons on one side of the street, barbers on the other, beauty upstairs somewhere else. It never made much sense to us. Couples, friends, parents and teenagers should be able to walk through the same door.</p>
          <p>So we built one salon with three trades. Colourists sit next to barbers and learn from each other. The treatment room is at the back, where it&apos;s quiet. There&apos;s one price list, and it&apos;s based on time.</p>
        </div>
      </section>
      <section className="on-dark bg-oxblood text-white">
        <div className="grid lg:grid-cols-2">
          <div className="px-[clamp(1.25rem,5vw,6rem)] py-16 lg:py-28">
            <h2 className="display text-title">What you can hold us to</h2>
            <dl className="mt-10 grid gap-8">
              {[
                ["We'll say no when we should", "If your hair can't take a colour, or a cut won't do what you hope, you'll hear it before we start."],
                ["Quiet is fine", "Tick it in your booking notes and nobody will ask about your weekend."],
                ["Unhappy? Come back", "Tell us within seven days and we'll put it right for free, with the same person or a different one."],
                ["Clean tools, every time", "Fresh blades, sterilised tools and clean towels for each client. No exceptions on busy Saturdays."],
              ].map(([t, d]) => <div key={t} className="border-t border-white/25 pt-4"><dt className="display text-2xl">{t}</dt><dd className="mt-1 max-w-[50ch]">{d}</dd></div>)}
            </dl>
          </div>
          <div className="relative min-h-[26rem]"><Photo src="/images/tools.jpg" alt="Combs, cutting scissors, thinning scissors and brushes laid out on a wooden counter" sizes="(min-width: 1024px) 50vw, 100vw" /></div>
        </div>
      </section>
      <section className="wrap grid gap-10 py-20 md:grid-cols-[1fr_1.4fr] md:items-center lg:gap-20 lg:py-28">
        <div className="relative aspect-[3/4] overflow-hidden"><Photo src="/images/salon-detail.jpg" alt="Styling chair in front of a tall arched mirror and oak shelf" sizes="(min-width: 768px) 40vw, 100vw" /></div>
        <div><h2 className="display text-title text-oxblood">Made for every head that walks in</h2><p className="mt-6 max-w-[56ch] text-lead">Everyone on the team works with straight, wavy, curly and coily hair, and we keep training so it stays that way. The entrance is step-free, there&apos;s room to transfer from a wheelchair, and a basin that suits people who can&apos;t lean back. Need something else? Tell us and we&apos;ll arrange it.</p></div>
      </section>
      <BookBand title={`Come and see us in ${s.city}`} />
    </>
  );
}
