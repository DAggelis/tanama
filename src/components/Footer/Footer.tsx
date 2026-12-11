"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FaFacebookF, FaInstagram, FaRegEnvelope, FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";
import Modal from "@/components/Modal/Modal";
import styles from "./Footer.module.css";

type ModalKey = "terms" | "privacy" | "returns";

export default function Footer() {
  const t = useTranslations("Footer");
  const currentYear = new Date().getFullYear();
  const [activeModal, setActiveModal] = useState<ModalKey | null>(null);

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        {/* Στήλη 1: Logo & περιγραφή */}
        <div className={styles.column}>
          <div className={styles.logoWrapper}>
            <img src="/logo.png" alt="T'ÁNAMA" style={{ width: "180px", height: "auto" }} className={styles.footerLogo} loading="lazy" />
          </div>
          <p className={styles.description}>{t("description")}</p>
        </div>

        {/* Στήλη 2: Πληροφορίες */}
        <div className={styles.column}>
          <h4>{t("info")}</h4>
          <ul className={styles.links}>
            {(["terms", "privacy", "returns"] as const).map((key) => (
              <li key={key}>
                <button onClick={() => setActiveModal(key)} className={styles.modalBtn}>
                  {t(key)}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Στήλη 3: Επικοινωνία */}
        <div className={styles.column}>
          <h4>{t("contact")}</h4>
          <ul className={styles.contactInfo}>
            <li>
              <a href="mailto:tonamagr@gmail.com" className={styles.emailLink}>
                <FaRegEnvelope size={18} className={styles.icon} />
                <span>tonamagr@gmail.com</span>
              </a>
            </li>
            <li>
              <div className={styles.emailLink}>
                <FaMapMarkerAlt size={18} className={styles.icon} />
                <span>{t("location")}</span>
              </div>
            </li>
            <li>
              <a href="tel:+306906684397" className={styles.emailLink}>
                <FaPhoneAlt size={18} className={styles.icon} />
                <span>690 668 4397</span>
              </a>
            </li>
          </ul>

          <div className={styles.socials}>
            <a href="https://www.facebook.com/tanamagr" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <FaFacebookF size={22} />
            </a>
            <a href="https://www.instagram.com/tanama.gr/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <FaInstagram size={24} />
            </a>
          </div>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={styles.bottomContent}>
          <p>© {currentYear} tanama.gr</p>
        </div>
      </div>

      <Modal isOpen={activeModal !== null} onClose={() => setActiveModal(null)} title={activeModal ? t(activeModal) : ""}>
        {activeModal === "terms" && (
          <div className={styles.modalContent}>
            <p>{t("termsIntro")}</p>
            <h3>{t("termsH1")}</h3>
            <p>{t("termsP1")}</p>
          </div>
        )}
        {activeModal === "privacy" && (
          <div className={styles.modalContent}>
            <p>{t("privacyIntro")}</p>
            <h3>{t("privacyH1")}</h3>
            <p>{t("privacyP1")}</p>
          </div>
        )}
        {activeModal === "returns" && (
          <div className={styles.modalContent}>
            <p>{t("returnsIntro")}</p>
            <h3>{t("returnsH1")}</h3>
            <p>{t("returnsP1")}</p>
            <p>{t("returnsP2")}</p>
          </div>
        )}
      </Modal>
    </footer>
  );
}
