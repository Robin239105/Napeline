import "server-only";
import { priceLabel } from "@/components/ui";
import { CATEGORIES } from "@/content/types";
import { listLooks, listServices, listStaff } from "./content";
import { DEPARTMENTS } from "./departments";
import { formatDuration } from "./format";
import type { Salon } from "@/content/salon";

/** Only what the menus show, because this is sent with every page. */
export function menuData(settings: Salon) {
  const services = listServices();
  return {
    departments: CATEGORIES.map((c) => ({
      slug: c,
      name: DEPARTMENTS[c].name,
      image: DEPARTMENTS[c].image,
      services: services.filter((s) => s.category === c).map((s) => ({
        slug: s.slug, name: s.name, summary: s.summary, image: s.image || DEPARTMENTS[c].image, price: priceLabel(s, settings), duration: formatDuration(s.durationMin),
      })),
    })).filter((d) => d.services.length > 0),
    team: listStaff().filter((s) => s.photo).slice(0, 7).map((s) => ({ slug: s.slug, name: s.name, role: s.role, photo: s.photo })),
    looks: listLooks().slice(0, 7).map(({ look, service }) => ({
      id: look.id, title: look.title, image: look.image, href: `/services/${service.slug}`, service: service.name,
    })),
  };
}

export type MenuData = ReturnType<typeof menuData>;
