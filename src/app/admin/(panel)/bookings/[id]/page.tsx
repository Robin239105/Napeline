import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { MoveForm } from "@/components/admin/booking-forms";
import { ActionButton, ConfirmButton } from "@/components/admin/form";
import { DEPOSIT_LABEL, PageHeader, SavedNotice, Section, StatusBadge } from "@/components/admin/ui";
import { db } from "@/db";
import { NOTIFICATION_KINDS, notifications, staff, type NotificationKind } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { eligibleStaff } from "@/lib/booking/availability";
import { getBookingDetails, startInstant } from "@/lib/booking/bookings";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { bookingMail, mailConfigured } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { cancelDeskBooking, closeOutBooking, resendEmail, retryRefund } from "../../../_actions/bookings";
import { pageId } from "../../../_lib/input";
import { isRemoved, salonNow } from "../../../_lib/queries";

export const metadata: Metadata = { title: "Booking" };

const KIND_LABEL: Record<NotificationKind, string> = {
  confirmation: "Confirmation",
  reminder: "Reminder",
  rescheduled: "New time",
  cancelled: "Cancellation",
  review_request: "Review request",
};
const SEND_LABEL = {
  scheduled: "Scheduled",
  sending: "Sending",
  sent: "Sent",
  logged: "Not sent, email isn't set up",
  failed: "Failed",
};

