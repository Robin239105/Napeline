import type Stripe from "stripe";
import { confirmDeposit } from "@/lib/booking/bookings";
import { stripe } from "@/lib/payments";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return new Response("Stripe is not configured", { status: 503 });
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const bookingId = Number(session.metadata?.bookingId);
    if (session.payment_status === "paid" && bookingId) await confirmDeposit(bookingId, String(session.payment_intent));
  }
  return new Response(null, { status: 204 });
}
