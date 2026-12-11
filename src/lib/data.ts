import "server-only";
import { cache } from "react";
import { client, freshClient } from "@/sanity/lib/client";
import { SHOP_SETTINGS_ID } from "@/sanity/schemaTypes/shopSettings";
import { DEFAULT_ZONES, type ShippingZone } from "./shipping";
import { normalizeText } from "./format";
import type { CategoryNode, ProductDetail, ProductSummary } from "./types";

// Πόσα δευτερόλεπτα κρατάνε οι σελίδες τα δεδομένα πριν τα ξαναδιαβάσουν από το Sanity
export const REVALIDATE = 60;
const opts = { next: { revalidate: REVALIDATE } };

// Πεδία κάρτας προϊόντος (κοινά σε κατηγορίες, θέματα, αναζήτηση, προτεινόμενα).
// Στα αγγλικά ($lang == "en") παίρνει τα πεδία "...En" και, αν είναι κενά, τα ελληνικά.
const CARD_FIELDS = `
  _id,
  "title": coalesce(select($lang == "en" => nameEn), name),
  "slug": slug.current,
  sku,
  price,
  weight,
  theme,
  "shortDesc": coalesce(select($lang == "en" => shortDescriptionEn), shortDescription),
  "imageUrl": mainImage.asset->url,
  "variants": variants[]{
    _key,
    "variantTitle": coalesce(select($lang == "en" => variantTitleEn), variantTitle),
    variantSku, variantPrice, variantWeight, variantDimensions,
    "variantImageUrl": variantImage.asset->url
  }
`;

const CAT_TITLE = `"title": coalesce(select($lang == "en" => titleEn), title)`;

// ---------------- Κατηγορίες ----------------

export const getCategoryTree = cache(async (lang: string): Promise<CategoryNode[]> => {
  const query = `*[_type == "category" && !defined(parent)] | order(order asc) {
    _id, ${CAT_TITLE}, "slug": slug.current,
    "subcategories": *[_type == "category" && references(^._id)] | order(order asc) {
      _id, ${CAT_TITLE}, "slug": slug.current,
      "subcategories": *[_type == "category" && references(^._id)] | order(order asc) {
        _id, ${CAT_TITLE}, "slug": slug.current
      }
    }
  }`;
  try {
    return (await client.fetch<CategoryNode[]>(query, { lang }, opts)) || [];
  } catch (err) {
    console.error("getCategoryTree:", err);
    return [];
  }
});

export async function getCategoryWithProducts(slug: string, lang: string) {
  const category = await client.fetch<{ _id: string; title: string } | null>(
    `*[_type == "category" && slug.current == $slug][0]{ _id, ${CAT_TITLE} }`,
    { slug, lang },
    opts,
  );
  if (!category) return null;

  // Η κατηγορία και όλες οι υποκατηγορίες της έως 3 επίπεδα κάτω
  const ids = await client.fetch<string[]>(
    `*[_type == "category" && (
      _id == $id || parent._ref == $id || parent->parent._ref == $id || parent->parent->parent._ref == $id
    )]._id`,
    { id: category._id },
    opts,
  );

  // Το "category._ref" καλύπτει παλιά προϊόντα με μονή κατηγορία
  const products = await client.fetch<ProductSummary[]>(
    `*[_type == "product" && defined(slug.current) && (
      category._ref in $ids || count((categories[]._ref)[@ in $ids]) > 0
    )] | order(name asc) { ${CARD_FIELDS} }`,
    { ids, lang },
    opts,
  );
  return { title: category.title, products: products || [] };
}

// ---------------- Προϊόντα ----------------

export const getProduct = cache(async (slug: string, lang: string): Promise<ProductDetail | null> => {
  return client.fetch<ProductDetail | null>(
    `*[_type == "product" && slug.current == $slug][0]{
      ${CARD_FIELDS},
      "category": coalesce(select($lang == "en" => categories[0]->titleEn), categories[0]->title),
      "categorySlug": categories[0]->slug.current,
      dimensions,
      "longDesc": coalesce(select($lang == "en" && count(longDescriptionEn) > 0 => longDescriptionEn), longDescription),
      "gallery": gallery[].asset->url
    }`,
    { slug, lang },
    opts,
  );
});

export async function getFeaturedProducts(lang: string, count = 6): Promise<ProductSummary[]> {
  const all = await client.fetch<ProductSummary[]>(
    `*[_type == "product" && defined(slug.current) && defined(mainImage)] | order(_updatedAt desc)[0...12] { ${CARD_FIELDS} }`,
    { lang },
    opts,
  );
  // Ανακάτεμα στον server (αλλάζει σε κάθε ανανέωση της σελίδας, χωρίς σφάλματα hydration)
  const list = [...(all || [])];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, count);
}

