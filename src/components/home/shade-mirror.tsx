"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const SHADES = [
  { id: "natural", name: "Her own", note: "Deep brown, exactly as she walked in. Leaving it alone is always an option, and we'll say so if we think you should." },
  { id: "copper", name: "Copper", note: "Warm, bright and a little bit autumn. It softens as it fades, and a gloss every six weeks or so brings it back." },
  { id: "honey", name: "Honey", note: "A big change from hair this dark, so we'd plan it over more than one visit and keep your curls in good shape on the way." },
  { id: "cherry", name: "Cherry", note: "Dark in the shade, properly red in the sun. One of the easier big changes to make on brown hair." },
  { id: "rose", name: "Rose", note: "Needs lightening first and fades the fastest. Perfect for a summer, a birthday, or simply because." },
] as const;
type Shade = (typeof SHADES)[number]["id"];

/** Every shade lies exactly over the photo; choosing one washes it down from the roots. */
export function ShadeMirror({ service }: { service: { slug: string; name: string; price: string; duration: string } | null }) {
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [worn, setWorn] = useState<{ now: Shade; before: Shade }>({ now: "natural", before: "natural" });
  const wear = (id: Shade) => setWorn((w) => (w.now === id ? w : { now: id, before: w.now }));
  const shade = SHADES.find((s) => s.id === worn.now)!;

  // Fetch the colours just before they are needed, then show what the section does by dyeing once.
  useEffect(() => {
    const el = stage.current!;
    const approach = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); approach.disconnect(); } }, { rootMargin: "100% 0px" });
    const arrive = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      arrive.disconnect();
      setWorn((w) => (w.now === "natural" && w.before === "natural" ? { now: "copper", before: "natural" } : w));
    }, { threshold: 0.55 });
    approach.observe(el);
    arrive.observe(el);
    return () => { approach.disconnect(); arrive.disconnect(); };
  }, []);

  const layer = (id: Shade) => (id === worn.now ? (worn.before === id ? "z-10" : "dye z-20") : id === worn.before ? "z-10" : "invisible");
  const image = "object-cover object-[50%_8%]";
  const sizes = "(min-width: 1024px) 58vw, 100vw";

  return (
    <section aria-labelledby="shade" className="relative overflow-hidden flex flex-col bg-[#ead0c7] text-oxblood lg:grid lg:min-h-[min(60rem,100svh)] lg:grid-cols-[42fr_58fr]">
      <div className="relative z-30 flex flex-col justify-center px-[clamp(1.25rem,4vw,4rem)] pt-8 pb-16 lg:py-20 lg:pr-0 min-[90rem]:pl-[max(4rem,calc((100vw-90rem)/2+4rem))]">
        <h2 id="shade" className="display text-title">Try a colour on. She won&apos;t mind.</h2>
        <div role="group" aria-label="Hair colour" className="mt-6 flex gap-2.5 sm:gap-4 lg:mt-10">
          {SHADES.map((s) => (
            <button key={s.id} type="button" aria-pressed={worn.now === s.id} onClick={() => wear(s.id)} className="group w-full max-w-[5.5rem] text-center text-[0.95rem] font-semibold">
              <span className="relative block aspect-[11/21] overflow-hidden rounded-t-md rounded-b-full transition-[translate,box-shadow] duration-500 ease-comb group-hover:translate-y-1.5 group-aria-pressed:translate-y-3 group-aria-pressed:shadow-[0_0_0_3px_#ead0c7,0_0_0_6px_var(--color-oxblood)]">
                <Image src={`/images/shades/${s.id}-curl.webp`} alt="" fill sizes="88px" className="object-cover" />
              </span>
              <span className="mt-6 block leading-tight">{s.name}</span>
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-6 max-w-[42ch] text-lead text-ink lg:min-h-[8.5rem]">{shade.note}</p>
        {service && (
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={`/book?service=${service.slug}`} className="btn btn-red px-7">Book {service.name.toLowerCase()}</Link>
            <span className="font-semibold">{service.price}, {service.duration}</span>
          </p>
        )}
      </div>
      <div ref={stage} className="relative aspect-square max-lg:order-first sm:aspect-[4/3] lg:aspect-auto lg:[mask-image:linear-gradient(to_right,transparent,#000_22%)]">
        <Image src="/images/look-3.jpg" alt={`Woman with long curls worn in ${worn.now === "natural" ? "their own deep brown" : shade.name.toLowerCase()}`} fill sizes={sizes} className={`${image} ${layer("natural") === "invisible" ? "" : layer("natural")}`} />
        {near && SHADES.slice(1).map((s) => (
          <div key={s.id} className={`absolute inset-0 ${layer(s.id)}`}>
            {/* The photo again beneath each colour, so a paler shade never shows the last one through it. */}
            <Image src="/images/look-3.jpg" alt="" fill sizes={sizes} className={image} />
            <Image src={`/images/shades/${s.id}.webp`} alt="" fill loading="eager" sizes={sizes} className={image} />
          </div>
        ))}
      </div>
    </section>
  );
}
