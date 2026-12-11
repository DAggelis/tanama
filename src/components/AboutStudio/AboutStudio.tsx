import { useTranslations } from "next-intl";
import styles from "./AboutStudio.module.css";

export default function AboutStudio() {
  const t = useTranslations("About");
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.contentWrapper}>
          <div className={styles.imageSide}>
            <div className={styles.imageFrame}>
              <img src="/labsection1.webp" alt={t("imageAlt")} className={styles.image} loading="lazy" />
            </div>
          </div>
          <div className={styles.textSide}>
            <h2 className={styles.title}>{t("title")}</h2>
            <div className={styles.underline}></div>
            <p className={styles.description}>{t("text")}</p>
            <p className={styles.subtext}>{t("note")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
