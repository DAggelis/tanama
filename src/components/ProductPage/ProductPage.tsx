"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import type { PortableTextBlock } from "@portabletext/types";
import styles from "./ProductPage.module.css";
import { openCartDrawer, useCart } from "@/context/CartContext";
import { eur, priceRange, sized } from "@/lib/format";
import { canPurchase, hasVariants, toCartItem, unitPrice } from "@/lib/product";
import type { ProductDetail } from "@/lib/types";

const ptComponents: PortableTextComponents = {
  block: {
    h1: ({ children }) => <h2 className={styles.descH1}>{children}</h2>,
    h2: ({ children }) => <h2 className={styles.descH2}>{children}</h2>,
    h3: ({ children }) => <h3 className={styles.descH3}>{children}</h3>,
    normal: ({ children }) => <p className={styles.descText}>{children}</p>,
  },
};

export default function ProductPage({ product }: { product: ProductDetail }) {
  const { addToCart } = useCart();
  const t = useTranslations("Product");
  const tc = useTranslations("Common");
  const variants = (product.variants || []).filter(Boolean);

  const [activeTab, setActiveTab] = useState<"description" | "specs">("description");
  const [quantity, setQuantity] = useState(1);
  const [variantIndex, setVariantIndex] = useState<number | null>(null);
  const [activeImg, setActiveImg] = useState<string | null>(product.imageUrl || null);

  const selectedVariant = variantIndex !== null ? variants[variantIndex] ?? null : null;
  const images = [product.imageUrl, ...(product.gallery || [])].filter((x): x is string => Boolean(x));
  const currentSku = selectedVariant?.variantSku || product.sku;
  const purchasable = canPurchase(product, selectedVariant);
  const noPriceAtAll = !priceRange(product.price, variants);

  const priceText = selectedVariant
    ? unitPrice(product, selectedVariant) > 0
      ? eur(unitPrice(product, selectedVariant))
      : tc("onRequest")
    : priceRange(product.price, variants) || tc("onRequest");

  const handleVariantChange = (idx: number) => {
    setVariantIndex(idx);
    const img = variants[idx]?.variantImageUrl;
    if (img) setActiveImg(img);
  };

  const handleAddToCart = () => {
    if (!purchasable) return;
    addToCart(toCartItem(product, selectedVariant, quantity));
    openCartDrawer();
  };

  return (
    <div className={styles.container}>
      <div className={styles.contentWrapper}>
        <section className={styles.imageSection}>
          <div className={styles.mainImageWrapper}>
            {activeImg ? (
              <img src={sized(activeImg, 1200)} alt={product.title} className={styles.mainImage} />
            ) : (
              <div className={styles.loadingPlaceholder}>{t("noPhoto")}</div>
            )}
          </div>

          {images.length > 1 && (
            <div className={styles.thumbnails}>
              {images.map((imgUrl, index) => (
                <button
                  type="button"
                  key={`${imgUrl}-${index}`}
                  className={`${styles.thumb} ${activeImg === imgUrl ? styles.activeThumb : ""}`}
                  onClick={() => setActiveImg(imgUrl)}
                  aria-label={tc("photo", { n: index + 1 })}
                  style={{ padding: 0, background: "none" }}
                >
                  <img src={sized(imgUrl, 200)} alt={t("preview", { n: index + 1 })} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className={styles.infoSection}>
          {product.category && <span className={styles.category}>{product.category}</span>}
          <h1 className={styles.productName}>{product.title}</h1>
          {currentSku && <span className={styles.sku}>{`SKU: ${currentSku}`}</span>}

          {product.shortDesc && <div className={styles.shortDesc}>{product.shortDesc}</div>}

          {variants.length > 0 && (
            <div className={styles.variableGroup}>
              <label className={styles.label} htmlFor="variant-select">
                {t("chooseSize")}
              </label>
              <select
                id="variant-select"
                className={styles.selectInput}
                value={variantIndex ?? ""}
                onChange={(e) => handleVariantChange(parseInt(e.target.value, 10))}
              >
                <option value="" disabled>
                  {t("choosePlaceholder")}
                </option>
                {variants.map((v, index) => (
                  <option key={v._key || index} value={index}>
                    {v.variantTitle || t("option", { n: index + 1 })}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={styles.price}>{priceText}</div>

          <div className={styles.cartActions}>
            <div className={styles.quantityWrapper}>
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className={styles.qtyBtn} aria-label={tc("decrease")}>
                <Minus size={16} />
              </button>
              <span className={styles.qtyValue}>{quantity}</span>
              <button onClick={() => setQuantity(Math.min(99, quantity + 1))} className={styles.qtyBtn} aria-label={tc("increase")}>
                <Plus size={16} />
              </button>
            </div>

            <button className={styles.addToCartBtn} disabled={!purchasable} onClick={handleAddToCart}>
              <ShoppingCart size={18} /> {t("addToCart")}
            </button>
          </div>
          {hasVariants(product) && !selectedVariant && (
            <p style={{ fontSize: 13, color: "#8c7851", marginTop: -8, marginBottom: 16 }}>{t("chooseSizeHint")}</p>
          )}
          {noPriceAtAll && (
            <p style={{ fontSize: 13, color: "#8c7851", marginTop: -8, marginBottom: 16 }}>
              {t("contactForPrice")} <a href="mailto:tonamagr@gmail.com">tonamagr@gmail.com</a>
            </p>
          )}

          <img src="/Safecheckout.webp" alt={t("safeCheckout")} className={styles.safeCheckout} />
        </section>
      </div>

      <section className={styles.tabsSection}>
        <div className={styles.tabHeaders} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "description"}
            className={`${styles.tabTitle} ${activeTab === "description" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("description")}
            style={{ background: "none", border: "none", fontFamily: "inherit" }}
          >
            {t("description")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "specs"}
            className={`${styles.tabTitle} ${activeTab === "specs" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("specs")}
            style={{ background: "none", border: "none", fontFamily: "inherit" }}
          >
            {t("specs")}
          </button>
        </div>
        <div className={styles.tabContent}>
          {activeTab === "description" ? (
            <div className={styles.longDesc}>
              {Array.isArray(product.longDesc) && product.longDesc.length > 0 ? (
                <PortableText value={product.longDesc as PortableTextBlock[]} components={ptComponents} />
              ) : (
                t("noDescription")
              )}
            </div>
          ) : (
            <ul className={styles.specsList}>
              <li>
                <strong>{t("weight")}</strong> {selectedVariant?.variantWeight || product.weight || "-"} gr
              </li>
              <li>
                <strong>{t("dimensions")}</strong> {selectedVariant?.variantDimensions || product.dimensions || "-"}
              </li>
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
