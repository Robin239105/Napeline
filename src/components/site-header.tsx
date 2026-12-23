"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import type { MenuData } from "@/lib/menu";
import { Logo } from "./logo";
import { MegaMenu } from "./mega-menu";
import { MobileMenu } from "./mobile-menu";

export function SiteHeader({ name, phone, menu }: { name: string; phone: string; menu: MenuData }) {
  const path = usePathname();
  const header = useRef<HTMLElement>(null);
  return (
    <header ref={header} className="sticky top-0 z-40 border-b border-line bg-porcelain">
      <div className="wrap flex h-18 items-center justify-between gap-6">
        <Link href="/" aria-label={`${name} home`} className="text-oxblood"><Logo name={name} /></Link>
        <MegaMenu data={menu} anchor={header} path={path} />
        <div className="flex items-center gap-2">
          <Link href="/book" className="btn btn-red min-h-11 px-5 py-2.5">Book</Link>
          <MobileMenu data={menu} name={name} phone={phone} path={path} />
        </div>
      </div>
    </header>
  );
}
