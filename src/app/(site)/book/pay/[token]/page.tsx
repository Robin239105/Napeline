import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { payDemoDeposit } from "@/lib/booking/actions";
import { getBookingByToken } from "@/lib/booking/bookings";
import { formatDate, formatMoney, formatTime } from "@/lib/format";
import { paymentMode } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { nowIn } from "@/lib/time";

export const metadata: Metadata = { title: "Deposit", robots: { index: false } };

export default async function DemoPayPage({ params }: PageProps<"/book/pay/[token]">) {
  const { token } = await params;
  const details = getBookingByToken(token);
  if (!details || paymentMode() !== "demo") notFound();
  const { booking, service, staff } = details;
  if (booking.status !== "pending") redirect(`/booking/${token}`);
  const s = getSettings();
  return (
    <div className="wrap max-w-2xl py-14 lg:py-20">
      <h1 className="display text-title text-oxblood">Confirm your booking</h1>
      <p className="mt-6 bg-sky p-5">No card is needed and nothing is charged. Confirm below to keep your time.</p>
      <dl className="mt-8 grid grid-cols-[1fr_auto] gap-x-6 gap-y-3 border-y border-ink/20 py-6">
        <dt>{service.name} with {staff.name}</dt><dd className="text-right">{formatDate(booking.date, s.locale)}, {formatTime(booking.startMin, s.locale)}</dd>
        <dt>Total</dt><dd className="text-right tabular-nums">{formatMoney(booking.total, s)}</dd>
        <dt className="font-semibold">Deposit</dt><dd className="text-right font-semibold tabular-nums">{formatMoney(booking.deposit, s)}</dd>
      </dl>
      <p className="mt-6 text-mute">We&apos;re holding your time until {formatTime(nowIn(s.timeZone, booking.holdExpiresAt!).minute, s.locale)}.</p>
      <form action={payDemoDeposit.bind(null, token)} className="mt-6 flex flex-wrap items-center gap-4">
        <SubmitButton pendingLabel="Confirming…">Confirm booking</SubmitButton>
        <Link href="/book" className="link">Start again</Link>
      </form>
    </div>
  );
}
