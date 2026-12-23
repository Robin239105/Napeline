"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useState } from "react";
import type { Category } from "@/content/types";

type Look = { id: number; title: string; category: Category; image: string; alt: string; service: { slug: string; name: string } | null; staff: { slug: string; name: string } | null };
const FILTERS = [["all", "Everything"], ["hair", "Hair"], ["barber", "Barber"], ["beauty", "Beauty"]] as const;

export function Lookbook({ looks }: { looks: Look[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const shown = looks.filter((l) => filter === "all" || l.category === filter);
  return (
    <MotionConfig reducedMotion="user">
      <div className="wrap pb-24">
        <div role="group" aria-label="Filter looks" className="flex flex-wrap gap-2">{FILTERS.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className="btn btn-line aria-pressed:border-oxblood aria-pressed:bg-oxblood aria-pressed:text-white">{label}</button>)}</div>
        <p role="status" className="sr-only">{shown.length} looks shown</p>
        <ul className="mt-10 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((l, i) => (
              <motion.li key={l.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35, ease: [0.22, 0.8, 0.24, 1] }}>
                <div className="relative aspect-[3/4] overflow-hidden bg-sky"><Image src={l.image} alt={l.alt} fill preload={i < 3 && filter === "all"} sizes="(min-width: 1024px) 31vw, (min-width: 640px) 47vw, 100vw" className="object-cover" /></div>
                <h2 className="display mt-3 text-2xl">{l.title}</h2>
                <p className="text-mute">{l.service && <Link href={`/services/${l.service.slug}`} className="link text-ink">{l.service.name}</Link>}{l.service && l.staff && " with "}{l.staff && <Link href={`/team/${l.staff.slug}`} className="link text-ink">{l.staff.name}</Link>}</p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </MotionConfig>
  );
}
