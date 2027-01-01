// 재고 데이터 소스(provider)와 화면 사이의 공통 타입.
// 화면 코드는 이 타입만 알고, 데이터가 시드인지 외부 API인지 모른다.

import { exportName } from "../export-names";

export const SORTS = ["newest", "price_asc", "price_desc", "year_desc", "km_asc"] as const;
export type SortKey = (typeof SORTS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  newest: "Newest listings",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  year_desc: "Year: newest first",
  km_asc: "Mileage: lowest first",
};

export interface Option {
  value: string;
  label: string;
}

export interface MakeOption {
  slug: string;
  name: string;
  group: "korean" | "imported";
}

export interface ModelOption {
  slug: string;
  name: string;
}

/** 검색 폼에 쓰는 선택지. provider가 실제로 지원하는 값만 담는다. */
export interface InventoryCatalog {
  makes: MakeOption[];
  bodyTypes: Option[];
  fuels: Option[];
  transmissions: Option[];
  sorts: SortKey[];
  /** 키워드 검색 지원 여부 */
  keyword: boolean;
  /** 구동·배기량·좌석·할인 조건 지원 여부 */
  extended: boolean;
}

export type VehicleStatus = "available" | "reserved" | "sold";

export interface Vehicle {
  /** 화면에 보이는 재고번호 겸 내부 id. 접두어로 출처를 구분 (KA=예시, IM=자체 등록, E=엔카, K=KB차차차) */
  id: string;
  /** URL 경로: /vehicle/{slug} */
  slug: string;
  makeSlug: string;
  make: string;
  modelSlug: string;
  model: string;
  trim?: string;
  year: number;
  mileageKm: number;
  /** 수출가(FOB, USD). 계산할 수 없으면 null → "가격 문의" */
  priceUsd: number | null;
  /** 할인 전 가격 (실제로 게시했던 가격) */
  wasPriceUsd?: number;
  fuel?: string;
  transmission?: string;
  body?: string;
  color?: string;
  engineCc?: number;
  seats?: number;
  drive?: string;
  /** 최초 등록 연월 (YYYY-MM) */
  firstRegistered?: string;
  /** 차대번호. 차량 상세 화면에만 보인다 */
  vin?: string;
  /** 전손·침수·영업용 등 알려야 할 이력 */
  history?: string[];
  /** 판매자가 알린 하자. 빈 배열 = 없다고 확인, undefined = 미확인 */
  defects?: string[];
  modelCode?: string;
  /** 제조 연월 (YYYY-MM) */
  manufactured?: string;
  /** 계기판 거리가 실제와 다를 수 있음 */
  kmNotActual?: boolean;
  rightHand?: boolean;
  doors?: number;
  engineCode?: string;
  weightKg?: number;
  grossKg?: number;
  loadKg?: number;
  /** 길이, 너비, 높이 (cm) */
  sizeCm?: [number, number, number];
  /** 컨디션 시트: 항목 → 값 */
  condition?: Record<string, string>;
  /** 회사가 손님에게 전하는 말 */
  note?: string;
  /** 사진 위 안내 문구 */
  promo?: string;
  /** 유튜브 영상 ID */
  video?: string;
  /** true=무사고, false=사고/수리 이력, null/undefined=미확인 */
  accidentFree?: boolean | null;
  inspectionAvailable?: boolean;
  options: string[];
  location?: string;
  listedAt?: string;
  photos: string[];
  status: VehicleStatus;
  /** 예시 차량 (실제 재고 아님) */
  sample?: boolean;
}

export interface SearchFilters {
  q?: string;
  make?: string;
  model?: string;
  body?: string;
  fuel?: string;
  trans?: string;
  yearMin?: number;
  yearMax?: number;
  priceMin?: number;
  priceMax?: number;
  kmMax?: number;
  drive?: string;
  ccMax?: number;
  seatsMin?: number;
  /** 1 = 가격을 내린 차만 */
  deal?: number;
  sort: SortKey;
  page: number;
}

export interface SearchResult {
  items: Vehicle[];
  total: number;
  page: number;
  pageCount: number;
}

export interface InventoryProvider {
  readonly id: string;
  getCatalog(): Promise<InventoryCatalog>;
  getModels(makeSlug: string): Promise<ModelOption[]>;
  search(f: SearchFilters, pageSize: number): Promise<SearchResult>;
  getVehicle(id: string): Promise<Vehicle | undefined>;
  similar(v: Vehicle, limit: number): Promise<Vehicle[]>;
  /** 제조사별 매물 수 (지원하지 않으면 undefined) */
  makeCounts?(): Promise<Map<string, number>>;
  /** 사이트맵에 넣을 차량 (최신순, 최대 limit) */
  sitemapVehicles(limit: number): Promise<Pick<Vehicle, "slug" | "listedAt" | "makeSlug" | "modelSlug">[]>;
}

export const DRIVES: Option[] = [{ value: "4wd", label: "4WD / AWD" }, { value: "2wd", label: "2WD" }];

/** 할인 표시. 1% 미만이면 보여주지 않는다. */
export function saving(v: Pick<Vehicle, "priceUsd" | "wasPriceUsd">): { usd: number; pct: number } | null {
  if (!v.priceUsd || !v.wasPriceUsd || v.wasPriceUsd <= v.priceUsd) return null;
  const usd = v.wasPriceUsd - v.priceUsd;
  const pct = Math.floor((usd / v.wasPriceUsd) * 100);
  return pct >= 1 ? { usd, pct } : null;
}

export class InventoryUnavailableError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "InventoryUnavailableError";
  }
}

export function vehicleTitle(v: Pick<Vehicle, "year" | "make" | "modelSlug" | "model" | "trim">): string {
  return [v.year, v.make, exportName(v.modelSlug, v.model), v.trim].filter(Boolean).join(" ");
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function vehicleSlug(v: Pick<Vehicle, "id" | "year" | "makeSlug" | "modelSlug" | "trim">): string {
  return [v.id.toLowerCase(), v.year, v.makeSlug, v.modelSlug, v.trim && slugify(v.trim)]
    .filter(Boolean)
    .join("-")
    .slice(0, 120);
}
