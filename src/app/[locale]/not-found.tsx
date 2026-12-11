import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <div style={{ textAlign: "center", padding: "100px 20px" }}>
      <h1 style={{ fontSize: "2.2rem", marginBottom: 12 }}>{t("title")}</h1>
      <p style={{ color: "#666", marginBottom: 28 }}>{t("text")}</p>
      <Link href="/" style={{ background: "#294038", color: "#fff", padding: "12px 28px", borderRadius: 8, textDecoration: "none", fontWeight: 700 }}>
        {t("back")}
      </Link>
    </div>
  );
}
