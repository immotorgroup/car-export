// 번역 파일 점검: 빠진 문장, 남는 문장, 자리표시({0} {a})·숫자 불일치를 찾는다.  사용: npm run i18n [-- ko]
import { readFileSync } from "node:fs";
const dir = new URL("../src/i18n/", import.meta.url);
const read = (l) => JSON.parse(readFileSync(new URL(`${l}.json`, dir), "utf8"));
const en = Object.keys(read("en"));
const only = process.argv[2];
let bad = 0;
const marks = (s) => (s.match(/\{(?:\d+|[a-z])\}/g) ?? []).sort().join();
const nums = (s) => (s.replace(/\{[^}]*\}/g, "").match(/\d+/g) ?? []).sort().join();
for (const l of only ? [only] : ["ar", "fr", "es", "ru", "pt", "sw", "am", "ko"]) {
  const d = read(l);
  const say = (why, k) => { bad++; console.log(`${l}: ${why}: ${k}`); };
  for (const k of en) {
    if (typeof d[k] !== "string") say("missing", k);
    else {
      if (marks(k) !== marks(d[k])) say("placeholders differ", `${k}  =>  ${d[k]}`);
      if (nums(k) !== nums(d[k])) say("numbers differ", `${k}  =>  ${d[k]}`);
      if (!d[k] && k !== "& get" && k !== "off your first car") say("empty", k);
      if (/→|←/.test(k) && !/→|←/.test(d[k])) say("arrow lost", k);
      for (const w of ["FOB", "T/T", "B/L", "WhatsApp", "DHL", "EMS", "CIF", "IM Motor Group", "IM MOTOR GROUP Co., Ltd.", "DELKOR", "US$"]) if (k.includes(w) && !d[k].includes(w)) say(`"${w}" lost`, `${k}  =>  ${d[k]}`);
    }
  }
  for (const k of Object.keys(d)) if (!en.includes(k)) say("not used", k);
}
console.log(bad ? `${bad} problems` : "ok");
process.exitCode = bad ? 1 : 0;
