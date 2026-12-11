"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Globe } from "lucide-react";
import styles from "./CountrySelect.module.css";
import { countriesList } from "@/utils/countries";
import { normalizeText } from "@/lib/format";

// Επιλογή χώρας: γράφεις (με ή χωρίς τόνους, ελληνικά ή αγγλικά, ή τον κωδικό, π.χ. "DE")
// ή ανοίγεις όλη τη λίστα από το βελάκι, όπως σε κανονικό dropdown.
export default function CountrySelect({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (code: string) => void;
  ariaLabel: string;
}) {
  const locale = useLocale();
  const t = useTranslations("Checkout");
  const listId = useId();
  const nameOf = (c: (typeof countriesList)[number]) => (locale === "en" ? c.nameEn : c.name);
  const current = countriesList.find((c) => c.code === value);

  const [text, setText] = useState(current ? nameOf(current) : "");
  const [open, setOpen] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [active, setActive] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Όταν αλλάζει η χώρα απ' έξω (π.χ. από τον λογαριασμό) ή η γλώσσα
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!open) setText(current ? nameOf(current) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, locale]);

  const options = useMemo(() => {
    const sorted = [...countriesList].sort((a, b) => {
      if (a.code === "GR") return -1; // Ελλάδα πρώτη
      if (b.code === "GR") return 1;
      return nameOf(a).localeCompare(nameOf(b), locale === "en" ? "en" : "el");
    });
    if (!filtering || !text.trim()) return sorted;
    const q = normalizeText(text.trim());
    return sorted
      .map((c) => {
        const names = [normalizeText(c.name), normalizeText(c.nameEn)];
        const score = c.code.toLowerCase() === q ? 0 : names.some((n) => n.startsWith(q)) ? 1 : names.some((n) => n.includes(q)) ? 2 : 9;
        return { c, score };
      })
      .filter((x) => x.score < 9)
      .sort((a, b) => a.score - b.score)
      .map((x) => x.c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, filtering, locale]);

  const choose = (code: string) => {
    const c = countriesList.find((x) => x.code === code);
    onChange(code);
    setText(c ? nameOf(c) : "");
    setOpen(false);
    setFiltering(false);
  };

  // Κλείσιμο με κλικ έξω: επιστρέφει στη χώρα που ήταν επιλεγμένη
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setFiltering(false);
        setText(current ? nameOf(current) : "");
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, locale]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (open && options[active]) {
        e.preventDefault();
        choose(options[active].code);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setFiltering(false);
      setText(current ? nameOf(current) : "");
    }
  };

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <div className={styles.field}>
        <Globe size={18} className={styles.icon} />
        <input
          ref={inputRef}
          className={styles.input}
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={t("countrySearch")}
          value={text}
          onFocus={(e) => {
            e.target.select();
            setOpen(true);
            setActive(0);
          }}
          onChange={(e) => {
            setText(e.target.value);
            setFiltering(true);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className={styles.toggle}
          aria-label={t("showAll")}
          tabIndex={-1}
          onClick={() => {
            setFiltering(false);
            setOpen((o) => !o);
            inputRef.current?.focus();
          }}
        >
          <ChevronDown size={18} />
        </button>
      </div>

      {open && (
        <ul className={styles.list} id={listId} role="listbox">
          {options.length === 0 ? (
            <li className={styles.empty}>{t("noCountry")}</li>
          ) : (
            options.map((c, i) => (
              <li
                key={c.code}
                role="option"
                aria-selected={c.code === value}
                className={`${styles.option} ${i === active ? styles.active : ""} ${c.code === value ? styles.selected : ""}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(c.code);
                }}
                onMouseEnter={() => setActive(i)}
              >
                <span>{nameOf(c)}</span>
                <span className={styles.code}>{c.code}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
