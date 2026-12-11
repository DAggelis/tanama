import { defineRouting } from "next-intl/routing";

// Ελληνικά χωρίς πρόθεμα (tanama.gr/...), Αγγλικά με /en (tanama.gr/en/...)
export const routing = defineRouting({
  locales: ["el", "en"],
  defaultLocale: "el",
  localePrefix: "as-needed",
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];

export function isLocale(v: unknown): v is Locale {
  return v === "el" || v === "en";
}
