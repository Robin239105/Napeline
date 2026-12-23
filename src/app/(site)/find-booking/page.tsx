import type { Metadata } from "next";
import { FindBookingForm } from "@/components/find-booking-form";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = {
  title: "Find my booking",
  description: "Lost your confirmation? Enter your email and we'll send a private link to view, move or cancel your appointment.",
  alternates: { canonical: "/find-booking" },
};

export default function FindBookingPage() {
  return (
    <>
      <PageIntro trail={[{ name: "Find my booking", href: "/find-booking" }]} title="Find my booking"><p>No account, no password. We&apos;ll email you a private link to see, move or cancel your appointment.</p></PageIntro>
      <div className="wrap pb-24"><FindBookingForm /></div>
    </>
  );
}
