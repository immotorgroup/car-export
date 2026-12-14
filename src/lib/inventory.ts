import "server-only";
import {
  MAKES,
  TRANSMISSIONS,
  type BodyType,
  type FuelType,
  type Transmission,
  type SortKey,
} from "./catalog";

export interface Vehicle {
  id: string;
  /** URL 경로용: /vehicle/{slug} */
  slug: string;
  makeSlug: string;
  make: string;
  modelSlug: string;
  model: string;
  trim: string;
  year: number;
  mileageKm: number;
  priceUsd: number;
  fuel: FuelType;
  transmission: Transmission;
  body: BodyType;
  color: string;
  engineCc: number;
  seats: number;
  drive: "FWD" | "RWD" | "AWD" | "4WD";
  accidentFree: boolean;
  options: string[];
  location: string;
  listedAt: string;
  /** 사진 URL 목록. 비어 있으면 화면에서 플레이스홀더를 그린다. */
  photos: string[];
}

export function vehicleTitle(v: Pick<Vehicle, "year" | "make" | "model" | "trim">): string {
  return `${v.year} ${v.make} ${v.model} ${v.trim}`;
}

// ---------------------------------------------------------------------------
// 시드 데이터: 결정적 난수로 생성해 빌드마다 같은 재고가 나오게 한다.
// 실제 재고 DB/API가 준비되면 loadInventory()만 교체하면 된다.
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLORS = ["White", "Black", "Silver", "Gray", "Blue", "Red", "Pearl White", "Dark Gray"];
const OPTIONS = [
  "Navigation", "Rear camera", "360° camera", "Sunroof", "Leather seats", "Heated seats",
  "Ventilated seats", "Smart key", "Adaptive cruise control", "Lane keeping assist",
  "Blind spot monitor", "Power tailgate", "Apple CarPlay / Android Auto", "LED headlamps",
];
const LOCATIONS = ["Incheon", "Seoul", "Gyeonggi"];
const SLUG_UNSAFE = /[^a-z0-9]+/g;

function slugify(s: string) {
  return s.toLowerCase().replace(SLUG_UNSAFE, "-").replace(/^-|-$/g, "");
}

function generate(count: number): Vehicle[] {
  const rnd = mulberry32(20261214);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
  const allModels = MAKES.flatMap((make) => make.models.map((model) => ({ make, model })));
  const now = Date.UTC(2026, 11, 14);
  const out: Vehicle[] = [];

  for (let i = 0; i < count; i++) {
    const { make, model } = pick(allModels);
    const year = model.years[0] + Math.floor(rnd() * (model.years[1] - model.years[0] + 1));
    const age = 2026 - year;
    const fuel = pick(model.fuels);
    const mileageKm = Math.round((age * (9000 + rnd() * 14000) + rnd() * 8000) / 100) * 100;
    const depreciation = Math.max(0.18, 0.88 ** age - mileageKm / 1_500_000);
    const priceUsd = Math.max(1500, Math.round((model.basePrice * depreciation * (0.9 + rnd() * 0.2)) / 50) * 50);
    const engineCc = fuel === "electric" ? 0 : pick(model.engineCc.filter((c) => c > 0)) ?? 1998;
    const transmission: Transmission =
      model.body === "truck" && rnd() < 0.4 ? "manual" : (TRANSMISSIONS[0] as Transmission);
    const trim = pick(model.trims);
    const id = `KA${(10001 + i).toString()}`;
    const drive =
      model.body === "suv" || model.body === "truck"
        ? (rnd() < 0.5 ? "AWD" : model.body === "truck" ? "RWD" : "FWD")
        : make.origin === "imported" && rnd() < 0.5 ? "RWD" : "FWD";
    const options = OPTIONS.filter(() => rnd() < 0.45);

    out.push({
      id,
      slug: `${id.toLowerCase()}-${year}-${make.slug}-${model.slug}-${slugify(trim)}`,
      makeSlug: make.slug,
      make: make.name.replace(/\s*\(.*\)$/, ""),
      modelSlug: model.slug,
      model: model.name.replace(/\s*\(.*\)$/, ""),
      trim,
      year,
      mileageKm,
      priceUsd,
      fuel,
      transmission,
      body: model.body,
      color: pick(COLORS),
      engineCc,
      seats: model.seats,
      drive,
      accidentFree: rnd() < 0.7,
      options,
      location: pick(LOCATIONS),
      listedAt: new Date(now - Math.floor(rnd() * 60) * 86_400_000).toISOString(),
      photos: [],
    });
  }
  return out;
}

