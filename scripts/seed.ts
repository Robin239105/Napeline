import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { count, eq } from "drizzle-orm";
import { db } from "../src/db";
import * as t from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { addDays, nowIn, weekdayOf } from "../src/lib/time";
import { seedAddons, seedPosts, seedReviews, seedServices, seedStaff } from "./seed-content";

const ENV_FILE = ".env.local";
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

async function seedOwner() {
  if (db.select({ n: count() }).from(t.users).get()!.n) return;
  const email = process.env.ADMIN_EMAIL ?? "owner@napeline.example";
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    password = randomBytes(9).toString("base64url");
    const lead = existsSync(ENV_FILE) && !readFileSync(ENV_FILE, "utf8").endsWith("\n") ? "\n" : "";
    appendFileSync(ENV_FILE, `${lead}ADMIN_EMAIL=${email}\nADMIN_PASSWORD=${password}\n`);
  }
  db.insert(t.users).values({ name: "Salon owner", email, passwordHash: await hashPassword(password), role: "owner" }).run();
  console.log(`Owner account created. Sign-in details are in ${ENV_FILE}.`);
}

type Credit = { alt: string };
const credits: Record<string, Credit> = existsSync("public/images/credits.json") ? JSON.parse(readFileSync("public/images/credits.json", "utf8")) : {};
const image = (name: string) => `/images/${name}.jpg`;
const alt = (name: string) => credits[`${name}.jpg`]?.alt ?? "";

