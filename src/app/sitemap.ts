import type { MetadataRoute } from "next";
import { getAllSlugs } from "@/lib/data";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://tanama.gr";
export const revalidate = 3600;

// Κάθε σελίδα σε δύο γλώσσες: tanama.gr/... και tanama.gr/en/...
function entry(path: string, lastModified?: string): MetadataRoute.Sitemap[number][] {
  const el = `${SITE_URL}${path || "/"}`;
  const en = `${SITE_URL}/en${path}`;
  const alternates = { languages: { el, en } };
  return [
    { url: el, lastModified, alternates },
    { url: en, lastModified, alternates },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed = ["", "/theme/christos", "/theme/panagia", "/theme/agioi", "/theme/parastaseis"].flatMap((p) => entry(p));
  try {
    const { products, categories } = await getAllSlugs();
    return [
      ...fixed,
      ...categories.flatMap((c) => entry(`/category/${c.slug}`, c.updated)),
      ...products.flatMap((p) => entry(`/product/${p.slug}`, p.updated)),
    ];
  } catch {
    return fixed;
  }
}
