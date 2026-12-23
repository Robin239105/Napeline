import { cookies } from "next/headers";
import { CookieBanner } from "@/components/cookie-banner";
import { businessSchema, JsonLd } from "@/components/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CONSENT_COOKIE, type Consent } from "@/lib/consent";
import { menuData } from "@/lib/menu";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = getSettings();
  const consent = (await cookies()).get(CONSENT_COOKIE)?.value;
  return (
    <>
      <a href="#main" className="btn btn-red fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      {settings.announcement && <p className="bg-sky px-5 py-2 text-center text-[0.95rem] font-medium">{settings.announcement}</p>}
      <SiteHeader name={settings.salonName} phone={settings.phone} menu={menuData(settings)} />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} />
      <CookieBanner initial={consent === "all" || consent === "essential" ? (consent as Consent) : null} />
      <JsonLd data={businessSchema(settings)} />
    </>
  );
}
