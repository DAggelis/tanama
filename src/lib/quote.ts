import "server-only";
import { freshClient } from "@/sanity/lib/client";
import { getSettings, getShippingZones } from "./data";
import { findZone, shippingCents } from "./shipping";
import { fromCents, toCents } from "./format";
import type { CartLineInput, Quote, QuoteLine } from "./types";

const MAX_LINES = 50;
const MAX_QTY = 99;

interface PricedProduct {
  _id: string;
  name?: string;
  nameEn?: string;
  sku?: string;
  price?: number;
  weight?: number;
  variants?: { _key: string; variantTitle?: string; variantTitleEn?: string; variantSku?: string; variantPrice?: number; variantWeight?: number }[];
}

// Καθαρίζει ό,τι στέλνει ο browser: μόνο id, παραλλαγή και ποσότητα.
// Τιμές, βάρη και ονόματα δεν τα δεχόμαστε ποτέ από τον browser.
export function sanitizeLines(input: unknown): CartLineInput[] {
  if (!Array.isArray(input)) return [];
  const merged = new Map<string, CartLineInput>();
  for (const raw of input.slice(0, MAX_LINES)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const productId = typeof r.productId === "string" ? r.productId.trim() : "";
    if (!productId || productId.length > 100 || productId.startsWith("drafts.")) continue;
    const variantKey = typeof r.variantKey === "string" && r.variantKey ? r.variantKey.slice(0, 100) : undefined;
    const qty = Math.floor(Number(r.quantity));
    if (!Number.isFinite(qty) || qty < 1) continue;
    const key = `${productId}::${variantKey || ""}`;
    const prev = merged.get(key);
    merged.set(key, { productId, variantKey, quantity: Math.min(MAX_QTY, (prev?.quantity || 0) + qty) });
  }
  return [...merged.values()];
}

// Υπολογίζει τα πάντα στον server, με φρέσκες τιμές από το Sanity.
// Το ίδιο αποτέλεσμα βλέπει ο πελάτης στο ταμείο και το ίδιο χρεώνεται.
export async function buildQuote(lines: CartLineInput[], countryCode: string, lang = "el"): Promise<Quote> {
  const ids = [...new Set(lines.map((l) => l.productId))];
  const products = ids.length
    ? await freshClient.fetch<PricedProduct[]>(
        `*[_type == "product" && _id in $ids]{
          _id, name, nameEn, sku, price, weight,
          "variants": variants[]{ _key, variantTitle, variantTitleEn, variantSku, variantPrice, variantWeight }
        }`,
        { ids },
        { cache: "no-store" },
      )
    : [];
  const byId = new Map(products.map((p) => [p._id, p]));

  const quoteLines: QuoteLine[] = [];
  const unavailable: Quote["unavailable"] = [];
  let subtotalCents = 0;
  let weight = 0;

  for (const line of lines) {
    const p = byId.get(line.productId);
    if (!p) {
      unavailable.push({ ...pick(line), reason: "productGone" });
      continue;
    }
    const variants = (p.variants || []).filter(Boolean);
    let unitPrice = Number(p.price) || 0;
    let unitWeight = Number(p.weight) || 0;
    let sku = p.sku;
    let variantTitle: string | undefined;
    let variantTitleLocal: string | undefined;

    if (variants.length > 0) {
      const v = variants.find((x) => x._key === line.variantKey);
      if (!v) {
        unavailable.push({ ...pick(line), reason: "variantGone" });
        continue;
      }
      if (Number(v.variantPrice) > 0) unitPrice = Number(v.variantPrice);
      unitWeight = Number(v.variantWeight) || unitWeight;
      sku = v.variantSku || sku;
      variantTitle = v.variantTitle;
      variantTitleLocal = (lang === "en" && v.variantTitleEn) || v.variantTitle;
    } else if (line.variantKey) {
      unavailable.push({ ...pick(line), reason: "variantGone" });
      continue;
    }

    if (!(unitPrice > 0)) {
      unavailable.push({ ...pick(line), reason: "onRequest" });
      continue;
    }

    const unitCents = toCents(unitPrice);
    const lineCents = unitCents * line.quantity;
    subtotalCents += lineCents;
    weight += unitWeight * line.quantity;
    quoteLines.push({
      productId: p._id,
      variantKey: line.variantKey,
      productName: p.name || "Προϊόν",
      displayName: (() => {
        const base = (lang === "en" && p.nameEn) || p.name || "Product";
        return variantTitleLocal ? `${base} (${variantTitleLocal})` : base;
      })(),
      variantTitle,
      sku,
      unitPrice: fromCents(unitCents),
      quantity: line.quantity,
      lineTotal: fromCents(lineCents),
      weight: unitWeight,
    });
  }

  const [zones, settings] = await Promise.all([getShippingZones(), getSettings(true)]);
  const totalWeight = quoteLines.length ? weight + (Number(settings.packagingWeight) || 0) : 0;
  const zone = findZone(zones, countryCode);
  const shipCents = quoteLines.length ? shippingCents(zone, totalWeight, subtotalCents) : 0;

  return {
    lines: quoteLines,
    unavailable,
    subtotal: fromCents(subtotalCents),
    shipping: shipCents == null ? null : fromCents(shipCents),
    total: fromCents(subtotalCents + (shipCents || 0)),
    totalWeight,
    zoneTitle: zone?.title,
    freeShippingOver: zone?.freeShippingOver ?? null,
  };
}

function pick(l: CartLineInput) {
  return { productId: l.productId, variantKey: l.variantKey };
}
