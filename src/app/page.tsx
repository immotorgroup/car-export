import Link from "next/link";
import { getCatalog, inventory, searchVehicles, type InventoryCatalog, type SearchResult } from "@/lib/inventory";
import { formatNumber } from "@/lib/format";
import { site } from "@/lib/site";
import { SearchForm } from "@/components/SearchForm";
import { VehicleCard } from "@/components/VehicleCard";

// 재고가 바뀌므로 10분마다 다시 만든다
export const revalidate = 600;

const BUDGETS = [
  { label: "Under $5,000", href: "/cars?priceMax=5000" },
  { label: "$5,000 – $10,000", href: "/cars?priceMin=5000&priceMax=10000" },
  { label: "$10,000 – $20,000", href: "/cars?priceMin=10000&priceMax=20000" },
  { label: "Over $20,000", href: "/cars?priceMin=20000" },
];

const EMPTY_CATALOG: InventoryCatalog = { makes: [], bodyTypes: [], fuels: [], transmissions: [], sorts: ["newest"], keyword: false };

export default async function HomePage() {
  const [catalog, latest, counts] = await Promise.all([
    getCatalog().catch(() => EMPTY_CATALOG),
    searchVehicles({ sort: "newest", page: 1 }).catch((): SearchResult | null => null),
    inventory().makeCounts?.().catch(() => undefined),
  ]);
  const total = latest?.total ?? 0;

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Korean used cars, inspected and shipped to your port</h1>
          <p className="hero__lead">
            {total > 0 && `${formatNumber(total)} vehicles available today. `}
            We buy on your behalf, inspect every car on site and handle export documents and shipping.
          </p>
          <SearchForm compact catalog={catalog} />
        </div>
      </section>

      {catalog.makes.length > 0 && (
        <section className="container section" aria-labelledby="makes-heading">
          <h2 id="makes-heading">Browse by make</h2>
          <ul className="tiles">
            {catalog.makes.map((m) => (
              <li key={m.slug}>
                <Link href={`/cars/${m.slug}`} className="tile">
                  <span>{m.name}</span>
                  {counts?.has(m.slug) && <small>{formatNumber(counts.get(m.slug)!)} cars</small>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container section section--split">
        {catalog.bodyTypes.length > 0 && (
          <div>
            <h2>Browse by body type</h2>
            <ul className="tiles tiles--small">
              {catalog.bodyTypes.map((b) => (
                <li key={b.value}><Link href={`/cars?body=${b.value}`} className="tile"><span>{b.label}</span></Link></li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h2>Browse by budget</h2>
          <ul className="tiles tiles--small">
            {BUDGETS.map((b) => (
              <li key={b.href}><Link href={b.href} className="tile"><span>{b.label}</span></Link></li>
            ))}
          </ul>
        </div>
      </section>

      {latest && latest.items.length > 0 && (
        <section className="container section" aria-labelledby="latest-heading">
          <div className="section__head">
            <h2 id="latest-heading">Latest arrivals</h2>
            <Link href="/cars">View all {formatNumber(total)} cars →</Link>
          </div>
          <div className="grid">{latest.items.slice(0, 8).map((v) => <VehicleCard key={v.id} v={v} />)}</div>
        </section>
      )}

      <section className="container section" aria-labelledby="steps-heading">
        <h2 id="steps-heading">How buying from {site.name} works</h2>
        <ol className="steps">
          <li><strong>Find a car</strong> Search our stock or send us a link from any Korean listing site.</li>
          <li><strong>Inspection &amp; quote</strong> We inspect the car and send photos, report and a CIF price.</li>
          <li><strong>Payment</strong> Pay by bank transfer to our company account only.</li>
          <li><strong>Shipping</strong> We handle deregistration, export customs and RoRo / container booking.</li>
        </ol>
        <p><Link href="/how-it-works">Read the full process →</Link></p>
      </section>
    </>
  );
}
