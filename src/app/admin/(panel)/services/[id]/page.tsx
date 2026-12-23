import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { ConfirmButton } from "@/components/admin/form";
import { ServiceForm } from "@/components/admin/service-form";
import { PageHeader, SavedNotice, smallButton } from "@/components/admin/ui";
import { db } from "@/db";
import { bookings, services } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { deleteService } from "../../../_actions/services";
import { pageId, toMajor } from "../../../_lib/input";
import { allLinks, allStaff } from "../../../_lib/queries";

export const metadata: Metadata = { title: "Edit service" };

export default async function ServicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireUser("owner");
  const id = await pageId(params);
  const service = db.select().from(services).where(eq(services.id, id)).get();
  if (!service) notFound();
  const { currency } = getSettings();
  const used = db.select({ n: count() }).from(bookings).where(eq(bookings.serviceId, id)).get()!.n;

  return (
    <>
      <PageHeader title={service.name} back={{ href: "/admin/services", label: "Services" }}>
        {service.active && !service.isAddon && <Link href={`/services/${service.slug}`} className={smallButton}>See it on the website</Link>}
      </PageHeader>
      <SavedNotice show={(await searchParams).saved === "1"} />
      <ServiceForm
        service={service}
        price={toMajor(service.price, currency)}
        currency={currency}
        team={allStaff().map(({ id: staffId, name }) => ({ id: staffId, name }))}
        staffIds={allLinks().filter((l) => l.serviceId === id).map((l) => l.staffId)}
      />
      <div className="mt-10 border-t border-line pt-5">
        {used ? (
          <p className="text-mute">This has {used} {used === 1 ? "booking" : "bookings"}, so it can&apos;t be deleted. Untick &ldquo;On the menu&rdquo; to hide it.</p>
        ) : (
          <ConfirmButton action={deleteService.bind(null, id)} label="Delete" title={`Delete ${service.name}?`} confirm="Delete">
            <p>It comes off the menu for good. This can&apos;t be undone.</p>
          </ConfirmButton>
        )}
      </div>
    </>
  );
}
