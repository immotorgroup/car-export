// 관리 화면 매물 검색. 주소(?q=…&make=…)에 조건을 담아 새로 고침·뒤로 가기에도 남는다.
import type { Listing } from "./listings";
import type { ListingStatus } from "./fields";

export const TABS: readonly (readonly [key: string, ko: string, statuses: ListingStatus[] | null])[] = [
  ["pending", "승인 대기", ["pending"]],
  ["available", "판매가능", ["available"]],
  ["reserved", "예약 중", ["reserved"]],
  ["rejected", "판매불가", ["rejected"]],
  ["sold", "판매 완료", ["sold"]],
  ["all", "모든 차량", null],
];
export const SORTS: readonly (readonly [key: string, ko: string])[] = [
  ["new", "등록일 (최신순)"], ["old", "등록일 (오래된순)"], ["high", "판매가 (높은순)"], ["low", "판매가 (낮은순)"],
  ["yearnew", "연식 (최신순)"], ["yearold", "연식 (오래된순)"], ["kmlow", "주행거리 (짧은순)"], ["kmhigh", "주행거리 (긴순)"],
];
/** 검색 칸 이름 (탭·정렬·쪽 번호 제외) */
export const FILTERS = ["q", "make", "yearMin", "yearMax", "kmMax", "priceMin", "priceMax", "fuel", "trans", "region", "dealer", "need"] as const;
export const NEED_KO: readonly (readonly [string, string])[] = [
  ["condition", "컨디션 시트가 없는 차"], ["docs", "서류가 없는 차"], ["vin", "차대번호가 없는 차"], ["plain", "할인하지 않은 차"],
];

export type Query = Record<string, string | undefined>;

const num = (v: string | undefined) => {
  const n = Number((v ?? "").replace(/[,\s]/g, "") || NaN);
  return Number.isFinite(n) ? n : undefined;
};

/** priceOf: 아직 가격을 정하지 않은 차는 자동 가격으로 견준다 */
export function findListings(all: Listing[], query: Query, priceOf: (l: Listing) => number): Listing[] {
  const words = (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const [yearMin, yearMax, kmMax, priceMin, priceMax] = ["yearMin", "yearMax", "kmMax", "priceMin", "priceMax"].map((k) => num(query[k]));
  const found = all.filter((l) => {
    const text = [l.id, l.vin, l.plate, l.make, l.model, l.trim, l.modelCode, l.year, l.memo, l.adminMemo].join(" ").toLowerCase();
    return (
      words.every((w) => text.includes(w)) &&
      (!query.make || l.make === query.make) &&
      (!query.fuel || l.fuel === query.fuel) &&
      (!query.trans || l.transmission === query.trans) &&
      (!query.region || l.region === query.region) &&
      (!query.dealer || (l.dealerId ?? "hq") === query.dealer) &&
      (yearMin === undefined || l.year >= yearMin) &&
      (yearMax === undefined || l.year <= yearMax) &&
      (kmMax === undefined || l.mileageKm <= kmMax) &&
      (priceMin === undefined || priceOf(l) >= priceMin) &&
      (priceMax === undefined || priceOf(l) <= priceMax) &&
      (query.need !== "condition" || !l.condition) &&
      (query.need !== "docs" || !l.docs?.length) &&
      (query.need !== "vin" || !l.vin) &&
      (query.need !== "plain" || !l.wasPriceUsd)
    );
  });
  const by: Record<string, (a: Listing, b: Listing) => number> = {
    old: (a, b) => a.createdAt.localeCompare(b.createdAt),
    high: (a, b) => priceOf(b) - priceOf(a),
    low: (a, b) => priceOf(a) - priceOf(b),
    yearnew: (a, b) => b.year - a.year,
    yearold: (a, b) => a.year - b.year,
    kmlow: (a, b) => a.mileageKm - b.mileageKm,
    kmhigh: (a, b) => b.mileageKm - a.mileageKm,
  };
  // 주소창에 적힌 값이라 우리가 정한 이름일 때만 쓴다
  const chosen = Object.hasOwn(by, query.sort ?? "") ? by[query.sort!] : undefined;
  return found.sort(chosen ?? ((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

export const inTab = (l: Listing, tab: string) => {
  const statuses = TABS.find(([key]) => key === tab)?.[2];
  return !statuses || statuses.includes(l.status);
};
