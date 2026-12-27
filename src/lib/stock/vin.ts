// 차대번호(VIN 17자리)에서 제조사·모델·연식을 추정한다. 외부 조회 없이 번호 규칙만 쓴다.
//   1~3자리 제조사, 4~5자리 차종(제조사마다 다름), 10자리 연식
// 추정이 틀릴 수 있으므로 화면에서는 반드시 "맞나요?"를 거친 뒤에만 양식을 채운다.
// 클라이언트·서버 공용 (비밀값 없음).

export interface VinInfo {
  /** 영어 제조사 이름 (catalog·models.ts 표기) */
  make?: string;
  /** 가능성 있는 모델. 하나면 거의 확정, 여럿이면 고르게 한다. */
  models: string[];
  year?: number;
}

/** 차대번호에는 I·O·Q가 없으므로 잘못 읽은 글자를 숫자로 바로잡는다. */
export const normalizeVin = (s: string) =>
  s.normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/[OQ]/g, "0").replace(/I/g, "1");

export const isVin = (vin: string) => /^[A-HJ-NPR-Z0-9]{13}\d{4}$/.test(vin);

/** [4번째 자리부터의 규칙, 모델, 시작 연식, 끝 연식]. 위에서부터 처음 맞는 줄을 쓴다. */
type Rule = readonly [RegExp, string | readonly string[], number?, number?];

const HYUNDAI: Rule[] = [
  [/^B[T-V]/, "Click", 2002, 2011],
  [/^C[5-9]/, "Ioniq", 2016, 2022],
  [/^C[LMN]/, "Verna", 2005, 2010],
  [/^C[S-V]/, "Accent", 2010, 2019],
  [/^D[A-E]/, "i30", 2007, 2011],
  [/^D[1-5]/, ["Avante", "i30"], 2011, 2020],
  [/^D/, "Avante", 1995, 2020],
  [/^E/, "Sonata", 1998, 2020],
  [/^F/, "Grandeur"],
  [/^G/, "Genesis", 2008, 2016],
  [/^H[LMNPR]/, "Tuscani", 2001, 2008],
  [/^H[S-W]/, "Genesis Coupe", 2008, 2016],
  [/^H[0-9]/, "i30", 2016, 2022],
  [/^H[A-E]/, "Kona", 2023],
  [/^J[678]/, "Nexo", 2018],
  [/^J/, "Tucson", 2004],
  [/^K[1-7]/, "Kona", 2017],
  [/^K[MNR]/, "Ioniq 5", 2021],
  [/^L[0-9]/, "Sonata", 2019],
  [/^L[A-Z]/, "Avante", 2020],
  [/^M/, "Ioniq 6", 2022],
  [/^N/, "Veracruz", 2006, 2015],
  [/^R[0-9]/, "Palisade", 2018],
  [/^R[A-C]/, "Venue", 2019],
  [/^S[MNR]/, ["Santa Fe", "Maxcruz"], 2013, 2019],
  [/^S/, "Santa Fe", 2000],
  [/^T/, "Veloster", 2011, 2022],
  [/^W/, "Grand Starex", 2007, 2021],
  [/^Y/, "Staria", 2021],
  [/^Z/, "Porter II", 2004],
];

const GENESIS: Rule[] = [
  [/^G[A-Z]/, "G80"],
  [/^G[0-9]/, "G70"],
  [/^F/, "G90"],
  [/^[HJ]/, "GV80"],
  [/^K/, "GV60"],
  [/^M/, "GV70"],
];

const KIA: Rule[] = [
  [/^A/, "EV9", 2023],
  [/^B/, "Morning", 2004],
  [/^C[345]/, "EV6", 2021],
  [/^C[GHJ]/, "Ray", 2011],
  [/^C/, "Niro", 2016],
  [/^D/, "Pride", 2005, 2017],
  [/^E[0-9]/, "Stinger", 2017, 2023],
  [/^E/, "Seltos", 2019],
  [/^FE/, "Cerato", 2003, 2009],
  [/^FG/, "Carens", 2006, 2013],
  [/^F[T-W]/, "Forte", 2008, 2013],
  [/^F/, "K3", 2012],
  [/^G[D-H]/, "Lotze", 2005, 2010],
  [/^G/, "K5", 2010],
  [/^H/, "Carens", 2006, 2019],
  [/^J[CD]/, "Sorento", 2002, 2009],
  [/^J[EF]/, "Sportage", 2004, 2010],
  [/^J/, "Soul", 2008],
  [/^K[K-R]/, "Mohave", 2008],
  [/^K/, "Sorento", 2009, 2014],
  [/^L[S-W]/, "K9", 2012, 2018],
  [/^L[A-R]/, "K7", 2009, 2021],
  [/^L[0-9]/, "K8", 2021],
  [/^M/, "Carnival", 2005, 2021],
  [/^N/, "Carnival", 2020],
  [/^P[GHJKL]/, "Sorento", 2014, 2020],
  [/^P/, "Sportage", 2010],
  [/^R/, "Sorento", 2020],
  [/^S/, "K9", 2018],
];

