import { getBookingByToken, startInstant } from "@/lib/booking/bookings";
import { siteUrl } from "@/lib/payments";
import { getSettings } from "@/lib/settings";

const stamp = (instant: number) => new Date(instant).toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** RFC 5545: lines over 75 octets continue on the next line after a space. */
const fold = (line: string) => line.match(/.{1,60}/gu)!.join("\r\n ");

export async function GET(_: Request, { params }: RouteContext<"/booking/[token]/calendar.ics">) {
  const details = getBookingByToken((await params).token);
  if (details?.booking.status !== "confirmed") return new Response("Not found", { status: 404 });
  const s = getSettings();
  const { booking, service, staff } = details;
  const start = startInstant(booking, s.timeZone);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Napeline//Booking//EN", "BEGIN:VEVENT",
    `UID:${booking.ref}@${new URL(siteUrl()).hostname}`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(start + (booking.endMin - booking.startMin) * 60_000)}`,
    `SUMMARY:${escape(`${service.name} at ${s.salonName}`)}`,
    `LOCATION:${escape([s.salonName, s.street, s.city, s.postcode].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${escape(`With ${staff.name}. Booking ${booking.ref}. Change it here: ${siteUrl()}/booking/${booking.token}`)}`,
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${booking.ref}.ics"` },
  });
}
