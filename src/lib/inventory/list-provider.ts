import "server-only";
import { BODY_TYPES, FUEL_TYPES, LABELS, MAKES, TRANSMISSIONS } from "../catalog";
import { SORTS, saving, type InventoryProvider, type MakeOption, type ModelOption, type SearchFilters, type SortKey, type Vehicle } from "./types";

const labelOf = (labels: Record<string, string>, value: string) => labels[value];

function matches(v: Vehicle, f: SearchFilters): boolean {
  if (f.make && v.makeSlug !== f.make) return false;
  if (f.model && v.modelSlug !== f.model) return false;
  if (f.body && v.body !== labelOf(LABELS.body, f.body)) return false;
  if (f.fuel && v.fuel !== labelOf(LABELS.fuel, f.fuel)) return false;
  if (f.trans && v.transmission !== labelOf(LABELS.transmission, f.trans)) return false;
  if (f.yearMin && v.year < f.yearMin) return false;
  if (f.yearMax && v.year > f.yearMax) return false;
  if (f.priceMin && (v.priceUsd ?? 0) < f.priceMin) return false;
  if (f.priceMax && (v.priceUsd ?? Infinity) > f.priceMax) return false;
  if (f.kmMax && v.mileageKm > f.kmMax) return false;
  if (f.drive && (!v.drive || (v.drive === "AWD") !== (f.drive === "4wd"))) return false;
  if (f.ccMax && (v.engineCc ?? Infinity) > f.ccMax) return false;
  if (f.seatsMin && (v.seats ?? 0) < f.seatsMin) return false;
  if (f.deal && !saving(v)) return false;
  if (f.q) {
    const hay = `${v.id} ${v.year} ${v.make} ${v.model} ${v.trim ?? ""} ${v.color ?? ""}`.toLowerCase();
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

const addMissing = <T extends { slug: string }>(base: T[], extra: T[]): T[] => {
  const seen = new Set(base.map((x) => x.slug));
  return [...base, ...extra.filter((x) => !seen.has(x.slug) && seen.add(x.slug))];
};

/**
 * 메모리에 있는 차량 목록으로 동작하는 데이터 소스 (예시 재고·자체 등록 매물 공용).
 * 판매된 차는 검색에서 빠지지만 상세 주소로는 계속 열린다.
 */
export function createListProvider(id: string, load: () => Promise<Vehicle[]>): InventoryProvider {
  const onSale = async () => (await load()).filter((v) => v.status !== "sold");

  return {
    id,

    async getCatalog() {
      const base: MakeOption[] = MAKES.map((m) => ({ slug: m.slug, name: m.name, group: m.origin }));
      const extra: MakeOption[] = (await onSale()).map((v) => ({ slug: v.makeSlug, name: v.make, group: "imported" }));
      return {
        makes: addMissing(base, extra),
        bodyTypes: toOptions(BODY_TYPES, LABELS.body),
        fuels: toOptions(FUEL_TYPES, LABELS.fuel),
        transmissions: toOptions(TRANSMISSIONS, LABELS.transmission),
        sorts: [...SORTS],
        keyword: true,
        extended: true,
      };
    },

    async getModels(makeSlug) {
      const base: ModelOption[] = MAKES.find((m) => m.slug === makeSlug)?.models.map((m) => ({ slug: m.slug, name: m.name })) ?? [];
      const extra = (await onSale()).filter((v) => v.makeSlug === makeSlug).map((v) => ({ slug: v.modelSlug, name: v.model }));
      return addMissing(base, extra);
    },

    async search(f, pageSize) {
      const all = (await onSale()).filter((v) => matches(v, f)).sort(comparators[f.sort]);
      const pageCount = Math.max(1, Math.ceil(all.length / pageSize));
      const page = Math.min(f.page, pageCount);
      return { items: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageCount };
    },

    async getVehicle(vehicleId) {
      return (await load()).find((v) => v.id === vehicleId.toUpperCase());
    },

    async similar(v, limit) {
      return (await onSale())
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
      for (const v of await onSale()) map.set(v.makeSlug, (map.get(v.makeSlug) ?? 0) + 1);
      return map;
    },

    async sitemapVehicles(limit) {
      return (await onSale()).sort(comparators.newest).slice(0, limit);
    },
  };
}
