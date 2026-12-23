import type { Salon } from "@/content/salon";

/** Plain-language starting points. Have them checked for your country before launch. */
export function legalPages(s: Salon): Record<string, { title: string; description: string; updated: string; body: string }> {
  const address = [s.salonName, s.street, s.city, s.postcode].filter(Boolean).join(", ");
  const updated = "2026-12-22";
  return {
    privacy: {
      title: "Privacy notice", updated, description: `What happens to what you type on the ${s.salonName} website, and your rights.`,
      body: `${address} ("we") runs this website. For anything about privacy, write to ${s.email}.

## Forms

The booking and message forms work entirely in your browser. What you type isn't sent to us, isn't saved, and is gone when you close or reload the page.

## Visiting the site

We don't use analytics, advertising or tracking. Like any website, our hosting provider, Vercel, sees your IP address and basic request details while it delivers the pages, and may keep short-lived logs for security.

## The map

If you allow maps, your browser loads one from OpenStreetMap, which then sees your IP address. Nothing is loaded from them until you agree.

## Links to other sites

Social media and map links lead to services with their own privacy policies.

## Your rights

You can ask what we hold about you, and have it corrected or deleted. Email ${s.email} and we'll answer within one month. If you're unhappy with our answer, you can complain to your data protection authority. In the UK that's the Information Commissioner's Office.`,
    },
    cookies: {
      title: "Cookies", updated, description: "The small number of cookies this site uses, what each one does, and how to change your choice.",
      body: `We keep this short because there isn't much to say. We don't use advertising or analytics cookies.

## Essential

- **napeline_consent:** remembers your cookie choice for six months

It only stores that choice, so it doesn't require consent.

## Embedded map

If you allow maps, our contact page loads a map from OpenStreetMap. Your browser then contacts their servers, which see your IP address and may set their own cookies. Until you agree, nothing is loaded from them.

## Changing your mind

Choose "Cookie settings" at the bottom of any page.`,
    },
    terms: {
      title: "Terms of use", updated, description: `The terms that apply when you use this website and book with ${s.salonName}.`,
      body: `These terms apply when you use this website or book an appointment with ${address}.

## Bookings

Your booking is confirmed when you see the confirmation page. Please check the details and tell us quickly if something is wrong. Our booking policy covers changes and cancellations, and is part of these terms.

## Prices

Prices are in ${s.currency} and include tax. Where a price says "from", the final figure depends on hair length, density or the products needed. We'll agree it with you before starting.

## Your safety and ours

Tell us about allergies, skin conditions, recent treatments, medication or pregnancy before your service. We may refuse or postpone a treatment if it wouldn't be safe, or if a required patch test hasn't been done. In that case we'll move your booking at no charge.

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
      title: "Changes and cancellations", updated, description: `What happens at ${s.salonName} if you move, cancel, run late or miss an appointment.`,
      body: `We've tried to make this fair to you and to the person whose time you've booked.

## Paying

There's nothing to pay when you book. You pay in the salon on the day.

## Moving or cancelling

- **${s.cancelWindowHours} hours or more before:** move it or cancel it for free. Call us on ${s.phone} or send a message
- **Less than ${s.cancelWindowHours} hours before:** please call, so we have a chance of offering the time to someone else

## Running late

Up to ten minutes is usually fine. If you're later, we may need to shorten the service or treat it as a late cancellation.

## Missed appointments

If you can't come, please let us know. After two missed appointments we may ask you to pay when you book.

## If we need to change something

Illness and emergencies happen to us too. We'll contact you as early as we can, and offer another time or person.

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
