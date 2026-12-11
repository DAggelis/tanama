import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import "./globals.css";
import ClientSideLayout from "@/components/ClientSideLayout";
import { CartProvider } from "@/context/CartContext";
import CookieBanner from "@/components/CookieBanner";
import DisableRightClick from "@/components/DisableRightClick";
import { getCategoryTree } from "@/lib/data";
import { routing } from "@/i18n/routing";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://tanama.gr";

const CLIENT_NAMESPACES = ["Common", "Header", "Cart", "Product", "Search", "Checkout", "Errors", "Account", "Auth", "Reset", "FAQ", "Newsletter", "Footer", "Cookies"] as const;

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: "%s | T'ÁNAMA" },
    description: t("description"),
    openGraph: {
      type: "website",
      locale: locale === "en" ? "en_US" : "el_GR",
      siteName: "T'ÁNAMA",
      images: ["/hero1.webp"],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#294038",
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  // Οι κατηγορίες του μενού φορτώνονται στον server (ορατές και στη Google)
  const [categories, allMessages] = await Promise.all([getCategoryTree(locale), getMessages()]);
  // Στον browser στέλνονται μόνο τα κείμενα που χρειάζονται τα client components
  const messages = Object.fromEntries(CLIENT_NAMESPACES.map((ns) => [ns, allMessages[ns]]));

  return (
    <html lang={locale}>
      <body suppressHydrationWarning>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <CartProvider>
            <DisableRightClick />
            <ClientSideLayout categories={categories}>{children}</ClientSideLayout>
          </CartProvider>
          <CookieBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
