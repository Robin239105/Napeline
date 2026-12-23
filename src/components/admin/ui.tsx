import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, CircleCheck, CircleX, Clock, UserX, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { BookingStatus, DepositStatus } from "@/db/schema";

export const smallButton = "btn btn-line min-h-11 px-4 py-2 text-sm";

export function PageHeader({ title, back, children }: { title: string; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <header className="mb-6">
      {back && (
        <Link href={back.href} className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm text-mute hover:text-ink">
          <ArrowLeft aria-hidden size={16} /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="display text-4xl">{title}</h1>
        {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
      </div>
    </header>
  );
}

export function Section({ title, children, className = "", id }: { title: string; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`min-w-0 border border-line bg-white p-5 sm:p-6 ${className}`}>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="border border-line bg-white p-6 text-mute">{children}</p>;

/** Shown after creating something, when the action redirected here with ?saved=1. */
export function SavedNotice({ show, children = "Added" }: { show: boolean; children?: ReactNode }) {
  if (!show) return null;
  return (
    <p role="status" className="mb-6 flex items-center gap-2 bg-sky-soft px-4 py-3 font-medium">
      <Check aria-hidden size={18} /> {children}
    </p>
  );
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Awaiting deposit",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export const STATUS_ICON: Record<BookingStatus, LucideIcon> = {
  pending: Clock,
  confirmed: Check,
  completed: CircleCheck,
  cancelled: CircleX,
  no_show: UserX,
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const Icon = STATUS_ICON[status];
  const muted = status === "cancelled" || status === "no_show";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm ${muted ? "text-mute" : "font-medium"}`}>
      <Icon aria-hidden size={16} /> {STATUS_LABEL[status]}
    </span>
  );
}

export const DEPOSIT_LABEL: Record<DepositStatus, string> = {
  none: "No deposit taken",
  unpaid: "Not paid yet",
  paid: "Paid",
  refund_due: "Refund due",
  refunded: "Refunded",
  forfeited: "Kept by the salon",
};

export function Thumb({ src, className = "size-12" }: { src: string; className?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden bg-line ${className}`}>
      {src && <Image src={src} alt="" fill sizes="96px" className="object-cover" />}
    </span>
  );
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-5 flex flex-wrap items-center gap-4">
      {page > 1 && <Link href={href(page - 1)} className={smallButton}>Previous</Link>}
      <span className="tabular-nums">Page {page} of {pages}</span>
      {page < pages && <Link href={href(page + 1)} className={smallButton}>Next</Link>}
    </nav>
  );
}
