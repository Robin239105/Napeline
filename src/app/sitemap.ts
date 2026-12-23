import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/content/types";
import { listPosts, listServices, listStaff } from "@/lib/content";
import { legalPages } from "@/lib/legal";
import { siteUrl } from "@/lib/site-url";
import { salon } from "@/content/salon";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string, lastModified?: string) => ({ url: siteUrl() + path, ...(lastModified && { lastModified }) });
  return [
    ...["/", "/services", "/team", "/lookbook", "/journal", "/about", "/contact", "/faq", "/book"].map((p) => url(p)),
    ...CATEGORIES.map((c) => url(`/${c}`)),
    ...listServices().map((s) => url(`/services/${s.slug}`)),
    ...listStaff().map((s) => url(`/team/${s.slug}`)),
    ...listPosts().map((p) => url(`/journal/${p.slug}`, p.publishedOn)),
    ...Object.entries(legalPages(salon)).map(([slug, p]) => url(`/legal/${slug}`, p.updated)),
  ];
}
