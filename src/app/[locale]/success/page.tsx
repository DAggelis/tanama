import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle, Clock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import styles from "./Success.module.css";
import ClearCart from "./ClearCart";
import { finalizeOrder, type OrderDoc } from "@/lib/orders";
import { eur } from "@/lib/format";
import { countryName } from "@/utils/countries";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ pi?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Success" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function SuccessPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ pi }, t, tc] = await Promise.all([searchParams, getTranslations("Success"), getTranslations("Common")]);

  let order: OrderDoc | null = null;
  if (pi) {
    try {
      // Επιβεβαιώνει την πληρωμή στο Stripe και ολοκληρώνει την παραγγελία
      // (αν δεν το έχει κάνει ήδη το webhook)
      order = await finalizeOrder(pi);
    } catch (err) {
      console.error("Success page finalize error:", err);
    }
  }
  const paid = order && order.status !== "pending";

  return (
    <div className={styles.wrapper}>
      {paid && <ClearCart />}
      <div className={styles.card}>
        {paid ? <CheckCircle size={56} className={styles.icon} /> : <Clock size={56} className={styles.icon} style={{ color: "#8c7851" }} />}
        <h1 className={styles.title}>{paid ? t("thanks") : t("processing")}</h1>

        {order ? (
          <>
            <p className={styles.subtitle}>{paid ? t("sentTo", { email: order.email }) : t("willEmail")}</p>
            <div className={styles.orderNumber}>{t("orderNumber", { number: order.orderNumber })}</div>

            <div className={styles.items}>
              {order.items.map((i) => (
                <div key={i._key} className={styles.row}>
                  <span>
                    {i.quantity} × {i.displayName || `${i.productName}${i.variantTitle ? ` (${i.variantTitle})` : ""}`}
                  </span>
                  <span>{eur(i.lineTotal)}</span>
                </div>
              ))}
              <div className={styles.row}>
                <span>{t("shipping")}</span>
                <span>{order.shippingCost ? eur(order.shippingCost) : tc("free")}</span>
              </div>
              <div className={`${styles.row} ${styles.total}`}>
                <span>{t("total")}</span>
                <span>{eur(order.totalPrice)}</span>
              </div>
            </div>
            <p className={styles.muted} style={{ marginTop: 16 }}>
              {t("shipTo", {
                address: `${order.shippingAddress.street}, ${order.shippingAddress.zipCode} ${order.shippingAddress.city}, ${countryName(order.shippingAddress.countryCode, locale)}`,
              })}
            </p>
          </>
        ) : (
          <p className={styles.subtitle}>
            {t("notFound")} <a href="mailto:tonamagr@gmail.com">tonamagr@gmail.com</a>.
          </p>
        )}

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          {order?.customer && (
            <Link href="/account" className={styles.btn} style={{ background: "#8c7851" }}>
              {t("viewOrders")}
            </Link>
          )}
          <Link href="/" className={styles.btn}>
            {tc("continueShopping")}
          </Link>
        </div>
      </div>
    </div>
  );
}
