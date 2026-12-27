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

const SCRIPT_ID = "google-translate-script";

function currentLang(): string {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
  const code = m ? decodeURIComponent(m[1]) : "en";
  return LANGUAGES.some((l) => l.code === code) ? code : "en";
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

/**
 * 구글 번역은 텍스트 노드를 <font>로 바꿔치기한다. React가 이미 떼어진 노드를 지우거나
 * 그 앞에 끼워 넣으려 하면 예외가 나서 화면 전체가 깨지므로, 그 경우만 조용히 넘긴다.
 */
function guardReactDom() {
  const removeChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child) as T;
  };
  const insertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    return insertBefore.call(this, node, ref && ref.parentNode !== this ? null : ref) as T;
  };
}

/** 번역 중에는 내부 링크를 전체 새로고침으로 연다 (번역된 화면 위에 React가 덧그리지 않게). */
function openLinksNatively() {
  window.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (a) e.stopPropagation(); // next/link에 전달하지 않음 → 브라우저 기본 이동
    },
    true,
  );
}

function loadTranslate() {
  if (document.getElementById(SCRIPT_ID)) return;
  guardReactDom();
  openLinksNatively();

  // 실제로 아랍어 번역이 적용된 뒤에만 오른쪽→왼쪽으로 바꾼다 (번역 실패 시 영어가 뒤집혀 보이지 않게)
  const root = document.documentElement;
  new MutationObserver(() => {
    const dir = root.classList.contains("translated-rtl") ? "rtl" : "ltr";
    if (root.dir !== dir) root.dir = dir;
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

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
    if (l !== "en") loadTranslate();
  }, []);

  function change(code: string) {
    setLang(code);
    setCookie(code === "en" ? null : `/en/${code}`);
    location.reload();
  }

  if (variant === "footer") {
    return (
      <nav aria-label="Language" className="lang-footer notranslate" translate="no">
        <ul>
          <li className="lang-footer__label"><span aria-hidden="true">🌐</span> Language</li>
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
    <>
      <label className="lang-select notranslate" translate="no">
        <span aria-hidden="true">🌐</span>
        <span className="sr-only">Language</span>
        <select value={lang} onChange={(e) => change(e.target.value)}>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>
          ))}
        </select>
      </label>
      <div id="google_translate_element" hidden />
    </>
  );
}
