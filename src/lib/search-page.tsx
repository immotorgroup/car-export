import type { Metadata } from "next";
import Link from "next/link";
import { DestinationPicker } from "@/components/DestinationPicker";
import { notFound, permanentRedirect } from "next/navigation";
import {
  InventoryUnavailableError,
  getCatalog,
  getModels,
  isSampleInventory,
  searchVehicles,
  type InventoryCatalog,
  type ModelOption,
  type SearchFilters,
  type SearchResult,
} from "@/lib/inventory";
import { buildSearchUrl, hasExtraFilters, nonCanonicalTarget, parseFilters, type RawParams } from "@/lib/search-url";
import { formatNumber } from "@/lib/format";
import { site, absoluteUrl } from "@/lib/site";
import { SearchForm } from "@/components/SearchForm";
import { VehicleCard } from "@/components/VehicleCard";
import { SampleNotice } from "@/components/SampleNotice";
import { Pagination } from "@/components/Pagination";
import { JsonLd } from "@/components/JsonLd";
import { FilterPanel } from "@/components/FilterPanel";

export interface SearchContext {
  f: SearchFilters;
  catalog: InventoryCatalog;
  models: ModelOption[];
  raw: RawParams;
  pathname: string;
}

/**
 * 세 검색 경로(/cars, /cars/[make], /cars/[make]/[model]) 공용:
 * 경로 값 검증 → 필터 파싱. 존재하지 않는 제조사/모델이면 404.
 */
export async function resolveSearch(
  rawIn: RawParams,
  path: { make?: string; model?: string } = {},
): Promise<SearchContext> {
  const catalog = await getCatalog();
  const raw = { ...rawIn };
  if (path.make) {
    delete raw.make;
    delete raw.model;
    if (!catalog.makes.some((m) => m.slug === path.make)) notFound();
  }
  const makeSlug = path.make ?? (typeof raw.make === "string" ? raw.make.toLowerCase() : undefined);
  const models = makeSlug && catalog.makes.some((m) => m.slug === makeSlug) ? await getModels(makeSlug) : [];
  if (path.model && !models.some((m) => m.slug === path.model)) notFound();

  const f = parseFilters(raw, catalog, () => models, path);
  const pathname = path.make ? `/cars/${path.make}${path.model ? `/${path.model}` : ""}` : "/cars";
  return { f, catalog, models, raw, pathname };
}

/** 정규화되지 않은 URL이면 정규화된 URL로 308 리다이렉트 */
export function redirectIfNonCanonical(ctx: SearchContext) {
  const target = nonCanonicalTarget(ctx.pathname, ctx.raw, ctx.f);
  if (target) permanentRedirect(target);
}

/** 검색 결과 페이지 제목 (H1, title 공용) */
export function searchHeading({ f, catalog, models }: Pick<SearchContext, "f" | "catalog" | "models">): string {
  const make = catalog.makes.find((m) => m.slug === f.make);
  const model = models.find((m) => m.slug === f.model);
  const body = catalog.bodyTypes.find((b) => b.value === f.body);
  const subject = make && model ? `${make.name} ${model.name}` : make ? make.name : body ? body.label : "";
  return subject ? `${subject} for export` : "Used cars from Korea for export";
}

async function safeSearch(f: SearchFilters): Promise<SearchResult | null> {
  try {
    return await searchVehicles(f);
  } catch (e) {
    if (e instanceof InventoryUnavailableError) return null;
    throw e;
  }
}

/**
 * 검색 페이지 메타데이터 정책
 * - /cars, /cars/{make}, /cars/{make}/{model} (+page) : index, 자기 자신 canonical
 * - 그 외 필터/정렬 조합 : noindex,follow + 대표 랜딩 페이지 canonical
 */
