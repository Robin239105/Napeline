import { notFound } from "next/navigation";

/** Unknown addresses get the salon's 404 inside the normal header and footer. */
export default function Missing() {
  notFound();
}
