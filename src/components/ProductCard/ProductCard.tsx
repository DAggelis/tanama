"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./ProductCard.module.css";
import QuickView from "@/components/QuickView/QuickView";
import { priceRange, sized } from "@/lib/format";
import type { ProductSummary } from "@/lib/types";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const t = useTranslations("Product");
  const tc = useTranslations("Common");
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const price = priceRange(product.price, product.variants);

  return (
    <>
      <div className={styles.card}>
        <div className={styles.imageWrapper}>
          <Link href={`/product/${product.slug}`}>
            <img src={sized(product.imageUrl, 600)} alt={product.title} className={styles.image} loading="lazy" />
          </Link>
          <button
            className={styles.quickViewBtn}
            onClick={(e) => {
              e.preventDefault();
              setIsQuickViewOpen(true);
            }}
          >
            {t("quickView")}
          </button>
        </div>

        <div className={styles.content}>
          <Link href={`/product/${product.slug}`} className={styles.title}>
            {product.title}
          </Link>

          {product.shortDesc && (
            <p className={styles.shortDescription}>
              {product.shortDesc.length > 80 ? `${product.shortDesc.substring(0, 80)}...` : product.shortDesc}
            </p>
          )}

          <div className={styles.priceRange}>{price || tc("onRequest")}</div>

          {price && (
            <div className={styles.stockInfo}>
              <span className={styles.dot}></span> {tc("inStock")}
            </div>
          )}
        </div>
      </div>

      {isQuickViewOpen && <QuickView product={product} onClose={() => setIsQuickViewOpen(false)} />}
    </>
  );
}
