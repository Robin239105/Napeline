import type { Metadata } from "next";
import { Lookbook } from "@/components/lookbook";
import { BookBand, PageIntro } from "@/components/ui";
import { listLooks } from "@/lib/content";

export const metadata: Metadata = {
  title: "Lookbook: cuts, colour, fades, nails and make-up",
  description: "Bobs, curls, copper, fades, beards and red nails. Browse looks for ideas, then book the service behind each one.",
  alternates: { canonical: "/lookbook" },
};

export default function LookbookPage() {
  return (
    <>
      <PageIntro trail={[{ name: "Lookbook", href: "/lookbook" }]} title="Bring us one of these. Or something braver."><p>Every look links to the service behind it, so you can see how long it takes and what it costs.</p></PageIntro>
      <Lookbook looks={listLooks().map(({ look, service, staff }) => ({ id: look.id, title: look.title, category: look.category, image: look.image, alt: look.imageAlt, service: service?.active ? service : null, staff: staff?.active ? staff : null }))} />
      <BookBand title="Found your next look?">Mention it in the booking notes, or bring a screenshot.</BookBand>
    </>
  );
}
