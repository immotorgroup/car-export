// 목적지별 예상 운임 (USD, 한국 출항 기준).
// ⚠️ 영업 정책 값: 실제 선사 견적에 맞게 이 표를 수정한다.
// 표시 가격은 "예상가"이며 최종 금액은 견적서로 확정된다고 화면에 안내한다.
// 클라이언트에서도 쓰므로 서버 전용 코드를 넣지 않는다.

export interface Destination {
  /** URL/저장용 키 */
  id: string;
  country: string;
  port: string;
  /** 승용(세단·해치백) 1대 기준 Ro-Ro 예상 운임 */
  freightUsd: number;
}

export const DESTINATIONS: Destination[] = [
  { id: "gh-tema", country: "Ghana", port: "Tema", freightUsd: 1900 },
  { id: "ng-lagos", country: "Nigeria", port: "Lagos", freightUsd: 2000 },
  { id: "cm-douala", country: "Cameroon", port: "Douala", freightUsd: 2100 },
  { id: "ma-casablanca", country: "Morocco", port: "Casablanca", freightUsd: 1900 },
  { id: "ly-misrata", country: "Libya", port: "Misrata", freightUsd: 1700 },
  { id: "ly-benghazi", country: "Libya", port: "Benghazi", freightUsd: 1750 },
  { id: "eg-alexandria", country: "Egypt", port: "Alexandria", freightUsd: 1600 },
  { id: "sd-portsudan", country: "Sudan", port: "Port Sudan", freightUsd: 1650 },
  { id: "et-djibouti", country: "Ethiopia", port: "Djibouti (transit)", freightUsd: 1600 },
  { id: "ye-aden", country: "Yemen", port: "Aden", freightUsd: 1500 },
  { id: "ke-mombasa", country: "Kenya", port: "Mombasa", freightUsd: 1550 },
  { id: "tz-dar", country: "Tanzania", port: "Dar es Salaam", freightUsd: 1600 },
  { id: "jo-aqaba", country: "Jordan", port: "Aqaba", freightUsd: 1450 },
  { id: "iq-ummqasr", country: "Iraq", port: "Umm Qasr", freightUsd: 1500 },
  { id: "ae-jebelali", country: "UAE", port: "Jebel Ali", freightUsd: 1200 },
  { id: "ru-vladivostok", country: "Russia", port: "Vladivostok", freightUsd: 700 },
  { id: "kh-sihanoukville", country: "Cambodia", port: "Sihanoukville", freightUsd: 900 },
  { id: "cl-iquique", country: "Chile", port: "Iquique", freightUsd: 1900 },
  { id: "gt-quetzal", country: "Guatemala", port: "Puerto Quetzal", freightUsd: 2000 },
  { id: "do-santodomingo", country: "Dominican Republic", port: "Santo Domingo", freightUsd: 2200 },
];

/** 선적 전 검사(Pre-export inspection) 예상 비용 */
export const INSPECTION_USD = 200;
/** 해상보험: (차량가 + 운임)의 % , 최소 금액 */
export const INSURANCE_PCT = 1.5;
export const INSURANCE_MIN_USD = 50;

/** 차체 크기 보정. null = 화물·버스 등 개별 견적 */
export function freightFactor(body?: string): number | null {
  const b = (body ?? "").toLowerCase();
  if (/truck|bus|cargo|machine/.test(b)) return null;
  if (/suv|rv|van|minibus|mpv/.test(b)) return 1.3;
  return 1;
}

export interface Quote {
  dest: Destination;
  carUsd: number;
  freightUsd: number;
  inspectionUsd: number;
  insuranceUsd: number;
  totalUsd: number;
  /** CIF(보험 포함) 또는 C&F */
  incoterm: "CIF" | "C&F";
}

const round10 = (n: number) => Math.round(n / 10) * 10;

export function quote(
  carUsd: number,
  body: string | undefined,
  destId: string,
  opts: { inspection?: boolean; insurance?: boolean } = {},
): Quote | null {
  const dest = DESTINATIONS.find((d) => d.id === destId);
  const factor = freightFactor(body);
  if (!dest || factor === null || !carUsd) return null;
  const freightUsd = round10(dest.freightUsd * factor);
  const inspectionUsd = opts.inspection ? INSPECTION_USD : 0;
  const insuranceUsd = opts.insurance ? Math.max(INSURANCE_MIN_USD, round10(((carUsd + freightUsd) * INSURANCE_PCT) / 100)) : 0;
  return {
    dest,
    carUsd,
    freightUsd,
    inspectionUsd,
    insuranceUsd,
    totalUsd: carUsd + freightUsd + inspectionUsd + insuranceUsd,
    incoterm: opts.insurance ? "CIF" : "C&F",
  };
}

export const destLabel = (d: Destination) => `${d.country} – ${d.port}`;

/** 방문자가 고른 목적지를 기억하는 localStorage 키 */
export const DEST_STORAGE_KEY = "im-dest";
