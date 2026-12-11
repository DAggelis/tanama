import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import ProductCard from "@/components/ProductCard/ProductCard";
import SortSelect from "./SortSelect";
import styles from "./page.module.css";
import { getCategoryWithProducts } from "@/lib/data";
import { alternates } from "@/lib/seo";
import type { ProductSummary } from "@/lib/types";

export const revalidate = 60;

// Ίδια σειρά με τη λίστα «Θέμα (Αγιογραφία)» του Studio
const THEMES = ["christos", "panagia", "agioi", "parastaseis"] as const;
const SORTS = ["az", "za", "price-asc", "price-desc"] as const;
type Sort = (typeof SORTS)[number];

type Props = {
  params: Promise<{ slug: string; locale: string }>;
  searchParams: Promise<{ theme?: string; sort?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const [data, t] = await Promise.all([getCategoryWithProducts(slug, locale).catch(() => null), getTranslations({ locale, namespace: "Meta" })]);
  return data
    ? { title: data.title, description: t("categoryDesc", { name: data.title }), alternates: alternates(locale, `/category/${slug}`) }
    : { title: t("categoryNotFound") };
}

// Χαμηλότερη τιμή του προϊόντος (βασική ή παραλλαγής), null αν δεν έχει τιμή
function minPrice(p: ProductSummary): number | null {
  const all = [Number(p.price) || 0, ...(p.variants || []).map((v) => Number(v?.variantPrice) || 0)].filter((x) => x > 0);
  return all.length ? Math.min(...all) : null;
}

function sortProducts(list: ProductSummary[], sort: Sort): ProductSummary[] {
  // Ελληνική αλφαβητική σειρά, χωρίς να μετράνε οι τόνοι
  const collator = new Intl.Collator("el", { sensitivity: "base", numeric: true });
  const byName = (a: ProductSummary, b: ProductSummary) => collator.compare(a.title || "", b.title || "");
  const sorted = [...list];
  if (sort === "az") sorted.sort(byName);
  else if (sort === "za") sorted.sort((a, b) => byName(b, a));
  else {
    const dir = sort === "price-asc" ? 1 : -1;
    sorted.sort((a, b) => {
      const pa = minPrice(a);
      const pb = minPrice(b);
      if (pa == null && pb == null) return byName(a, b);
      if (pa == null) return 1; // χωρίς τιμή πάντα στο τέλος
      if (pb == null) return -1;
      return (pa - pb) * dir || byName(a, b);
    });
  }
  return sorted;
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug, locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const [t, tt] = await Promise.all([getTranslations("Category"), getTranslations("Themes")]);
  const data = await getCategoryWithProducts(slug, locale).catch((err) => {
    console.error("Category error:", err);
    return null;
  });

  if (!data) {
    return (
      <div className={styles.container}>
        <h1 className={styles.title}>{t("notFound")}</h1>
      </div>
    );
  }

  const sort: Sort = (SORTS as readonly string[]).includes(sp.sort || "") ? (sp.sort as Sort) : "az";
  // Tabs μόνο για θέματα που υπάρχουν σε αυτή την κατηγορία
  const counts = THEMES.map((th) => ({ theme: th, count: data.products.filter((p) => p.theme === th).length })).filter((x) => x.count > 0);
  const theme = counts.some((c) => c.theme === sp.theme) ? sp.theme : undefined;
  const visible = sortProducts(theme ? data.products.filter((p) => p.theme === theme) : data.products, sort);

  const href = (th?: string) => {
    const q = new URLSearchParams();
    if (th) q.set("theme", th);
    if (sort !== "az") q.set("sort", sort);
    const qs = q.toString();
    return `/category/${slug}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>{data.title.toLocaleUpperCase("el")}</h1>
        <div className={styles.underline}></div>
        <p className={styles.count}>{t("count", { count: visible.length })}</p>
      </header>

      {data.products.length > 0 && (
        <div className={styles.toolbar}>
          {counts.length > 0 && (
            <nav className={styles.tabs} aria-label={t("themeFilter")}>
              <Link href={href()} scroll={false} className={`${styles.tab} ${!theme ? styles.activeTab : ""}`} aria-current={!theme ? "page" : undefined}>
                {t("all")}
                <span className={styles.tabCount}>{data.products.length}</span>
              </Link>
              {counts.map((c) => (
                <Link
                  key={c.theme}
                  href={href(c.theme)}
                  scroll={false}
                  className={`${styles.tab} ${theme === c.theme ? styles.activeTab : ""}`}
                  aria-current={theme === c.theme ? "page" : undefined}
                >
                  {tt(c.theme)}
                  <span className={styles.tabCount}>{c.count}</span>
                </Link>
              ))}
            </nav>
          )}
          <SortSelect
            value={sort}
            label={t("sortLabel")}
            className={styles.sortSelect}
            wrapperClassName={styles.sortWrapper}
            options={[
              { value: "az", label: t("sortAz") },
              { value: "za", label: t("sortZa") },
              { value: "price-asc", label: t("sortPriceAsc") },
              { value: "price-desc", label: t("sortPriceDesc") },
            ]}
          />
        </div>
      )}

      <div className={styles.productGrid}>
        {visible.length > 0 ? (
          visible.map((product) => <ProductCard key={product._id} product={product} />)
        ) : (
          <div className={styles.noResults}>
            <p>{theme ? t("emptyTheme") : t("empty")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
