"use client";

import { Star } from "lucide-react";
import { useState } from "react";

type Review = { id: number; name: string; rating: number; body: string; service: string | null };

/** One client at a time, in their own words and at full volume. */
export function Voices({ reviews }: { reviews: Review[] }) {
  const [current, setCurrent] = useState(0);
  return (
    <div>
      {/* All quotes share one cell, so the page never jumps between short and long ones. */}
      <div className="grid items-center">
        {reviews.map((r, i) => (
          <figure key={r.id} id={`review-${r.id}`} inert={i !== current} className={`col-start-1 row-start-1 transition-opacity duration-300 ${i === current ? "" : "opacity-0"}`}>
            <span role="img" aria-label={`${r.rating} out of 5`} className="flex gap-1 text-red">{Array.from({ length: 5 }, (_, n) => <Star key={n} aria-hidden="true" className="size-6" fill={n < r.rating ? "currentColor" : "none"} />)}</span>
            <blockquote className="display mt-6 max-w-[34ch] text-[clamp(1.9rem,1rem+3.6vw,4.5rem)] leading-[1.05] font-[480] text-oxblood">
              {r.body.split(" ").map((word, n) => (
                <span key={n}><span className={`inline-block ${i === current ? "comb-in" : ""}`} style={{ animationDelay: `${n * 28}ms` }}>{word}</span> </span>
              ))}
            </blockquote>
            {r.service && <figcaption className="mt-6 text-lead text-mute">{r.name}, {r.service.toLowerCase()}</figcaption>}
          </figure>
        ))}
      </div>
      <div role="group" aria-label="Choose a client" className="mt-12 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-6">
        {reviews.map((r, i) => (
          <button key={r.id} type="button" aria-pressed={i === current} aria-controls={`review-${r.id}`} onClick={() => setCurrent(i)} className="group relative border-t-2 border-oxblood/25 py-4 text-left">
            <span aria-hidden="true" className="absolute inset-x-0 -top-0.5 h-1 origin-left scale-x-0 bg-red transition-transform duration-500 ease-comb group-hover:scale-x-30 group-aria-pressed:scale-x-100" />
            <span className="display block text-xl">{r.name}</span>
            {r.service && <span className="block text-[0.95rem] text-mute">{r.service}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
