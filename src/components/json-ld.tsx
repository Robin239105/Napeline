import type { SettingsData } from "@/lib/settings-schema";
import { SOCIALS } from "./social-icon";
import { siteUrl } from "@/lib/payments";
import { toHHMM } from "@/lib/time";

export function JsonLd({ data }: { data: object }) {
  // "<" is escaped so stored text can't close the script element.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const businessId = () => `${siteUrl()}/#business`;

export function businessSchema(s: SettingsData) {
  return {
    "@type": ["HairSalon", "BeautySalon"],
    "@id": businessId(),
    name: s.salonName,
    url: siteUrl(),
    image: `${siteUrl()}/images/salon-interior.jpg`,
    logo: `${siteUrl()}/icons/icon-512.png`,
    telephone: s.phone,
    email: s.email,
    currenciesAccepted: s.currency,
    address: { "@type": "PostalAddress", streetAddress: s.street, addressLocality: s.city, postalCode: s.postcode, addressCountry: s.country },
    geo: { "@type": "GeoCoordinates", latitude: s.latitude, longitude: s.longitude },
    openingHoursSpecification: s.openingHours.flatMap((h, i) => (h ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[i], opens: toHHMM(h.open), closes: toHHMM(h.close) }] : [])),
    sameAs: SOCIALS.map((k) => s[k]).filter((url) => url && new URL(url).pathname !== "/"),
    potentialAction: { "@type": "ReserveAction", target: `${siteUrl()}/book` },
  };
}

export const breadcrumbSchema = (crumbs: { name: string; href: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: siteUrl() + c.href })),
});
