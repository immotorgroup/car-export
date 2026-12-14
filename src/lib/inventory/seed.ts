import "server-only";
import { BODY_TYPES, FUEL_TYPES, LABELS, MAKES, TRANSMISSIONS } from "../catalog";
import {
  SORTS,
  slugify,
  vehicleSlug,
  type InventoryProvider,
  type SearchFilters,
  type SortKey,
  type Vehicle,
} from "./types";

// 결정적 난수로 만든 샘플 재고 600대. 외부 API 키 없이 개발·데모할 때 쓴다.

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
const strip = (s: string) => s.replace(/\s*\(.*\)$/, "");

type SeedVehicle = Vehicle & { _body: string; _fuel: string; _trans: string };

function generate(count: number): SeedVehicle[] {
  const rnd = mulberry32(20261214);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
  const allModels = MAKES.flatMap((make) => make.models.map((model) => ({ make, model })));
  const now = Date.UTC(2026, 11, 14);
  const out: SeedVehicle[] = [];

  for (let i = 0; i < count; i++) {
    const { make, model } = pick(allModels);
    const year = model.years[0] + Math.floor(rnd() * (model.years[1] - model.years[0] + 1));
    const age = 2026 - year;
    const fuel = pick(model.fuels);
    const mileageKm = Math.round((age * (9000 + rnd() * 14000) + rnd() * 8000) / 100) * 100;
    const depreciation = Math.max(0.18, 0.88 ** age - mileageKm / 1_500_000);
    const priceUsd = Math.max(1500, Math.round((model.basePrice * depreciation * (0.9 + rnd() * 0.2)) / 50) * 50);
    const engineCc = fuel === "electric" ? 0 : pick(model.engineCc.filter((c) => c > 0)) ?? 1998;
    const trans = model.body === "truck" && rnd() < 0.4 ? "manual" : TRANSMISSIONS[0];
    const trim = pick(model.trims);
    const id = `KA${10001 + i}`;
    const drive =
      model.body === "suv" || model.body === "truck"
        ? rnd() < 0.5 ? "AWD" : model.body === "truck" ? "RWD" : "FWD"
        : make.origin === "imported" && rnd() < 0.5 ? "RWD" : "FWD";
    const base = { id, year, makeSlug: make.slug, modelSlug: model.slug, trim };

    out.push({
      ...base,
      slug: vehicleSlug(base),
      make: strip(make.name),
      model: strip(model.name),
      mileageKm,
      priceUsd,
      fuel: LABELS.fuel[fuel],
      transmission: LABELS.transmission[trans],
      body: LABELS.body[model.body],
      color: pick(COLORS),
      engineCc,
      seats: model.seats,
      drive,
      accidentFree: rnd() < 0.7,
      options: OPTIONS.filter(() => rnd() < 0.45),
      location: pick(LOCATIONS),
      listedAt: new Date(now - Math.floor(rnd() * 60) * 86_400_000).toISOString(),
      photos: [],
      status: "available",
      _body: model.body,
      _fuel: fuel,
      _trans: trans,
    });
  }
  return out;
}

let cache: SeedVehicle[] | null = null;
const inventory = () => (cache ??= generate(600));

function matches(v: SeedVehicle, f: SearchFilters): boolean {
  if (f.make && v.makeSlug !== f.make) return false;
  if (f.model && v.modelSlug !== f.model) return false;
  if (f.body && v._body !== f.body) return false;
  if (f.fuel && v._fuel !== f.fuel) return false;
  if (f.trans && v._trans !== f.trans) return false;
  if (f.yearMin && v.year < f.yearMin) return false;
  if (f.yearMax && v.year > f.yearMax) return false;
  if (f.priceMin && (v.priceUsd ?? 0) < f.priceMin) return false;
  if (f.priceMax && (v.priceUsd ?? Infinity) > f.priceMax) return false;
  if (f.kmMax && v.mileageKm > f.kmMax) return false;
  if (f.q) {
    const hay = `${v.id} ${v.year} ${v.make} ${v.model} ${v.trim} ${v.color}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  return true;
}

const comparators: Record<SortKey, (a: Vehicle, b: Vehicle) => number> = {
  newest: (a, b) => (b.listedAt ?? "").localeCompare(a.listedAt ?? "") || a.id.localeCompare(b.id),
  price_asc: (a, b) => (a.priceUsd ?? 0) - (b.priceUsd ?? 0),
  price_desc: (a, b) => (b.priceUsd ?? 0) - (a.priceUsd ?? 0),
  year_desc: (a, b) => b.year - a.year || a.mileageKm - b.mileageKm,
  km_asc: (a, b) => a.mileageKm - b.mileageKm,
};

const toOptions = <T extends string>(values: readonly T[], labels: Record<T, string>) =>
  values.map((value) => ({ value, label: labels[value] }));

export const seedProvider: InventoryProvider = {
  id: "seed",

  async getCatalog() {
    return {
      makes: MAKES.map((m) => ({ slug: m.slug, name: m.name, group: m.origin === "korean" ? "korean" : "imported" })),
      bodyTypes: toOptions(BODY_TYPES, LABELS.body),
      fuels: toOptions(FUEL_TYPES, LABELS.fuel),
      transmissions: toOptions(TRANSMISSIONS, LABELS.transmission),
      sorts: [...SORTS],
      keyword: true,
    };
  },

  async getModels(makeSlug) {
    return MAKES.find((m) => m.slug === makeSlug)?.models.map((m) => ({ slug: m.slug, name: m.name })) ?? [];
  },

  async search(f, pageSize) {
    const all = inventory().filter((v) => matches(v, f)).sort(comparators[f.sort]);
    const pageCount = Math.max(1, Math.ceil(all.length / pageSize));
    const page = Math.min(f.page, pageCount);
    return { items: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageCount };
  },

  async getVehicle(id) {
    return inventory().find((v) => v.id === id.toUpperCase());
  },

  async similar(v, limit) {
    return inventory()
      .filter((o) => o.id !== v.id && (o.modelSlug === v.modelSlug || o.body === v.body))
      .sort(
        (a, b) =>
          Number(b.modelSlug === v.modelSlug) - Number(a.modelSlug === v.modelSlug) ||
          Math.abs((a.priceUsd ?? 0) - (v.priceUsd ?? 0)) - Math.abs((b.priceUsd ?? 0) - (v.priceUsd ?? 0)),
      )
      .slice(0, limit);
  },

  async makeCounts() {
    const map = new Map<string, number>();
    for (const v of inventory()) map.set(v.makeSlug, (map.get(v.makeSlug) ?? 0) + 1);
    return map;
  },

  async sitemapVehicles(limit) {
    return inventory().slice(0, limit).map(({ slug, listedAt }) => ({ slug, listedAt }));
  },
};

export { slugify };
