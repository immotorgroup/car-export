import "server-only";
import { krwToUsd, usdToKrw } from "../pricing";
import { syncPricingRate } from "../fx";
import {
  InventoryUnavailableError,
  slugify,
  vehicleSlug,
  type InventoryCatalog,
  type InventoryProvider,
  type MakeOption,
  type ModelOption,
  type Option,
  type SearchFilters,
  type SortKey,
  type Vehicle,
  type VehicleStatus,
} from "./types";

// XAPI Korea (https://xapikorea.com) 어댑터.
// 엔카·KB차차차 매물을 영어 JSON으로 제공하는 비공식(제3자) API.
// 응답 형식은 공식 클라이언트(github.com/xapiauto/xapikorea-python)의 모델을 기준으로 했다.

const BASE = (process.env.XAPI_KOREA_BASE_URL ?? "https://api.xapikorea.com").replace(/\/$/, "") + "/";
/** encar | kbchachacha | all */
const SOURCE = process.env.XAPI_KOREA_SOURCE ?? "encar";
/** API 요청 수를 아끼기 위한 캐시 시간(초) */
const TTL = { catalog: 86_400, search: 600, vehicle: 3_600 } as const;
/** 엔카 검색 결과는 12,450건까지만 넘겨볼 수 있다 */
const DEPTH_LIMIT = SOURCE === "encar" ? 12_450 : 500;

const SOURCE_PREFIX: Record<string, string> = { encar: "E", kbchachacha: "K" };
const PREFIX_SOURCE: Record<string, string> = { E: "encar", K: "kbchachacha" };

// --- API 응답 타입 (필요한 필드만) ------------------------------------------

interface ApiCarSummary {
  id: number;
  manufacturer: string;
  model: string;
  badge?: string | null;
  badge_detail?: string | null;
  year?: string | null;
  mileage_km?: number | null;
  price_krw?: number | null;
  fuel_type?: string | null;
  transmission?: string | null;
  location?: string | null;
  thumbnail?: string | null;
  source?: string;
  sales_status?: string | null;
  listing_status?: string | null;
  sale_type?: string | null;
}

interface ApiCar extends ApiCarSummary {
  form_year?: number | null;
  drive_type?: string | null;
  engine_cc?: string | null;
  seat_count?: number | null;
  body_style?: string | null;
  color?: string | null;
  photos?: string[];
  options?: string[];
  inspection_available?: boolean;
  is_reserved?: boolean | null;
}

interface ApiSearchResponse {
  total_count: number;
  page: number;
  limit: number;
  results: ApiCarSummary[];
  next_page: number | null;
}

interface ApiFilters {
  manufacturers: string[];
  fuel_types: string[];
  transmissions: string[];
  body_styles: string[];
  sort_options: string[];
}

// --- HTTP ---------------------------------------------------------------------

function apiKey(): string {
  const key = process.env.XAPI_KOREA_API_KEY;
  if (!key) throw new InventoryUnavailableError("XAPI_KOREA_API_KEY is not set");
  return key;
}

async function api<T>(path: string, params: Record<string, string | number | boolean | undefined>, ttl: number): Promise<T | null> {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "X-API-Key": apiKey(), Accept: "application/json" },
      next: { revalidate: ttl, tags: ["inventory"] },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    throw new InventoryUnavailableError(`Inventory API unreachable: ${(e as Error).message}`);
  }
  if (res.status === 404) return null;
  if (!res.ok) {
    // 키·요금제 문제(401/403/429)나 장애(5xx). 응답 본문은 로그에만 남긴다.
    console.error(`[xapi] ${res.status} ${url.pathname}`, (await res.text()).slice(0, 300));
    throw new InventoryUnavailableError(`Inventory API error ${res.status}`, res.status);
  }
  return (await res.json()) as T;
}

// --- 카탈로그 -----------------------------------------------------------------

const KOREAN = /hyundai|kia|genesis|ssang ?yong|kg mobility|chevrolet|gm daewoo|daewoo|renault|samsung/i;

const ACRONYMS = new Set(["suv", "rv", "lpg", "cng", "ev", "phev", "mpv", "cvt", "dct", "awd", "4wd", "2wd"]);
const titleCase = (s: string) =>
  s
    .replace(/[_-]+/g, " ")
    .replace(/\w\S*/g, (w) => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()));

const toOptions = (values: string[]): Option[] =>
  values.map((v) => ({ value: slugify(v), label: /^[a-z]/.test(v) ? titleCase(v) : v }));

