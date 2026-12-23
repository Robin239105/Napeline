import type { Metadata } from "next";
import { PersonForm } from "@/components/admin/person-form";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { allServices } from "../../../_lib/queries";

export const metadata: Metadata = { title: "New team member" };

export default async function NewPersonPage() {
  await requireUser("owner");
  return (
    <>
      <PageHeader title="New team member" back={{ href: "/admin/team", label: "Team" }} />
      <p className="mb-5">You&apos;ll set their working hours next.</p>
      <PersonForm services={allServices().filter((s) => !s.isAddon)} serviceIds={[]} />
    </>
  );
}
