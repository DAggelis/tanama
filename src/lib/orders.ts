import "server-only";
import { randomUUID } from "crypto";
import { writeClient } from "@/sanity/lib/client";
import { getSettings } from "./data";
import { getStripe } from "./stripe";
import { canEmailCustomers, escapeHtml, sendEmail } from "./email";
import { eur, toCents } from "./format";
import type { Quote } from "./types";

export interface CustomerInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  notes?: string;
}

export interface OrderItem {
  _key: string;
  productName: string;
  displayName?: string;
  variantTitle?: string;
  sku?: string;
  quantity: number;
  price: number;
  lineTotal: number;
  productId: string;
  variantKey?: string;
}

export interface OrderDoc {
  _id: string;
  _rev: string;
  orderNumber: string;
  orderDate: string;
  status: string;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: { street: string; city: string; zipCode: string; country: string; countryCode: string };
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  totalPrice: number;
  totalWeight: number;
  notes?: string;
  locale?: string;
  customer?: { _ref: string };
  trackingNumber?: string;
  paymentIntentId?: string;
  paidAt?: string;
}

// Αριθμός παραγγελίας: TN-ΕΕΜΜΗΗ-XXXX (π.χ. TN-261211-7K3Q)
function newOrderNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = randomUUID().replace(/-/g, "").slice(0, 4).toUpperCase();
  return `TN-${ymd}-${rand}`;
}

// 1) Πριν την πληρωμή: η παραγγελία γράφεται στο Sanity ως «Αναμονή πληρωμής»
export async function createPendingOrder(args: {
  customer: CustomerInput;
  quote: Quote;
  countryCode: string;
  countryName: string;
  locale: string;
  customerId?: string;
}): Promise<{ orderId: string; orderNumber: string }> {
  const { customer, quote, countryCode, countryName, locale, customerId } = args;
  // Το id "orders.xxx" (με τελεία) κρατά την παραγγελία ιδιωτική στο Sanity:
  // δεν διαβάζεται χωρίς token, ακόμη κι αν το dataset είναι δημόσιο.
  const orderId = `orders.${randomUUID()}`;
  const orderNumber = newOrderNumber();
  await writeClient().create({
    _id: orderId,
    _type: "order",
    orderNumber,
    orderDate: new Date().toISOString(),
    status: "pending",
    locale,
    ...(customerId ? { customer: { _type: "reference", _ref: customerId, _weak: true } } : {}),
    customerName: `${customer.firstName} ${customer.lastName}`.trim(),
    email: customer.email,
    phone: customer.phone,
    shippingAddress: {
      street: customer.address,
      city: customer.city,
      zipCode: customer.zip,
      country: countryName,
      countryCode,
    },
    items: quote.lines.map((l) => ({
      _key: randomUUID().slice(0, 12),
      _type: "object",
      productName: l.productName,
      displayName: l.displayName,
      variantTitle: l.variantTitle,
      sku: l.sku,
      quantity: l.quantity,
      price: l.unitPrice,
      lineTotal: l.lineTotal,
      productId: l.productId,
      variantKey: l.variantKey,
    })),
    subtotal: quote.subtotal,
    shippingCost: quote.shipping ?? 0,
    totalPrice: quote.total,
    totalWeight: quote.totalWeight,
    notes: customer.notes || undefined,
  });
  return { orderId, orderNumber };
}

export async function attachPaymentIntent(orderId: string, paymentIntentId: string) {
  await writeClient().patch(orderId).set({ paymentIntentId }).commit();
}

export async function deleteOrder(orderId: string) {
  try {
    await writeClient().delete(orderId);
  } catch (err) {
    console.error("deleteOrder:", err);
  }
}

