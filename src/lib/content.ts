import "server-only";
import { posts } from "@/content/journal";
import { looks } from "@/content/looks";
import { reviews } from "@/content/reviews";
import { addons, services } from "@/content/services";
import { team } from "@/content/team";
import type { Category, Service } from "@/content/types";
import { getAvailability, salonNow } from "./booking/availability";

/** Bookable services in menu order. */
export const listServices = (category?: Category) => (category ? services.filter((s) => s.category === category) : services);
export const getService = (slug: string) => services.find((s) => s.slug === slug);
export const listAddons = () => addons;

export const listStaff = () => team;
export function getStaffMember(slug: string) {
  const member = team.find((p) => p.slug === slug);
  return member ? { member, services: services.filter((s) => member.services.includes(s.slug)) } : null;
}
/** The people who offer a service. */
export const staffFor = (service: Service) => team.filter((p) => p.services.includes(service.slug));

export const listLooks = () => looks.map((look) => ({ look, service: services.find((s) => s.slug === look.service)!, staff: team.find((p) => p.slug === look.staff)! }));
export const listReviews = () => reviews;

export const listPosts = () => posts;
export function getPost(slug: string) {
  const post = posts.find((p) => p.slug === slug);
  return post ? { post, author: team.find((p) => p.slug === post.staff)!, more: posts.filter((p) => p !== post).slice(0, 2) } : null;
}

/** The next few openings for a service, for "next free" hints. */
export function nextOpenings(service: Service, limit = 3) {
  const now = salonNow();
  const days = getAvailability({ staffIds: staffFor(service).map((p) => p.id), from: now.date, days: 14, duration: service.durationMin, now });
  return Object.entries(days).flatMap(([date, slots]) => slots.slice(0, 1).map((s) => ({ date, start: s.start, staffId: s.staffIds[0] }))).slice(0, limit);
}