let cache: Vehicle[] | null = null;

/** 재고 데이터 소스. 나중에 DB 조회로 바꿀 지점. */
export function loadInventory(): Vehicle[] {
  if (!cache) cache = generate(600);
  return cache;
}

// ---------------------------------------------------------------------------
// 검색
// ---------------------------------------------------------------------------

export interface SearchFilters {
  q?: string;
  make?: string;
  model?: string;
  body?: BodyType;
  fuel?: FuelType;
  trans?: Transmission;
  yearMin?: number;
  yearMax?: number;
  priceMin?: number;
  priceMax?: number;
  kmMax?: number;
  sort: SortKey;
  page: number;
}

export const PAGE_SIZE = 24;

function matches(v: Vehicle, f: SearchFilters): boolean {
  if (f.make && v.makeSlug !== f.make) return false;
  if (f.model && v.modelSlug !== f.model) return false;
  if (f.body && v.body !== f.body) return false;
  if (f.fuel && v.fuel !== f.fuel) return false;
  if (f.trans && v.transmission !== f.trans) return false;
  if (f.yearMin && v.year < f.yearMin) return false;
  if (f.yearMax && v.year > f.yearMax) return false;
  if (f.priceMin && v.priceUsd < f.priceMin) return false;
  if (f.priceMax && v.priceUsd > f.priceMax) return false;
  if (f.kmMax && v.mileageKm > f.kmMax) return false;
  if (f.q) {
    const hay = `${v.id} ${v.year} ${v.make} ${v.model} ${v.trim} ${v.color}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  return true;
}

const comparators: Record<SortKey, (a: Vehicle, b: Vehicle) => number> = {
  newest: (a, b) => b.listedAt.localeCompare(a.listedAt) || a.id.localeCompare(b.id),
  price_asc: (a, b) => a.priceUsd - b.priceUsd,
  price_desc: (a, b) => b.priceUsd - a.priceUsd,
  year_desc: (a, b) => b.year - a.year || a.mileageKm - b.mileageKm,
  km_asc: (a, b) => a.mileageKm - b.mileageKm,
};

export interface SearchResult {
  items: Vehicle[];
  total: number;
  page: number;
  pageCount: number;
}

export function searchVehicles(f: SearchFilters): SearchResult {
  const all = loadInventory().filter((v) => matches(v, f)).sort(comparators[f.sort]);
  const pageCount = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const page = Math.min(f.page, pageCount);
  return {
    items: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: all.length,
    page,
    pageCount,
  };
}

export function getVehicleBySlug(slug: string): Vehicle | undefined {
  // slug 앞부분(id)만 맞으면 찾고, 페이지에서 정식 slug로 리다이렉트한다.
  const id = slug.split("-")[0]?.toUpperCase();
  return loadInventory().find((v) => v.id === id);
}

export function countBy<K extends keyof Vehicle>(key: K): Map<Vehicle[K], number> {
  const map = new Map<Vehicle[K], number>();
  for (const v of loadInventory()) map.set(v[key], (map.get(v[key]) ?? 0) + 1);
  return map;
}

export function similarVehicles(v: Vehicle, limit = 4): Vehicle[] {
  return loadInventory()
    .filter((o) => o.id !== v.id && (o.modelSlug === v.modelSlug || o.body === v.body))
    .sort((a, b) => Number(b.modelSlug === v.modelSlug) - Number(a.modelSlug === v.modelSlug) || Math.abs(a.priceUsd - v.priceUsd) - Math.abs(b.priceUsd - v.priceUsd))
    .slice(0, limit);
}
