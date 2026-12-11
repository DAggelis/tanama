import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import styles from "../account/Account.module.css";
import ResetForm from "./ResetForm";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Reset" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function ResetPasswordPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ token }, t] = await Promise.all([searchParams, getTranslations("Reset")]);
  return (
    <div className={styles.wrapper}>
      <h1 className={styles.pageTitle}>{t("title")}</h1>
      <div className={styles.underline} />
      <div className={styles.authGrid}>
        <ResetForm token={token || ""} />
      </div>
    </div>
  );
}
