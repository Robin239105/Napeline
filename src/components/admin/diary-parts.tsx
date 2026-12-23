"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { nowIn, toHHMM } from "@/lib/time";
import { DatePicker } from "./date-time";

export function DateJump({ date }: { date: string }) {
  const router = useRouter();
  return (
    <div className="w-52">
      <DatePicker value={date} onChange={(next) => router.push(`/admin/diary?date=${next}`)} aria-label="Go to date" className="min-h-11 py-2" />
    </div>
  );
}

const STEP = 15;

/** A stretch of free time. The keyboard opens it at its start; the mouse books the time it points at. */
export function FreeTime({ start, end, top, height, href, label }: { start: number; end: number; top: string; height: string; href: string; label: string }) {
  const [at, setAt] = useState<number | null>(null);
  const minuteAt = (event: React.MouseEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const minute = start + ((event.clientY - box.top) / box.height) * (end - start);
    return Math.max(start, Math.min(end - STEP, Math.floor(minute / STEP) * STEP));
  };
  const router = useRouter();
  return (
    <Link
      href={`${href}&start=${start}`}
      prefetch={false}
      aria-label={label}
      className="absolute inset-x-0 block hover:bg-sky-soft/50 focus-visible:z-10"
      style={{ top, height }}
      onMouseMove={(e) => setAt(minuteAt(e))}
      onMouseLeave={() => setAt(null)}
      onClick={(e) => {
        // detail is 0 when the click came from the keyboard; modified clicks keep their browser meaning.
        if (e.detail === 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        router.push(`${href}&start=${minuteAt(e)}`);
      }}
    >
      {at !== null && (
        <span aria-hidden className="pointer-events-none absolute inset-x-0 border-t-2 border-oxblood px-1.5 text-xs font-medium tabular-nums" style={{ top: `${((at - start) / (end - start)) * 100}%` }}>
          Book {toHHMM(at)}
        </span>
      )}
    </Link>
  );
}

export function NowLine({ timeZone, date, minute, from, to }: { timeZone: string; date: string; minute: number; from: number; to: number }) {
  const [now, setNow] = useState({ date, minute });
  useEffect(() => {
    const timer = setInterval(() => setNow(nowIn(timeZone)), 30_000);
    return () => clearInterval(timer);
  }, [timeZone]);
  if (now.date !== date || now.minute < from || now.minute > to) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 z-20 border-t-2 border-oxblood" style={{ top: `${((now.minute - from) / (to - from)) * 100}%` }}>
      <span className="absolute left-0 -translate-y-1/2 bg-oxblood px-1 text-xs font-semibold text-white tabular-nums">{toHHMM(now.minute)}</span>
    </div>
  );
}
