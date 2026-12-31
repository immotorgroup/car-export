import { DRIVES, SORT_LABELS, type InventoryCatalog, type ModelOption, type Option, type SearchFilters } from "@/lib/inventory/types";
import { MakeModelSelect } from "./MakeModelSelect";

const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 2010 + 1 }, (_, i) => THIS_YEAR - i);
const PRICES = [3000, 5000, 7500, 10000, 15000, 20000, 30000, 40000, 60000];
const CCS = [1000, 1500, 1600, 2000, 2500, 3000];
const SEATS = [5, 7, 9, 11];
const KMS = [30000, 50000, 80000, 100000, 150000, 200000];

/**
 * 검색 폼. 일반 GET 폼이라 자바스크립트 없이도 동작하고,
 * 결과 URL을 그대로 공유·북마크할 수 있다.
 */
interface Props {
  f?: Partial<SearchFilters>;
  catalog: InventoryCatalog;
  /** 선택된 제조사의 모델 목록 */
  models?: ModelOption[];
  compact?: boolean;
}

const OptionList = ({ options }: { options: Option[] }) =>
  options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>);

export function SearchForm({ f, catalog, models = [], compact = false }: Props) {
  return (
    <form action="/cars" method="get" className={compact ? "search search--compact" : "search"} role="search">
      {catalog.keyword && (
        <label className="field field--wide">
          <span>Keyword</span>
          <input type="search" name="q" defaultValue={f?.q} placeholder="e.g. Palisade 2021, Stock #" maxLength={60} />
        </label>
      )}
      <MakeModelSelect makes={catalog.makes} make={f?.make} model={f?.model} initialModels={models} />
      <label className="field">
        <span>Vehicle type</span>
        <select name="body" defaultValue={f?.body ?? ""}>
          <option value="">Any</option>
          <OptionList options={catalog.bodyTypes} />
        </select>
      </label>
      {!compact && (
        <>
          <label className="field">
            <span>Fuel</span>
            <select name="fuel" defaultValue={f?.fuel ?? ""}>
              <option value="">Any</option>
              <OptionList options={catalog.fuels} />
            </select>
          </label>
          <label className="field">
            <span>Transmission</span>
            <select name="trans" defaultValue={f?.trans ?? ""}>
              <option value="">Any</option>
              <OptionList options={catalog.transmissions} />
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
              {KMS.map((k) => <option key={k} value={k}>{`${k.toLocaleString("en-US")} km`}</option>)}
            </select>
          </label>
          {catalog.extended && (
            <>
              <label className="field">
                <span>Drive</span>
                <select name="drive" defaultValue={f?.drive ?? ""}>
                  <option value="">Any</option>
                  <OptionList options={DRIVES} />
                </select>
              </label>
              <label className="field">
                <span>Engine size</span>
                <select name="ccMax" defaultValue={f?.ccMax ?? ""}>
                  <option value="">Any</option>
                  {CCS.map((c) => <option key={c} value={c}>{`Up to ${c.toLocaleString("en-US")} cc`}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Seats</span>
                <select name="seatsMin" defaultValue={f?.seatsMin ?? ""}>
                  <option value="">Any</option>
                  {SEATS.map((n) => <option key={n} value={n}>{`${n} or more`}</option>)}
                </select>
              </label>
              <label className="search__check"><input type="checkbox" name="deal" value="1" defaultChecked={Boolean(f?.deal)} /> Price reduced only</label>
            </>
          )}
          <label className="field">
            <span>Sort by</span>
            <select name="sort" defaultValue={f?.sort ?? "newest"}>
              {catalog.sorts.map((s) => <option key={s} value={s}>{SORT_LABELS[s]}</option>)}
            </select>
          </label>
        </>
      )}
      <div className="search__actions">
        <button type="submit" className="btn btn--accent">Search cars</button>
        {!compact && <a href="/cars" className="btn btn--ghost">Reset</a>}
      </div>
    </form>
  );
}
