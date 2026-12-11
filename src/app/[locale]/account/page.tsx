import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import styles from "./Account.module.css";
import { AuthPanel, DetailsForm, LogoutButton, PasswordForm } from "./AccountForms";
import { getCurrentCustomer, publicCustomer } from "@/lib/auth";
import { getCustomerOrders } from "@/lib/orders";
import { eur } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function AccountPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ next }, t, tc] = await Promise.all([searchParams, getTranslations("Account"), getTranslations("Common")]);
  const customer = await getCurrentCustomer();

  if (!customer) {
    return (
      <div className={styles.wrapper}>
        <h1 className={styles.pageTitle}>{t("title")}</h1>
        <div className={styles.underline} />
        <div className={styles.authGrid}>
          <AuthPanel next={next === "checkout" ? "checkout" : undefined} />
        </div>
      </div>
    );
  }

  const orders = await getCustomerOrders(customer._id);
  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "el-GR", { dateStyle: "medium" });

  return (
    <div className={styles.wrapper}>
      <h1 className={styles.pageTitle}>{t("title")}</h1>
      <div className={styles.underline} />

      <div className={styles.helloRow}>
        <span className={styles.hello}>{t("hello", { name: customer.firstName || customer.email })}</span>
        <LogoutButton />
      </div>

      <div className={styles.grid}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>{t("orders")}</h2>
          {orders.length === 0 ? (
            <p className={styles.note}>{t("noOrders")}</p>
          ) : (
            orders.map((o) => (
              <div key={o._id} className={styles.order}>
                <div className={styles.orderHead}>
                  <span>
                    <span className={styles.orderNumber}>{t("order", { number: o.orderNumber })}</span>
                    <span className={styles.muted}> · {dateFmt.format(new Date(o.paidAt || o.orderDate))}</span>
                  </span>
                  <span className={`${styles.badge} ${styles[`badge_${o.status}`] || ""}`}>
                    {t.has(`status.${o.status}`) ? t(`status.${o.status}`) : o.status}
                  </span>
                </div>
                <div className={styles.orderBody}>
                  {o.items.map((i) => (
                    <div key={i._key} className={styles.line}>
                      <span>
                        {i.quantity} × {i.displayName || `${i.productName}${i.variantTitle ? ` (${i.variantTitle})` : ""}`}
                      </span>
                      <span>{eur(i.lineTotal)}</span>
                    </div>
                  ))}
                  <div className={styles.line + " " + styles.muted}>
                    <span>{t("shipping")}</span>
                    <span>{o.shippingCost ? eur(o.shippingCost) : tc("free")}</span>
                  </div>
                  <div className={styles.totalLine}>
                    <span>{t("total")}</span>
                    <span>{eur(o.totalPrice)}</span>
                  </div>
                  {o.trackingNumber && (
                    <p className={styles.muted} style={{ marginTop: 8 }}>
                      {t("tracking")}: <b>{o.trackingNumber}</b>
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </section>

        <div>
          <DetailsForm initial={publicCustomer(customer)} />
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}
