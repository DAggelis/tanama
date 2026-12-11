"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

// ΕΛ | EN: αλλάζει γλώσσα μένοντας στην ίδια σελίδα
export default function LanguageSwitcher({ color = "inherit", size = 13 }: { color?: string; size?: number }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("Common");

  const go = (next: "el" | "en") => {
    if (next === locale) return;
    const query = typeof window !== "undefined" ? window.location.search : "";
    router.replace(`${pathname}${query}`, { locale: next });
  };

  const btn = (code: "el" | "en", label: string) => (
    <button
      type="button"
      onClick={() => go(code)}
      aria-pressed={locale === code}
      lang={code}
      style={{
        background: "none",
        border: "none",
        color,
        cursor: "pointer",
        fontSize: size,
        fontWeight: locale === code ? 800 : 400,
        opacity: locale === code ? 1 : 0.7,
        letterSpacing: 1,
        padding: "4px 2px",
        fontFamily: "inherit",
      }}
    >
      {label}
    </button>
  );

  return (
    <div role="group" aria-label={t("language")} style={{ display: "flex", alignItems: "center", gap: 4, color }}>
      {btn("el", "ΕΛ")}
      <span style={{ opacity: 0.5 }}>|</span>
      {btn("en", "EN")}
    </div>
  );
}
