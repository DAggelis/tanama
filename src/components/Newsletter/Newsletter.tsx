"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import styles from "./Newsletter.module.css";

export default function Newsletter() {
  const t = useTranslations("Newsletter");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setStatus("success");
        setEmail("");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <section className={styles.section}>
      <div className={styles.overlay}>
        <div className={styles.content}>
          <h2 className={styles.title}>{t("title")}</h2>
          <p className={styles.subtitle}>{t("subtitle")}</p>

          <form className={styles.form} onSubmit={handleSubmit}>
            <input
              type="email"
              placeholder={t("placeholder")}
              aria-label={t("placeholder")}
              className={styles.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={status === "loading" || status === "success"}
            />
            <button type="submit" className={styles.button} disabled={status === "loading" || status === "success"}>
              {status === "loading" ? t("wait") : t("submit")}
            </button>
          </form>

          {status === "success" && <p className={styles.successMsg}>{t("success")}</p>}
          {status === "error" && <p className={styles.errorMsg}>{t("error")}</p>}
        </div>
      </div>
    </section>
  );
}