export async function searchMetadata(ctx: SearchContext): Promise<Metadata> {
  const { f } = ctx;
  const result = await safeSearch(f);
  const total = result?.total ?? 0;
  const heading = searchHeading(ctx);
  const landing = buildSearchUrl({ make: f.make, model: f.model });
  const sample = await isSampleInventory();
  const indexable = !sample && !hasExtraFilters(f) && f.sort === "newest" && total > 0;
  const canonical = indexable ? buildSearchUrl({ make: f.make, model: f.model, page: f.page }) : landing;
  const pageSuffix = f.page > 1 ? ` – Page ${f.page}` : "";
  const subject = heading.replace(/ for export$/, "").replace(/^Used cars from Korea$/, "used cars");

  return {
    title: `${heading}${pageSuffix}`,
    description: `Browse ${total && !sample ? `${formatNumber(total)} ` : ""}${subject} available in South Korea. We buy on your behalf, inspect on site and ship worldwide – ${site.name}.`,
    alternates: { canonical },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title: heading, url: absoluteUrl(canonical) },
  };
}

export async function SearchView({ ctx }: { ctx: SearchContext }) {
  const { f, catalog, models } = ctx;
  const result = await safeSearch(f);
  const heading = searchHeading(ctx);
  const make = catalog.makes.find((m) => m.slug === f.make);
  const model = models.find((m) => m.slug === f.model);

  const crumbs = [
    { name: "Home", url: "/" },
    { name: "Cars", url: "/cars" },
    ...(make ? [{ name: make.name, url: `/cars/${make.slug}` }] : []),
    ...(make && model ? [{ name: model.name, url: `/cars/${make.slug}/${model.slug}` }] : []),
  ];
  const sample = await isSampleInventory();
  const activeCount = (["q", "make", "model", "body", "fuel", "trans", "yearMin", "yearMax", "priceMin", "priceMax", "kmMax", "drive", "ccMax", "seatsMin", "deal"] as const)
    .filter((k) => f[k] !== undefined).length;

  return (
    <div className="container search-page">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.url) })),
        }}
      />
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol>
          {crumbs.map((c, i) => (
            <li key={c.url} {...(i > 1 && { className: "notranslate", translate: "no" as const })}>
              {i === crumbs.length - 1 ? <span aria-current="page">{c.name}</span> : <Link href={c.url}>{c.name}</Link>}
            </li>
          ))}
        </ol>
      </nav>

      <div className="search-layout">
        <aside className="search-layout__filters" aria-label="Filters">
          <FilterPanel activeCount={activeCount}>
            <SearchForm f={f} catalog={catalog} models={models} />
          </FilterPanel>
        </aside>

        <section className="search-layout__results" aria-labelledby="results-heading">
          <header className="results-header">
            <h1 id="results-heading">{heading}</h1>
            {result && (
              <p aria-live="polite">
                {`${formatNumber(result.total)} ${sample ? "example listings" : result.total === 1 ? "vehicle found" : "vehicles found"}${result.pageCount > 1 ? ` · page ${result.page} of ${formatNumber(result.pageCount)}` : ""}`}
              </p>
            )}
          </header>
          {sample && <SampleNotice />}
          <DestinationPicker compact />

          {make && !model && models.length > 0 && (
            <nav className="chips" aria-label={`${make.name} models`}>
              {models.map((md) => (
                <Link key={md.slug} href={`/cars/${make.slug}/${md.slug}`} className="chip notranslate" translate="no">{md.name}</Link>
              ))}
            </nav>
          )}

          {!result ? (
            <div className="empty" role="alert">
              <h2>Inventory is temporarily unavailable</h2>
              <p>Please try again in a few minutes, or <Link href="/contact">tell us what you are looking for</Link>.</p>
            </div>
          ) : result.items.length ? (
            <div className="grid">
              {result.items.map((v, i) => <VehicleCard key={v.id} v={v} priority={i < 3} />)}
            </div>
          ) : (
            <div className="empty">
              <h2>No vehicles match these filters</h2>
              <p>
                Try widening the price or year range, or <Link href="/contact">send us a request</Link> — we can
                source the exact car from Korean auctions and dealers.
              </p>
            </div>
          )}

          {result && <Pagination f={f} page={result.page} pageCount={result.pageCount} />}
        </section>
      </div>
    </div>
  );
}
