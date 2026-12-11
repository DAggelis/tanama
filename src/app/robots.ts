import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://tanama.gr";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/studio", "/api/", "/checkout", "/success", "/account", "/reset-password", "/en/checkout", "/en/success", "/en/account", "/en/reset-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
