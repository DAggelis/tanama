import { NextResponse } from "next/server";
import { buildQuote, sanitizeLines } from "@/lib/quote";
import { attachPaymentIntent, createPendingOrder, deleteOrder, type CustomerInput } from "@/lib/orders";
import { getStripe } from "@/lib/stripe";
import { toCents } from "@/lib/format";
import { countryName, countriesList } from "@/utils/countries";
import { getCurrentCustomer } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function str(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

// Δημιουργεί την παραγγελία (αναμονή πληρωμής) και το Stripe PaymentIntent.
// Το ποσό υπολογίζεται ΜΟΝΟ εδώ, από τις τιμές του Sanity.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalidRequest" }, { status: 400 });
  const locale = body.locale === "en" ? "en" : "el";

  const c = body.customer || {};
  const customer: CustomerInput = {
    firstName: str(c.firstName, 80),
    lastName: str(c.lastName, 80),
    email: str(c.email, 120).toLowerCase(),
    phone: str(c.phone, 40),
    address: str(c.address),
    city: str(c.city, 80),
    zip: str(c.zip, 20),
    notes: str(c.notes, 1000),
  };
  const missing = (["firstName", "lastName", "email", "phone", "address", "city", "zip"] as const).filter((k) => !customer[k]);
  if (missing.length) return NextResponse.json({ error: "missingFields" }, { status: 400 });
  if (!EMAIL_RE.test(customer.email)) return NextResponse.json({ error: "invalidEmail" }, { status: 400 });

  const countryCode = str(body.country, 2).toUpperCase();
  const country = countriesList.find((x) => x.code === countryCode);
  if (!country) return NextResponse.json({ error: "invalidCountry" }, { status: 400 });

  const lines = sanitizeLines(body.items);
  if (lines.length === 0) return NextResponse.json({ error: "emptyCart" }, { status: 400 });

  let orderId: string | null = null;
  try {
    const quote = await buildQuote(lines, countryCode, locale);
    if (quote.unavailable.length > 0) {
      return NextResponse.json({ error: "unavailable", quote }, { status: 409 });
    }
    if (quote.shipping == null) {
      return NextResponse.json({ error: "noShipping" }, { status: 400 });
    }
    if (quote.total < 0.5) return NextResponse.json({ error: "invalidAmount" }, { status: 400 });

    // Αν ο πελάτης είναι συνδεδεμένος, η παραγγελία μπαίνει στον λογαριασμό του
    const account = await getCurrentCustomer();

    const created = await createPendingOrder({
      customer,
      quote,
      countryCode,
      countryName: countryName(country.code, "el"),
      locale,
      customerId: account?._id,
    });
    orderId = created.orderId;

    const pi = await getStripe().paymentIntents.create({
      amount: toCents(quote.total),
      currency: "eur",
      automatic_payment_methods: { enabled: true },
      receipt_email: customer.email,
      description: `Παραγγελία ${created.orderNumber}`,
      metadata: {
        orderId: created.orderId,
        orderNumber: created.orderNumber,
        country: countryCode,
        weight_grams: String(quote.totalWeight),
        shipping: quote.shipping.toFixed(2),
      },
      shipping: {
        name: `${customer.firstName} ${customer.lastName}`,
        phone: customer.phone,
        address: { line1: customer.address, city: customer.city, postal_code: customer.zip, country: countryCode },
      },
    });
    await attachPaymentIntent(created.orderId, pi.id);

    return NextResponse.json({ clientSecret: pi.client_secret, orderNumber: created.orderNumber, total: quote.total });
  } catch (err) {
    console.error("checkout error:", err);
    if (orderId) await deleteOrder(orderId);
    return NextResponse.json({ error: "paymentStart" }, { status: 500 });
  }
}
