import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ManageBooking, ReviewForm } from "@/components/booking/manage";
import { eligibleStaff } from "@/lib/booking/availability";
import { getBookingByToken, insideFreeWindow, startInstant, syncStripePayment } from "@/lib/booking/bookings";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { mailConfigured } from "@/lib/mail";
import { stripe } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { addDays, nowIn } from "@/lib/time";

// The address contains the access token, so keep it out of search engines and referrers.
export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function BookingPage({ params }: PageProps<"/booking/[token]">) {
  const { token } = await params;
  let details = getBookingByToken(token);
  if (!details) notFound();
  if (details.booking.depositStatus === "unpaid" && details.booking.stripeSessionId) {
    await syncStripePayment(details.booking).catch((error) => console.error("Could not check payment", error));
    details = getBookingByToken(token)!;
  }
  const { booking, customer, staff, items, review } = details;
  const s = getSettings();
  // eslint-disable-next-line react-hooks/purity -- rendered per request on the server
  const now = Date.now();
  const upcoming = booking.status === "confirmed" && startInstant(booking, s.timeZone) > now;
  const holding = booking.status === "pending" && booking.holdExpiresAt! > now;
  const free = insideFreeWindow(booking);
  const today = nowIn(s.timeZone).date;
  const paid = booking.depositStatus === "paid" ? booking.deposit : 0;

  let payUrl = `/book/pay/${token}`;
  if (holding && booking.stripeSessionId) payUrl = (await stripe().checkout.sessions.retrieve(booking.stripeSessionId)).url ?? "/book";

  const heading = holding ? "One step left" : booking.status === "pending" ? "This hold has run out" : booking.status === "cancelled" ? "This booking is cancelled" : booking.status === "completed" ? "Thanks for coming in" : booking.status === "no_show" ? "We missed you" : upcoming ? `You're booked in, ${customer.name.split(" ")[0]}` : "Your appointment";

  return (
    <div className="wrap grid gap-12 py-12 lg:grid-cols-[1fr_24rem] lg:gap-20 lg:py-20">
      <div>
        <h1 className="display text-title text-oxblood">{heading}</h1>
        {holding && <p className="mt-6 text-lead">Pay the deposit to confirm. We&apos;re holding your time until {formatTime(nowIn(s.timeZone, booking.holdExpiresAt!).minute, s.locale)}.</p>}
        {booking.status === "pending" && !holding && <p className="mt-6 text-lead">The deposit wasn&apos;t paid in time, so we let the slot go. Nothing was charged.</p>}
        {booking.status === "cancelled" && <p className="mt-6 text-lead">{booking.depositStatus === "refunded" || booking.depositStatus === "refund_due" ? `Your ${formatMoney(booking.deposit, s)} deposit is on its way back. Banks usually take 5 to 10 days.` : booking.depositStatus === "forfeited" ? `It was inside our ${s.cancelWindowHours}-hour notice period, so the deposit isn't refundable.` : "Nothing was charged."}</p>}
        {upcoming && mailConfigured() && <p className="mt-6 text-lead">We&apos;ve emailed the details to {customer.email}. Keep that email: its link brings you back here.</p>}
        {upcoming && !mailConfigured() && <p className="mt-6 text-lead">Bookmark this page. It&apos;s where you can check, move or cancel your appointment.</p>}

        {(upcoming || holding) && <p className="display mt-8 text-heading">{formatDate(booking.date, s.locale)}<br />{formatTime(booking.startMin, s.locale)} to {formatTime(booking.endMin, s.locale)} with {staff.name}</p>}

        {holding && <p className="mt-8"><a href={payUrl} className="btn btn-red px-8 text-lg">Pay {formatMoney(booking.deposit, s)} deposit</a></p>}
        {["cancelled", "no_show"].includes(booking.status) || (booking.status === "pending" && !holding) ? <p className="mt-8"><Link href="/book" className="btn btn-red px-8">Book another time</Link></p> : null}
        {upcoming && (
          <>
            <p className="mt-8"><a href={`/booking/${token}/calendar.ics`} className="btn btn-red px-8">Add to calendar</a></p>
            <ManageBooking token={token} canMove={free} today={today} lastDate={addDays(today, s.maxAdvanceDays)} locale={s.locale}
              person={eligibleStaff(booking.serviceId, booking.staffId).length ? { id: staff.id, name: staff.name } : null}
              refundNote={!paid ? "There's no charge." : free ? `Your ${formatMoney(paid, s)} deposit will be refunded.` : `It's less than ${s.cancelWindowHours} hours away, so your ${formatMoney(paid, s)} deposit won't be refunded.`} />
            {!free && <p className="mt-4 text-mute">It&apos;s less than {s.cancelWindowHours} hours away, so please call {s.phone} if you need a different time.</p>}
          </>
        )}
        {booking.status === "completed" && (
          <section id="review" className="mt-10 max-w-xl"><h2 className="display text-heading">How did we do?</h2>{review ? <p className="mt-4">Thank you, we have your review.</p> : <ReviewForm token={token} />}</section>
        )}
      </div>
      <aside className="self-start bg-sky p-6">
        <h2 className="display text-2xl">Booking {booking.ref}</h2>
        <ul className="mt-4 grid gap-1.5">{items.map((i) => <li key={i.id} className="flex justify-between gap-4"><span>{i.name}<span className="block text-[0.95rem] text-mute">{formatDuration(i.durationMin)}</span></span><span className="tabular-nums">{formatMoney(i.price, s)}</span></li>)}</ul>
        <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-1 border-t border-ink/25 pt-4 tabular-nums">
          <dt className="font-semibold">Total</dt><dd className="text-right font-semibold">{formatMoney(booking.total, s)}</dd>
          {paid > 0 && <><dt>Deposit paid</dt><dd className="text-right">{formatMoney(paid, s)}</dd><dt>Due on the day</dt><dd className="text-right">{formatMoney(booking.total - paid, s)}</dd></>}
        </dl>
        <address className="mt-5 border-t border-ink/25 pt-4 not-italic">{s.salonName}<br />{s.street}<br />{[s.city, s.postcode].filter(Boolean).join(" ")}<br /><a className="link" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></address>
      </aside>
    </div>
  );
}