/** 화면의 정렬 키를 API가 지원하는 정렬 값으로 바꾼다 (API가 알려준 목록에서 고른다). */
function mapSorts(apiSorts: string[]): Partial<Record<SortKey, string>> {
  const find = (test: (s: string) => boolean) => apiSorts.find(test);
  const lc = (s: string) => s.toLowerCase();
  return {
    newest: find((s) => /modified|newest|recent|date/.test(lc(s))),
    price_asc: find((s) => /price/.test(lc(s)) && !/desc/.test(lc(s))),
    price_desc: find((s) => /price/.test(lc(s)) && /desc/.test(lc(s))),
    year_desc: find((s) => /year/.test(lc(s)) && !/asc/.test(lc(s))),
    km_asc: find((s) => /mileage|km/.test(lc(s)) && !/desc/.test(lc(s))),
  };
}

interface Raw {
  filters: ApiFilters;
  makes: MakeOption[];
  sortMap: Partial<Record<SortKey, string>>;
  /** slug → API에 보낼 원래 값 */
  valueOf: Map<string, string>;
}

async function raw(): Promise<Raw> {
  const [filters, makes] = await Promise.all([
    api<ApiFilters>("v1/filters", { source: SOURCE }, TTL.catalog),
    api<string[]>("v1/makes", { source: SOURCE }, TTL.catalog),
  ]);
  if (!filters || !makes) throw new InventoryUnavailableError("Inventory catalog unavailable");

  const valueOf = new Map<string, string>();
  const groups: [string, string[]][] = [["fuel", filters.fuel_types], ["trans", filters.transmissions], ["body", filters.body_styles]];
  for (const [kind, values] of groups) for (const v of values) valueOf.set(`${kind}:${slugify(v)}`, v);
  const makeOptions = makes.map((name) => {
    valueOf.set(`make:${slugify(name)}`, name);
    return { slug: slugify(name), name, group: KOREAN.test(name) ? "korean" : "imported" } satisfies MakeOption;
  });
  return { filters, makes: makeOptions, sortMap: mapSorts(filters.sort_options), valueOf };
}

async function models(makeSlug: string): Promise<{ options: ModelOption[]; valueOf: Map<string, string> }> {
  const r = await raw();
  const make = r.valueOf.get(`make:${makeSlug}`);
  const valueOf = new Map<string, string>();
  if (!make) return { options: [], valueOf };
  const data = await api<{ make: string; models: string[] }>(`v1/makes/${encodeURIComponent(make)}/models`, { source: SOURCE === "all" ? "encar" : SOURCE }, TTL.catalog);
  const options = (data?.models ?? []).map((name) => {
    valueOf.set(slugify(name), name);
    return { slug: slugify(name), name };
  });
  return { options, valueOf };
}

// --- 변환 ---------------------------------------------------------------------

function status(c: ApiCarSummary & { is_reserved?: boolean | null }): VehicleStatus {
  if (c.listing_status === "sold") return "sold";
  if (c.sales_status === "under_contract" || c.is_reserved) return "reserved";
  return "available";
}

function toVehicle(c: ApiCar): Vehicle {
  const source = c.source ?? (SOURCE === "all" ? "encar" : SOURCE);
  const id = `${SOURCE_PREFIX[source] ?? "E"}${c.id}`;
  const year = Number(String(c.form_year ?? c.year ?? "").slice(0, 4)) || 0;
  const makeSlug = slugify(c.manufacturer);
  const modelSlug = slugify(c.model);
  const trim = [c.badge, c.badge_detail].filter(Boolean).join(" ") || undefined;
  const base = { id, year, makeSlug, modelSlug, trim };
  const cc = Number(String(c.engine_cc ?? "").replace(/\D/g, ""));
  const photos = c.photos?.length ? c.photos : c.thumbnail ? [c.thumbnail] : [];

  return {
    ...base,
    slug: vehicleSlug(base),
    make: c.manufacturer,
    model: c.model,
    mileageKm: c.mileage_km ?? 0,
    priceUsd: krwToUsd(c.price_krw),
    fuel: c.fuel_type ?? undefined,
    transmission: c.transmission ?? undefined,
    body: c.body_style ?? undefined,
    color: c.color ?? undefined,
    engineCc: cc || undefined,
    seats: c.seat_count ?? undefined,
    drive: c.drive_type ?? undefined,
    inspectionAvailable: c.inspection_available,
    options: c.options ?? [],
    // 위치는 시·도 단위만 노출 (판매 딜러를 특정할 수 있는 정보는 숨긴다)
    location: c.location?.split(/\s+/)[0],
    photos,
    status: status(c),
  };
}

