"use client";

import { NavigationMenu } from "@base-ui/react/navigation-menu";
import { ArrowRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode, type RefObject } from "react";
import type { MenuData } from "@/lib/menu";

const tab =
  "flex min-h-11 cursor-pointer items-center gap-1 border-b-2 border-transparent font-medium transition-colors hover:border-sky aria-[current=page]:border-red data-popup-open:border-oxblood data-popup-open:text-oxblood";
/* Panels slide the way you moved between tabs. */
const panel =
  "w-(--anchor-width) transition-[opacity,translate] duration-300 ease-comb data-starting-style:opacity-0 data-ending-style:opacity-0 data-starting-style:data-[activation-direction=left]:-translate-x-16 data-starting-style:data-[activation-direction=right]:translate-x-16 data-ending-style:data-[activation-direction=left]:translate-x-16 data-ending-style:data-[activation-direction=right]:-translate-x-16";

export function MegaMenu({ data, anchor, path }: { data: MenuData; anchor: RefObject<HTMLElement | null>; path: string }) {
  const within = (...roots: string[]) => (roots.some((r) => path === r || path.startsWith(`${r}/`)) ? "page" : undefined);
  const drop = (label: string, current: "page" | undefined, content: ReactNode) => (
    <NavigationMenu.Item value={label}>
      <NavigationMenu.Trigger aria-current={current} className={tab}>
        {label}
        <NavigationMenu.Icon className="transition-transform duration-200 data-popup-open:rotate-180"><ChevronDown aria-hidden="true" size={17} /></NavigationMenu.Icon>
      </NavigationMenu.Trigger>
      <NavigationMenu.Content className={panel}>{content}</NavigationMenu.Content>
    </NavigationMenu.Item>
  );
  const link = (label: string, href: string) => (
    <NavigationMenu.Item><NavigationMenu.Link render={<Link href={href} />} aria-current={within(href)} className={tab}>{label}</NavigationMenu.Link></NavigationMenu.Item>
  );

  return (
    <NavigationMenu.Root aria-label="Main" className="hidden lg:block" delay={80} closeDelay={160}>
      <NavigationMenu.List className="flex gap-7 xl:gap-9">
        {drop("Services", within("/services", ...data.departments.map((d) => `/${d.slug}`)), <ServicesPanel data={data} />)}
        {data.team.length > 0 && drop("Team", within("/team"), <TeamPanel team={data.team} />)}
        {data.looks.length > 0 && drop("Lookbook", within("/lookbook"), <LooksPanel looks={data.looks} />)}
        {link("Journal", "/journal")}
        {link("About", "/about")}
        {link("Contact", "/contact")}
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Backdrop className="fixed inset-0 z-30 bg-ink/45 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <NavigationMenu.Positioner anchor={anchor} positionMethod="fixed" side="bottom" align="start" sideOffset={0} collisionPadding={0} collisionAvoidance={{ side: "none", align: "none" }} className="z-40 w-(--anchor-width)">
          {/* The panel is combed down from the header. */}
          <NavigationMenu.Popup className="on-dark relative h-(--popup-height) w-full overflow-hidden bg-oxblood text-white transition-[height,clip-path] duration-400 ease-comb [clip-path:inset(0_0_0_0)] data-ending-style:duration-200 data-ending-style:[clip-path:inset(0_0_100%_0)] data-starting-style:[clip-path:inset(0_0_100%_0)]">
            <NavigationMenu.Viewport className="relative h-full max-h-[calc(100dvh-4.5rem)] w-full overflow-y-auto overflow-x-hidden" />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}

const PanelLink = ({ href, className, children, ...rest }: { href: string; className?: string; children: ReactNode; onMouseEnter?: () => void; onFocus?: () => void }) => (
  <NavigationMenu.Link closeOnClick render={<Link href={href} />} className={className} {...rest}>{children}</NavigationMenu.Link>
);

const More = ({ href, children }: { href: string; children: ReactNode }) => (
  <PanelLink href={href} className="group/more inline-flex min-h-11 items-center gap-2 font-semibold">
    <span className="underline decoration-[1.5px] underline-offset-[0.3em]">{children}</span>
    <ArrowRight aria-hidden="true" size={18} className="transition-transform group-hover/more:translate-x-1" />
  </PanelLink>
);

type Preview = { image: string; name: string; summary?: string; detail?: string };

function ServicesPanel({ data }: { data: MenuData }) {
  // The photo on show, with the one before it underneath until the new one has loaded.
  const [shown, setShown] = useState<Preview[]>(() => {
    const first = data.departments[0]?.services[0];
    return first ? [toPreview(first)] : [];
  });
  const show = (next: Preview) => setShown((now) => (now.at(-1)?.name === next.name ? now : [...now.slice(-1), next]));
  const on = (next: Preview) => ({ onMouseEnter: () => show(next), onFocus: () => show(next) });
  const current = shown.at(-1);

  return (
    <div className="grid grid-cols-[1fr_minmax(19rem,34%)]">
      <div className="flex flex-col justify-between gap-6 py-10 pr-8 pl-[max(clamp(1.25rem,4vw,4rem),calc((100vw-90rem)/2+4rem))] xl:pr-14">
        <div className="grid grid-cols-3 gap-6 xl:gap-10">
          {data.departments.map((d) => (
            <section key={d.slug} aria-labelledby={`menu-${d.slug}`}>
              <h2 id={`menu-${d.slug}`} className="display text-[2.25rem] leading-none">
                <PanelLink href={`/${d.slug}`} className="inline-block pb-1 text-sky transition-colors hover:text-white" {...on({ image: d.image, name: d.name })}>{d.name}</PanelLink>
              </h2>
              <ul className="mt-4 border-t border-white/20 pt-2">
                {d.services.map((s) => (
                  <li key={s.slug}>
                    <PanelLink href={`/services/${s.slug}`} className={`-mx-3 flex min-h-10 items-baseline justify-between gap-3 rounded-lg px-3 py-2 leading-snug transition-colors hover:bg-white/10 ${current?.name === s.name ? "bg-white/10" : ""}`} {...on(toPreview(s))}>
                      <span className="font-medium">{s.name}</span>
                      <span className="shrink-0 text-[0.95rem] text-sky tabular-nums max-xl:hidden">{s.price}</span>
                    </PanelLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-8"><More href="/services">Full price list</More><More href="/find-booking">Find my booking</More></div>
      </div>
      <div className="relative min-h-[30rem] overflow-hidden bg-oxblood-deep">
        {shown.map((p) => (
          <Image key={p.name} src={p.image} alt="" fill sizes="34vw" onLoad={(e) => { e.currentTarget.dataset.loaded = ""; }} className="scale-106 object-cover opacity-0 transition-[opacity,scale] duration-500 ease-comb data-loaded:scale-100 data-loaded:opacity-100" />
        ))}
        {current && (
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink via-ink/75 to-transparent px-8 pt-28 pb-8">
            <p className="display text-4xl leading-none">{current.name}</p>
            {current.summary && <p className="mt-2 max-w-[34ch] leading-snug">{current.summary}</p>}
            {current.detail && <p className="mt-3 font-semibold text-sky tabular-nums">{current.detail}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

const toPreview = (s: MenuData["departments"][number]["services"][number]): Preview => ({ image: s.image, name: s.name, summary: s.summary, detail: `${s.duration}, ${s.price}` });

function TeamPanel({ team }: { team: MenuData["team"] }) {
  return (
    <div className="wrap py-10">
      <ul className="group/team flex gap-4 xl:gap-5">
        {team.map((p) => (
          <li key={p.slug} className="max-w-60 min-w-0 flex-1 transition-opacity duration-300 group-hover/team:opacity-45 hover:opacity-100! focus-within:opacity-100!">
            <PanelLink href={`/team/${p.slug}`} className="group/face block">
              <span className="relative block aspect-3/4 overflow-hidden rounded-t-full bg-oxblood-deep">
                <Image src={p.photo} alt="" fill sizes="16vw" className="object-cover transition-[scale] duration-700 ease-comb group-hover/face:scale-106" />
              </span>
              <span className="display mt-4 block text-[1.35rem] leading-tight">{p.name}</span>
              <span className="mt-1 block text-[0.95rem] leading-snug text-sky">{p.role}</span>
            </PanelLink>
          </li>
        ))}
      </ul>
      <div className="mt-5"><More href="/team">Meet the whole team</More></div>
    </div>
  );
}

function LooksPanel({ looks }: { looks: MenuData["looks"] }) {
  return (
    <div className="wrap py-10">
      {/* Whichever look you're on opens up; the others make room. */}
      <ul className="flex h-[min(26rem,55dvh)] gap-2.5">
        {looks.map((l) => (
          <li key={l.id} className="min-w-0 flex-1 transition-[flex-grow] duration-500 ease-comb hover:grow-[2.6] focus-within:grow-[2.6] [ul:not(:hover,:focus-within)>&:first-child]:grow-[2.6]">
            <PanelLink href={l.href} className="group/look relative block h-full overflow-hidden rounded-lg bg-oxblood-deep">
              <Image src={l.image} alt="" fill sizes="30vw" className="object-cover" />
              <span className="absolute bottom-0 left-0 w-full min-w-56 bg-linear-to-t from-ink/90 to-transparent px-5 pt-20 pb-5 opacity-0 transition-opacity duration-300 group-hover/look:opacity-100 group-focus-visible/look:opacity-100">
                <span className="display block text-2xl leading-tight">{l.title}</span>
                {l.service && <span className="mt-1 block text-sky">{l.service}</span>}
              </span>
            </PanelLink>
          </li>
        ))}
      </ul>
      <div className="mt-5"><More href="/lookbook">Open the lookbook</More></div>
    </div>
  );
}
