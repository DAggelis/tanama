"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import styles from "../account/Account.module.css";

export default function ResetForm({ token }: { token: string }) {
  const t = useTranslations("Reset");
  const te = useTranslations("Errors");
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(token ? null : te("invalidLink"));
  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError(t("dontMatch"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: form.password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error && te.has(data.error) ? te(data.error) : te("generic"));
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <section className={styles.card}>
        <div className={`${styles.message} ${styles.ok}`} role="status">
          {t("done")}
        </div>
        <Link href="/account" className={styles.button} style={{ marginTop: 16, textDecoration: "none" }}>
          {t("goToAccount")}
        </Link>
      </section>
    );
  }

  return (
    <section className={styles.card}>
      <p className={styles.note}>{t("intro")}</p>
      <form className={styles.form} onSubmit={submit}>
        <input className={styles.input} type="password" name="password" autoComplete="new-password" minLength={8} placeholder={t("newPassword")} value={form.password} onChange={set} required disabled={!token} />
        <input className={styles.input} type="password" name="confirm" autoComplete="new-password" minLength={8} placeholder={t("confirmPassword")} value={form.confirm} onChange={set} required disabled={!token} />
        {error && (
          <div className={`${styles.message} ${styles.err}`} role="alert">
            {error}
          </div>
        )}
        <button className={styles.button} disabled={busy || !token}>
          {busy ? <Loader2 size={16} className="spin" /> : t("save")}
        </button>
      </form>
    </section>
  );
}
