import type { CartItem, ProductSummary, Variant } from "./types";

// Τιμή μονάδας: της παραλλαγής αν έχει, αλλιώς η βασική. Ίδιος κανόνας με τον server (lib/quote.ts).
export function unitPrice(product: ProductSummary, variant: Variant | null): number {
  if (variant && Number(variant.variantPrice) > 0) return Number(variant.variantPrice);
  return Number(product.price) || 0;
}

export function hasVariants(product: ProductSummary): boolean {
  return (product.variants || []).filter(Boolean).length > 0;
}

// Μπορεί να μπει στο καλάθι; (χρειάζεται επιλογή παραλλαγής και τιμή > 0)
export function canPurchase(product: ProductSummary, variant: Variant | null): boolean {
  if (hasVariants(product) && !variant) return false;
  return unitPrice(product, variant) > 0;
}

export function toCartItem(product: ProductSummary, variant: Variant | null, quantity: number): CartItem {
  return {
    productId: product._id,
    variantKey: variant?._key,
    title: variant?.variantTitle ? `${product.title} (${variant.variantTitle})` : product.title,
    slug: product.slug,
    price: unitPrice(product, variant),
    imageUrl: variant?.variantImageUrl || product.imageUrl,
    quantity,
  };
}
