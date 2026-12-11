import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./ThemeGrid.module.css";

const themes = [
  { slug: "christos", image: "/themegrid1.webp" },
  { slug: "panagia", image: "/themegrid2.webp" },
  { slug: "agioi", image: "/themegrid3.webp" },
  { slug: "parastaseis", image: "/themegrid4.webp" },
] as const;

export default function ThemeGrid() {
  const t = useTranslations("Themes");
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.grid}>
          {themes.map((theme) => (
            <Link
              key={theme.slug}
              href={`/theme/${theme.slug}`}
              className={styles.themeCard}
              style={{ backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url(${theme.image})` }}
            >
              <div className={styles.overlay}>
                <h3 className={styles.themeTitle}>{t(theme.slug)}</h3>
                <span className={styles.viewMore}>{t("discover")}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
