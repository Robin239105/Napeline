import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { PostForm } from "@/components/admin/content-forms";
import { ConfirmButton } from "@/components/admin/form";
import { PageHeader, SavedNotice, smallButton } from "@/components/admin/ui";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { deletePost } from "../../../_actions/content";
import { pageId } from "../../../_lib/input";
import { allStaff, salonNow } from "../../../_lib/queries";

export const metadata: Metadata = { title: "Edit article" };

export default async function PostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireUser("owner");
  const id = await pageId(params);
  const post = db.select().from(posts).where(eq(posts.id, id)).get();
  if (!post) notFound();
  return (
    <>
      <PageHeader title={post.title} back={{ href: "/admin/journal", label: "Journal" }}>
        {post.published && <Link href={`/journal/${post.slug}`} className={smallButton}>See it on the website</Link>}
      </PageHeader>
      <SavedNotice show={(await searchParams).saved === "1"} />
      <PostForm post={post} team={allStaff()} today={salonNow().date} />
      <div className="mt-10 border-t border-line pt-5">
        <ConfirmButton action={deletePost.bind(null, id)} label="Delete" title="Delete this article?" confirm="Delete">
          <p>&ldquo;{post.title}&rdquo; is removed for good. To take it down for now, untick Published instead.</p>
        </ConfirmButton>
      </div>
    </>
  );
}
