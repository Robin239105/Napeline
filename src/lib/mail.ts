import nodemailer, { type Transporter } from "nodemailer";
import { formatDate, formatMoney, formatTime } from "./format";
import { siteUrl } from "./payments";
import { readSettings } from "./settings";
import type { BookingDetails } from "./booking/bookings";
import type { NotificationKind } from "@/db/schema";

export const mailConfigured = () => Boolean(process.env.SMTP_HOST);

let transport: Transporter | undefined;
export async function sendMail(mail: { to: string; subject: string; html: string; text: string; replyTo?: string }) {
  const port = Number(process.env.SMTP_PORT ?? 465);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  const { salonName, email } = readSettings();
  await transport.sendMail({ from: { name: salonName, address: process.env.MAIL_FROM ?? email }, ...mail });
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type Content = { subject: string; heading: string; lines: string[]; action?: { label: string; url: string } };

export function renderMail({ heading, lines, action }: Omit<Content, "subject">) {
  const s = readSettings();
  const address = [s.street, s.city, s.postcode].filter(Boolean).join(", ");
  const text = [heading, ...lines, action && `${action.label}: ${action.url}`, `${s.salonName}, ${address}, ${s.phone}`].filter(Boolean).join("\n\n");
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#eef2f6;font-family:Helvetica,Arial,sans-serif;color:#26090f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff">
<tr><td style="background:#5a0f22;padding:20px 32px;color:#fff;font-size:20px">${escape(s.salonName)}</td></tr>
<tr><td style="padding:32px"><h1 style="margin:0 0 20px;font-size:26px;line-height:1.2;font-weight:600">${escape(heading)}</h1>
${lines.map((l) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55">${escape(l)}</p>`).join("")}
${action ? `<p style="margin:26px 0 0"><a href="${escape(action.url)}" style="display:inline-block;background:#c4213a;color:#fff;text-decoration:none;padding:14px 22px;font-size:16px;font-weight:600">${escape(action.label)}</a></p>` : ""}
</td></tr><tr><td style="padding:20px 32px;font-size:13px;line-height:1.5;color:#6d4a53;border-top:1px solid #e4e9ee">${escape(address)}<br>${escape(s.phone)}</td></tr>
</table></td></tr></table></body></html>`;
  return { html, text };
}

export function bookingMail(kind: NotificationKind, d: BookingDetails) {
  const s = readSettings();
  const { booking, customer } = d;
  const firstName = customer.name.split(" ")[0];
  const when = `${formatDate(booking.date, s.locale)} at ${formatTime(booking.startMin, s.locale)}`;
  const what = `${d.items.map((i) => i.name).join(", ")} with ${d.staff.name}`;
  const manage = { label: "View or change booking", url: `${siteUrl()}/booking/${booking.token}` };
  const paid = booking.depositStatus === "paid" ? booking.deposit : 0;
  const balance = paid
    ? `You've paid a ${formatMoney(paid, s)} deposit. ${formatMoney(booking.total - paid, s)} is due on the day.`
    : `${formatMoney(booking.total, s)} is due on the day.`;
  const policy = `You can move or cancel for free up to ${s.cancelWindowHours} hours before.`;

  const content: Record<NotificationKind, Content> = {
    confirmation: {
      subject: `Booked: ${when} (${booking.ref})`,
      heading: `You're booked in, ${firstName}`,
      lines: [when, what, balance, policy],
      action: manage,
    },
    reminder: {
      subject: `Reminder: ${when}`,
      heading: `See you soon, ${firstName}`,
      lines: [when, what, balance, `Can't make it? Let us know as early as you can on ${s.phone}.`],
      action: manage,
    },
    rescheduled: {
      subject: `New time: ${when} (${booking.ref})`,
      heading: "Your appointment has moved",
      lines: [`It's now ${when}.`, what, balance, policy],
      action: manage,
    },
    cancelled: {
      subject: `Cancelled: ${booking.ref}`,
      heading: "Your appointment is cancelled",
      lines: [
        `${what}, ${when}.`,
        ...(["refunded", "refund_due"].includes(booking.depositStatus)
          ? [`We're refunding your ${formatMoney(booking.deposit, s)} deposit. Banks usually take 5 to 10 days to show it.`]
          : booking.depositStatus === "forfeited"
            ? [`This was inside our ${s.cancelWindowHours}-hour notice period, so the ${formatMoney(booking.deposit, s)} deposit isn't refundable.`]
            : []),
        "We'd love to see you another time.",
      ],
      action: { label: "Book another time", url: `${siteUrl()}/book` },
    },
    review_request: {
      subject: `How was your visit, ${firstName}?`,
      heading: "How did we do?",
      lines: [`Thanks for coming in for your ${d.service.name.toLowerCase()}. A short review helps ${d.staff.name} and helps other people choose.`],
      action: { label: "Leave a review", url: `${siteUrl()}/booking/${booking.token}#review` },
    },
  };
  return { subject: content[kind].subject, ...renderMail(content[kind]) };
}
