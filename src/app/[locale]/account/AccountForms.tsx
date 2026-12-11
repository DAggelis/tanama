"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import styles from "./Account.module.css";
import CountrySelect from "@/components/CountrySelect/CountrySelect";
import type { PublicCustomer } from "@/lib/auth";

type Msg = { ok: boolean; text: string } | null;

// Κοινό: POST σε API και μετάφραση του κωδικού σφάλματος
function useApi() {
  const te = useTranslations("Errors");
  return async (url: string, body: unknown) => {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error && te.has(data.error) ? te(data.error) : te("generic"));
    return data;
  };
}

function Message({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <div className={`${styles.message} ${msg.ok ? styles.ok : styles.err}`} role={msg.ok ? "status" : "alert"}>
      {msg.text}
    </div>
  );
}

// ---------------- Σύνδεση / Εγγραφή / Ξεχάσατε τον κωδικό ----------------

export function AuthPanel({ next }: { next?: "checkout" }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const api = useApi();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [form, setForm] = useState({ email: "", password: "", firstName: "", lastName: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const switchTo = (m: typeof mode) => {
    setMode(m);
    setMsg(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "forgot") {
        await api("/api/auth/forgot", { email: form.email, locale });
        setMsg({ ok: true, text: t("forgotSent") });
        return;
      }
      await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", { ...form, locale });
      if (next === "checkout") router.push("/checkout");
      else router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "login" ? t("loginTitle") : mode === "register" ? t("registerTitle") : t("forgotTitle");

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>{title}</h2>
      <p className={styles.note}>{mode === "forgot" ? t("forgotIntro") : t("intro")}</p>

      <form className={styles.form} onSubmit={submit}>
        {mode === "register" && (
          <div className={styles.row}>
            <input className={styles.input} name="firstName" autoComplete="given-name" placeholder={t("firstName")} value={form.firstName} onChange={set} required />
            <input className={styles.input} name="lastName" autoComplete="family-name" placeholder={t("lastName")} value={form.lastName} onChange={set} required />
          </div>
        )}
        <input className={styles.input} type="email" name="email" autoComplete="email" placeholder={t("email")} value={form.email} onChange={set} required />
        {mode !== "forgot" && (
          <input
            className={styles.input}
            type="password"
            name="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            placeholder={mode === "login" ? t("password") : t("passwordNew")}
            value={form.password}
            onChange={set}
            required
          />
        )}
        <Message msg={msg} />
        <button className={styles.button} disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : mode === "login" ? t("login") : mode === "register" ? t("register") : t("forgotSubmit")}
        </button>
      </form>

      {mode === "login" && (
        <>
          <p className={styles.switchLine}>
            <button type="button" className={styles.linkButton} onClick={() => switchTo("forgot")}>
              {t("forgotLink")}
            </button>
          </p>
          <p className={styles.switchLine}>
            {t("noAccount")}{" "}
            <button type="button" className={styles.linkButton} onClick={() => switchTo("register")}>
              {t("createOne")}
            </button>
          </p>
        </>
      )}
      {mode === "register" && (
        <>
          <p className={styles.switchLine}>
            {t("haveAccount")}{" "}
            <button type="button" className={styles.linkButton} onClick={() => switchTo("login")}>
              {t("signIn")}
            </button>
          </p>
          <p className={styles.switchLine} style={{ fontSize: 12, color: "#999" }}>
            {t("privacyNote")}
          </p>
        </>
      )}
      {mode === "forgot" && (
        <p className={styles.switchLine}>
          <button type="button" className={styles.linkButton} onClick={() => switchTo("login")}>
            {t("backToLogin")}
          </button>
        </p>
      )}
    </section>
  );
}

// ---------------- Στοιχεία αποστολής ----------------

export function DetailsForm({ initial }: { initial: PublicCustomer }) {
  const t = useTranslations("Account");
  const locale = useLocale();
  const router = useRouter();
  const api = useApi();
  const [form, setForm] = useState({
    firstName: initial.firstName,
    lastName: initial.lastName,
    phone: initial.phone,
    street: initial.address.street,
    city: initial.address.city,
    zipCode: initial.address.zipCode,
    countryCode: initial.address.countryCode || "GR",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/account/details", { ...form, locale });
      setMsg({ ok: true, text: t("detailsSaved") });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>{t("details")}</h2>
      <p className={styles.note}>
        {initial.email} · {t("detailsNote")}
      </p>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.row}>
          <input className={styles.input} name="firstName" autoComplete="given-name" placeholder={t("firstName")} aria-label={t("firstName")} value={form.firstName} onChange={set} required />
          <input className={styles.input} name="lastName" autoComplete="family-name" placeholder={t("lastName")} aria-label={t("lastName")} value={form.lastName} onChange={set} required />
        </div>
        <input className={styles.input} name="phone" type="tel" autoComplete="tel" placeholder={t("phone")} aria-label={t("phone")} value={form.phone} onChange={set} />
        <input className={styles.input} name="street" autoComplete="street-address" placeholder={t("address")} aria-label={t("address")} value={form.street} onChange={set} />
        <div className={styles.row}>
          <input className={styles.input} name="city" autoComplete="address-level2" placeholder={t("city")} aria-label={t("city")} value={form.city} onChange={set} />
          <input className={styles.input} name="zipCode" autoComplete="postal-code" placeholder={t("zip")} aria-label={t("zip")} value={form.zipCode} onChange={set} />
        </div>
        <CountrySelect value={form.countryCode} onChange={(code) => setForm((f) => ({ ...f, countryCode: code }))} ariaLabel={t("country")} />
        <Message msg={msg} />
        <button className={styles.button} disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : t("saveDetails")}
        </button>
      </form>
    </section>
  );
}

// ---------------- Αλλαγή κωδικού ----------------

export function PasswordForm() {
  const t = useTranslations("Account");
  const api = useApi();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.next !== form.confirm) {
      setMsg({ ok: false, text: t("passwordsDontMatch") });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/account/password", { current: form.current, next: form.next });
      setForm({ current: "", next: "", confirm: "" });
      setMsg({ ok: true, text: t("passwordChanged") });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>{t("changePassword")}</h2>
      <form className={styles.form} onSubmit={submit}>
        <input className={styles.input} type="password" name="current" autoComplete="current-password" placeholder={t("currentPassword")} value={form.current} onChange={set} required />
        <input className={styles.input} type="password" name="next" autoComplete="new-password" minLength={8} placeholder={t("newPassword")} value={form.next} onChange={set} required />
        <input className={styles.input} type="password" name="confirm" autoComplete="new-password" minLength={8} placeholder={t("confirmPassword")} value={form.confirm} onChange={set} required />
        <Message msg={msg} />
        <button className={styles.button} disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : t("savePassword")}
        </button>
        <p className={styles.note} style={{ margin: 0 }}>
          {t("otherDevicesNote")}
        </p>
      </form>
    </section>
  );
}

export function LogoutButton() {
  const t = useTranslations("Account");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={styles.secondaryButton}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        router.refresh();
        setBusy(false);
      }}
    >
      <LogOut size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
      {t("logout")}
    </button>
  );
}
