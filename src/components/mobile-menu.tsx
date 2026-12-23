"use client";

import { ChevronRight, Menu, Phone, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MenuData } from "@/lib/menu";
import { Logo } from "./logo";

const LINKS = [["Team", "/team"], ["Lookbook", "/lookbook"], ["Journal", "/journal"], ["About", "/about"], ["Contact", "/contact"], ["My booking", "/find-booking"]] as const;

/** Below desktop: a full-screen menu where picking a department's photo swaps the list under it. */
export function MobileMenu({ data, name, phone, path }: { data: MenuData; name: string; phone: string; path: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(data.departments[0]?.slug);
  // Photos wait for the first opening, so pages don't load them for nothing.
  const [opened, setOpened] = useState(false);
  const department = data.departments.find((d) => d.slug === picked);
  const close = () => dialog.current?.close();
  useEffect(() => dialog.current?.close(), [path]);

  return (
    <>
      <button type="button" className="grid size-11 place-items-center lg:hidden" aria-label="Open menu" onClick={() => { setOpened(true); dialog.current?.showModal(); }}><Menu aria-hidden="true" /></button>
      <dialog ref={dialog} aria-label="Menu" className="on-dark m-0 h-dvh max-h-none w-full max-w-none bg-oxblood text-white transition-[clip-path] duration-400 ease-comb [clip-path:inset(0_0_0_0)] open:starting:[clip-path:inset(0_0_100%_0)]">
        <div className="flex h-full flex-col">
          <div className="wrap flex h-18 shrink-0 items-center justify-between">
            <Logo name={name} strand="var(--color-sky)" />
            <button type="button" className="grid size-11 place-items-center" aria-label="Close menu" onClick={close}><X aria-hidden="true" /></button>
          </div>
          <nav aria-label="Main" className="flex-1 overflow-y-auto overscroll-contain pb-8">
            <div className="wrap grid grid-cols-3 gap-2.5 pt-2 sm:gap-4">
              {data.departments.map((d) => (
                <button key={d.slug} type="button" aria-pressed={d.slug === picked} onClick={() => setPicked(d.slug)} className="group text-left">
                  <span className="relative block aspect-4/5 overflow-hidden rounded-lg bg-oxblood-deep opacity-60 ring-sky transition-opacity group-aria-pressed:opacity-100 group-aria-pressed:ring-3 sm:aspect-3/2">
                    {opened && <Image src={d.image} alt="" fill sizes="33vw" className="object-cover" />}
                  </span>
                  <span className="display mt-2 block text-[1.6rem] leading-tight group-aria-pressed:text-sky">{d.name}</span>
                </button>
              ))}
            </div>
            {department && (
              <div className="wrap mt-4">
                <ul key={department.slug} className="grid gap-x-10 border-t border-white/20 transition-[opacity,translate] duration-300 ease-comb sm:grid-cols-2 starting:translate-y-3 starting:opacity-0">
                  {department.services.map((s) => (
                    <li key={s.slug} className="border-b border-white/15">
                      <Link href={`/services/${s.slug}`} onClick={close} className="flex min-h-12 items-center justify-between gap-4 py-2 text-[1.0625rem] leading-snug font-medium">
                        {s.name}<span className="shrink-0 font-normal text-sky tabular-nums">{s.price}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/${department.slug}`} onClick={close} className="mt-2 inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4">All about {department.name.toLowerCase()}<ChevronRight aria-hidden="true" size={18} /></Link>
              </div>
            )}
            <ul className="wrap mt-6 grid grid-cols-2 gap-x-6">
              {LINKS.map(([label, href]) => (
                <li key={href}><Link href={href} aria-current={path === href || path.startsWith(`${href}/`) ? "page" : undefined} onClick={close} className="display block py-2 text-[1.6rem] leading-tight decoration-red decoration-2 underline-offset-8 aria-[current=page]:underline">{label}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="wrap flex gap-3 border-t border-white/20 py-4">
            <Link href="/book" onClick={close} className="btn flex-1 bg-white text-oxblood">Book an appointment</Link>
            <a href={`tel:${phone.replace(/\s/g, "")}`} aria-label={`Call ${phone}`} className="btn btn-line size-12 shrink-0 p-0"><Phone aria-hidden="true" size={20} /></a>
          </div>
        </div>
      </dialog>
    </>
  );
}
