"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Menu, X, ShoppingCart, ShoppingBag, Trash2, Plus, Minus, Search, Loader2, User } from "lucide-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import styles from "./MobileNavbar.module.css";
import logoImg from "../../../public/logo.png";
import { useCart } from "@/context/CartContext";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { eur, priceRange, sized } from "@/lib/format";
import type { CategoryNode } from "@/lib/types";

export default function MobileNavbar({ categories }: { categories: CategoryNode[] }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [expandedCats, setExpandedCats] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const { cart, itemCount, subtotal, removeFromCart, updateQuantity } = useCart();
  const { suggestions, isLoading } = useSearchSuggestions(searchQuery, 4);
  const router = useRouter();
  const t = useTranslations("Header");
  const tc = useTranslations("Cart");
  const tCommon = useTranslations("Common");

  // Άνοιγμα καλαθιού μετά από «Προσθήκη στο καλάθι» (μόνο σε κινητό/tablet)
  useEffect(() => {
    const handleOpen = () => {
      if (window.innerWidth <= 1024) setIsCartOpen(true);
    };
    window.addEventListener("openCartGlobal", handleOpen);
    return () => window.removeEventListener("openCartGlobal", handleOpen);
  }, []);

  const closeAll = () => {
    setIsMenuOpen(false);
    setIsCartOpen(false);
    setIsSearchOpen(false);
    setSearchQuery("");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      closeAll();
    }
  };

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    setExpandedCats((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  return (
    <nav className={styles.mobileWrapper}>
      {/* HEADER */}
      <div className={styles.mobileHeader}>
        <button className={styles.iconBtn} onClick={() => { setIsMenuOpen(true); setIsSearchOpen(false); }} aria-label={tCommon("menu")}>
          <Menu size={24} />
        </button>

        <Link href="/" className={styles.logoLink} onClick={closeAll}>
          <Image src={logoImg} alt="T'ÁNAMA" width={100} height={40} style={{ objectFit: "contain" }} priority />
        </Link>

        <div className={styles.rightIcons}>
          <button className={styles.iconBtn} onClick={() => { setIsSearchOpen(!isSearchOpen); setIsMenuOpen(false); }} aria-label={t("search")}>
            {isSearchOpen ? <X size={22} /> : <Search size={22} />}
          </button>
          <button className={styles.iconBtn} onClick={() => { setIsCartOpen(true); setIsSearchOpen(false); }} aria-label={t("cart")}>
            <ShoppingCart size={22} />
            {itemCount > 0 && <span className={styles.badge}>{itemCount}</span>}
          </button>
        </div>
      </div>

      {/* SEARCH ROW */}
      <div className={`${styles.searchRow} ${isSearchOpen ? styles.searchActive : ""}`}>
        <form onSubmit={handleSearch} className={styles.searchForm} role="search">
          <input
            type="search"
            placeholder={t("searchPlaceholderMobile")}
            aria-label={t("searchAria")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
          <button type="submit" className={styles.searchBtn} aria-label={t("search")}>
            {isLoading ? <Loader2 size={18} className={styles.spinner} /> : <Search size={18} />}
          </button>
        </form>

        {searchQuery.trim().length >= 2 && (
          <div className={styles.mobileSuggestions}>
            {suggestions.length > 0
              ? suggestions.map((item) => (
                  <Link key={item._id} href={`/product/${item.slug}`} className={styles.mobSuggestItem} onClick={closeAll}>
                    <img src={sized(item.imageUrl, 160)} alt={item.title} className={styles.mobSuggestThumb} />
                    <div className={styles.mobSuggestInfo}>
                      <span className={styles.mobSuggestName}>{item.title}</span>
                      <span className={styles.mobSuggestPrice}>{priceRange(item.price, item.variants) || tCommon("onRequest")}</span>
                    </div>
                  </Link>
                ))
              : !isLoading && <div className={styles.noSuggest}>{t("noResults")}</div>}
          </div>
        )}
      </div>

      {/* LEFT MENU PANEL */}
      <div className={`${styles.sidePanel} ${styles.left} ${isMenuOpen ? styles.active : ""}`}>
        <div className={styles.panelHeader}>
          <button className={styles.closeBtn} onClick={() => setIsMenuOpen(false)} aria-label={tCommon("close")}>
            <X size={24} />
          </button>
        </div>
        <div className={styles.panelContent}>
          <Link href="/" className={styles.menuBrandingLink} onClick={closeAll}>
            <Image src={logoImg} alt="T'ÁNAMA" width={80} height={80} className={styles.menuLogo} />
            <span className={styles.menuTagline}>{tCommon("tagline")}</span>
          </Link>
          <div className={styles.navLinks}>
            {categories.map((cat) => (
              <div key={cat._id} className={styles.categoryBlock}>
                <div className={styles.row}>
                  <Link href={`/category/${cat.slug}`} className={styles.categoryLink} onClick={closeAll}>
                    {cat.title.toLocaleUpperCase("el")}
                  </Link>
                  {cat.subcategories && cat.subcategories.length > 0 && (
                    <button className={styles.toggleBtn} onClick={(e) => toggleExpand(cat._id, e)} aria-expanded={expandedCats.includes(cat._id)}>
                      {expandedCats.includes(cat._id) ? "−" : "+"}
                    </button>
                  )}
                </div>
                {expandedCats.includes(cat._id) && cat.subcategories && (
                  <div className={styles.submenu}>
                    {cat.subcategories.map((sub) => (
                      <div key={sub._id} className={styles.subCategoryBlock}>
                        <Link href={`/category/${sub.slug}`} onClick={closeAll} className={styles.subLink}>
                          {sub.title}
                        </Link>
                        {(sub.subcategories || []).map((deep) => (
                          <Link key={deep._id} href={`/category/${deep.slug}`} onClick={closeAll} className={styles.subLink} style={{ paddingLeft: 16, opacity: 0.85 }}>
                            – {deep.title}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid rgba(41,64,56,0.12)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <Link href="/account" onClick={closeAll} className={styles.categoryLink} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <User size={18} /> {t("account").toLocaleUpperCase("el")}
            </Link>
            <LanguageSwitcher color="#294038" size={14} />
          </div>
        </div>
      </div>

      {/* RIGHT CART PANEL */}
      <div className={`${styles.sidePanel} ${styles.right} ${isCartOpen ? styles.active : ""}`}>
        <div className={styles.panelHeader}>
          <span className={styles.cartTitle}>{tc("title")}</span>
          <button onClick={() => setIsCartOpen(false)} className={styles.closeBtn} aria-label={tCommon("close")}>
            <X size={24} />
          </button>
        </div>
        <div className={styles.cartBody}>
          {cart.length === 0 ? (
            <div className={styles.emptyCartWrapper}>
              <ShoppingBag size={50} color="#ccc" />
              <p>{tc("empty")}</p>
            </div>
          ) : (
            <div className={styles.cartScrollList}>
              {cart.map((item) => (
                <div key={`${item.productId}-${item.variantKey || ""}`} className={styles.cartItem}>
                  <img src={sized(item.imageUrl, 160)} alt={item.title} className={styles.cartThumb} />
                  <div className={styles.cartItemInfo}>
                    <span className={styles.cartItemTitle}>{item.title}</span>
                    <div className={styles.cartItemControls}>
                      <div className={styles.qtyBox}>
                        <button onClick={() => updateQuantity(item.productId, item.variantKey, -1)} aria-label={tCommon("decrease")}>
                          <Minus size={12} />
                        </button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.productId, item.variantKey, 1)} aria-label={tCommon("increase")}>
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className={styles.priceText}>{eur(item.price * item.quantity)}</span>
                      <button onClick={() => removeFromCart(item.productId, item.variantKey)} className={styles.deleteBtn} aria-label={tCommon("remove")}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {cart.length > 0 && (
          <div className={styles.cartFooter}>
            <div className={styles.totalRow}>
              <span>{tc("total")}</span>
              <span>{eur(subtotal)}</span>
            </div>
            <p style={{ fontSize: "11px", color: "#888", textAlign: "center", marginBottom: "10px" }}>
              {tc("shippingNote")}
            </p>
            <Link href="/checkout" className={styles.checkoutBtn} onClick={closeAll}>
              {tc("checkout")}
            </Link>
          </div>
        )}
      </div>

      {(isMenuOpen || isCartOpen || isSearchOpen) && <div className={styles.overlay} onClick={closeAll} />}
    </nav>
  );
}
