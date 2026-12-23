"use client";

import Link from "next/link";
import { Slider } from "@base-ui/react/slider";
import { useState } from "react";
import { formatDuration } from "@/lib/format";

type Item = { slug: string; name: string; price: string; minutes: number };
const TEETH = 61;

/** Slide along the comb to say how long you have; the services that fit light up. */
export function TimeComb({ services }: { services: Item[] }) {
  const lengths = services.map((s) => s.minutes);
  const min = Math.min(...lengths);
  const max = Math.max(...lengths);
  const [minutes, setMinutes] = useState(Math.min(max, Math.max(min, 60)));
  const at = max > min ? (minutes - min) / (max - min) : 1;
  const fits = services.filter((s) => s.minutes <= minutes).length;

  return (
    <div>
      <Slider.Root value={minutes} onValueChange={setMinutes} min={min} max={max} step={15} thumbAlignment="edge">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <Slider.Label className="text-lead">I&apos;ve got</Slider.Label>
          <p role="status" className="text-lead tabular-nums">{fits} of {services.length} services fit</p>
        </div>
        <p aria-hidden="true" className="display text-hero whitespace-nowrap tabular-nums">{formatDuration(minutes)}</p>
        <Slider.Control className="mt-6 block cursor-grab touch-pan-y select-none active:cursor-grabbing">
          <Slider.Track className="relative block h-28 sm:h-36">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-5 rounded-t-full rounded-b-sm bg-white" />
            <span aria-hidden="true" className="absolute inset-x-1 top-5 bottom-0 flex">
              {Array.from({ length: TEETH }, (_, i) => {
                const x = i / (TEETH - 1);
                const pull = Math.exp(-(((x - at) / 0.055) ** 2));
                return <span key={i} className={`mx-[0.3%] flex-1 origin-top rounded-b-full transition-[scale,background-color] duration-300 ease-comb ${x <= at + 0.004 ? "bg-white" : "bg-white/30"}`} style={{ scale: `1 ${(0.62 + 0.38 * pull).toFixed(3)}` }} />;
              })}
            </span>
            <Slider.Thumb getAriaValueText={(_, value) => formatDuration(value)} className="top-2.5! grid size-11 place-items-center rounded-full border-[3px] border-[#7a0d20] bg-sky transition-[scale] duration-200 hover:scale-110 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky">
              <span aria-hidden="true" className="h-4 w-2.5 border-x-2 border-oxblood" />
            </Slider.Thumb>
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>

      <ul className="mt-8 flex flex-wrap gap-x-[0.9em] gap-y-1 text-[clamp(1.35rem,1.1rem+1vw,2rem)]">
        {services.map((s) => {
          const fit = s.minutes <= minutes;
          return (
            <li key={s.slug} className={`transition-opacity duration-500 ${fit ? "" : "opacity-45"}`}>
              <Link href={`/services/${s.slug}`} className="display inline-flex items-baseline gap-[0.35em] py-1 decoration-2 underline-offset-4 hover:underline">
                {s.name}<span className="font-sans text-[0.55em] font-semibold tracking-normal text-sky">{fit ? s.price : formatDuration(s.minutes)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
