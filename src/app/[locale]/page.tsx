import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Hero from "@/components/Hero/Hero";
import Features from "@/components/Features/Features";
import BestSellers from "@/components/BestSellers/BestSellers";
import AboutStudio from "@/components/AboutStudio/AboutStudio";
import ThemeGrid from "@/components/ThemeGrid/ThemeGrid";
import Newsletter from "@/components/Newsletter/Newsletter";
import FAQ from "@/components/FAQ/FAQ";
import PromoBanner from "@/components/PromoBanner";
import { getSettings } from "@/lib/data";
import { alternates } from "@/lib/seo";

export const revalidate = 60;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternates(locale, "/") };
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [settings, t, tt] = await Promise.all([getSettings(), getTranslations("Home"), getTranslations("Themes")]);
  // Χωρίς αποθηκευμένες ρυθμίσεις μένει το προεπιλεγμένο κείμενο. Αν σβηστεί το ελληνικό
  // κείμενο στο Studio, η μπάρα κρύβεται και στις δύο γλώσσες.
  const el = settings.promoBannerText === undefined ? t("promoDefault") : settings.promoBannerText;
  const promo = locale === "en" ? (el ? settings.promoBannerTextEn || t("promoDefault") : null) : el;

  return (
    <main>
      <Hero />
      <PromoBanner text={promo} />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 20px" }}>
        <Features />
        <BestSellers />
        <AboutStudio />

        <section style={{ padding: "60px 0" }}>
          <h2 style={{ textAlign: "center", textTransform: "uppercase", letterSpacing: "2px", color: "#294038", marginBottom: "40px" }}>
            {tt("heading")}
          </h2>
          <ThemeGrid />
        </section>
      </div>

      <Newsletter />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 20px" }}>
        <FAQ />
      </div>
    </main>
  );
}
