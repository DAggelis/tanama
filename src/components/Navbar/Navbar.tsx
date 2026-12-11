"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import styles from "./Navbar.module.css";
import logoImg from "../../../public/logo.png";
import type { CategoryNode } from "@/lib/types";

export default function Navbar({ categories }: { categories: CategoryNode[] }) {
  const t = useTranslations("Common");
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState<string | null>(null);

  const toggleCat = (id: string) => setOpenCat(openCat === id ? null : id);
  const toggleSub = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenSub(openSub === id ? null : id);
  };

  return (
    <aside className={styles.wrapper}>
      <div className={styles.logoContainer}>
        <Link href="/">
          <Image src={logoImg} alt="T'ÁNAMA" width={160} height={160} priority />
        </Link>
        <div className={styles.tagline}>{t("tagline")}</div>
      </div>

      <nav className={styles.menu}>
        {categories.map((cat) => (
          <div key={cat._id} className={styles.menuItem}>
            <div className={styles.menuHeader}>
              <Link href={`/category/${cat.slug}`} className={styles.linkText}>
                {cat.title.toLocaleUpperCase("el")}
              </Link>
              {cat.subcategories && cat.subcategories.length > 0 && (
                <button
                  className={styles.toggleBtn}
                  onClick={() => toggleCat(cat._id)}
                  aria-label={t("subcategories", { name: cat.title })}
                  aria-expanded={openCat === cat._id}
                >
                  {openCat === cat._id ? "−" : "+"}
                </button>
              )}
            </div>

            {openCat === cat._id && cat.subcategories && (
              <div className={styles.submenu}>
                {cat.subcategories.map((sub) => (
                  <div key={sub._id} className={styles.subItem}>
                    <div className={styles.subHeader}>
                      <Link href={`/category/${sub.slug}`} className={styles.subLink}>
                        {sub.title.toLocaleUpperCase("el")}
                      </Link>
                      {sub.subcategories && sub.subcategories.length > 0 && (
                        <button
                          onClick={(e) => toggleSub(e, sub._id)}
                          className={styles.arrowBtn}
                          aria-label={t("subcategories", { name: sub.title })}
                          aria-expanded={openSub === sub._id}
                        >
                          {openSub === sub._id ? "▾" : "▸"}
                        </button>
                      )}
                    </div>

                    {openSub === sub._id && sub.subcategories && (
                      <div className={styles.deepMenu}>
                        {sub.subcategories.map((deep) => (
                          <Link key={deep._id} href={`/category/${deep.slug}`} className={styles.deepLink}>
                            {deep.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}
