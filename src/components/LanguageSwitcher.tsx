"use client";

import { useEffect, useState } from "react";

/** 바이어 주요 언어. 사이트 원문은 영어이고, 나머지는 구글 번역으로 자동 번역한다. */
export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "ru", label: "Русский" },
  { code: "pt", label: "Português" },
  { code: "sw", label: "Kiswahili" },
  { code: "am", label: "አማርኛ" },
  { code: "ko", label: "한국어" },
] as const;

const RTL = new Set(["ar"]);
const SCRIPT_ID = "google-translate-script";

function currentLang(): string {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "en";
}

function setCookie(value: string | null) {
  const host = location.hostname;
  const domains = [undefined, host, "." + host.split(".").slice(-2).join(".")];
  for (const d of domains) {
    const dom = d ? `; domain=${d}` : "";
    document.cookie = value
      ? `googtrans=${value}; path=/${dom}`
      : `googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${dom}`;
  }
}

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: { translate?: { TranslateElement: new (opts: object, id: string) => unknown } };
  }
}

function loadTranslate() {
  if (document.getElementById(SCRIPT_ID)) return;
  window.googleTranslateElementInit = () => {
    if (!window.google?.translate) return;
    new window.google.translate.TranslateElement(
      { pageLanguage: "en", includedLanguages: LANGUAGES.map((l) => l.code).join(","), autoDisplay: false },
      "google_translate_element",
    );
  };
  const s = document.createElement("script");
  s.id = SCRIPT_ID;
  s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  s.async = true;
  document.body.appendChild(s);
}

export function LanguageSwitcher({ variant = "top" }: { variant?: "top" | "footer" }) {
  const [lang, setLang] = useState("en");

  useEffect(() => {
    const l = currentLang();
    setLang(l);
    document.documentElement.dir = RTL.has(l) ? "rtl" : "ltr";
    if (l !== "en") loadTranslate();
  }, []);

  function change(code: string) {
    setLang(code);
    setCookie(code === "en" ? null : `/en/${code}`);
    location.reload();
  }

  if (variant === "footer") {
    return (
      <nav aria-label="Language" className="lang-footer">
        <ul>
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button type="button" lang={l.code} aria-current={lang === l.code ? "true" : undefined} onClick={() => change(l.code)}>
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
      <select value={lang} onChange={(e) => change(e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>
        ))}
      </select>
      <span id="google_translate_element" hidden />
    </label>
  );
}