// 아래 세 회사는 공개된 코드표가 없어 실제 사례로 확인한 것만 둔다. 나머지는 제조사·연식까지만 채운다.
const CHEVROLET: Rule[] = [
  [/^D/, "Spark", 2011, 2018], // KLYDC48…
  [/^C/, "Spark", 2013, 2022], // KL8C…
  [/^M/, ["Spark", "Matiz"], 2005, 2015],
  [/^9M/, "Trailblazer", 2020],
  [/^7L/, "Trax", 2023],
];
const RENAULT: Rule[] = [
  [/^C4C/, "SM3", 2002, 2009], // KNMC4C2H…
  [/^A4/, ["SM6", "SM5"], 2016, 2022], // KNMA4C2…
];
const KGM: Rule[] = [
  [/^A0/, "Korando", 2011], // KPTA0B1…
  [/^G0/, "Rexton", 2006], // KPTG0B1…
  [/^20/, "Tivoli", 2015], // KPT20A1…
];
const KGM_PICKUPS = ["Rexton Sports", "Korando Sports", "Actyon Sports", "Musso"];

// 폭스바겐·아우디는 차종 코드가 7~8번째 자리에 있다 (예: WVWZZZ16ZBM… = 제타)
const VW_CODES: Record<string, string> = {
  "16": "Jetta", "1K": "Golf", "5K": "Golf", AU: "Golf", BA: "Golf", CD: "Golf", "5N": "Tiguan", AD: "Tiguan", AX: "Tiguan", A1: "T-Roc",
  "3C": "Passat", "3G": "Passat", CB: "Passat", "3H": "Arteon", AN: "Arteon", "35": "CC", "7P": "Touareg", CR: "Touareg", "7L": "Touareg",
  "6R": "Polo", AW: "Polo", BU: "Jetta", E2: "ID.4",
};
const AUDI_CODES: Record<string, string> = {
  "8V": "A3", GY: "A3", "8K": "A4", "8W": "A4", F4: "A4", "4F": "A6", "4G": ["A6", "A7"].join("|"), "4A": "A6", F2: "A6|A7", "4H": "A8", F8: "A8",
  "8T": "A5", F5: "A5", GA: "Q2", "8U": "Q3", F3: "Q3", "8R": "Q5", FY: "Q5", "4L": "Q7", "4M": "Q7", F1: "Q8", "8J": "TT", FV: "TT",
};

// 벤츠: 유럽형은 4~6자리가 차체 번호(예: 213 = E클래스), 북미형은 4~5자리 영문
const BENZ_CHASSIS: Record<string, string> = {
  "204": "C-Class", "205": "C-Class", "206": "C-Class", "212": "E-Class", "213": "E-Class", "214": "E-Class", "221": "S-Class", "222": "S-Class", "223": "S-Class",
  "218": "CLS-Class", "257": "CLS-Class", "176": "A-Class", "177": "A-Class", "246": "B-Class", "117": "CLA-Class", "118": "CLA-Class", "156": "GLA-Class",
  "253": "GLC", "254": "GLC", "166": "GLE-Class", "167": "GLE-Class",
};
const BENZ_US: [string, string][] = [
  ["E-Class", "HF HH HK KK LF LH ZF ZH"], ["C-Class", "AF GF GJ WD WF WJ WK"], ["S-Class", "6G 6X 8K NF NG UF UG UX XJ XK"], ["CLS-Class", "2J DJ LJ"],
  ["CLA-Class", "5J SJ"], ["GLC", "0D 0G 0J KM"], ["GLE-Class", "FB FD"], ["GLS-Class", "FF"], ["GLB-Class", "4M"], ["GLA-Class", "4N TG"], ["GLK-Class", "GG"],
  ["G-Class", "WM YC YR"], ["A-Class", "3F 3G"], ["B-Class", "FH MH VP"],
];
const BMW_CODES: [string, string][] = [
  ["3 Series", "3A 3B 3C 3D 3G 3K 3X 5P 5R 5U 8A 8B 8D 8E 8F 8G 8J 8K 8Y 8Z PH PK PL PM PN"], ["5 Series", "5A 5B 5M FR FU FV JA JB JD JE JR JS KN KP NU NV NW XA XG XH"],
  ["7 Series", "7E 7H 7J 7R 7T 7W KA KB KC YA YB YF YG"], ["4 Series", "3N 3R 3T 3V 4A 4B 4C 4E 4F 4J 4P 4R 4T 4U 4W 4Z"],
];
const byCode = (table: [string, string][], code: string) => table.find(([, codes]) => codes.split(" ").includes(code))?.[0];

