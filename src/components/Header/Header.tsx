"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { User, ShoppingCart, Search, X, ShoppingBag, Trash2, Plus, Minus, Loader2 } from "lucide-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import styles from "./Header.module.css";
import { useCart } from "@/context/CartContext";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { eur, priceRange, sized } from "@/lib/format";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { cart, itemCount, subtotal, removeFromCart, updateQuantity } = useCart();
  const { suggestions, isLoading } = useSearchSuggestions(searchQuery, 5);
  const router = useRouter();
  const t = useTranslations("Header");
  const tc = useTranslations("Cart");
  const tCommon = useTranslations("Common");
  const searchRef = useRef<HTMLDivElement>(null);

  // Κλείσιμο προτάσεων με κλικ έξω
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowSuggestions(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Άνοιγμα καλαθιού μετά από «Προσθήκη στο καλάθι» (μόνο σε desktop)
  useEffect(() => {
    const handleOpen = () => {
      if (window.innerWidth > 1024) setIsCartOpen(true);
    };
    window.addEventListener("openCartGlobal", handleOpen);
    return () => window.removeEventListener("openCartGlobal", handleOpen);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.leftSection}>
          <span className={styles.brandText}>{t("brand")}</span>
        </div>

        <div className={styles.rightSection}>
          <div className={styles.toolsGroup}>
            <LanguageSwitcher color="white" />
            <Link href="/account" className={styles.iconBtn} aria-label={t("account")} title={t("account")} style={{ color: "inherit", display: "flex" }}>
              <User size={22} />
            </Link>
            <button className={styles.iconBtn} onClick={() => setIsCartOpen(true)} aria-label={t("cart")}>
              <ShoppingCart size={22} />
              {itemCount > 0 && <span className={styles.cartBadge}>{itemCount}</span>}
            </button>

            <div className={styles.searchContainer} ref={searchRef}>
              <form className={styles.searchWrapper} onSubmit={handleSearch} role="search">
                <input
                  type="search"
                  placeholder={t("searchPlaceholder")}
                  aria-label={t("searchAria")}
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => searchQuery.length >= 2 && setShowSuggestions(true)}
                />
                <button type="submit" className={styles.searchButton} aria-label={t("search")}>
                  {isLoading ? <Loader2 size={18} className={styles.spinner} /> : <Search size={18} color="white" />}
                </button>
              </form>

              {showSuggestions && searchQuery.trim().length >= 2 && (
                <div className={styles.suggestionsDropdown}>
                  {suggestions.length > 0 ? (
                    <>
                      {suggestions.map((item) => (
                        <Link
                          key={item._id}
                          href={`/product/${item.slug}`}
                          className={styles.suggestionItem}
                          onClick={() => setShowSuggestions(false)}
                        >
                          <img src={sized(item.imageUrl, 160)} alt={item.title} className={styles.suggestThumb} />
                          <div className={styles.suggestInfo}>
                            <span className={styles.suggestName}>{item.title}</span>
                            <span className={styles.suggestPrice}>{priceRange(item.price, item.variants) || tCommon("onRequest")}</span>
                          </div>
                        </Link>
                      ))}
                      <button className={styles.viewAllBtn} onClick={handleSearch}>
                        {t("allResults", { q: searchQuery })}
                      </button>
                    </>
                  ) : (
                    !isLoading && <div className={styles.noSuggest}>{t("noResults")}</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className={`${styles.cartDrawer} ${isCartOpen ? styles.cartActive : ""}`} aria-hidden={!isCartOpen}>
        <div className={styles.cartHeader}>
          <h3>{tc("title")}</h3>
          <button onClick={() => setIsCartOpen(false)} className={styles.closeBtn} aria-label={tCommon("close")}>
            <X size={24} />
          </button>
        </div>
        <div className={styles.cartBody}>
          {cart.length === 0 ? (
            <div className={styles.emptyCart}>
              <ShoppingBag size={50} strokeWidth={1} color="#ccc" />
              <p>{tc("empty")}</p>
            </div>
          ) : (
            <div className={styles.cartItemsList}>
              {cart.map((item) => (
                <div key={`${item.productId}-${item.variantKey || ""}`} className={styles.cartItem}>
                  <img src={sized(item.imageUrl, 160)} alt={item.title} className={styles.cartThumb} />
                  <div className={styles.cartInfo}>
                    <h4>{item.title}</h4>
                    <div className={styles.qtyRow}>
                      <div className={styles.quantityControls}>
                        <button onClick={() => updateQuantity(item.productId, item.variantKey, -1)} className={styles.qtyBtn} aria-label={tCommon("decrease")}>
                          <Minus size={14} />
                        </button>
                        <span className={styles.qtyNumber}>{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.productId, item.variantKey, 1)} className={styles.qtyBtn} aria-label={tCommon("increase")}>
                          <Plus size={14} />
                        </button>
                      </div>
                      <span className={styles.itemPrice}>{eur(item.price * item.quantity)}</span>
                    </div>
                  </div>
                  <button onClick={() => removeFromCart(item.productId, item.variantKey)} className={styles.removeBtn} aria-label={tCommon("remove")}>
                    <Trash2 size={16} />
                  </button>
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
            <p className={styles.shippingNotice} style={{ fontSize: "12px", color: "#666", marginBottom: "10px" }}>
              {tc("shippingNote")}
            </p>
            <Link href="/checkout" onClick={() => setIsCartOpen(false)} className={styles.checkoutBtn} style={{ display: "block", textAlign: "center", textDecoration: "none" }}>
              {tc("checkout")}
            </Link>
          </div>
        )}
      </div>
      {isCartOpen && <div className={styles.overlay} onClick={() => setIsCartOpen(false)} />}
    </>
  );
}

