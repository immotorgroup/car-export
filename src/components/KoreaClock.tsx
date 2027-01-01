"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";

const fmt = (d: Date, lang: string) => {
  if (lang !== "en") return new Intl.DateTimeFormat(`${lang}-u-ca-gregory-nu-latn`, { timeZone: "Asia/Seoul", month: "short", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit", weekday: "short", hour: "numeric", minute: "2-digit", hour12: true,
    }).formatToParts(d).map((x) => [x.type, x.value]),
  );
  return `${p.month}/${p.day} ${p.weekday} ${p.hour}:${p.minute} ${p.dayPeriod}`;
};

/** 한국 표준시 — 해외 바이어가 응답 가능 시간을 가늠하게 한다. */
export function KoreaClock() {
  const [now, setNow] = useState("");
  const lang = useLang();
  useEffect(() => {
    const tick = () => setNow(fmt(new Date(), lang));
    tick();
    const t = setInterval(tick, 20_000);
    return () => clearInterval(t);
  }, [lang]);
  return (
    <span className="topbar__item topbar__clock">
      <span className="topbar__label">Korea Standard Time</span>
      <strong suppressHydrationWarning className="notranslate" translate="no">{now || "--/-- --- --:--"}</strong>
    </span>
  );
}
