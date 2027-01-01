import { z } from "zod";
import { DRIVES, SORTS, type InventoryCatalog, type ModelOption, type SearchFilters } from "./inventory/types";

export type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const optInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v == null ? undefined : Number(String(v).replace(/[,\s]/g, ""))),
    z.number().int().min(min).max(max).optional().catch(undefined),
  );
const optStr = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toLowerCase().slice(0, 80) || undefined : undefined),
  z.string().optional(),
);

const schema = z.object({
  q: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().slice(0, 60) || undefined : undefined),
    z.string().optional(),
  ),
  make: optStr,
  model: optStr,
  body: optStr,
  fuel: optStr,
  trans: optStr,
  yearMin: optInt(1990, 2100),
  yearMax: optInt(1990, 2100),
  priceMin: optInt(0, 10_000_000),
  priceMax: optInt(0, 10_000_000),
  kmMax: optInt(0, 2_000_000),
  drive: optStr,
  ccMax: optInt(500, 20_000),
  seatsMin: optInt(2, 60),
  deal: optInt(1, 1),
  sort: z.enum(SORTS).catch("newest"),
  page: optInt(1, 10_000).transform((p) => p ?? 1),
});

const oneOf = (value: string | undefined, options: { value: string }[]) =>
  value && options.some((o) => o.value === value) ? value : undefined;

/**
 * 쿼리스트링 → 검증된 필터. 데이터 소스가 지원하지 않는 값은 조용히 버린다.
 * `models`는 선택된 제조사의 모델 목록(모델 값 검증용).
 */
export function parseFilters(
  raw: RawParams,
  catalog: InventoryCatalog,
  models: (makeSlug: string) => ModelOption[] | undefined,
  fixed: { make?: string; model?: string } = {},
): SearchFilters {
  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)]));
  const p = schema.parse({ ...flat, ...fixed });
  const make = catalog.makes.some((m) => m.slug === p.make) ? p.make : undefined;
  const model = make && p.model && models(make)?.some((m) => m.slug === p.model) ? p.model : undefined;

  // 최소·최대를 거꾸로 적으면 바로잡는다
  const range = (a?: number, b?: number) => (a && b && a > b ? [b, a] : [a, b]);
  const [yearMin, yearMax] = range(p.yearMin, p.yearMax);
  const [priceMin, priceMax] = range(p.priceMin, p.priceMax);

  return {
    q: catalog.keyword ? p.q : undefined,
    make,
    model,
    body: oneOf(p.body, catalog.bodyTypes),
    fuel: oneOf(p.fuel, catalog.fuels),
    trans: oneOf(p.trans, catalog.transmissions),
    yearMin,
    yearMax,
    priceMin,
    priceMax,
    kmMax: p.kmMax,
    ...(catalog.extended && { drive: oneOf(p.drive, DRIVES), ccMax: p.ccMax, seatsMin: p.seatsMin, deal: p.deal }),
    sort: catalog.sorts.includes(p.sort) ? p.sort : "newest",
    page: p.page,
  };
}

/** 필터에서 make/model 외의 조건(정렬, 페이지 제외)이 있는지 */
export function hasExtraFilters(f: SearchFilters): boolean {
  return Boolean(
    f.q || f.body || f.fuel || f.trans || f.yearMin || f.yearMax || f.priceMin || f.priceMax || f.kmMax || f.drive || f.ccMax || f.seatsMin || f.deal,
  );
}

/**
 * 필터 → 정규화된 URL.
 * make/model 만 있으면 검색엔진용 랜딩 경로(/cars/hyundai/palisade)를 쓰고,
 * 나머지 조건은 항상 같은 순서의 쿼리스트링으로 만들어 중복 URL을 막는다.
 */
export function buildSearchUrl(f: Partial<SearchFilters>, overrides: Partial<SearchFilters> = {}): string {
  const g = { ...f, ...overrides };
  let path = "/cars";
  if (g.make) path += `/${g.make}`;
  if (g.make && g.model) path += `/${g.model}`;

  const qs = new URLSearchParams();
  const order = ["q", "body", "fuel", "trans", "yearMin", "yearMax", "priceMin", "priceMax", "kmMax", "drive", "ccMax", "seatsMin", "deal"] as const;
  for (const key of order) {
    const val = g[key];
    if (val !== undefined && val !== "") qs.set(key, String(val));
  }
  if (g.sort && g.sort !== "newest") qs.set("sort", g.sort);
  if (g.page && g.page > 1) qs.set("page", String(g.page));
  const s = qs.toString();
  return s ? `${path}?${s}` : path;
}

/** 차 조건이 아닌 값: 언어(?lang=fr)와 광고 추적값. 리다이렉트할 때도 그대로 가져간다 */
const KEEP = /^(lang$|utm_|gad_|gclid$|gbraid$|wbraid$|fbclid$|ttclid$|msclkid$|srsltid$)/;

/** 요청 URL이 정규화된 URL과 다르면 정규화된 URL을 돌려준다 (빈 값·잘못된 값·순서 정리). */
export function nonCanonicalTarget(pathname: string, raw: RawParams, f: SearchFilters): string | null {
  const qs = new URLSearchParams(), kept = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    for (const item of Array.isArray(v) ? v : v === undefined ? [] : [v]) (KEEP.test(k) ? kept : qs).append(k, item);
  }
  const current = qs.toString() ? `${pathname}?${qs}` : pathname;
  const target = buildSearchUrl(f);
  return current === target ? null : target + (kept.size ? `${target.includes("?") ? "&" : "?"}${kept}` : "");
}
