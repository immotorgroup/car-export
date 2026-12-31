import type { InventoryCatalog } from "@/lib/inventory/types";
import { MakeModelSelect } from "./MakeModelSelect";

const PRICES = [3000, 5000, 7500, 10000, 15000, 20000, 30000];
const YEARS = Array.from({ length: 12 }, (_, i) => new Date().getFullYear() - i);

/** 헤더 아래 한 줄 빠른 검색. 모든 페이지에서 바로 차를 찾게 한다. */
export function QuickSearch({ catalog }: { catalog: InventoryCatalog }) {
  if (!catalog.makes.length) return null;
  return (
    <div className="quick-search">
      <form action="/cars" method="get" role="search" className="container quick-search__form">
        {catalog.keyword && (
          <label className="field quick-search__q">
            <span className="sr-only">Keyword</span>
            <input type="search" name="q" placeholder="Search model or Stock #" maxLength={60} />
          </label>
        )}
        <MakeModelSelect makes={catalog.makes} initialModels={[]} />
        <label className="field">
          <span>Max price</span>
          <select name="priceMax" defaultValue="">
            <option value="">Any price</option>
            {PRICES.map((p) => <option key={p} value={p}>{`Under $${p.toLocaleString("en-US")}`}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Year from</span>
          <select name="yearMin" defaultValue="">
            <option value="">Any year</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}+</option>)}
          </select>
        </label>
        <div className="quick-search__actions">
          <button type="submit" className="btn btn--accent">Search</button>
          <a href="/cars" className="quick-search__more">More filters</a>
        </div>
      </form>
    </div>
  );
}
