"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronUp } from "lucide-react";
import styles from "./FAQ.module.css";

export default function FAQ() {
  const t = useTranslations("FAQ");
  const faqs = t.raw("items") as { q: string; a: string }[];
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <h2 className={styles.title}>{t("title")}</h2>
        <div className={styles.underline}></div>

        <div className={styles.faqList}>
          {faqs.map((faq, index) => (
            <div key={index} className={styles.faqItem}>
              <button className={styles.questionRow} onClick={() => setActiveIndex(activeIndex === index ? null : index)} aria-expanded={activeIndex === index}>
                <span className={styles.questionText}>{faq.q}</span>
                {activeIndex === index ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>
              <div className={`${styles.answerWrapper} ${activeIndex === index ? styles.open : ""}`}>
                <div className={styles.answerContent}>
                  <p>{faq.a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
