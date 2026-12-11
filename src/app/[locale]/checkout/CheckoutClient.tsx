"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, useStripe, useElements, CardNumberElement, CardExpiryElement, CardCvcElement } from "@stripe/react-stripe-js";
import { ChevronLeft, Lock, CreditCard, Loader2, ShoppingBag } from "lucide-react";
import CountrySelect from "@/components/CountrySelect/CountrySelect";
import styles from "./Checkout.module.css";
import { useCart } from "@/context/CartContext";
import { countriesList } from "@/utils/countries";
import type { PublicCustomer } from "@/lib/auth";
import { eur, sized } from "@/lib/format";
import type { Quote } from "@/lib/types";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

const stripeElementOptions = {
  style: {
    base: {
      fontSize: "16px",
      color: "#424770",
      fontFamily: "Inter, sans-serif",
      "::placeholder": { color: "#aab7c4" },
    },
    invalid: { color: "#9e2146" },
  },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type FormState = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  notes: string;
  cardHolder: string;
};

function CheckoutFormContent() {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const { cart, isLoaded, removeFromCart, syncPrices } = useCart();
  const locale = useLocale();
  const t = useTranslations("Checkout");
  const te = useTranslations("Errors");
  const tCommon = useTranslations("Common");
  const errText = (code: string | undefined) => (code && te.has(code) ? te(code) : te("generic"));
  const [account, setAccount] = useState<PublicCustomer | null>(null);

  const [country, setCountry] = useState("GR");
  const [form, setForm] = useState<FormState>({
    email: "",
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    city: "",
    zip: "",
    notes: "",
    cardHolder: "",
  });
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardComplete, setCardComplete] = useState({ number: false, expiry: false, cvc: false });

  // Μόνο τα στοιχεία που χρειάζεται ο server (χωρίς τιμές)
  const lines = useMemo(
    () => cart.map((i) => ({ productId: i.productId, variantKey: i.variantKey, quantity: i.quantity })),
    [cart],
  );
  const linesKey = JSON.stringify(lines);

  // Τιμές, μεταφορικά και σύνολο από τον server: ό,τι βλέπει ο πελάτης χρεώνεται
  useEffect(() => {
    if (!isLoaded) return;
    if (lines.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    setQuoteLoading(true);
    fetch("/api/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: lines, country, locale }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(errText(data.error));
        setQuote(data as Quote);
        setError(null);
        syncPrices((data as Quote).lines.map((l) => ({ productId: l.productId, variantKey: l.variantKey, unitPrice: l.unitPrice })));
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setQuoteLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey, country, isLoaded, locale]);

  // Συνδεδεμένος πελάτης: συμπληρώνονται αυτόματα τα στοιχεία αποστολής
  useEffect(() => {
    let cancelled = false;
    fetch("/api/account/me")
      .then((r) => r.json())
      .then(({ customer }: { customer: PublicCustomer | null }) => {
        if (cancelled || !customer) return;
        setAccount(customer);
        setForm((f) => ({
          ...f,
          email: f.email || customer.email,
          firstName: f.firstName || customer.firstName,
          lastName: f.lastName || customer.lastName,
          phone: f.phone || customer.phone,
          address: f.address || customer.address.street,
          city: f.city || customer.address.city,
          zip: f.zip || customer.address.zipCode,
        }));
        if (customer.address.countryCode && countriesList.some((c) => c.code === customer.address.countryCode)) {
          setCountry(customer.address.countryCode);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const required: (keyof FormState)[] = ["firstName", "lastName", "email", "phone", "address", "city", "zip"];
  const isFormValid = required.every((k) => form[k].trim() !== "") && EMAIL_RE.test(form.email.trim());
  const isCardValid = cardComplete.number && cardComplete.expiry && cardComplete.cvc;
  const quoteOk = !!quote && !quoteLoading && quote.unavailable.length === 0 && quote.shipping != null && quote.lines.length > 0;
  const canPay = isFormValid && isCardValid && quoteOk && !paying && !!stripe;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || !canPay) return;
    setPaying(true);
    setError(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines,
          country,
          locale,
          customer: {
            firstName: form.firstName,
            lastName: form.lastName,
            email: form.email,
            phone: form.phone,
            address: form.address,
            city: form.city,
            zip: form.zip,
            notes: form.notes,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.quote) setQuote(data.quote);
        throw new Error(errText(data.error));
      }

      const card = elements.getElement(CardNumberElement);
      if (!card) throw new Error(t("cardMissing"));

      const result = await stripe.confirmCardPayment(data.clientSecret, {
        payment_method: {
          card,
          billing_details: {
            name: form.cardHolder.trim() || `${form.firstName} ${form.lastName}`,
            email: form.email.trim(),
            phone: form.phone.trim(),
            address: { line1: form.address, city: form.city, postal_code: form.zip, country },
          },
        },
      });

      if (result.error) throw new Error(result.error.message || t("declined"));
      if (result.paymentIntent?.status === "succeeded") {
        router.push(`/success?pi=${encodeURIComponent(result.paymentIntent.id)}`);
        return; // το κουμπί μένει κλειδωμένο μέχρι να φορτώσει η σελίδα επιτυχίας
      }
      throw new Error(t("notCompleted"));
    } catch (err) {
      setError((err as Error).message || te("generic"));
      setPaying(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className={styles.emptyState}>
        <Loader2 className={styles.spinner} />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className={styles.pageWrapper}>
        <div className={styles.emptyState}>
          <ShoppingBag size={56} strokeWidth={1} color="#8c7851" />
          <h2>{t("emptyTitle")}</h2>
          <p>{t("emptyText")}</p>
          <Link href="/">{tCommon("continueShopping")}</Link>
        </div>
      </div>
    );
  }

  const shippingLabel =
    quoteLoading || !quote ? "…" : quote.shipping == null ? t("unavailableShipping") : quote.shipping === 0 ? tCommon("free") : eur(quote.shipping);
  const remainingForFree =
    quote && quote.freeShippingOver && quote.shipping && quote.subtotal < quote.freeShippingOver ? quote.freeShippingOver - quote.subtotal : null;

  return (
    <div className={styles.pageWrapper}>
      <header className={styles.checkoutHeader}>
        <Link href="/" className={styles.backToShop}>
          <ChevronLeft size={20} /> {t("back")}
        </Link>
        <div className={styles.secureBadge}>
          <Lock size={16} /> {t("secure")}
        </div>
      </header>

      <main className={styles.mainContent}>
        <form className={styles.layout} onSubmit={handleSubmit} noValidate>
          <section>
            <div className={styles.sectionBlock}>
              <h3 className={styles.sectionTitle}>{t("shippingDetails")}</h3>
              <p style={{ fontSize: 13, color: "#8c7851", marginBottom: 14 }}>
                {account ? (
                  t("loggedInAs", { email: account.email })
                ) : (
                  <>
                    {t("haveAccount")}{" "}
                    <Link href="/account?next=checkout" style={{ color: "#294038", fontWeight: 700 }}>
                      {t("signIn")}
                    </Link>
                  </>
                )}
              </p>
              <CountrySelect value={country} onChange={setCountry} ariaLabel={t("country")} />
              <div className={styles.inputRow}>
                <input type="text" name="firstName" autoComplete="given-name" placeholder={t("firstName")} className={styles.inputField} value={form.firstName} onChange={handleInputChange} />
                <input type="text" name="lastName" autoComplete="family-name" placeholder={t("lastName")} className={styles.inputField} value={form.lastName} onChange={handleInputChange} />
              </div>
              <div className={styles.inputRow}>
                <input type="email" name="email" autoComplete="email" placeholder={t("email")} className={styles.inputField} value={form.email} onChange={handleInputChange} />
                <input type="tel" name="phone" autoComplete="tel" placeholder={t("phone")} className={styles.inputField} value={form.phone} onChange={handleInputChange} />
              </div>
              <input type="text" name="address" autoComplete="street-address" placeholder={t("address")} className={styles.inputField} value={form.address} onChange={handleInputChange} />
              <div className={styles.inputRow}>
                <input type="text" name="city" autoComplete="address-level2" placeholder={t("city")} className={styles.inputField} value={form.city} onChange={handleInputChange} />
                <input type="text" name="zip" autoComplete="postal-code" placeholder={t("zip")} className={styles.inputField} value={form.zip} onChange={handleInputChange} />
              </div>
              <textarea name="notes" placeholder={t("notes")} className={styles.textareaField} value={form.notes} onChange={handleInputChange} maxLength={1000} />
              {form.email.trim() !== "" && !EMAIL_RE.test(form.email.trim()) && (
                <p style={{ color: "#9e2146", fontSize: 13 }}>{t("checkEmail")}</p>
              )}
            </div>
          </section>

          <aside>
            <div className={styles.summaryCard}>
              <h3 className={styles.summaryTitle}>{t("summary")}</h3>

              {quote && quote.unavailable.length > 0 && (
                <div className={styles.warningBox}>
                  {quote.unavailable.map((u) => {
                    const item = cart.find((i) => i.productId === u.productId && (i.variantKey || "") === (u.variantKey || ""));
                    return (
                      <div key={`${u.productId}-${u.variantKey || ""}`}>
                        <b>{item?.title || t("product")}</b>: {te(`reasons.${u.reason}`)}
                        <button type="button" onClick={() => removeFromCart(u.productId, u.variantKey)}>
                          {tCommon("remove")}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className={styles.itemList}>
                {cart.map((item) => {
                  const line = quote?.lines.find((l) => l.productId === item.productId && (l.variantKey || "") === (item.variantKey || ""));
                  return (
                    <div key={`${item.productId}-${item.variantKey || ""}`} className={styles.summaryItem}>
                      <div className={styles.itemThumbWrapper}>
                        <img src={sized(item.imageUrl, 120)} alt={item.title} className={styles.itemThumb} />
                        <span className={styles.itemQtyBadge}>{item.quantity}</span>
                      </div>
                      <span className={styles.itemName}>{item.title}</span>
                      <span className={styles.itemPrice}>{eur(line ? line.lineTotal : item.price * item.quantity)}</span>
                    </div>
                  );
                })}
              </div>

              <div className={styles.calcTable}>
                <div className={styles.calcRow}>
                  <span>{t("subtotal")}</span>
                  <span>{quote ? eur(quote.subtotal) : "…"}</span>
                </div>
                <div className={styles.calcRow}>
                  <span>{t("shipping")}{quote && quote.totalWeight > 0 ? ` (${quote.totalWeight}g)` : ""}</span>
                  <span style={{ color: quote?.shipping === 0 ? "#27ae60" : "inherit", fontWeight: "bold" }}>{shippingLabel}</span>
                </div>
                {remainingForFree != null && remainingForFree > 0 && (
                  <div className={styles.freeHint}>{t("freeHint", { amount: eur(remainingForFree) })}</div>
                )}
                <div className={styles.totalFinal}>
                  <span>{t("total")}</span>
                  <span>{quote ? eur(quote.total) : "…"}</span>
                </div>
              </div>

              {quote && quote.shipping == null && <div className={styles.errorBox}>{t("noShipping")}</div>}

              <div className={styles.paymentAccordion}>
                <div className={styles.accordionHeader}>
                  <CreditCard size={18} className={styles.accordionIcon} />
                  <span>{t("card")}</span>
                </div>
                <div className={styles.accordionContent}>
                  <input type="text" name="cardHolder" autoComplete="cc-name" placeholder={t("cardHolder")} className={styles.inputField} value={form.cardHolder} onChange={handleInputChange} />
                  <div className={styles.stripeInputWrapper}>
                    <CardNumberElement options={stripeElementOptions} onChange={(e) => setCardComplete((c) => ({ ...c, number: e.complete }))} />
                  </div>
                  <div className={styles.inputRowStripe}>
                    <div className={styles.stripeInputWrapperHalf}>
                      <CardExpiryElement options={stripeElementOptions} onChange={(e) => setCardComplete((c) => ({ ...c, expiry: e.complete }))} />
                    </div>
                    <div className={styles.stripeInputWrapperHalf}>
                      <CardCvcElement options={stripeElementOptions} onChange={(e) => setCardComplete((c) => ({ ...c, cvc: e.complete }))} />
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div className={styles.errorBox} role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className={`${styles.submitOrderBtn} ${!canPay ? styles.disabledBtn : ""}`} disabled={!canPay}>
                {paying ? (
                  <Loader2 className={styles.spinner} />
                ) : !isFormValid ? (
                  t("fillDetails")
                ) : !isCardValid ? (
                  t("fillCard")
                ) : (
                  t("pay", { amount: quote ? eur(quote.total) : "" })
                )}
              </button>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}

export default function CheckoutClient() {
  const locale = useLocale();
  const t = useTranslations("Checkout");
  if (!stripePromise) {
    return <div className={styles.errorBox}>{t("stripeMissing")}</div>;
  }
  return (
    <Elements stripe={stripePromise} options={{ locale: locale === "en" ? "en" : "el" }}>
      <CheckoutFormContent />
    </Elements>
  );
}
