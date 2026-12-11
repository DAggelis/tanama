import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { finalizeOrder } from "@/lib/orders";

// Το Stripe ειδοποιεί εδώ για κάθε επιτυχημένη πληρωμή, ακόμη κι αν ο πελάτης
// κλείσει τον browser πριν φτάσει στη σελίδα επιτυχίας.
// Stripe Dashboard → Developers → Webhooks → endpoint: https://tanama.gr/api/stripe-webhook
// Event: payment_intent.succeeded. Το "Signing secret" μπαίνει στο STRIPE_WEBHOOK_SECRET.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch (err) {
    console.error("Webhook signature error:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    try {
      await finalizeOrder((event.data.object as Stripe.PaymentIntent).id);
    } catch (err) {
      console.error("Webhook finalize error:", err);
      return NextResponse.json({ error: "Finalize failed" }, { status: 500 }); // το Stripe θα ξαναδοκιμάσει
    }
  }
  return NextResponse.json({ received: true });
}
