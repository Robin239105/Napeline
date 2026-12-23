import type { SettingsData } from "./settings-schema";

/** Plain-language starting points. Have them checked for your country before launch. */
export function legalPages(s: SettingsData): Record<string, { title: string; description: string; updated: string; body: string }> {
  const address = [s.salonName, s.street, s.city, s.postcode].filter(Boolean).join(", ");
  const updated = "2026-12-22";
  return {
    privacy: {
      title: "Privacy notice", updated, description: `What ${s.salonName} collects when you book or write to us, why, how long we keep it, and your rights.`,
      body: `${address} ("we") is responsible for your personal data. For anything about privacy, write to ${s.email}.

## What we collect

- **When you book:** your name, email, phone number, the appointment and anything you add in the notes
- **When you pay a deposit:** the amount and a payment reference. Your card details go straight to our payment provider, Stripe, and we never see them
- **When you visit:** short notes that help us look after you, such as colour formulas or patch test dates
- **When you write to us:** your message and contact details
- **When you use the site:** your IP address is held briefly in memory to stop abuse of our forms

## Why we use it

- To provide the appointment you asked for (performance of a contract)
- To keep accounts and tax records (legal obligation)
- To prevent abuse and improve how we run the salon (legitimate interests)
- To send news and offers, only if you ticked the box (consent, which you can withdraw at any time)

If you tell us about an allergy or health condition, we use it only to treat you safely, and only with your explicit consent.

## Who we share it with

We use service providers for payments (Stripe), email delivery and website hosting. They may only act on our instructions. We don't sell your data and we don't use it for advertising. If a provider handles data outside your country, we rely on approved safeguards such as standard contractual clauses.

## How long we keep it

- Client and appointment records: three years after your last visit
- Payment and accounting records: as long as tax law requires, usually six years
- Messages: twelve months

## Your rights

You can ask to see your data, correct it, delete it, move it elsewhere, or object to how we use it. Email ${s.email} and we'll answer within one month. If you're unhappy with our answer, you can complain to your data protection authority. In the UK that's the Information Commissioner's Office.`,
    },
    cookies: {
      title: "Cookies", updated, description: "The small number of cookies this site uses, what each one does, and how to change your choice.",
      body: `We keep this short because there isn't much to say. We don't use advertising or analytics cookies.

## Essential

- **napeline_consent:** remembers your cookie choice for six months
- **napeline_session:** keeps salon staff signed in to the admin area for up to 14 days. Visitors never receive it

These are needed for the site to work, so they don't require consent.

## Embedded map

If you allow maps, our contact page loads a map from OpenStreetMap. Your browser then contacts their servers, which see your IP address and may set their own cookies. Until you agree, nothing is loaded from them.

## Payments

If you pay a deposit, you're taken to Stripe's own checkout page, which uses cookies for security and fraud prevention under Stripe's policy.

## Changing your mind

Choose "Cookie settings" at the bottom of any page.`,
    },
    terms: {
      title: "Terms of use", updated, description: `The terms that apply when you use this website and book with ${s.salonName}.`,
      body: `These terms apply when you use this website or book an appointment with ${address}.

## Bookings

Your booking is confirmed when you see the confirmation page${s.depositPercent > 0 ? " after paying your deposit" : ""}. Please check the details and tell us quickly if something is wrong. Our booking policy covers deposits, changes and cancellations, and is part of these terms.

## Prices

Prices are in ${s.currency} and include tax. Where a price says "from", the final figure depends on hair length, density or the products needed. We'll agree it with you before starting.

## Your safety and ours

Tell us about allergies, skin conditions, recent treatments, medication or pregnancy before your service. We may refuse or postpone a treatment if it wouldn't be safe, or if a required patch test hasn't been done. In that case we'll move your booking or refund your deposit.

## If something isn't right

Tell us within seven days and we'll arrange a free adjustment. This doesn't affect your legal rights as a consumer.

## Our responsibility

We don't exclude liability where it would be unlawful to do so, including for injury caused by our negligence. We aren't responsible for problems caused by information you didn't give us when asked.

## This website

The text, design and logo belong to ${s.salonName}. You may share links and short quotes. Please don't copy the site or interfere with how it works.

## Law

These terms are governed by the law of the place where the salon is located. If you're a consumer, you keep any protection your local law gives you.`,
    },
    "booking-policy": {
      title: "Deposits, changes and cancellations", updated, description: `How deposits work at ${s.salonName}, and what happens if you move, cancel, run late or miss an appointment.`,
      body: `We've tried to make this fair to you and to the person whose time you've booked.

## Deposits

${s.depositPercent > 0 ? `Online bookings need a deposit of ${s.depositPercent}% of the price. It comes off your bill on the day.` : "We don't currently take a deposit for online bookings."}

## Moving or cancelling

- **${s.cancelWindowHours} hours or more before:** move it or cancel it online for free. If you cancel, we refund the deposit in full to the card you used
- **Less than ${s.cancelWindowHours} hours before:** the deposit isn't refundable. Call us on ${s.phone} and we'll help if we can

Refunds leave us straight away. Banks usually take 5 to 10 days to show them.

## Running late

Up to ten minutes is usually fine. If you're later, we may need to shorten the service or treat it as a late cancellation.

## Missed appointments

If you don't come and don't let us know, we keep the deposit. After two missed appointments we may ask for full payment when you book.

## If we need to change something

Illness and emergencies happen to us too. We'll contact you as early as we can, offer another time or person, or refund your deposit in full.

## Your legal rights

Because appointments are booked for a specific date, the usual 14-day cooling-off period for online purchases doesn't apply. The rules above apply instead. Nothing here reduces your legal rights if a service isn't carried out with reasonable care and skill.`,
    },
    accessibility: {
      title: "Accessibility", updated, description: `How we make the ${s.salonName} website and salon easier to use, and how to ask for help.`,
      body: `We want everyone to be able to book and visit comfortably.

## This website

We aim for the Web Content Accessibility Guidelines (WCAG) 2.2, level AA. You should be able to use every page with a keyboard, zoom to 400%, and use a screen reader. Animation is reduced if your device asks for it. The hair on the home page is decoration and carries no information.

The embedded map isn't fully accessible, so the address and a direct link are always given as text.

## The salon

- Step-free entrance and level floor
- Space to transfer from a wheelchair to a styling chair
- An upright basin for people who can't lean back
- Assistance dogs welcome
- Quiet appointments on request

## Need help?

Call ${s.phone} or email ${s.email}. We can book for you, or change anything that isn't working. If you find a problem on the site, tell us which page and what happened, and we'll reply within five working days.`,
    },
  };
}
