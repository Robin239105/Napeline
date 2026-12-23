import { count, eq } from "drizzle-orm";
import { SalonRegion } from "@/components/admin/date-time";
import { Nav } from "@/components/admin/nav";
import { db } from "@/db";
import { messages, reviews } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { locale, timeZone } = getSettings();
  const unread = db.select({ n: count() }).from(messages).where(eq(messages.read, false)).get()!.n;
  const waiting = db.select({ n: count() }).from(reviews).where(eq(reviews.published, false)).get()!.n;

  const groups = [
    [
      { href: "/admin", label: "Today" },
      { href: "/admin/diary", label: "Diary" },
      { href: "/admin/bookings", label: "Bookings" },
      { href: "/admin/clients", label: "Clients" },
      { href: "/admin/messages", label: "Messages", count: unread },
    ],
  ];
  if (user.role === "owner") {
    groups.push(
      [
        { href: "/admin/services", label: "Services" },
        { href: "/admin/team", label: "Team" },
        { href: "/admin/closures", label: "Closures" },
      ],
      [
        { href: "/admin/lookbook", label: "Lookbook" },
        { href: "/admin/journal", label: "Journal" },
        { href: "/admin/reviews", label: "Reviews", count: waiting },
      ],
      [
        { href: "/admin/settings", label: "Settings" },
        { href: "/admin/users", label: "Logins" },
      ],
    );
  }

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="btn btn-red sr-only z-50 focus:not-sr-only focus:absolute focus:top-2 focus:left-2">
        Skip to content
      </a>
      <Nav groups={groups} userName={user.name} />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-7xl"><SalonRegion locale={locale} timeZone={timeZone}>{children}</SalonRegion></div>
      </main>
    </div>
  );
}
