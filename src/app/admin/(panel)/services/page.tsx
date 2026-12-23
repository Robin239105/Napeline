import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, Plus } from "lucide-react";
import { ActionButton } from "@/components/admin/form";
import { OrderButtons } from "@/components/admin/order-buttons";
import { PageHeader, Thumb } from "@/components/admin/ui";
import { CATEGORIES } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDuration, formatMoney } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { moveService, setServiceActive } from "../../_actions/services";
import { allLinks, allServices } from "../../_lib/queries";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesPage() {
  await requireUser("owner");
  const settings = getSettings();
  const services = allServices();
  const offered = new Set(allLinks().map((l) => l.serviceId));
  const groups = CATEGORIES.flatMap((category) => [
    { title: category[0].toUpperCase() + category.slice(1), rows: services.filter((s) => s.category === category && !s.isAddon) },
    { title: `${category[0].toUpperCase()}${category.slice(1)} add-ons`, rows: services.filter((s) => s.category === category && s.isAddon) },
  ]).filter((g) => g.rows.length);

  return (
    <>
      <PageHeader title="Services">
        <Link href="/admin/services/new" className="btn btn-red"><Plus aria-hidden size={18} /> New service</Link>
      </PageHeader>
      {groups.map(({ title, rows }) => (
        <section key={title} aria-label={title} className="mb-8">
          <h2 className="mb-2 text-lg font-semibold">{title}</h2>
          <ul className="divide-y divide-line border border-line bg-white">
            {rows.map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
                {!s.isAddon && <Thumb src={s.image} />}
                <div className="min-w-0 flex-1 basis-44">
                  <Link href={`/admin/services/${s.id}`} className="inline-flex min-h-11 items-center font-semibold hover:underline">{s.name}</Link>
                  {!s.active && <span className="ml-3 inline-flex items-center gap-1 text-sm text-mute"><EyeOff aria-hidden size={14} /> Hidden</span>}
                  {s.active && !s.isAddon && !offered.has(s.id) && <span className="block text-sm font-medium text-red">Nobody offers this yet, so it can&apos;t be booked</span>}
                </div>
                <span className="w-28 text-sm text-mute">{s.durationMin ? formatDuration(s.durationMin) : "No extra time"}</span>
                <span className="w-24 text-right tabular-nums">{s.priceFrom && "from "}{formatMoney(s.price, settings)}</span>
                <span className="flex items-center gap-1">
                  <ActionButton action={setServiceActive.bind(null, s.id, !s.active)} aria-label={`${s.active ? "Hide" : "Show"} ${s.name}`} className="link min-h-11 w-14 text-sm">{s.active ? "Hide" : "Show"}</ActionButton>
                  <OrderButtons id={s.id} name={s.name} first={i === 0} last={i === rows.length - 1} move={moveService} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
