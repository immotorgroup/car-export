import type { Metadata } from "next";
import Link from "next/link";
import { LABELS, findMake, findModel } from "@/lib/catalog";
import { searchVehicles, type SearchFilters } from "@/lib/inventory";
import { buildSearchUrl, hasExtraFilters } from "@/lib/search-url";
import { formatNumber } from "@/lib/format";
import { site, absoluteUrl } from "@/lib/site";
import { SearchForm } from "@/components/SearchForm";
import { VehicleCard } from "@/components/VehicleCard";
import { Pagination } from "@/components/Pagination";
import { JsonLd } from "@/components/JsonLd";
import { FilterPanel } from "@/components/FilterPanel";

/** 검색 결과 페이지 제목 (H1, title 공용) */
export function searchHeading(f: SearchFilters): string {
  const make = findMake(f.make);
  const model = findModel(make, f.model);
  const subject = model
    ? `${make!.name.replace(/\s*\(.*\)$/, "")} ${model.name}`
    : make
      ? make.name
      : f.body
        ? LABELS.body[f.body]
        : "Korean used cars";
  return `${subject} for export`;
}

/**
 * 검색 페이지 메타데이터 정책
 * - /cars, /cars/{make}, /cars/{make}/{model} (+page) : index, 자기 자신 canonical
 * - 그 외 필터/정렬 조합 : noindex,follow + 대표 랜딩 페이지 canonical
 *   → 필터 조합으로 생기는 수천 개 중복 URL이 색인되지 않는다.
 */
export function searchMetadata(f: SearchFilters, total: number): Metadata {
  const heading = searchHeading(f);
  const landing = buildSearchUrl({ make: f.make, model: f.model });
  const indexable = !hasExtraFilters(f) && f.sort === "newest" && total > 0;
  const canonical = indexable ? buildSearchUrl({ make: f.make, model: f.model, page: f.page }) : landing;
  const pageSuffix = f.page > 1 ? ` – Page ${f.page}` : "";

  return {
    title: `${heading}${pageSuffix}`,
    description: `Browse ${formatNumber(total)} ${heading.replace(/ for export$/, "")} in stock in South Korea. Inspected, with export documents and worldwide shipping by ${site.name}.`,
    alternates: { canonical },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title: heading, url: absoluteUrl(canonical) },
  };
}

function activeFilterCount(f: SearchFilters): number {
  const keys = ["q", "make", "model", "body", "fuel", "trans", "yearMin", "yearMax", "priceMin", "priceMax", "kmMax"] as const;
  return keys.filter((k) => f[k] !== undefined).length;
}

export function SearchView({ f }: { f: SearchFilters }) {
  const result = searchVehicles(f);
  const heading = searchHeading(f);
  const make = findMake(f.make);
  const model = findModel(make, f.model);

  const crumbs = [
    { name: "Home", url: "/" },
    { name: "Cars", url: "/cars" },
    ...(make ? [{ name: make.name, url: `/cars/${make.slug}` }] : []),
    ...(make && model ? [{ name: model.name, url: `/cars/${make.slug}/${model.slug}` }] : []),
  ];

  return (
    <div className="container search-page">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            item: absoluteUrl(c.url),
          })),
        }}
      />
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol>
          {crumbs.map((c, i) => (
            <li key={c.url}>
              {i === crumbs.length - 1 ? <span aria-current="page">{c.name}</span> : <Link href={c.url}>{c.name}</Link>}
            </li>
          ))}
        </ol>
      </nav>

      <div className="search-layout">
        <aside className="search-layout__filters" aria-label="Filters">
          <FilterPanel activeCount={activeFilterCount(f)}>
            <SearchForm f={f} />
          </FilterPanel>
        </aside>

        <section className="search-layout__results" aria-labelledby="results-heading">
          <header className="results-header">
            <h1 id="results-heading">{heading}</h1>
            <p aria-live="polite">
              <strong>{formatNumber(result.total)}</strong> vehicles found
              {result.pageCount > 1 && ` · page ${result.page} of ${result.pageCount}`}
            </p>
          </header>

          {make && !model && (
            <nav className="chips" aria-label={`${make.name} models`}>
              {make.models.map((md) => (
                <Link key={md.slug} href={`/cars/${make.slug}/${md.slug}`} className="chip">
                  {md.name}
                </Link>
              ))}
            </nav>
          )}

          {result.items.length ? (
            <div className="grid">
              {result.items.map((v, i) => (
                <VehicleCard key={v.id} v={v} priority={i < 3} />
              ))}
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

          <Pagination f={f} page={result.page} pageCount={result.pageCount} />
        </section>
      </div>
    </div>
  );
}