// 2) Μετά την πληρωμή: επιβεβαίωση από το Stripe και αλλαγή σε «Σε επεξεργασία».
// Καλείται και από το webhook και από τη σελίδα επιτυχίας. Τρέχει με ασφάλεια
// όσες φορές κι αν κληθεί: τα email στέλνονται μόνο μία φορά.
export async function finalizeOrder(paymentIntentId: string): Promise<OrderDoc | null> {
  if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) return null;
  const pi = await getStripe().paymentIntents.retrieve(paymentIntentId);
  const orderId = pi.metadata?.orderId;
  if (!orderId) return null;

  const client = writeClient();
  const order = await client.getDocument<OrderDoc>(orderId);
  if (!order || order.paymentIntentId !== pi.id) return null;
  if (pi.status !== "succeeded") return order;
  if (order.status !== "pending") return order; // ήδη ολοκληρωμένη

  if (pi.amount_received !== toCents(order.totalPrice)) {
    console.error(`Ασυμφωνία ποσού στην παραγγελία ${order.orderNumber}: Stripe ${pi.amount_received}, παραγγελία ${order.totalPrice}`);
  }

  let updated: OrderDoc;
  try {
    // ifRevisionId: αν δύο αιτήματα έρθουν μαζί, μόνο το ένα περνάει
    updated = await client
      .patch(orderId)
      .ifRevisionId(order._rev)
      .set({ status: "processing", paidAt: new Date().toISOString() })
      .commit<OrderDoc>();
  } catch {
    return client.getDocument<OrderDoc>(orderId).then((d) => d ?? null);
  }

  await sendOrderEmails(updated);
  return updated;
}

// ---------------- Παραγγελίες πελάτη ----------------

export async function getCustomerOrders(customerId: string): Promise<OrderDoc[]> {
  return (
    (await writeClient().fetch<OrderDoc[]>(
      `*[_type == "order" && customer._ref == $id && status != "pending"] | order(orderDate desc)[0...100]`,
      { id: customerId },
    )) || []
  );
}

// ---------------- Email ----------------

const T = {
  el: {
    product: "Προϊόν",
    qty: "Τεμ.",
    total: "Σύνολο",
    subtotal: "Υποσύνολο",
    shipping: "Μεταφορικά",
    free: "ΔΩΡΕΑΝ",
    grand: "ΣΥΝΟΛΟ",
    phone: "Τηλ.",
    thanks: "Σας ευχαριστούμε για την παραγγελία σας!",
    received: "Λάβαμε την πληρωμή σας και ετοιμάζουμε την αποστολή. Αριθμός παραγγελίας:",
    address: "Διεύθυνση αποστολής",
    reply: "Για οποιαδήποτε ερώτηση, απαντήστε σε αυτό το email.",
    subject: (n: string) => `Επιβεβαίωση παραγγελίας ${n} | T'ÁNAMA`,
  },
  en: {
    product: "Product",
    qty: "Qty",
    total: "Total",
    subtotal: "Subtotal",
    shipping: "Shipping",
    free: "FREE",
    grand: "TOTAL",
    phone: "Phone",
    thanks: "Thank you for your order!",
    received: "We have received your payment and are preparing your shipment. Order number:",
    address: "Shipping address",
    reply: "If you have any questions, simply reply to this email.",
    subject: (n: string) => `Order confirmation ${n} | T'ÁNAMA`,
  },
};

