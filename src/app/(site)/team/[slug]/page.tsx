import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { businessId, JsonLd } from "@/components/json-ld";
import { Crumbs, Photo, PriceList } from "@/components/ui";
import { getStaffMember, listLooks, listStaff } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";
import { salon } from "@/content/salon";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const generateStaticParams = () => listStaff().map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/team/[slug]">): Promise<Metadata> {
  const found = getStaffMember((await params).slug);
  if (!found) return {};
  const { member } = found;
  const title = `${member.name}, ${member.role.toLowerCase()}`;
  const description = `Book with ${member.name}, ${member.role.toLowerCase()} at ${salon.salonName}. ${member.specialities.join(", ")}.`;
  return { title, description, alternates: { canonical: `/team/${member.slug}` }, openGraph: { title, description, images: member.photo ? [member.photo] : undefined } };
}

export default async function StaffPage({ params }: PageProps<"/team/[slug]">) {
  const found = getStaffMember((await params).slug);
  if (!found) notFound();
  const { member, services } = found;
  const s = salon;
  const first = member.name.split(" ")[0];
  const looks = listLooks().filter((l) => l.staff.slug === member.slug);
  return (
    <>
      <div className="wrap grid gap-10 pt-8 pb-16 md:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="relative min-h-[28rem] overflow-hidden bg-sky max-md:order-last lg:min-h-[44rem]"><Photo src={member.photo} alt={member.photoAlt} sizes="(min-width: 768px) 45vw, 100vw" preload className="object-[55%_25%]" /></div>
        <div>
          <Crumbs trail={[{ name: "Team", href: "/team" }, { name: member.name, href: `/team/${member.slug}` }]} />
          <h1 className="display mt-8 text-title text-oxblood lg:mt-14">{member.name}</h1><p className="mt-2 text-lead">{member.role}</p>
          <p className="mt-6 max-w-[52ch] text-lead text-mute">{member.bio}</p>
          <dl className="mt-8 grid gap-4"><div><dt className="font-semibold">Best at</dt><dd>{member.specialities.join(", ")}</dd></div><div><dt className="font-semibold">Usually in</dt><dd>{[1, 2, 3, 4, 5, 6, 0].filter((d) => member.days.includes(d)).map((d) => DAYS[d]).join(", ")}</dd></div></dl>
          <p className="mt-9"><Link href={`/book?staff=${member.slug}`} className="btn btn-red px-8 text-lg">Book with {first}</Link></p>
        </div>
      </div>
      {services.length > 0 && <section aria-labelledby="offers" className="wrap pb-20"><h2 id="offers" className="display mb-6 text-heading">What {first} does</h2><PriceList services={services} money={s} /></section>}
      {looks.length > 0 && <section aria-labelledby="work" className="wrap pb-24"><h2 id="work" className="display text-heading">Recent work</h2><div className="mt-6 grid gap-5 sm:grid-cols-3">{looks.map(({ look }) => <div key={look.id} className="relative aspect-[3/4] overflow-hidden"><Photo src={look.image} alt={look.imageAlt} sizes="(min-width: 640px) 31vw, 100vw" /></div>)}</div></section>}
      <JsonLd data={{ "@type": "Person", name: member.name, jobTitle: member.role, knowsAbout: member.specialities, url: `${siteUrl()}/team/${member.slug}`, worksFor: { "@id": businessId() } }} />
    </>
  );
}
