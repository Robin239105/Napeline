import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";

export default function NotFound() {
  return (
    <>
      <PageHeader title="Not found" />
      <p>This page doesn&apos;t exist, or what was here has been deleted.</p>
      <Link href="/admin" className="btn btn-red mt-5">Back to today</Link>
    </>
  );
}
