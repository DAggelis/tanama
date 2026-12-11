"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import ProductCard from "@/components/ProductCard/ProductCard";
import styles from "./SearchPage.module.css";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";

export default function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations("Search");
  const urlQuery = searchParams.get("q") || "";
  const [localTerm, setLocalTerm] = useState(urlQuery);
  const { suggestions: products, isLoading } = useSearchSuggestions(localTerm, 60);

  // Νέα αναζήτηση από το header ενώ είμαστε ήδη σε αυτή τη σελίδα
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocalTerm(urlQuery);
  }, [urlQuery]);

  // Το URL ακολουθεί ό,τι πληκτρολογείται (για κοινοποίηση/«πίσω»)
  useEffect(() => {
    const t = setTimeout(() => {
      if (localTerm !== urlQuery) router.replace(`/search?q=${encodeURIComponent(localTerm)}`, { scroll: false });
    }, 600);
    return () => clearTimeout(t);
  }, [localTerm, urlQuery, router]);

  const term = localTerm.trim();

  return (
    <div className={styles.container}>
      <div className={styles.searchHeader}>
        <h1 className={styles.title}>{t("title")}</h1>
        <div className={styles.inputWrapper}>
          <input
            type="search"
            className={styles.ajaxInput}
            placeholder={t("placeholder")}
            aria-label={t("title")}
            value={localTerm}
            onChange={(e) => setLocalTerm(e.target.value)}
            autoFocus
          />
        </div>
      </div>

      {isLoading && (
        <div className={styles.loader}>
          <div className={styles.spinner}></div>
          {t("loading")}
        </div>
      )}

      {!isLoading && products.length > 0 && (
        <div className={styles.grid}>
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}

      {!isLoading && term.length >= 2 && products.length === 0 && (
        <div className={styles.noResults}>
          <p>{t("noResults", { q: term })}</p>
          <span>{t("hint")}</span>
        </div>
      )}
    </div>
  );
}
