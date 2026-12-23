import type { Metadata } from "next";
import { PostForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { allStaff, salonNow } from "../../../_lib/queries";

export const metadata: Metadata = { title: "New article" };

export default async function NewPostPage() {
  await requireUser("owner");
  return (
    <>
      <PageHeader title="New article" back={{ href: "/admin/journal", label: "Journal" }} />
      <PostForm team={allStaff()} today={salonNow().date} />
    </>
  );
}
