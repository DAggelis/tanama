import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductPage from "@/components/ProductPage/ProductPage";
import { getProduct } from "@/lib/data";
import { sized } from "@/lib/format";
import { alternates } from "@/lib/seo";

export const revalidate = 60;

// Οι σελίδες δημιουργούνται στην πρώτη επίσκεψη και κρατιούνται στην cache (ISR)
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string; locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const [product, t] = await Promise.all([getProduct(slug, locale), getTranslations({ locale, namespace: "Meta" })]);
  if (!product) return { title: t("productNotFound") };
  const description = product.shortDesc || t("productFallbackDesc", { name: product.title });
  return {
    title: product.title,
    description,
    alternates: alternates(locale, `/product/${slug}`),
    openGraph: { title: product.title, description, images: product.imageUrl ? [sized(product.imageUrl, 1200)] : undefined },
  };
}

export default async function Page({ params }: Props) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const product = await getProduct(slug, locale);
  if (!product) notFound();

  // Δομημένα δεδομένα για τη Google (όνομα, εικόνα, τιμή)
  const prices = [product.price, ...(product.variants || []).map((v) => v?.variantPrice)].filter((p): p is number => Number(p) > 0);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: product.imageUrl ? [sized(product.imageUrl, 1200)] : undefined,
    description: product.shortDesc,
    sku: product.sku,
    offers: prices.length
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "EUR",
          lowPrice: Math.min(...prices).toFixed(2),
          highPrice: Math.max(...prices).toFixed(2),
          availability: "https://schema.org/InStock",
        }
      : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductPage product={product} />
    </>
  );
}
