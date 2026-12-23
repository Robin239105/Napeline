import { CookieBanner } from "@/components/cookie-banner";
import { businessSchema, JsonLd } from "@/components/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { menuData } from "@/lib/menu";
import { salon } from "@/content/salon";

// Pages are built once and refreshed quietly, so "next free" and today's hours stay right.
export const revalidate = 900;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="btn btn-red fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      {salon.announcement && <p className="bg-sky px-5 py-2 text-center text-[0.95rem] font-medium">{salon.announcement}</p>}
      <SiteHeader name={salon.salonName} phone={salon.phone} menu={menuData(salon)} />
      <main id="main">{children}</main>
      <SiteFooter settings={salon} />
      <CookieBanner />
      <JsonLd data={businessSchema(salon)} />
    </>
  );
}
