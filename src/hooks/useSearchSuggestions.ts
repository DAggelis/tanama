"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import type { ProductSummary } from "@/lib/types";

// Ζωντανές προτάσεις αναζήτησης (μέσω /api/search, με καθυστέρηση 300ms)
export function useSearchSuggestions(query: string, limit: number) {
  const [suggestions, setSuggestions] = useState<ProductSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const locale = useLocale();

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSuggestions([]);
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&limit=${limit}&lang=${locale}`, { signal: controller.signal });
        setSuggestions(res.ok ? await res.json() : []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, limit, locale]);

  return { suggestions, isLoading };
}