function parseId(id: string): { source: string; num: string } | null {
  const m = /^([EK])(\d{4,12})$/i.exec(id);
  return m ? { source: PREFIX_SOURCE[m[1].toUpperCase()], num: m[2] } : null;
}

// --- provider -----------------------------------------------------------------

export const xapiProvider: InventoryProvider = {
  id: "xapi",

  async getCatalog(): Promise<InventoryCatalog> {
    const r = await raw();
    return {
      makes: r.makes,
      bodyTypes: toOptions(r.filters.body_styles),
      fuels: toOptions(r.filters.fuel_types),
      transmissions: toOptions(r.filters.transmissions),
      sorts: (Object.keys(r.sortMap) as SortKey[]).filter((k) => r.sortMap[k]),
      keyword: false,
      extended: false,
    };
  },

  async getModels(makeSlug) {
    return (await models(makeSlug)).options;
  },

  async search(f: SearchFilters, pageSize: number) {
    await syncPricingRate();
    const r = await raw();
    const limit = Math.min(pageSize, 50);
    const maxPage = Math.max(1, Math.floor(DEPTH_LIMIT / limit));
    const page = Math.min(f.page, maxPage);
    const model = f.make && f.model ? (await models(f.make)).valueOf.get(f.model) : undefined;

    const data = await api<ApiSearchResponse>(
      "v1/search",
      {
        source: SOURCE,
        lang: "en",
        currency: "krw",
        sale_type: "normal", // 리스·렌트 승계 매물 제외
        brand: f.make ? r.valueOf.get(`make:${f.make}`) : undefined,
        model,
        body_style: f.body ? r.valueOf.get(`body:${f.body}`) : undefined,
        fuel_type: f.fuel ? r.valueOf.get(`fuel:${f.fuel}`) : undefined,
        transmission: f.trans ? r.valueOf.get(`trans:${f.trans}`) : undefined,
        year_from: f.yearMin,
        year_to: f.yearMax,
        price_min: f.priceMin ? usdToKrw(f.priceMin) : undefined,
        price_max: f.priceMax ? usdToKrw(f.priceMax) : undefined,
        mileage_max: f.kmMax,
        sort: r.sortMap[f.sort],
        page,
        limit,
      },
      TTL.search,
    );
    if (!data) return { items: [], total: 0, page: 1, pageCount: 1 };
    const total = data.total_count;
    return {
      items: data.results.map((c) => toVehicle(c)),
      total,
      page,
      pageCount: Math.max(1, Math.min(maxPage, Math.ceil(total / limit))),
    };
  },

  async getVehicle(id) {
    await syncPricingRate();
    const parsed = parseId(id);
    if (!parsed) return undefined;
    const car = await api<ApiCar>(`v1/cars/${parsed.num}`, { source: parsed.source, lang: "en" }, TTL.vehicle);
    if (!car) return undefined;
    // 리스·렌트 승계 매물은 판매가가 아니므로 노출하지 않는다
    if (car.sale_type && car.sale_type !== "normal") return undefined;
    return toVehicle({ ...car, source: car.source ?? parsed.source });
  },

  async similar(v, limit) {
    await syncPricingRate();
    const parsed = parseId(v.id);
    if (parsed?.source === "encar") {
      try {
        const list = await api<ApiCarSummary[]>(`v1/cars/${parsed.num}/similar`, { source: "encar", limit, lang: "en" }, TTL.vehicle);
        if (list?.length) return list.map((c) => toVehicle({ ...c, source: "encar" }));
      } catch {
        // 아래 대체 검색으로 진행
      }
    }
    const res = await this.search({ make: v.makeSlug, model: v.modelSlug, sort: "newest", page: 1 }, limit + 1);
    return res.items.filter((o) => o.id !== v.id).slice(0, limit);
  },

  async sitemapVehicles(limit) {
    const out: Pick<Vehicle, "slug" | "makeSlug" | "modelSlug">[] = [];
    for (let page = 1; out.length < limit && page <= 10; page++) {
      const res = await this.search({ sort: "newest", page }, 50);
      out.push(...res.items.map(({ slug, makeSlug, modelSlug }) => ({ slug, makeSlug, modelSlug })));
      if (page >= res.pageCount) break;
    }
    return out.slice(0, limit);
  },
};
