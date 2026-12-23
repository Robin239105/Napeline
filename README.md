# Napeline

Booking website and admin panel for a hair, barber and beauty salon.
Clients choose a service, a person and a time, pay a deposit and get reminders. The salon runs everything from its own admin.

![Napeline home page](screenshots/home-page.png)

<details>
<summary>Admin panel</summary>

![Napeline admin panel](screenshots/admin-page.png)

</details>

## Stack

| Part | Built with |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript 6 |
| Styling | Tailwind CSS 4, Ysabeau and Hanken Grotesk fonts |
| 3D and animation | three.js (the hair in the hero), Motion, CSS scroll-driven animations |
| Interface parts | Base UI (menus, dropdowns, calendar, slider), Lucide icons |
| Database | SQLite with better-sqlite3 and Drizzle ORM |
| Validation | Zod 4 |
| Payments | Stripe Checkout, for deposits and refunds |
| Email | Nodemailer, over any SMTP server |
| Images | sharp and the Next.js image optimiser |
| Tests and checks | Vitest 5, ESLint 10 |

## Run it

```bash
npm install
npm run setup   # creates the database, sample content and your owner login
npm run dev     # http://localhost:3000
```

`npm run setup` writes the owner email and a generated password to `.env.local`. Sign in at `/admin` and change it under your account.

| Command | What it does |
| --- | --- |
| `npm test` | Booking engine tests, on a throwaway database |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run build && npm start` | Production build |
| `npm run db:generate` | New migration after editing `src/db/schema.ts` |

## How it fits together

- `src/lib/booking/` owns availability, double-booking protection, deposits, refunds and reminders. The site and the admin both go through it.
- `src/lib/worker.ts` runs inside the server every 30 seconds: releases unpaid holds, sends due emails, retries refunds.
- `src/app/(site)` is the public site, `src/app/admin` the admin panel.
- `data/` holds the database and uploaded photos. **Back this folder up.** Stop the server before editing the database with other tools or running the seed script.

## Environment variables

Keep these in `.env.local`, which is never committed.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site, used in emails, SEO tags and payment return links |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Deposits through Stripe Checkout |
| `DEMO_PAYMENTS` | `true` shows a stand-in payment page when there is no Stripe key. Leave out in production |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Outgoing email |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First owner account, read once by `npm run setup`. A password is generated if blank |

## Before going live

1. **Hosting:** use a Node.js server with a persistent disk, running one process. Serverless hosts such as Vercel don't keep the SQLite file. Put a reverse proxy in front that sets `X-Forwarded-For`.
2. **Environment:** set the variables below. `NEXT_PUBLIC_SITE_URL` must be your https address, and is needed at build time too.
3. **Deposits:** set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, and point a Stripe webhook at `/api/stripe/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Remove `DEMO_PAYMENTS`.
4. **Email:** set the `SMTP_*` values. Until then, confirmations and reminders are recorded in the admin but not sent.
5. **Content:** replace the sample team, reviews, address and prices. Team photos are stock pictures of people who don't work for you.
6. **Location wording:** department page titles mention London in `src/lib/departments.ts`, and page descriptions live at the top of each page file.
7. **Legal pages:** `src/lib/legal.ts` is a plain-language starting point. Have it checked for your country.

Photo sources and authors are listed in `public/images/credits.json` (Unsplash licence).

## Author

[Al Amin Robin](https://alaminrobin.com) ([@Robin239105](https://github.com/Robin239105))
