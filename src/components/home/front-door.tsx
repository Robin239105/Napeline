"use client";

import Image from "next/image";
import Link from "next/link";
import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useCallback, useEffect, useRef, type CSSProperties } from "react";

type Department = { slug: string; name: string; image: string; alt: string; from: string | null };

/**
 * Scrolling walks through an arched doorway into the salon, where each department is a mirror on the wall.
 * Everything is drawn from --p (0 outside, 1 inside), so without scripts or motion you are simply inside.
 */
export function FrontDoor({ departments }: { departments: Department[] }) {
  const section = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const draw = useCallback((p: number) => { if (!still) section.current?.style.setProperty("--p", p.toFixed(4)); }, [still]);
  useMotionValueEvent(scrollYProgress, "change", draw);
  useEffect(() => draw(scrollYProgress.get()), [draw, scrollYProgress]);

  // Reaching a mirror with the keyboard while still outside would focus something unseen.
  const stepInside = () => {
    const el = section.current;
    if (el && !still && scrollYProgress.get() < 0.9) scrollTo({ top: el.offsetTop + el.offsetHeight - innerHeight, behavior: "instant" });
  };

  return (
    <section ref={section} aria-labelledby="departments" className="relative motion-safe:h-[280svh]">
      <div className="sticky top-18 h-[calc(100svh-4.5rem)] min-h-[34rem] overflow-clip [--open:clamp(0,var(--p,1)/0.55,1)] [--in:clamp(0,(var(--p,1)-0.5)/0.35,1)]">
        <h2 id="departments" className="display text-hero text-oxblood opacity-[calc(1-var(--open)*1.6)]">
          <span className="absolute top-[7%] left-[clamp(1.25rem,4vw,4rem)] -translate-x-[calc(var(--open)*30vw)] lg:top-[24%] lg:w-[30vw]">Three trades, </span>
          <span className="absolute top-[calc(7%+1em)] right-[clamp(1.25rem,4vw,4rem)] translate-x-[calc(var(--open)*30vw)] text-right lg:top-[24%] lg:w-[30vw] lg:text-left">one front door</span>
        </h2>

        <div className="absolute inset-0 [--side:calc((1-var(--open))*24vw)] [--top:calc((1-var(--open))*38%)] [clip-path:inset(var(--top)_var(--side)_0_var(--side)_round_calc((1-var(--open))*50vw)_calc((1-var(--open))*50vw)_0_0)] lg:[--side:calc((1-var(--open))*36.5vw)] lg:[--top:calc((1-var(--open))*12%)]">
          <div className="absolute inset-0 origin-[50%_60%] scale-[calc(1+var(--p,1)*0.22)]">
            <Image src="/images/salon-interior.jpg" alt="Bright salon with a row of grey chairs facing tall arched mirrors over a marble floor" fill sizes="125vw" className="object-cover" />
          </div>
          <div className="absolute inset-0 bg-oxblood-deep opacity-[calc(var(--in)*0.8)]" />
        </div>

        <div className="on-dark absolute inset-0 flex flex-col items-center justify-center gap-[5svh] px-[clamp(1.25rem,4vw,4rem)] text-white" onFocus={stepInside}>
          <p className="display translate-y-[calc((1-var(--in))*4rem)] text-center text-title opacity-(--in)">Come in. Which mirror is yours?</p>
          <ul className="flex w-full justify-center gap-[clamp(0.75rem,4vw,5rem)]">
            {departments.map((d, i) => (
              <li key={d.slug} style={{ "--i": i } as CSSProperties} className="w-full max-w-[min(17rem,34svh)] [--own:clamp(0,var(--in)*1.6-var(--i)*0.3,1)] translate-y-[calc((1-var(--own))*70svh)] opacity-[calc(var(--own)*5)]">
                <Link href={`/${d.slug}`} className="group block rounded-t-full text-center">
                  <span className="relative block aspect-[3/5] overflow-hidden rounded-t-full border-[clamp(4px,0.6vw,9px)] border-porcelain bg-sky transition-[border-color] duration-500 group-hover:border-red max-sm:aspect-[1/2]">
                    <Image src={d.image} alt={d.alt} fill sizes="(min-width: 640px) 17rem, 30vw" className="object-cover transition-transform duration-1000 ease-comb group-hover:scale-110" />
                    <span aria-hidden="true" className="absolute inset-0 -translate-x-full skew-x-[-18deg] bg-linear-to-r from-transparent via-white/45 to-transparent transition-transform duration-1000 ease-comb group-hover:translate-x-full" />
                  </span>
                  <span className="display mt-4 block text-[clamp(1.5rem,3vw,2.75rem)] leading-none group-hover:underline group-hover:decoration-2 group-hover:underline-offset-8">{d.name}</span>
                  {d.from && <span className="mt-2 block text-sky">From {d.from}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
