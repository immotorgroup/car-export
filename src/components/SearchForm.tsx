import { BODY_TYPES, FUEL_TYPES, LABELS, SORTS, TRANSMISSIONS } from "@/lib/catalog";
import type { SearchFilters } from "@/lib/inventory";
import { MakeModelSelect } from "./MakeModelSelect";

const YEARS = Array.from({ length: 2026 - 2010 + 1 }, (_, i) => 2026 - i);
const PRICES = [3000, 5000, 7500, 10000, 15000, 20000, 30000, 40000, 60000];
const KMS = [30000, 50000, 80000, 100000, 150000, 200000];

/**
 * 검색 폼. 일반 GET 폼이라 자바스크립트 없이도 동작하고,
 * 결과 URL을 그대로 공유·북마크할 수 있다.
 */
export function SearchForm({ f, compact = false }: { f?: Partial<SearchFilters>; compact?: boolean }) {
  return (
    <form action="/cars" method="get" className={compact ? "search search--compact" : "search"} role="search">
      <label className="field field--wide">
        <span>Keyword</span>
        <input type="search" name="q" defaultValue={f?.q} placeholder="e.g. Palisade 2021, Stock #" maxLength={60} />
      </label>
      <MakeModelSelect make={f?.make} model={f?.model} />
      <label className="field">
        <span>Body type</span>
        <select name="body" defaultValue={f?.body ?? ""}>
          <option value="">Any</option>
          {BODY_TYPES.map((b) => <option key={b} value={b}>{LABELS.body[b]}</option>)}
        </select>
      </label>
      {!compact && (
        <>
          <label className="field">
            <span>Fuel</span>
            <select name="fuel" defaultValue={f?.fuel ?? ""}>
              <option value="">Any</option>
              {FUEL_TYPES.map((x) => <option key={x} value={x}>{LABELS.fuel[x]}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Transmission</span>
            <select name="trans" defaultValue={f?.trans ?? ""}>
              <option value="">Any</option>
              {TRANSMISSIONS.map((x) => <option key={x} value={x}>{LABELS.transmission[x]}</option>)}
            </select>
          </label>
          <fieldset className="field field--range">
            <legend>Year</legend>
            <select name="yearMin" defaultValue={f?.yearMin ?? ""} aria-label="Year from">
              <option value="">From</option>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <select name="yearMax" defaultValue={f?.yearMax ?? ""} aria-label="Year to">
              <option value="">To</option>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </fieldset>
          <fieldset className="field field--range">
            <legend>Price (USD)</legend>
            <select name="priceMin" defaultValue={f?.priceMin ?? ""} aria-label="Minimum price">
              <option value="">Min</option>
              {PRICES.map((p) => <option key={p} value={p}>${p.toLocaleString("en-US")}</option>)}
            </select>
            <select name="priceMax" defaultValue={f?.priceMax ?? ""} aria-label="Maximum price">
              <option value="">Max</option>
              {PRICES.map((p) => <option key={p} value={p}>${p.toLocaleString("en-US")}</option>)}
            </select>
          </fieldset>
          <label className="field">
            <span>Max mileage</span>
            <select name="kmMax" defaultValue={f?.kmMax ?? ""}>
              <option value="">Any</option>
              {KMS.map((k) => <option key={k} value={k}>{k.toLocaleString("en-US")} km</option>)}
            </select>
          </label>
          <label className="field">
            <span>Sort by</span>
            <select name="sort" defaultValue={f?.sort ?? "newest"}>
              {SORTS.map((s) => <option key={s} value={s}>{LABELS.sort[s]}</option>)}
            </select>
          </label>
        </>
      )}
      <div className="search__actions">
        <button type="submit" className="btn btn--primary">Search cars</button>
        {!compact && <a href="/cars" className="btn btn--ghost">Reset</a>}
      </div>
    </form>
  );
}
