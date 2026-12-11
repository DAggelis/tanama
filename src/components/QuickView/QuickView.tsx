"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { X, Minus, Plus, ShoppingCart } from "lucide-react";
import styles from "./QuickView.module.css";
import { openCartDrawer, useCart } from "@/context/CartContext";
import { eur, priceRange, sized } from "@/lib/format";
import { canPurchase, toCartItem, unitPrice } from "@/lib/product";
import type { ProductSummary } from "@/lib/types";

export default function QuickView({ product, onClose }: { product: ProductSummary; onClose: () => void }) {
  const { addToCart } = useCart();
  const t = useTranslations("Product");
  const tc = useTranslations("Common");
  const [variantIndex, setVariantIndex] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

  const variants = (product.variants || []).filter(Boolean);
  const selectedVariant = variantIndex !== null ? variants[variantIndex] ?? null : null;
  const purchasable = canPurchase(product, selectedVariant);

  // Κλείσιμο με Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const priceText = selectedVariant
    ? unitPrice(product, selectedVariant) > 0
      ? eur(unitPrice(product, selectedVariant))
      : tc("onRequest")
    : priceRange(product.price, variants) || tc("onRequest");

  const handleAddToCart = () => {
    if (!purchasable) return;
    addToCart(toCartItem(product, selectedVariant, quantity));
    openCartDrawer();
    onClose();
  };

  const image = selectedVariant?.variantImageUrl || product.imageUrl;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={product.title}>
        <button className={styles.closeBtn} onClick={onClose} aria-label={tc("close")}>
          <X size={24} />
        </button>

        <div className={styles.grid}>
          <div className={styles.imageSide}>
            <img src={sized(image, 800)} alt={product.title} className={styles.mainImg} />
          </div>

          <div className={styles.infoSide}>
            <header>
              <h2 className={styles.title}>
                <Link href={`/product/${product.slug}`} style={{ color: "inherit", textDecoration: "none" }}>
                  {product.title}
                </Link>
              </h2>
              <div className={styles.price}>{priceText}</div>
            </header>

            {product.shortDesc && <p className={styles.description}>{product.shortDesc}</p>}

            {variants.length > 0 && (
              <div className={styles.variantsSection}>
                <label className={styles.label} htmlFor={`qv-${product._id}`}>
                  {t("chooseSize")}
                </label>
                <select
                  id={`qv-${product._id}`}
                  className={styles.selectInput}
                  value={variantIndex ?? ""}
                  onChange={(e) => setVariantIndex(parseInt(e.target.value, 10))}
                >
                  <option value="" disabled>
                    {t("choosePlaceholder")}
                  </option>
                  {variants.map((v, i) => (
                    <option key={v._key || i} value={i}>
                      {v.variantTitle || t("option", { n: i + 1 })}
                      {unitPrice(product, v) > 0 ? ` — ${eur(unitPrice(product, v))}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={styles.cartActions}>
              <div className={styles.quantityWrapper}>
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className={styles.qtyBtn} aria-label={tc("decrease")}>
                  <Minus size={16} />
                </button>
                <span className={styles.qtyValue}>{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(99, q + 1))} className={styles.qtyBtn} aria-label={tc("increase")}>
                  <Plus size={16} />
                </button>
              </div>

              <button className={styles.addToCartBtn} disabled={!purchasable} onClick={handleAddToCart}>
                <ShoppingCart size={18} /> {t("add")} {quantity > 1 && `(${quantity})`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
