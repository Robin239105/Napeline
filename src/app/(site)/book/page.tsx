import type { Metadata } from "next";
import { BookingWizard } from "@/components/booking/wizard";
import { CATEGORIES } from "@/content/types";
import { listAddons, listServices, listStaff, staffFor } from "@/lib/content";
import { DEPARTMENTS } from "@/lib/departments";
import { salonNow } from "@/lib/booking/availability";
import { salon } from "@/content/salon";
import { addDays, isIsoDate } from "@/lib/time";

export const metadata: Metadata = {
  title: "Book an appointment",
  description: "Choose a service, pick your person and see live times for hair, barber and beauty appointments. Booking takes about a minute.",
  alternates: { canonical: "/book" },
};

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  const params = await searchParams;
  const s = salon;
  const services = listServices();
  const service = services.find((x) => x.slug === params.service);
  const person = listStaff().find((x) => x.slug === params.staff);
  const now = salonNow();
  const date = typeof params.date === "string" && isIsoDate(params.date) ? params.date : undefined;
  return (
    <BookingWizard
      // A new link into this page (from a service or a person) starts a fresh booking.
      key={`${params.service}-${params.staff}-${params.date}`}
      services={services.map((x) => ({ id: x.id, category: x.category, name: x.name, summary: x.summary, price: x.price, priceFrom: x.priceFrom, durationMin: x.durationMin, staffIds: staffFor(x).map((p) => p.id) }))}
      addons={listAddons().map((x) => ({ id: x.id, category: x.category, name: x.name, summary: x.summary, price: x.price, durationMin: x.durationMin }))}
      team={listStaff().map((x) => ({ id: x.id, name: x.name, role: x.role, photo: x.photo }))}
      departments={CATEGORIES.map((id) => ({ id, name: DEPARTMENTS[id].name }))}
      settings={{ locale: s.locale, currency: s.currency, cancelWindowHours: s.cancelWindowHours }}
      now={now}
      lastDate={addDays(now.date, s.maxAdvanceDays)}
      initial={{ serviceId: service?.id ?? null, staffId: person && (!service || person.services.includes(service.slug)) ? person.id : null, date }}
    />
  );
}
