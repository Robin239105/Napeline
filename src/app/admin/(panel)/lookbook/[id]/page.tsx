import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { LookForm } from "@/components/admin/content-forms";
import { ConfirmButton } from "@/components/admin/form";
import { PageHeader, SavedNotice } from "@/components/admin/ui";
import { db } from "@/db";
import { looks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { deleteLook } from "../../../_actions/content";
import { pageId } from "../../../_lib/input";
import { allServices, allStaff } from "../../../_lib/queries";

export const metadata: Metadata = { title: "Edit look" };

export default async function LookPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireUser("owner");
  const id = await pageId(params);
  const look = db.select().from(looks).where(eq(looks.id, id)).get();
  if (!look) notFound();
  return (
    <>
      <PageHeader title={look.title} back={{ href: "/admin/lookbook", label: "Lookbook" }} />
      <SavedNotice show={(await searchParams).saved === "1"} />
      <LookForm look={look} services={allServices().filter((s) => !s.isAddon)} team={allStaff()} />
      <div className="mt-10 border-t border-line pt-5">
        <ConfirmButton action={deleteLook.bind(null, id)} label="Delete" title={`Delete ${look.title}?`} confirm="Delete">
          <p>It comes out of the lookbook for good. This can&apos;t be undone.</p>
        </ConfirmButton>
      </div>
    </>
  );
}
