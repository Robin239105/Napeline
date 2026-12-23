# Napeline

Showcase website for a hair, barber and beauty salon. Napeline is a concept salon: the booking flow works from start to finish, but nothing is sent or saved.

![Napeline home page](screenshots/home-page.png)

## Stack

| Part | Built with |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript 6 |
| Styling | Tailwind CSS 4, Ysabeau and Hanken Grotesk fonts |
| 3D and animation | three.js (the hair in the hero), Motion, CSS scroll-driven animations |
| Interface parts | Base UI (menus, dropdowns, slider), Lucide icons |
| Images | AVIF files made ahead of time with sharp, so the host converts nothing |
| Tests and checks | Vitest 5, ESLint 10 |
| Hosting | Vercel |

No database, no accounts, no environment variables.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests for the booking times |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run photos` | Makes the smaller AVIF sizes after you change a photo |
| `npm run build && npm start` | Production build |

## Put it on Vercel

1. In Vercel choose **Add New > Project** and import this repository.
2. Leave every setting as it is and press **Deploy**.

Every push to `main` then updates the site. Search engine tags and the sitemap pick up your Vercel address or custom domain by themselves.

## Change the content

| To change | Edit |
| --- | --- |
| Name, address, phone, opening hours, holidays, social links | `src/content/salon.ts` |
| Services, prices and extras | `src/content/services.ts` |
| Team and working days | `src/content/team.ts` |
| Lookbook, journal, reviews | `src/content/looks.ts`, `journal.ts`, `reviews.ts` |
| Department pages | `src/lib/departments.ts` |
| Legal pages | `src/lib/legal.ts` |
| Photos | Replace the file in `public/images`, keeping its name, then run `npm run photos` |

Free times come from a made-up diary in `src/lib/booking/availability.ts`, based on each person's working days.

Photo sources and authors are listed in `public/images/credits.json` (Unsplash licence).

## Author

Developed by [Al Amin Robin](https://alaminrobin.com) ([@Robin239105](https://github.com/Robin239105))
