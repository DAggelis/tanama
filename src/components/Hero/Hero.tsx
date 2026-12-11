import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./Hero.module.css";

export default function Hero() {
  const t = useTranslations("Hero");
  return (
    <section className={styles.heroWrapper}>
      <div className={styles.overlay}></div>

      <div className={styles.content}>
        <h1 className={styles.title}>T&apos;ΑNAMA</h1>
        <h2 className={styles.mainSubtitle}>{t("subtitle")}</h2>

        <p className={styles.description}>
          {t("line1")}
          <br className={styles.desktopBreak} /> {t("line2")}
        </p>

        <div className={styles.buttonGroup}>
          <Link href="/category/eikones" className={styles.heroBtn}>
            {t("icons")}
          </Link>
          <Link href="/category/eikonakia" className={styles.heroBtn}>
            {t("smallIcons")}
          </Link>
        </div>
      </div>
    </section>
  );
}