function itemsTable(order: OrderDoc, lang: "el" | "en", forOwner = false): string {
  const t = T[lang];
  const rows = order.items
    .map((i) => {
      const name = forOwner
        ? `${escapeHtml(i.productName)}${i.variantTitle ? ` <span style="color:#777">(${escapeHtml(i.variantTitle)})</span>` : ""}`
        : escapeHtml(i.displayName || i.productName + (i.variantTitle ? ` (${i.variantTitle})` : ""));
      return `<tr>
        <td style="padding:8px;border-bottom:1px solid #eee">${name}${i.sku ? `<br><small style="color:#999">SKU: ${escapeHtml(i.sku)}</small>` : ""}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${eur(i.lineTotal)}</td>
      </tr>`;
    })
    .join("");
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">
    <tr style="background:#f4f1ea"><th style="padding:8px;text-align:left">${t.product}</th><th style="padding:8px">${t.qty}</th><th style="padding:8px;text-align:right">${t.total}</th></tr>
    ${rows}
    <tr><td colspan="2" style="padding:8px;text-align:right">${t.subtotal}</td><td style="padding:8px;text-align:right">${eur(order.subtotal)}</td></tr>
    <tr><td colspan="2" style="padding:8px;text-align:right">${t.shipping}</td><td style="padding:8px;text-align:right">${order.shippingCost ? eur(order.shippingCost) : t.free}</td></tr>
    <tr><td colspan="2" style="padding:8px;text-align:right"><b>${t.grand}</b></td><td style="padding:8px;text-align:right"><b>${eur(order.totalPrice)}</b></td></tr>
  </table>`;
}

function addressBlock(order: OrderDoc, lang: "el" | "en"): string {
  const a = order.shippingAddress;
  return `<p style="font-size:14px;line-height:1.6">
    ${escapeHtml(order.customerName)}<br>
    ${escapeHtml(a.street)}<br>
    ${escapeHtml(a.zipCode)} ${escapeHtml(a.city)}<br>
    ${escapeHtml(a.country)}<br>
    ${T[lang].phone}: ${escapeHtml(order.phone)} · ${escapeHtml(order.email)}
  </p>`;
}

export function emailLayout(title: string, body: string): string {
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#333">
    <div style="background:#294038;color:#fff;padding:20px;text-align:center"><h1 style="margin:0;font-size:22px;letter-spacing:2px">T'ÁNAMA</h1></div>
    <div style="padding:20px;background:#fff">
      <h2 style="color:#294038;font-size:18px">${title}</h2>
      ${body}
    </div>
    <div style="padding:12px;text-align:center;font-size:12px;color:#888">tanama.gr · tonamagr@gmail.com · 690 668 4397</div>
  </div>`;
}

async function sendOrderEmails(order: OrderDoc) {
  const settings = await getSettings(true);
  const ownerEmail = settings.orderNotifyEmail || process.env.ORDER_NOTIFY_EMAIL || "tonamagr@gmail.com";
  const notes = order.notes ? `<p><b>Σημειώσεις πελάτη:</b> ${escapeHtml(order.notes)}</p>` : "";
  const lang = order.locale === "en" ? "en" : "el";
  const t = T[lang];

  const jobs: Promise<boolean>[] = [
    sendEmail({
      to: ownerEmail,
      replyTo: order.email,
      subject: `🛒 Νέα παραγγελία ${order.orderNumber}: ${eur(order.totalPrice)}`,
      html: emailLayout(
        `Νέα παραγγελία #${escapeHtml(order.orderNumber)}`,
        `${itemsTable(order, "el", true)}<h3 style="color:#294038">Αποστολή</h3>${addressBlock(order, "el")}${notes}
         <p style="font-size:13px;color:#777">Βάρος αποστολής: ${order.totalWeight} gr · Γλώσσα πελάτη: ${lang === "en" ? "Αγγλικά" : "Ελληνικά"}${order.customer ? " · Με λογαριασμό" : " · Χωρίς λογαριασμό"}. Η παραγγελία βρίσκεται στο Studio → Παραγγελίες.</p>`,
      ),
    }),
  ];
  // Email στον πελάτη μόνο με επιβεβαιωμένο domain στο Resend (RESEND_FROM)
  if (canEmailCustomers()) {
    jobs.push(
      sendEmail({
        to: order.email,
        replyTo: ownerEmail,
        subject: t.subject(order.orderNumber),
        html: emailLayout(
          t.thanks,
          `<p style="font-size:14px">${t.received} <b>${escapeHtml(order.orderNumber)}</b></p>
           ${itemsTable(order, lang)}<h3 style="color:#294038">${t.address}</h3>${addressBlock(order, lang)}
           <p style="font-size:13px;color:#777">${t.reply}</p>`,
        ),
      }),
    );
  }
  await Promise.all(jobs);
}
