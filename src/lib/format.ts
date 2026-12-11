// Μορφοποίηση τιμών: 12.5 -> "12,50 €"
export function eur(value: number | null | undefined): string {
  return `${Number(value || 0).toFixed(2).replace(".", ",")} €`;
}

// Εύρος τιμών προϊόντος (βασική τιμή + παραλλαγές). null αν δεν έχει τιμή.
export function priceRange(price?: number | null, variants?: { variantPrice?: number | null }[] | null): string | null {
  const all = [Number(price) || 0, ...(variants || []).map((v) => Number(v?.variantPrice) || 0)].filter((p) => p > 0);
  if (all.length === 0) return null;
  const min = Math.min(...all);
  const max = Math.max(...all);
  return min === max ? eur(min) : `${eur(min)} - ${eur(max)}`;
}

// Αφαιρεί τόνους/διαλυτικά για αναζήτηση: "Παναγία" -> "παναγια"
export function normalizeText(str: string): string {
  return str.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export const toCents = (euros: number) => Math.round(Number(euros) * 100);
export const fromCents = (cents: number) => Math.round(cents) / 100;

// Προσθέτει πλάτος και αυτόματο format (webp/avif) σε URL εικόνας του Sanity,
// ώστε να μην κατεβαίνουν οι φωτογραφίες σε πλήρες μέγεθος.
export function sized(url: string | null | undefined, width: number): string {
  if (!url) return "/logo.png";
  if (!url.includes("cdn.sanity.io")) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}w=${width}&fit=max&auto=format`;
}
