"use client";

import { useSyncExternalStore } from "react";
import { compile, type Dict } from "./i18n-lookup";

/**
 * 화면 언어. 원문은 영어이고, 나머지는 src/i18n/*.json 에 미리 번역해 둔 문장으로 바꾼다.
 * 외부 번역 서비스(구글 번역 등)를 쓰지 않으므로 광고 차단·앱 내 브라우저에서도 똑같이 바뀐다.
 * 문장을 고치면 `npm run i18n`으로 빠진 번역이 없는지 확인한다.
 */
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
export type Lang = (typeof LANGUAGES)[number]["code"];

const LOAD: Record<Exclude<Lang, "en">, () => Promise<{ default: Dict }>> = {
  ar: () => import("@/i18n/ar.json"),
  fr: () => import("@/i18n/fr.json"),
  es: () => import("@/i18n/es.json"),
  ru: () => import("@/i18n/ru.json"),
  pt: () => import("@/i18n/pt.json"),
  sw: () => import("@/i18n/sw.json"),
  am: () => import("@/i18n/am.json"),
  ko: () => import("@/i18n/ko.json"),
};

const KEY = "im-lang";
const known = (v: string | null | undefined): Lang | null => LANGUAGES.find((l) => l.code === v)?.code ?? null;
const cookie = (name: string) => document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))?.[1];

/** 고른 언어: 주소의 ?lang= → 저장해 둔 값 → 예전(구글 번역) 쿠키 */
function stored(): Lang {
  const url = known(new URLSearchParams(location.search).get("lang"));
  if (url) return url;
  let v: string | null = null;
  try { v = localStorage.getItem(KEY); } catch {}
  return known(v) ?? known(cookie(KEY)) ?? known(decodeURIComponent(cookie("googtrans") ?? "").split("/").pop()) ?? "en";
}

function remember(lang: Lang) {
  try { localStorage.setItem(KEY, lang); } catch {}
  document.cookie = `${KEY}=${lang}; path=/; max-age=31536000; samesite=lax`;
  for (const d of ["", `; domain=${location.hostname}`]) document.cookie = `googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${d}`;
  const url = new URL(location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
  }
}

let current: Lang = "en";
let translate: ((s: string) => string | null) | null = null;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => (listeners.add(f), () => void listeners.delete(f));
export const useLang = () => useSyncExternalStore(subscribe, () => current, () => "en" as Lang);

/** 바꾸기 전 원문. 지금 값이 우리가 쓴 번역(out)일 때만 원문(src)을 믿는다. */
type Entry = { src: string; out: string };
const texts = new WeakMap<Text, Entry>();
const attrs = new WeakMap<Element, Record<string, Entry>>();
const ATTRS = ["placeholder", "aria-label", "title", "alt", "label"];
const SKIP = "script,style,noscript,textarea,svg,[translate=no],.notranslate";

const convert = (src: string) => {
  const s = src.trim();
  const out = s && translate ? translate(s) : null;
  return out === null ? src : src.slice(0, src.indexOf(s)) + out + src.slice(src.indexOf(s) + s.length);
};

function doText(node: Text) {
  const was = texts.get(node);
  const now = node.nodeValue ?? "";
  const src = was && was.out === now ? was.src : now;
  if (node.parentElement?.closest(SKIP)) return;
  const out = convert(src);
  if (out === src) texts.delete(node);
  else texts.set(node, { src, out });
  if (out !== now) node.nodeValue = out;
}

function doAttrs(el: Element) {
  if (!ATTRS.some((a) => el.hasAttribute(a)) || el.closest(SKIP)) return;
  const kept = attrs.get(el) ?? {};
  for (const a of ATTRS) {
    const now = el.getAttribute(a);
    if (now === null) continue;
    const src = kept[a]?.out === now ? kept[a].src : now;
    const out = convert(src);
    kept[a] = { src, out };
    if (out !== now) el.setAttribute(a, out);
  }
  attrs.set(el, kept);
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return doText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = root; n; n = w.nextNode()) n.nodeType === Node.TEXT_NODE ? doText(n as Text) : doAttrs(n as Element);
}

let observer: MutationObserver | null = null;
function watch() {
  // React가 화면을 바꾸면(페이지 이동·오류 안내 등) 그려지기 전에 새 글자를 번역한다
  observer ??= new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "childList") m.addedNodes.forEach(walk);
      else if (m.type === "characterData") doText(m.target as Text);
      else doAttrs(m.target as Element);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

let wanted: Lang = "en";
async function apply(lang: Lang): Promise<boolean> {
  wanted = lang;
  let dict: Dict | null = null;
  if (lang !== "en") {
    dict = await LOAD[lang]().then((m) => m.default, () => null);
    if (wanted !== lang) return true; // 받는 사이에 다른 언어를 골랐다
    if (!dict) return false;
  }
  translate = dict && compile(dict, lang);
  observer?.disconnect();
  walk(document.body);
  if (dict) watch();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  current = lang;
  listeners.forEach((f) => f());
  return true;
}

/** 손님이 언어를 고름. 번역 파일을 못 받으면 새로고침해서 다시 시도한다. */
export async function changeLang(lang: Lang) {
  remember(lang);
  if (!(await apply(lang))) location.reload();
}

/**
 * 브라우저에 내장된 번역 기능(크롬·삼성 인터넷)은 글자 노드를 <font>로 바꿔치기한다. React가 이미
 * 떼어진 노드를 지우거나 그 앞에 끼워 넣으려 하면 예외가 나서 화면 전체가 깨지므로, 그 경우만 조용히 넘긴다.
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

let started = false;
/** 화면이 준비된 뒤 한 번만: 전에 고른 언어를 다시 적용한다 */
export function startLang() {
  if (started) return;
  started = true;
  guardReactDom();
  const lang = stored();
  if (lang !== "en") void apply(lang);
}
