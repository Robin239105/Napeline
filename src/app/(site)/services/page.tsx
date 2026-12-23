import type { Metadata } from "next";
import Link from "next/link";
import { BookBand, PageIntro, PriceList } from "@/components/ui";
import { CATEGORIES } from "@/db/schema";
import { listAddons, listServices } from "@/lib/content";
import { DEPARTMENTS } from "@/lib/departments";
import { formatDuration, formatMoney } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Services and prices",
  description: "The full Napeline price list: haircuts, colour, braids, skin fades, shaves, facials, brows, lashes and nails. Clear prices, live booking.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  const s = getSettings();
  return (
    <>
      <PageIntro trail={[{ name: "Services", href: "/services" }]} title="The whole price list">
        <p>Prices depend on time and materials, not on who you are. Where you see &quot;from&quot;, we&apos;ll confirm the exact figure before we start.</p>
      </PageIntro>
      <div className="wrap grid gap-20 pb-24">
        {CATEGORIES.map((c) => {
          const addons = listAddons().filter((a) => a.category === c);
          return (
            <section key={c} aria-labelledby={c} className="grid gap-8 lg:grid-cols-[1fr_3fr] lg:gap-16">
              <div className="lg:sticky lg:top-28 lg:self-start"><h2 id={c} className="display text-title">{DEPARTMENTS[c].name}</h2><p className="mt-2"><Link href={`/${c}`} className="link">More about {DEPARTMENTS[c].name.toLowerCase()}</Link></p></div>
              <div>
                <PriceList services={listServices(c)} money={s} />
                {addons.length > 0 && <div className="mt-6 bg-sky-soft p-5"><h3 className="font-semibold">Add to any {DEPARTMENTS[c].name.toLowerCase()} appointment</h3><ul className="mt-2 grid gap-1">{addons.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-x-6"><span>{a.name}</span><span className="tabular-nums">{formatMoney(a.price, s)}, {formatDuration(a.durationMin)}</span></li>)}</ul></div>}
              </div>
            </section>
          );
        })}
      </div>
      <BookBand title="Seen what you need?">Live times for every service, with whoever you like.</BookBand>
    </>
  );
}
