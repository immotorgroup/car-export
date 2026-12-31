"use client";

import { useEffect } from "react";
import { LANGUAGES, changeLang, startLang, useLang, type Lang } from "@/lib/i18n";

export function LanguageSwitcher({ variant = "top" }: { variant?: "top" | "footer" }) {
  const lang = useLang();
  useEffect(startLang, []);

  if (variant === "footer") {
    return (
      <nav aria-label="Language" className="lang-footer notranslate" translate="no">
        <ul>
          <li className="lang-footer__label"><span aria-hidden="true">🌐</span> Language</li>
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button type="button" lang={l.code} aria-current={lang === l.code ? "true" : undefined} onClick={() => void changeLang(l.code)}>
                {l.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <label className="lang-select notranslate" translate="no">
      <span aria-hidden="true">🌐</span>
      <span className="sr-only">Language</span>
      <select value={lang} onChange={(e) => void changeLang(e.target.value as Lang)}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>
        ))}
      </select>
    </label>
  );
}
