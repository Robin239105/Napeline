import type { Metadata } from "next";
import Link from "next/link";
import { BookBand, PageIntro, Photo } from "@/components/ui";
import { listStaff } from "@/lib/content";

export const metadata: Metadata = {
  title: "Our team of stylists, barbers and beauty artists",
  description: "Meet the people at Napeline: colourists, curl specialists, barbers, nail and skin artists. See what each does best and book with them.",
  alternates: { canonical: "/team" },
};

export default function TeamPage() {
  return (
    <>
      <PageIntro trail={[{ name: "Team", href: "/team" }]} title="People you'll want to come back to"><p>Everyone here has a thing they&apos;re quietly obsessed with. Find the person whose thing is your hair, skin or nails.</p></PageIntro>
      <ul className="wrap grid gap-x-6 gap-y-14 pb-24 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
        {listStaff().map((p, i) => (
          <li key={p.id} className="group reveal relative">
            <div className="relative aspect-[4/5] overflow-hidden bg-sky"><Photo src={p.photo} alt={p.photoAlt} sizes="(min-width: 1024px) 31vw, (min-width: 640px) 47vw, 100vw" preload={i < 2} className="object-[55%_25%] transition-transform duration-700 ease-comb group-hover:scale-[1.04]" /></div>
            <h2 className="display mt-4 text-[2rem] leading-tight"><Link href={`/team/${p.slug}`} className="after:absolute after:inset-0 group-hover:underline">{p.name}</Link></h2>
            <p>{p.role}</p><p className="mt-1 text-mute">{p.specialities.join(", ")}</p>
          </li>
        ))}
      </ul>
      <BookBand title="Not sure who to pick?">Choose &quot;anyone who&apos;s free&quot; when you book and we&apos;ll match you with someone who does your service every day.</BookBand>
    </>
  );
}
