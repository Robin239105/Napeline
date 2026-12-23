"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { signOutAction } from "@/app/admin/_actions/auth";

type Item = { href: string; label: string; count?: number };

export function Nav({ groups, userName }: { groups: Item[][]; userName: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const current = (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));

  return (
    <div className="on-dark bg-oxblood text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-y-auto">
      <div className="flex items-center justify-between px-5 py-3 lg:py-6">
        <Link href="/admin" className="display text-3xl leading-none">
          Napeline
        </Link>
        <button type="button" className="flex min-h-11 items-center gap-2 lg:hidden" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden size={20} /> : <Menu aria-hidden size={20} />} Menu
        </button>
      </div>
      <nav id="admin-nav" aria-label="Admin" className={`${open ? "block" : "hidden"} px-3 pb-5 lg:flex lg:flex-1 lg:flex-col`}>
        {groups.map((items) => (
          <ul key={items[0].href} className="border-t border-white/20 py-3">
            {items.map(({ href, label, count }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current(href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center justify-between rounded-md px-3 hover:bg-white/10 aria-[current=page]:bg-sky aria-[current=page]:font-semibold aria-[current=page]:text-ink lg:min-h-9"
                >
                  {label}
                  {count ? (
                    <span className="text-sm tabular-nums">
                      {count}
                      <span className="sr-only"> waiting</span>
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        ))}
        <div className="border-t border-white/20 px-3 pt-4 text-sm lg:mt-auto">
          <p className="wrap-anywhere">Signed in as {userName}</p>
          <Link href="/admin/account" onClick={() => setOpen(false)} className="link flex min-h-11 items-center lg:min-h-9">
            Change my password
          </Link>
          <Link href="/" className="link flex min-h-11 items-center lg:min-h-9">
            View the website
          </Link>
          <form action={signOutAction}>
            <button className="link min-h-11 lg:min-h-9">Sign out</button>
          </form>
        </div>
      </nav>
    </div>
  );
}
