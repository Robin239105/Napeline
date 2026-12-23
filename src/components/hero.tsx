import Image from "next/image";
import { CATEGORIES, type Service } from "@/content/types";
import { DEPARTMENTS } from "@/lib/departments";
import { Dropdown } from "./dropdown";
import { HairCurtain } from "./hair-curtain";

/**
 * From 560px up the scene is one composition measured in --u (1% of its width), so the words,
 * the model and the hair keep their places at every size. "nape" sits next to hers.
 */
export function Hero({ services, city }: { services: Service[]; city: string }) {
  return (
    <section className="bg-sky text-oxblood">
      <div className="relative isolate touch-pan-y overflow-hidden [--u:1vw] min-[560px]:[--u:min(1vw,calc((100svh-7rem)/50))]">
        <div className="relative mx-auto h-[149vw] min-[560px]:h-[calc(var(--u)*52)] min-[560px]:w-[calc(var(--u)*100)]">
          <h1 className="display text-[19.4vw] leading-[0.88] tracking-[-0.035em] max-[560px]:px-[4.5vw] max-[560px]:pt-[19vw] min-[560px]:text-[calc(var(--u)*10.4)] min-[560px]:leading-none">
            <span className="block whitespace-nowrap min-[560px]:absolute min-[560px]:top-[calc(var(--u)*7)] min-[560px]:left-[calc(var(--u)*4)]">Good hair, <br className="min-[560px]:hidden" />right down </span>
            <span className="whitespace-nowrap min-[560px]:absolute min-[560px]:top-[calc(var(--u)*25.8)] min-[560px]:left-[calc(var(--u)*4)]">to the </span>
            <span className="whitespace-nowrap min-[560px]:absolute min-[560px]:top-[calc(var(--u)*25.8)] min-[560px]:left-[calc(var(--u)*59.5)]">nape</span>
          </h1>
          <div className="pointer-events-none absolute bottom-0 z-10 min-[560px]:-bottom-[calc(var(--u)*2)] max-[560px]:left-[11vw] max-[560px]:w-[78vw] min-[560px]:left-[calc(var(--u)*32.5)] min-[560px]:w-[calc(var(--u)*36)]">
            <Image src="/images/hero-cutout.webp" alt="Woman with a glossy black chin-length bob, looking down so the clean line at her nape shows" width={1237} height={1233} preload sizes="(min-width: 560px) 36vw, 78vw" className="h-auto w-full" />
          </div>
          <div className="absolute z-10 hidden lg:bottom-[calc(var(--u)*2.6)] lg:left-[calc(var(--u)*4)] lg:block lg:w-[calc(var(--u)*27)]"><Intro services={services} city={city} /></div>
        </div>
        <HairCurtain controlClassName="absolute! right-4 bottom-4 min-[560px]:right-[clamp(1rem,4vw,4rem)] min-[560px]:bottom-8" />
      </div>
      <div className="on-dark bg-oxblood px-[clamp(1.25rem,4vw,4rem)] py-8 text-white lg:hidden"><Intro services={services} city={city} /></div>
    </section>
  );
}

function Intro({ services, city }: { services: Service[]; city: string }) {
  return (
    <>
      <p className="max-w-[40ch] text-[1.0625rem] leading-snug font-medium">Hair, barbering and beauty under one roof in {city}.</p>
      <form action="/book" className="mt-4 flex max-w-xl gap-2">
        <div className="min-w-0 flex-1">
          <Dropdown name="service" aria-label="Service" placeholder="What are you after?" className="h-full rounded-full border-white px-5"
            options={CATEGORIES.flatMap((c) => services.filter((x) => x.category === c).map((x) => ({ value: x.slug, label: x.name, group: DEPARTMENTS[c].name })))} />
        </div>
        <button className="btn btn-red shrink-0 px-6">See times</button>
      </form>
    </>
  );
}
