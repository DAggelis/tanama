import { getLocale, getTranslations } from "next-intl/server";
import { Eye } from "lucide-react";
import { Link } from "@/i18n/navigation";
import styles from "./BestSellers.module.css";
import { getFeaturedProducts } from "@/lib/data";
import { priceRange, sized } from "@/lib/format";

// Προτεινόμενα: 6 τυχαία από τα 12 πιο πρόσφατα ενημερωμένα προϊόντα (στον server)
export default async function BestSellers() {
  const locale = await getLocale();
  const t = await getTranslations("Home");
  const tc = await getTranslations("Common");
  const products = await getFeaturedProducts(locale, 6).catch(() => []);
  if (products.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 className={styles.title}>{t("featured")}</h2>
          <div className={styles.underline}></div>
        </div>

        <div className={styles.grid}>
          {products.map((product) => (
            <div key={product._id} className={styles.card}>
              <Link href={`/product/${product.slug}`} className={styles.imageWrapper}>
                <img src={sized(product.imageUrl, 600)} alt={product.title} className={styles.image} loading="lazy" />
              </Link>
              <div className={styles.info}>
                <h3 className={styles.productName}>{product.title}</h3>
                <p className={styles.shortDesc}>{product.shortDesc || t("featuredFallback")}</p>
                <p className={styles.price}>{priceRange(product.price, product.variants) || tc("onRequest")}</p>
                <Link href={`/product/${product.slug}`} className={styles.moreBtn}>
                  <Eye size={18} />
                  {tc("more")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