function seedContent() {
  if (db.select({ n: count() }).from(t.services).get()!.n) {
    console.log("Content already exists, leaving it untouched.");
    return;
  }
  const timeZone = "Europe/London";
  const today = nowIn(timeZone).date;

  db.transaction((tx) => {
    const day = { open: 540, close: 1140 };
    tx.insert(t.settings).values({
      id: 1,
      data: {
        salonName: "Napeline", announcement: "New here? Patch tests are free and take five minutes.",
        email: "hello@napeline.example", phone: "+44 20 7946 0182",
        street: "18 Carding Lane", city: "London", postcode: "E1 0AA", country: "GB", latitude: 51.5196, longitude: -0.0715,
        timeZone, currency: "GBP", locale: "en-GB",
        openingHours: [null, { open: 600, close: 1080 }, day, day, day, day, { open: 540, close: 1080 }],
        depositPercent: 25, cancelWindowHours: 24, leadMinutes: 120, maxAdvanceDays: 90, reminderHours: [48, 3],
        instagram: "https://www.instagram.com/", tiktok: "https://www.tiktok.com/", facebook: "https://www.facebook.com/", pinterest: "https://www.pinterest.com/", youtube: "",
      },
    }).run();

    const service = new Map<string, t.Service>();
    seedServices.forEach((s, sort) => {
      const row = tx.insert(t.services).values({
        slug: s.slug, category: s.category, name: s.name, summary: s.summary, description: s.description, includes: s.includes, aftercare: s.aftercare,
        durationMin: s.duration, bufferMin: s.buffer, price: s.price, priceFrom: s.from ?? false, featured: s.featured ?? false,
        image: image(`svc-${s.slug}`), imageAlt: alt(`svc-${s.slug}`), sort,
      }).returning().get();
      service.set(s.slug, row);
    });
    seedAddons.forEach((a, sort) => {
      tx.insert(t.services).values({ slug: a.slug, category: a.category, name: a.name, summary: a.summary, durationMin: a.duration, price: a.price, isAddon: true, sort }).run();
    });

    const team = new Map<string, number>();
    seedStaff.forEach((m, sort) => {
      const { id } = tx.insert(t.staff).values({
        slug: m.slug, name: m.name, role: m.role, bio: m.bio, specialities: m.specialities, photo: image(m.photo), photoAlt: alt(m.photo), sort,
      }).returning().get();
      team.set(m.slug, id);
      tx.insert(t.staffServices).values(m.services.map((s) => ({ staffId: id, serviceId: service.get(s)!.id }))).run();
      // Two shifts leave a 45-minute lunch, staggered so the salon never empties.
      const lunch = 750 + (sort % 3) * 45;
      tx.insert(t.staffHours).values(m.days.flatMap((weekday) => [
        { staffId: id, weekday, startMin: m.shift[0], endMin: lunch },
        { staffId: id, weekday, startMin: lunch + 45, endMin: m.shift[1] },
      ])).run();
    });

    const looks: [string, t.Category, string, string][] = JSON.parse(readFileSync("scripts/seed-looks.json", "utf8"));
    looks.forEach(([title, category, serviceSlug, staffSlug], i) => {
      tx.insert(t.looks).values({ title, category, image: image(`look-${i + 1}`), imageAlt: alt(`look-${i + 1}`), serviceId: service.get(serviceSlug)!.id, staffId: team.get(staffSlug)!, sort: i }).run();
    });
    tx.insert(t.reviews).values(seedReviews.map((r) => ({ ...r, published: true }))).run();
    tx.insert(t.posts).values(seedPosts.map(({ staff, daysAgo, image: img, ...p }) => ({
      ...p, image: image(img), imageAlt: alt(img), staffId: team.get(staff)!, published: true, publishedOn: addDays(today, -daysAgo),
    }))).run();
    tx.insert(t.messages).values({ name: "Sample Enquiry", email: "bride@example.com", topic: "Weddings and groups", body: "Hello! There are five of us getting ready on a Saturday in June. Could you do hair and make-up for everyone from 8 am?" }).run();

    // Sample diary: two weeks either side of today, packed back to back within each shift.
    const names = ["Alice Moreau", "Ben Carter", "Chidi Eze", "Dana Novak", "Elif Demir", "Finn Walsh", "Gita Rao", "Hugo Lind", "Isla Grant", "Jonas Weber", "Keiko Mori", "Lola Santos"];
    const clients = names.map((name, i) => tx.insert(t.customers).values({ name, email: `${name.toLowerCase().replace(" ", ".")}@example.com`, phone: `+44 7700 900${100 + i}`, marketing: i % 3 === 0 }).returning().get());
    const holidays = [["12-25", "Christmas Day"], ["12-26", "Boxing Day"], ["01-01", "New Year's Day"]].flatMap(([d, reason]) =>
      [0, 1].map((y) => ({ date: `${Number(today.slice(0, 4)) + y}-${d}`, reason })).filter((h) => h.date >= today));
    tx.insert(t.timeOff).values(holidays.map((h) => ({ staffId: null, startDate: h.date, endDate: h.date, reason: h.reason }))).run();
    let n = 0;
    for (let offset = -14; offset <= 14; offset++) {
      const date = addDays(today, offset);
      if (holidays.some((h) => h.date === date)) continue;
      for (const [index, m] of seedStaff.entries()) {
        if (!m.days.includes(weekdayOf(date))) continue;
        const lunch = 750 + (index % 3) * 45;
        for (const [from, to] of [[m.shift[0], lunch], [lunch + 45, m.shift[1]]]) {
          const s = service.get(m.services[n % m.services.length])!;
          // Leave gaps, more of them further ahead.
          const start = from + (n % 3) * 30;
          n++;
          if (n % (offset > 3 ? 2 : 5) === 0 || start + s.durationMin > to) continue;
          const past = offset < 0;
          const status = past ? (n % 17 === 0 ? "no_show" : "completed") : "confirmed";
          const deposit = Math.round(s.price / 4);
          const booking = tx.insert(t.bookings).values({
            ref: `NL-D${String(n).padStart(5, "0")}`, token: randomBytes(24).toString("base64url"), customerId: clients[n % clients.length].id, staffId: team.get(m.slug)!, serviceId: s.id,
            date, startMin: start, endMin: start + s.durationMin, blockedUntilMin: start + s.durationMin + s.bufferMin,
            status, total: s.price, deposit, depositStatus: status === "no_show" ? "forfeited" : "paid", source: "online",
          }).returning().get();
          tx.insert(t.bookingItems).values({ bookingId: booking.id, name: s.name, price: s.price, durationMin: s.durationMin }).run();
        }
      }
    }
  });
  console.log(`Sample content added (${db.select({ n: count() }).from(t.bookings).where(eq(t.bookings.status, "confirmed")).get()!.n} upcoming bookings).`);
}

seedContent();
await seedOwner();
