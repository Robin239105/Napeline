import type { Metadata } from "next";
import { LookForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { allServices, allStaff } from "../../../_lib/queries";

export const metadata: Metadata = { title: "New look" };

export default async function NewLookPage() {
  await requireUser("owner");
  return (
    <>
      <PageHeader title="New look" back={{ href: "/admin/lookbook", label: "Lookbook" }} />
      <LookForm services={allServices().filter((s) => !s.isAddon)} team={allStaff()} />
    </>
  );
}
