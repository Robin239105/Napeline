import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { eligibleStaff, getAvailability, getBasket } from "@/lib/booking/availability";
import { formatTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { idSchema, isoDate, optionalId } from "../_lib/input";

const query = z.object({
  date: isoDate,
  staff: optionalId.default(null),
  service: idSchema.optional(),
  addons: z.array(idSchema).max(20),
  /** When moving a booking, its own length and slot apply. */
  booking: idSchema.optional(),
});

export async function GET(request: Request) {
  if (!(await currentUser())) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const input = query.safeParse({ ...Object.fromEntries(params), addons: params.getAll("addon") });
  if (!input.success) return Response.json({ error: "Choose a service and a date first." }, { status: 400 });
  const { date, staff, service, addons, booking: bookingId } = input.data;

  let serviceId: number, duration: number, buffer: number;
  if (bookingId) {
    const booking = db.select().from(bookings).where(eq(bookings.id, bookingId)).get();
    if (!booking) return Response.json({ error: "This booking no longer exists." }, { status: 404 });
    serviceId = booking.serviceId;
    duration = booking.endMin - booking.startMin;
    buffer = booking.blockedUntilMin - booking.endMin;
  } else {
    const basket = service ? getBasket(service, addons) : null;
    if (!basket) return Response.json({ error: "That service isn't available. Please choose another." }, { status: 400 });
    serviceId = basket.service.id;
    ({ duration, buffer } = basket);
  }
  const days = getAvailability({ staffIds: eligibleStaff(serviceId, staff), from: date, to: date, duration, buffer, excludeBookingId: bookingId, desk: true });
  const { locale } = getSettings();
  return Response.json({ slots: days[date].map(({ start }) => ({ start, label: formatTime(start, locale) })) });
}
