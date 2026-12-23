import { z } from "zod";
import { eligibleStaff, getAvailability, getBasket } from "@/lib/booking/availability";
import { getBookingByToken } from "@/lib/booking/bookings";
import { addDays, isIsoDate } from "@/lib/time";

const MAX_DAYS = 14;
const id = z.coerce.number<string>().int().positive();
const query = z.object({
  service: id.optional(),
  addons: z.string().max(100).optional().transform((v) => (v ? v.split(",") : [])).pipe(z.array(id).max(10)),
  staff: id.optional(),
  from: z.string().refine(isIsoDate),
  /** Moving an existing booking: its own length applies and its own slot counts as free. */
  booking: z.string().max(64).optional(),
});

export function GET(request: Request) {
  const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { service, addons, staff, from, booking: token } = parsed.data;
  const range = { from, to: addDays(from, MAX_DAYS - 1) };

  if (token) {
    const found = getBookingByToken(token)?.booking;
    if (!found) return Response.json({ error: "Booking not found" }, { status: 404 });
    return Response.json(
      getAvailability({
        ...range,
        staffIds: eligibleStaff(found.serviceId, staff ?? null),
        duration: found.endMin - found.startMin,
        buffer: found.blockedUntilMin - found.endMin,
        excludeBookingId: found.id,
      }),
    );
  }
  const basket = service ? getBasket(service, addons) : null;
  if (!basket) return Response.json({ error: "Service not found" }, { status: 404 });
  return Response.json(getAvailability({ ...range, staffIds: eligibleStaff(basket.service.id, staff ?? null), duration: basket.duration, buffer: basket.buffer }));
}