const hasStarted = (booking: Parameters<typeof startInstant>[0], timeZone: string) => startInstant(booking, timeZone) <= Date.now();

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; mail?: string }> }) {
  await requireUser();
  const id = await pageId(params);
  const details = getBookingDetails(id);
  if (!details) notFound();
  const { booking, customer, items } = details;
  const query = await searchParams;
  const settings = getSettings();
  const { locale, timeZone } = settings;
  const money = (n: number) => formatMoney(n, settings);
  const started = hasStarted(booking, timeZone);
  const live = booking.status === "confirmed" || booking.status === "pending";
  const removed = isRemoved(customer.email);
  const instant = (at: number) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone }).format(at);

  const mails = db.select().from(notifications).where(eq(notifications.bookingId, id)).orderBy(desc(notifications.sendAt)).all();
  const kind = NOTIFICATION_KINDS.find((k) => k === query.mail);
  const preview = kind && bookingMail(kind, details);
  const able = eligibleStaff(booking.serviceId, null);
  const team = db.select({ id: staff.id, name: staff.name }).from(staff).where(and(eq(staff.active, true), inArray(staff.id, able))).orderBy(staff.sort).all();
  const paid = booking.depositStatus === "paid" || booking.depositStatus === "forfeited";

  return (
    <>
      <PageHeader title={customer.name} back={{ href: "/admin/bookings", label: "Bookings" }}>
        <StatusBadge status={booking.status} />
      </PageHeader>
      <SavedNotice show={query.saved === "1" && live && !mails.some((m) => m.kind === "rescheduled")}>
        Booked in. {mailConfigured() ? "A confirmation email is on its way." : "Email isn't connected yet, so the client hasn't been told."}
      </SavedNotice>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0 space-y-6">
          <section className="border border-line bg-white p-5 sm:p-6">
            <h2 className="display text-3xl">
              {formatDate(booking.date, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </h2>
            <p className="mt-1 text-lg tabular-nums">
              {formatTime(booking.startMin, locale)} to {formatTime(booking.endMin, locale)} with {details.staff.name}
            </p>
            <table className="mt-5 w-full">
              <caption className="sr-only">Services and prices</caption>
              <tbody className="divide-y divide-line border-y border-line">
                {items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row" className="py-2.5 text-left font-normal">
                      {item.name} <span className="text-sm text-mute">{formatDuration(item.durationMin)}</span>
                    </th>
                    <td className="py-2.5 text-right tabular-nums">{money(item.price)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <th scope="row" className="pt-2.5 text-left">Total</th>
                  <td className="pt-2.5 text-right tabular-nums">{money(booking.total)}</td>
                </tr>
                {booking.deposit > 0 && (
                  <tr>
                    <th scope="row" className="pt-1 text-left font-normal">Deposit: {DEPOSIT_LABEL[booking.depositStatus].toLowerCase()}</th>
                    <td className="pt-1 text-right tabular-nums">{money(booking.deposit)}</td>
                  </tr>
                )}
                {paid && booking.status !== "cancelled" && booking.status !== "no_show" && (
                  <tr className="font-semibold">
                    <th scope="row" className="pt-1 text-left">{booking.status === "completed" ? "Balance on the day" : "Left to pay on the day"}</th>
                    <td className="pt-1 text-right tabular-nums">{money(booking.total - booking.deposit)}</td>
                  </tr>
                )}
              </tfoot>
            </table>
            {booking.note && (
              <div className="mt-5 bg-sky-soft p-4">
                <h3 className="font-semibold">Note</h3>
                <p className="whitespace-pre-line wrap-anywhere">{booking.note}</p>
              </div>
            )}

            {booking.depositStatus === "refund_due" && (
              <div className="mt-5 border-2 border-red p-4">
                <p className="mb-3">The {money(booking.deposit)} deposit still has to go back to {customer.name}. We retry this automatically.</p>
                <ActionButton action={retryRefund.bind(null, id)}>Try the refund now</ActionButton>
              </div>
            )}
            {live && (
              <div className="mt-6 flex flex-wrap items-start gap-3">
                {booking.status === "confirmed" && started && (
                  <>
                    <ActionButton action={closeOutBooking.bind(null, id, "completed")} className="btn btn-red">Mark as completed</ActionButton>
                    <ConfirmButton
                      action={closeOutBooking.bind(null, id, "no_show")}
                      label="Mark as no-show"
                      title={`${customer.name} didn't come?`}
                      confirm="Mark as no-show"
                      className="btn btn-line"
                    >
                      <p>{booking.depositStatus === "paid" ? `The salon keeps the ${money(booking.deposit)} deposit. ` : ""}This can&apos;t be changed back.</p>
                    </ConfirmButton>
                  </>
                )}
                <ConfirmButton
                  action={cancelDeskBooking.bind(null, id)}
                  label="Cancel appointment"
                  title="Cancel this appointment?"
                  confirm="Cancel appointment"
                  keep="Keep it"
                  className="btn btn-line"
                >
                  <p>
                    {customer.name}, {formatDate(booking.date, locale)} at {formatTime(booking.startMin, locale)}.
                  </p>
                  <p>
                    {booking.depositStatus === "paid" ? `Their ${money(booking.deposit)} deposit is refunded in full. ` : ""}
                    {booking.status === "confirmed" && mailConfigured() ? "They get an email to say it's cancelled. " : ""}This can&apos;t be undone.
                  </p>
                </ConfirmButton>
              </div>
            )}
          </section>

          {booking.status === "confirmed" && (
            <Section title="Move appointment">
              <MoveForm bookingId={id} team={team} staffId={booking.staffId} date={booking.date} start={booking.startMin} today={salonNow().date} />
            </Section>
          )}

          <Section title="Emails" id="emails">
            {mails.length === 0 && <p className="text-mute">No emails for this booking.</p>}
            <ul className="divide-y divide-line">
              {mails.map((mail) => (
                <li key={mail.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                  <span className="min-w-0 flex-1 basis-56">
                    <span className="font-medium">{KIND_LABEL[mail.kind]}</span>
                    <span className="block text-sm text-mute tabular-nums">
                      {SEND_LABEL[mail.status]}, {instant(mail.status === "scheduled" ? mail.sendAt : (mail.processedAt ?? mail.sendAt))}
                    </span>
                    {mail.status === "failed" && mail.error && <span className="block text-sm wrap-anywhere text-red">{mail.error}</span>}
                  </span>
                  {mail.status === "failed" && <ActionButton action={resendEmail.bind(null, mail.id)}>Send again</ActionButton>}
                  <Link href={`/admin/bookings/${id}?mail=${mail.kind}#preview`} prefetch={false} className="link inline-flex min-h-11 items-center" aria-label={`Preview ${KIND_LABEL[mail.kind].toLowerCase()} email`}>Preview</Link>
                </li>
              ))}
            </ul>
            {preview && (
              <div id="preview" className="mt-5">
                <p className="wrap-anywhere"><span className="font-semibold">Subject:</span> {preview.subject}</p>
                <p className="mb-3 text-sm text-mute">Uses the booking as it stands now, so it can differ from what was sent earlier.</p>
                <iframe title={`Preview: ${preview.subject}`} srcDoc={preview.html} sandbox="" className="h-140 w-full border border-line" />
              </div>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Client">
            <p className="font-semibold">{customer.name}</p>
            {!removed && (
              <>
                <p><a href={`mailto:${customer.email}`} className="link inline-flex min-h-11 items-center wrap-anywhere">{customer.email}</a></p>
                {customer.phone && <p><a href={`tel:${customer.phone.replace(/[^+\d]/g, "")}`} className="link inline-flex min-h-11 items-center tabular-nums">{customer.phone}</a></p>}
              </>
            )}
            {customer.notes && <p className="mt-3 bg-sky-soft p-3 text-sm whitespace-pre-line wrap-anywhere"><span className="block font-semibold">Private notes</span>{customer.notes}</p>}
            <p className="mt-3"><Link href={`/admin/clients/${customer.id}`} className="link inline-flex min-h-11 items-center">All visits and notes</Link></p>
          </Section>
          <Section title="Booking details">
            <dl className="space-y-3 [&_dt]:text-sm [&_dt]:text-mute">
              <div><dt>Reference</dt><dd className="font-medium tabular-nums">{booking.ref}</dd></div>
              <div><dt>Made</dt><dd>{instant(booking.createdAt)}, {booking.source === "admin" ? "by the desk" : "online"}</dd></div>
              <div><dt>Deposit</dt><dd>{DEPOSIT_LABEL[booking.depositStatus]}</dd></div>
              {booking.blockedUntilMin > booking.endMin && <div><dt>Clean-down</dt><dd>{formatDuration(booking.blockedUntilMin - booking.endMin)} afterwards</dd></div>}
              {details.review && <div><dt>Their review</dt><dd>{details.review.rating} out of 5: {details.review.body}</dd></div>}
            </dl>
          </Section>
        </div>
      </div>
    </>
  );
}
