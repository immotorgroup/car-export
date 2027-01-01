// 영어 문장 → 번역. 사전의 열쇠말에는 자리표시를 쓸 수 있다: {0} {1} = 숫자, {a} {b} = 이름(나라·차 이름 등)
export type Dict = Record<string, string>;

const NUM = /\d[\d,.]*\d|\d/g;
const SPACED = new Set(["fr", "ru", "pt", "es"]);
const DATE = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function compile(dict: Dict, lang: string): (s: string) => string | null {
  const patterns = Object.entries(dict)
    .filter(([k]) => /\{[a-z]\}/.test(k))
    .map(([k, out]) => {
      const names: string[] = [];
      const re = escape(k).replace(/\\\{([a-z]|\d+)\\\}/g, (_, n: string) => {
        names.push(n);
        return /\d/.test(n) ? "(\\d[\\d,.]*\\d|\\d)" : "(.+?)";
      });
      return { re: new RegExp(`^${re}$`), names, out };
    });
  const month = new Intl.DateTimeFormat(lang, { year: "numeric", month: "short", timeZone: "UTC", numberingSystem: "latn", calendar: "gregory" });

  const t = (raw: string): string | null => {
    const s = raw.replace(/\s+/g, " ");
    const exact = dict[s];
    if (exact !== undefined) return exact;

    const nums: string[] = [];
    // 프랑스어·러시아어 등에서는 쉼표가 소수점이라 "84,000 km"가 84km로 읽힌다 → 빈칸으로 띄운다 (달러 금액은 그대로)
    const spaced = SPACED.has(lang) && !s.includes("$");
    const key = s.replace(NUM, (n) => `{${nums.push(spaced ? n.replace(/,(?=\d{3})/g, "\u00a0") : n) - 1}}`);
    const byNum = nums.length ? dict[key] : undefined;
    if (byNum !== undefined) return byNum.replace(/\{(\d+)\}/g, (_, i: string) => nums[Number(i)] ?? "");

    const d = DATE.exec(s);
    if (d) return month.format(new Date(`${d[1]} 1, ${d[2]} 00:00 UTC`));

    for (const { re, names, out } of patterns) {
      const m = re.exec(s);
      if (m) return out.replace(/\{([a-z]|\d+)\}/g, (_, n: string) => { const v = m[names.indexOf(n) + 1] ?? ""; return t(v) ?? v; });
    }

    // "휘발유 · 자동 · Stock #…", "Ghana – Tema", "Flood damage, Rental use"처럼 이어 붙인 값은 하나씩 번역
    for (const sep of [" · ", " – ", ", "]) {
      if (!s.includes(sep)) continue;
      const parts = s.split(sep).map((p) => [p, t(p)] as const);
      if (parts.some(([, v]) => v !== null) && (sep !== ", " || parts.every(([, v]) => v !== null))) {
        return parts.map(([p, v]) => v ?? p).join(lang === "ar" && sep === ", " ? "، " : sep);
      }
    }
    return null;
  };
  return t;
}
