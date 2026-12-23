import Stripe from "stripe";

/**
 * stripe: STRIPE_SECRET_KEY is set, deposits go through Stripe Checkout.
 * demo:   DEMO_PAYMENTS=true, a clearly labelled stand-in page with no card fields.
 * none:   no provider; bookings confirm at once and are paid in the salon.
 */
export function paymentMode(): "stripe" | "demo" | "none" {
  if (process.env.STRIPE_SECRET_KEY) return "stripe";
  return process.env.DEMO_PAYMENTS === "true" ? "demo" : "none";
}

let client: Stripe | undefined;
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  return (client ??= new Stripe(key));
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
