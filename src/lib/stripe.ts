import "server-only";
import Stripe from "stripe";

let stripeClient: Stripe | null = null;

// Ένας Stripe client για όλο τον server, με την έκδοση API του πακέτου stripe
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Missing environment variable: STRIPE_SECRET_KEY");
  stripeClient ??= new Stripe(key);
  return stripeClient;
}
