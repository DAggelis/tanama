// Διευθύνσεις για τις δύο γλώσσες (canonical + hreflang για τη Google)
export function alternates(locale: string, path: string) {
  const p = path === "/" ? "" : path;
  return {
    canonical: locale === "en" ? `/en${p}` : p || "/",
    languages: { el: p || "/", en: `/en${p}`, "x-default": p || "/" },
  };
}
