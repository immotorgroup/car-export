"use client";

import { useEffect, useId, useRef, useState } from "react";

/** 국가번호만 바꾸고 손님이 적은 번호는 그대로 둔다. 다른 국가번호를 직접 적었으면 건드리지 않는다. */
function withDial(value: string, before: string, dial: string): string {
  const v = value.trim();
  if (!v || v === "+") return `${dial} `;
  if (before && v.startsWith(before)) return `${dial} ${v.slice(before.length).trim()}`;
  // "233241234567"처럼 + 없이 국가번호부터 적었으면 +만 붙인다
  // (국내 번호가 우연히 국가번호와 같은 숫자로 시작할 수 있어, 전체 길이가 국제 번호만큼 길 때만)
  const code = dial.slice(1);
  if (v.startsWith(code) && v.replace(/\D/g, "").length >= (code.length === 2 ? 12 : 11)) return `${dial} ${v.slice(code.length).trim()}`;
  return /^(\+|00)/.test(v) ? value : `${dial} ${v}`;
}

/** 자동으로 적힌 국가번호 뒤에 +나 00으로 시작하는 전체 번호를 붙여 넣으면 국가번호가 두 번 들어가지 않게 한다 */
const dropDouble = (v: string, dial: string) =>
  dial && v.startsWith(dial) ? v.replace(/^.+?(\+.*)$/, "$1").replace(new RegExp(`^\\${dial}\\s*00`), "+") : v;

interface Props {
  name: string;
  /** 고른 나라의 국가번호 (예: "+233"). 바뀌면 칸에 자동으로 들어간다 */
  dial: string;
  defaultValue?: string;
  error?: string;
  /** 손님이 번호를 적기 시작하면 알린다 */
  onTyped?: () => void;
}

/** 전화번호 (필수). 나라를 고르면 국가번호가 먼저 적힌다. */
export function PhoneField({ name, dial, defaultValue = "", error, onTyped }: Props) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const filled = useRef("");
  const box = useRef<HTMLInputElement>(null);
  // 화면이 다 켜지기 전에 적어 둔 번호를 잃지 않는다 (느린 통신)
  useEffect(() => { const early = box.current?.value; if (early) setValue(early); }, []);
  useEffect(() => {
    const before = filled.current;
    if (!dial || dial === before) return;
    filled.current = dial;
    setValue((v) => withDial(v, before, dial));
  }, [dial]);

  return (
    <label className="field">
      <span>Phone / WhatsApp<abbr title="required"> *</abbr></span>
      <input
        ref={box} name={name} type="tel" dir="ltr" className="phone__input" required autoComplete="tel" maxLength={30} placeholder="+233 …"
        value={value} onChange={(e) => { onTyped?.(); setValue(dropDouble(e.target.value, dial)); }} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-err` : undefined}
        // Tab으로 들어오면 전체가 선택돼 국가번호가 지워지므로, 국가번호만 있을 때는 그 뒤에서 이어 쓰게 한다
        onFocus={(e) => { const el = e.target; if (dial && el.value.trim() === dial) setTimeout(() => el.setSelectionRange(el.value.length, el.value.length)); }}
      />
      {error && <small id={`${id}-err`} className="field__error">{error}</small>}
    </label>
  );
}
