import type { Metadata } from "next";
import { ServiceForm } from "@/components/admin/service-form";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { allStaff } from "../../../_lib/queries";

export const metadata: Metadata = { title: "New service" };

export default async function NewServicePage() {
  await requireUser("owner");
  return (
    <>
      <PageHeader title="New service" back={{ href: "/admin/services", label: "Services" }} />
      <ServiceForm currency={getSettings().currency} team={allStaff().map(({ id, name }) => ({ id, name }))} staffIds={[]} />
    </>
  );
}
