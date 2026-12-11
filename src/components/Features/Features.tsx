import { useTranslations } from "next-intl";
import { Truck, ShieldCheck, Paintbrush, Clock } from "lucide-react";
import styles from "./Features.module.css";

const icons = [Paintbrush, ShieldCheck, Truck, Clock];

export default function Features() {
  const t = useTranslations("Features");
  const items = t.raw("items") as { title: string; description: string }[];
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.grid}>
          {items.map((f, index) => {
            const Icon = icons[index] || Paintbrush;
            return (
              <div key={index} className={styles.featureCard}>
                <div className={styles.iconWrapper}>
                  <Icon size={32} strokeWidth={1.2} />
                </div>
                <h3 className={styles.featureTitle}>{f.title}</h3>
                <p className={styles.featureDesc}>{f.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