const MAKERS: [string, string][] = [
  ["Hyundai", "KMH KM8 KMF KMJ 5NM 5NP TMA"], ["Genesis", "KMT KMU"], ["Kia", "KNA KND KNC KNE KNH U5Y U6Y 5XX 5XY"],
  ["KG Mobility", "KPT KPA KPB"], ["Chevrolet", "KL1 KL3 KL7 KL8 KLA KLY 1G1 1GN 1GC"], ["Renault Korea", "KNM"],
  ["BMW", "WBA WBS WBX WBY 5UX 5YM"], ["Mercedes-Benz", "WDB WDC WDD WDF W1K W1N W1V 4JG 55S"], ["Audi", "WAU WUA WA1 TRU"],
  ["Volkswagen", "WVW WVG WV1 WV2 3VW 1VW"], ["MINI", "WMW"], ["Porsche", "WP0 WP1"], ["Lexus", "JTH JTJ 2T2 58A"], ["Toyota", "JTD JTM JTN 4T1"],
  ["Honda", "JHM JHL 1HG 5J6 5FN"], ["Infiniti", "JNK"], ["Volvo", "YV1 YV4 LYV"], ["Land Rover", "SAL"], ["Jaguar", "SAJ SAD"],
  ["Ford", "1FA 1FM 1FT"], ["Jeep", "1J4 1J8"], ["Tesla", "5YJ 7SA LRW XP7"], ["Cadillac", "1G6 1GY"], ["Peugeot", "VF3"], ["Maserati", "ZAM"],
  ["Bentley", "SCB"], ["Rolls-Royce", "SCA"], ["Ferrari", "ZFF"], ["Lamborghini", "ZHW"],
];

const YEAR_CODES = "ABCDEFGHJKLMNPRSTVWXY"; // A = 2010 … Y = 2030, 30년마다 반복
function modelYear(code: string, now: number): number | undefined {
  if (/[1-9]/.test(code)) return 2000 + Number(code);
  const i = YEAR_CODES.indexOf(code);
  if (i < 0) return undefined;
  return 2010 + i <= now + 1 ? 2010 + i : 1980 + i;
}

export function decodeVin(vin: string, now = new Date().getFullYear()): VinInfo {
  const wmi = vin.slice(0, 3);
  const rest = vin.slice(3);
  let make = byCode(MAKERS, wmi);
  // 유럽형 벤츠와 푸조는 10번째 자리가 연식이 아니다
  const noYear = make === "Peugeot" || (make === "Mercedes-Benz" && /^\d{6}/.test(rest));
  const year = noYear ? undefined : modelYear(vin[9], now);

  if (make === "Hyundai" && /^KM[H8]G/.test(vin) && (year ?? 0) >= 2016) {
    // 2016년식부터 제네시스 브랜드로 나온 차 (EQ900·G80)
    if (/^G[0-9]/.test(rest)) return { make: "Genesis", models: ["EQ900", "G90"], year };
    if ((year ?? 0) >= 2017) return { make: "Genesis", models: ["G80"], year };
  }

  const pick = (rules: Rule[]): string[] => {
    const hit = rules.find(([re, , from, to]) => re.test(rest) && (!year || ((!from || year >= from - 1) && (!to || year <= to + 1))));
    return hit ? [hit[1]].flat() : [];
  };
  const one = (m: string | undefined) => m?.split("|") ?? [];
  let models: string[] = [];
  if (make === "Hyundai") models = pick(HYUNDAI);
  else if (make === "Genesis") models = pick(GENESIS);
  else if (make === "Kia") models = wmi === "KNC" ? ["Bongo III"] : pick(KIA);
  else if (make === "Renault Korea") models = pick(RENAULT);
  else if (make === "Chevrolet") models = pick(CHEVROLET);
  else if (make === "KG Mobility") models = wmi === "KPA" ? KGM_PICKUPS : pick(KGM);
  else if (make === "Volkswagen") models = one(VW_CODES[vin.slice(6, 8)]);
  else if (make === "Audi") models = one(AUDI_CODES[vin.slice(6, 8)]);
  else if (make === "BMW") models = one(byCode(BMW_CODES, vin.slice(3, 5)));
  else if (make === "Mercedes-Benz") models = one(/^\d{3}/.test(rest) ? BENZ_CHASSIS[rest.slice(0, 3)] : byCode(BENZ_US, rest.slice(0, 2)));
  return { make, models, year };
}
