"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { COUNTRIES } from "@/lib/countries";

// 한글은 "간"까지만 쳐도 "가나"가 나오도록 받침을 첫소리로 바꿔 비교한다
const FINALS = "ᆨᆫᆮᆯᆷᆸᆺᆼᆽᆾᆿᇀᇁᇂ", INITIALS = "ᄀᄂᄃᄅᄆᄇᄉᄋᄌᄎᄏᄐᄑᄒ";
const norm = (s: string) =>
  s.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[ᆨ-ᇂ]/g, (c) => INITIALS[FINALS.indexOf(c)] ?? c).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const DATA = COUNTRIES.map(([code, en, dial]) => {
  const [, base, alias] = /^(.*?)(?: \((.*)\))?$/.exec(en)!;
  return { code, en, dial, key: norm(en), exact: [en, base, ...(alias?.split(",") ?? [])].map(norm) };
});

const watchLang = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return () => o.disconnect();
};

interface Props {
  label: string;
  required?: boolean;
  /** 나라 이름(영어·줄임말). 목록에 없으면 적힌 그대로 둔다 */
  defaultValue?: string;
  error?: string;
  /** 나라가 정해질 때마다 국가번호를 알려 준다 (전화번호 칸 자동 입력용) */
  onDial?: (dial: string) => void;
}

/** 나라 고르기: 누르면 전체가 가나다(알파벳) 순으로 나오고, 글자를 치면 좁혀진다. 서버에는 영어 이름을 보낸다. */
export function CountryField({ label, required, defaultValue = "", error, onDial }: Props) {
  const id = useId();
  const lang = useSyncExternalStore(watchLang, () => document.documentElement.lang || "en", () => "en");
  const items = useMemo(() => {
    let names: Intl.DisplayNames | undefined;
    try { if (lang !== "en") names = new Intl.DisplayNames([lang], { type: "region" }); } catch {}
    return DATA.map((d) => {
      const name = names?.of(d.code);
      const local = name && name !== d.code ? name : d.en;
      return { ...d, local, localKey: norm(local) };
    }).sort((a, b) => a.local.localeCompare(b.local, lang));
  }, [lang]);
  const find = (s: string) => { const k = norm(s); return k ? items.find((i) => i.exact.includes(k) || i.localKey === k) : undefined; };

  const [text, setText] = useState(defaultValue);
  const [code, setCode] = useState(() => find(defaultValue)?.code);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const touched = useRef(false);
  const names = useRef(find);
  names.current = find;
  // 화면이 다 켜지기 전에 적어 둔 나라를 잃지 않는다 (느린 통신)
  useEffect(() => {
    const early = input.current?.value;
    if (early) { touched.current = true; setText(early); setCode(names.current(early)?.code); }
  }, []);
  // 계산기에서 항구를 바꾸면 따라간다. 손님이 직접 고른 나라는 바꾸지 않는다
  useEffect(() => {
    if (touched.current || !defaultValue) return;
    setText(defaultValue);
    setCode(names.current(defaultValue)?.code);
  }, [defaultValue]);
  const list = useRef<HTMLUListElement>(null);
  const picked = items.find((i) => i.code === code);
  const dial = picked?.dial;
  useEffect(() => { if (dial) onDial?.(dial); }, [dial, onDial]);

  const q = typed ? norm(text) : "";
  let shown = items;
  if (q) {
    const starts = items.filter((i) => i.key.startsWith(q) || i.localKey.startsWith(q));
    const words = items.filter((i) => !starts.includes(i) && (i.key.includes(` ${q}`) || i.localKey.includes(` ${q}`)));
    shown = [...starts, ...words];
    if (!shown.length && q.length > 1) shown = items.filter((i) => i.key.includes(q) || i.localKey.includes(q));
  }
  const visible = open && shown.length > 0;

  // 고른 줄이 목록 안에서 보이게 한다 (페이지는 움직이지 않는다)
  useEffect(() => {
    const ul = list.current, li = ul?.children[active] as HTMLElement | undefined;
    if (!visible || !ul) return;
    if (!li) ul.scrollTop = 0;
    else if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight;
  }, [active, visible, text]);

  const show = () => { if (open) return; setTyped(false); setActive(items.findIndex((i) => i.code === code)); setOpen(true); };
  const pick = (i: (typeof items)[number]) => { touched.current = true; setCode(i.code); setText(i.local); setTyped(false); setOpen(false); };

  return (
    <div className="field country">
      <label htmlFor={id}>{label}{required && <abbr title="required"> *</abbr>}</label>
      <input type="hidden" name="country" value={picked ? picked.en : text.trim()} />
      <div className="country__box" ref={box}>
        <input
          ref={input} id={id} className="country__input" role="combobox" type="text" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={60}
          placeholder="Type or choose a country" aria-required={required} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-err` : undefined}
          aria-expanded={visible} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={visible && active >= 0 ? `${id}-${active}` : undefined}
          value={picked ? picked.local : text}
          onChange={(e) => { touched.current = true; setText(e.target.value); setCode(undefined); setTyped(true); setActive(0); setOpen(true); }}
          onClick={show}
          onFocus={(e) => {
            show();
            e.target.select();
            // 휴대폰은 자판이 목록을 가리므로 칸을 화면 위쪽으로 올린다
            if (window.matchMedia("(max-width: 640px)").matches) setTimeout(() => box.current?.scrollIntoView({ block: "start" }), 250);
          }}
          onBlur={() => {
            setOpen(false);
            if (code) return;
            // "ken"까지만 적고 넘어가도 해당하는 나라가 하나뿐이면 그 나라로 정한다
            const only = q.length > 1 ? items.filter((i) => i.key.startsWith(q) || i.localKey.startsWith(q)) : [];
            setCode((find(text) ?? (only.length === 1 ? only[0] : undefined))?.code);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!visible) return show();
              setActive((a) => Math.min(Math.max(a + (e.key === "ArrowDown" ? 1 : -1), 0), shown.length - 1));
            } else if (e.key === "Enter" && visible && shown[active]) { e.preventDefault(); pick(shown[active]); }
            else if (e.key === "Escape") setOpen(false);
          }}
        />
        {visible && (
          <ul id={`${id}-list`} ref={list} tabIndex={-1} role="listbox" aria-label={label} className="country__list notranslate" translate="no">
            {shown.map((i, n) => (
              <li key={i.code} id={`${id}-${n}`} role="option" aria-selected={i.code === code} className={n === active ? "is-active" : undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(i)}>{i.local}</li>
            ))}
          </ul>
        )}
      </div>
      {error && <small id={`${id}-err`} className="field__error">{error}</small>}
    </div>
  );
}
