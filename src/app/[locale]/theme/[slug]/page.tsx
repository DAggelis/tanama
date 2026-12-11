import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import styles from "./ThemePage.module.css";
import { getThemeProducts } from "@/lib/data";
import { priceRange, sized } from "@/lib/format";
import { alternates } from "@/lib/seo";
import { routing } from "@/i18n/routing";

export const revalidate = 60;

// Τα θέματα είναι ίδια με τη λίστα «Θέμα (Αγιογραφία)» του Studio
const THEMES = ["christos", "panagia", "agioi", "parastaseis"] as const;
type Theme = (typeof THEMES)[number];
const isTheme = (s: string): s is Theme => (THEMES as readonly string[]).includes(s);

type Props = { params: Promise<{ slug: string; locale: string }> };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => THEMES.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  if (!isTheme(slug)) return {};
  const [t, tm] = await Promise.all([getTranslations({ locale, namespace: "Themes" }), getTranslations({ locale, namespace: "Meta" })]);
  return { title: tm("themeTitle", { name: t(slug) }), alternates: alternates(locale, `/theme/${slug}`) };
}

export default async function ThemePage({ params }: Props) {
  const { slug, locale } = await params;
  if (!isTheme(slug)) notFound();
  setRequestLocale(locale);
  const [t, tc] = await Promise.all([getTranslations("Themes"), getTranslations("Common")]);
  const title = t(slug);
  const products = await getThemeProducts(slug, locale).catch(() => []);

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.underline}></div>
      </header>

      {products.length > 0 ? (
        <div className={styles.grid}>
          {products.map((product) => (
            <div key={product._id} className={styles.card}>
              <Link href={`/product/${product.slug}`} className={styles.imageWrapper}>
                <img src={sized(product.imageUrl, 600)} alt={product.title} className={styles.image} loading="lazy" />
              </Link>
              <div className={styles.info}>
                <h3 className={styles.productName}>{product.title}</h3>
                <p className={styles.price}>{priceRange(product.price, product.variants) || tc("onRequest")}</p>
                <Link href={`/product/${product.slug}`} className={styles.moreBtn}>
                  {tc("more")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.noResults}>
          <p>
            {t("noProducts")} <strong>{title}</strong>
          </p>
          <Link href="/" className={styles.backLink}>
            {tc("backHome")}
          </Link>
        </div>
      )}
    </main>
  );
}