export async function getThemeProducts(theme: string, lang: string): Promise<ProductSummary[]> {
  return (
    (await client.fetch<ProductSummary[]>(
      `*[_type == "product" && theme == $theme && defined(slug.current)] | order(name asc) { ${CARD_FIELDS} }`,
      { theme, lang },
      opts,
    )) || []
  );
}

// Μικρό ευρετήριο αναζήτησης όλων των προϊόντων (κρατιέται στην cache για 60").
// Η σύγκριση γίνεται εδώ, χωρίς τόνους και με κομμάτια λέξεων: «παναγ» βρίσκει «Παναγία».
interface SearchEntry {
  _id: string;
  name?: string;
  nameEn?: string;
  shortEn?: string;
  sku?: string;
  slug?: string;
  keywords?: string;
  short?: string;
  vskus?: string[];
  cats?: string[];
}

async function getSearchIndex(): Promise<SearchEntry[]> {
  return (
    (await client.fetch<SearchEntry[]>(
      `*[_type == "product" && defined(slug.current)]{
        _id, name, nameEn, sku, "slug": slug.current, "keywords": searchKeywords, "short": shortDescription, "shortEn": shortDescriptionEn,
        "vskus": variants[].variantSku, "cats": categories[]->title + categories[]->titleEn
      }`,
      {},
      opts,
    )) || []
  );
}

export async function searchProducts(rawTerm: string, limit: number, lang: string): Promise<ProductSummary[]> {
  const words = normalizeText(rawTerm.slice(0, 60)).split(/\s+/).filter(Boolean);
  if (words.join("").length < 2) return [];
  const max = Math.min(Math.max(Math.floor(limit) || 1, 1), 100);

  const scored: { id: string; score: number; name: string }[] = [];
  for (const e of await getSearchIndex()) {
    const name = normalizeText([e.name, e.nameEn].filter(Boolean).join(" | "));
    const codes = normalizeText([e.sku, ...(e.vskus || [])].filter(Boolean).join(" "));
    const rest = normalizeText([e.slug?.replace(/-/g, " "), e.keywords, e.short, e.shortEn, ...(e.cats || [])].filter(Boolean).join(" "));
    // Κάθε λέξη πρέπει να βρίσκεται κάπου στο προϊόν
    if (!words.every((w) => name.includes(w) || codes.includes(w) || rest.includes(w))) continue;
    let score = 0;
    for (const w of words) score += name.startsWith(w) ? 4 : name.includes(w) ? 3 : codes.includes(w) ? 2 : 1;
    scored.push({ id: e._id, score, name });
  }
  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "el"));
  const ids = scored.slice(0, max).map((s) => s.id);
  if (ids.length === 0) return [];

  const products = await client.fetch<ProductSummary[]>(`*[_type == "product" && _id in $ids]{ ${CARD_FIELDS} }`, { ids, lang }, opts);
  const byId = new Map((products || []).map((p) => [p._id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is ProductSummary => Boolean(p));
}

export async function getAllSlugs() {
  return client.fetch<{ products: { slug: string; updated: string }[]; categories: { slug: string; updated: string }[] }>(
    `{
      "products": *[_type == "product" && defined(slug.current)]{ "slug": slug.current, "updated": _updatedAt },
      "categories": *[_type == "category" && defined(slug.current)]{ "slug": slug.current, "updated": _updatedAt }
    }`,
    {},
    opts,
  );
}

// ---------------- Ρυθμίσεις & μεταφορικά ----------------

export interface ShopSettings {
  promoBannerText?: string | null;
  promoBannerTextEn?: string | null;
  packagingWeight?: number;
  orderNotifyEmail?: string;
}

export async function getSettings(fresh = false): Promise<ShopSettings> {
  const c = fresh ? freshClient : client;
  try {
    const s = await c.fetch<ShopSettings | null>(
      `*[_id == $id][0]{ promoBannerText, promoBannerTextEn, packagingWeight, orderNotifyEmail }`,
      { id: SHOP_SETTINGS_ID },
      fresh ? { cache: "no-store" } : opts,
    );
    return s || {};
  } catch (err) {
    console.error("getSettings:", err);
    return {};
  }
}

export async function getShippingZones(): Promise<ShippingZone[]> {
  const zones = await freshClient.fetch<ShippingZone[]>(
    `*[_type == "shippingZone"] | order(order asc) { title, countries, isDefault, freeShippingOver, rates[]{ maxWeight, price }, extraPerKg }`,
    {},
    { cache: "no-store" },
  );
  return zones && zones.length > 0 ? zones : DEFAULT_ZONES;
}
