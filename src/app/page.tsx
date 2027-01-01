import Link from "next/link";
import Image from "next/image";
import { getCatalog, hotDeals, inventory, isSampleInventory, searchVehicles, type InventoryCatalog, type SearchResult, type Vehicle } from "@/lib/inventory";
import { formatNumber } from "@/lib/format";
import { site } from "@/lib/site";
import { BodyArt, FilterArt } from "@/components/BrowseArt";
import { SearchForm } from "@/components/SearchForm";
import { VehicleCard } from "@/components/VehicleCard";
import { SampleNotice } from "@/components/SampleNotice";
import { DestinationPicker } from "@/components/DestinationPicker";
import { TrustCards } from "@/components/TrustCards";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { DealAlertForm } from "@/components/DealAlertForm";
import { RecentlyViewed } from "@/components/SavedCars";
import { BUYERS, BUY_STEPS, COUNTRIES_SERVED, FAQ } from "@/lib/sales-content";
import { PROMO_AMOUNT_USD } from "@/lib/promo";
import { latestPosts } from "@/lib/blog";
import { blogUrl } from "@/lib/site";

// 재고가 바뀌므로 10분마다 다시 만든다
export const revalidate = 600;

const BUDGETS = [
  { label: "Under $5,000", href: "/cars?priceMax=5000" },
  { label: "$5,000 – $10,000", href: "/cars?priceMin=5000&priceMax=10000" },
  { label: "$10,000 – $15,000", href: "/cars?priceMin=10000&priceMax=15000" },
  { label: "$15,000 – $20,000", href: "/cars?priceMin=15000&priceMax=20000" },
  { label: "$20,000 – $30,000", href: "/cars?priceMin=20000&priceMax=30000" },
  { label: "Over $30,000", href: "/cars?priceMin=30000" },
];
const MILEAGE = [30000, 50000, 80000, 100000, 150000, 200000].map((k) => ({ label: `Under ${formatNumber(k)} km`, href: `/cars?kmMax=${k}` }));
const AGES = [
  { label: "2024 or newer", href: "/cars?yearMin=2024" },
  { label: "2021 – 2023", href: "/cars?yearMin=2021&yearMax=2023" },
  { label: "2018 – 2020", href: "/cars?yearMin=2018&yearMax=2020" },
  { label: "2015 – 2017", href: "/cars?yearMin=2015&yearMax=2017" },
  { label: "2012 – 2014", href: "/cars?yearMin=2012&yearMax=2014" },
  { label: "2011 or older", href: "/cars?yearMax=2011" },
];

const EMPTY_CATALOG: InventoryCatalog = { makes: [], bodyTypes: [], fuels: [], transmissions: [], sorts: ["newest"], keyword: false, extended: false };

export default async function HomePage() {
  const [catalog, latest, deals, counts, posts] = await Promise.all([
    getCatalog().catch(() => EMPTY_CATALOG),
    searchVehicles({ sort: "newest", page: 1 }).catch((): SearchResult | null => null),
    hotDeals().catch((): Vehicle[] => []),
    inventory().then((i) => i.makeCounts?.()).catch(() => undefined),
    latestPosts(3),
  ]);
  const total = latest?.total ?? 0;
  const sample = await isSampleInventory();
  const filters = [
    { art: "price", title: "Price range", links: BUDGETS },
    { art: "mileage", title: "Mileage", links: MILEAGE },
    { art: "year", title: "Year", links: AGES },
    {
      art: "fuel",
      title: "Fuel & transmission",
      links: [
        ...catalog.fuels.map((f) => ({ label: f.label, href: `/cars?fuel=${f.value}` })),
        ...catalog.transmissions.map((t) => ({ label: t.label, href: `/cars?trans=${t.value}` })),
      ],
    },
  ] as const;

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div>
            <p className="hero__kicker">{`Korean used cars · Direct from Seoul since ${site.foundingYear}`}</p>
            <h1>Buy quality Korean cars at dealer prices – delivered to your port</h1>
            <p className="hero__lead">
              {/* 몇 대 안 될 때 숫자를 크게 쓰면 오히려 손님이 돌아선다 */}
              {!sample && total >= 20 && <><strong>{`${formatNumber(total)} cars available in Korea now.`}</strong>{" "}</>}
              See the total price to your port, ask for photos or a video before you pay, and pay once – only to our company account in Korea.
            </p>
            <div className="hero__actions">
              <Link href="/hot-deals" className="btn btn--accent btn--lg">View hot deals</Link>
              <WhatsAppButton label="Get a quote on WhatsApp" />
            </div>
            <ul className="hero__trust">
              <li><strong>{`${new Date().getFullYear() - site.foundingYear}+ years exporting`}</strong></li>
              <li><strong>{`${COUNTRIES_SERVED.length}+ countries served`}</strong></li>
              <li><strong>Ro-Ro · Container</strong></li>
            </ul>
          </div>
          <div className="hero__search">
            <h2>Find your car</h2>
            <SearchForm compact catalog={catalog} />
            <DestinationPicker />
          </div>
        </div>
      </section>

      <RecentlyViewed />

      {deals.length > 0 && (
        <section className="container section reveal" aria-labelledby="deals-heading">
          <div className="section__head">
            <div>
              <p className="eyebrow">Best value</p>
              <h2 id="deals-heading">Hot deals</h2>
              <p className="muted">{`${sample ? "Best-value cars (2016 or newer)" : "Our best-value cars"} – pick your port above to see the delivered price.`}</p>
            </div>
            <Link href="/hot-deals">See all deals →</Link>
          </div>
          {sample && <SampleNotice />}
          <div className="grid">{deals.slice(0, 8).map((v) => <VehicleCard key={v.id} v={v} />)}</div>
        </section>
      )}

      <section className="container reveal">
        <Link href="/signup" className="promo-card">
          <span className="promo-card__big">{`US$${PROMO_AMOUNT_USD} OFF`}</span>
          <span><strong>Sign up free.</strong> Get a discount coupon for your first car, plus deal alerts.</span>
          <span className="btn btn--promo">Sign up now</span>
        </Link>
      </section>

      {catalog.makes.length > 0 && (
        <section className="section section--tint reveal" aria-labelledby="browse-heading">
          <div className="container">
            <h2 id="browse-heading">Explore Korean used cars</h2>
            <div className="browse__card">
              <h3>Shop by brand</h3>
              <ul className="brand-grid">
                {catalog.makes.map((m) => {
                  const n = sample ? 0 : counts?.get(m.slug) ?? 0;
                  const [, name, alt] = /^(.*?)\s*(\(.+\))?$/.exec(m.name) ?? [, m.name];
                  return (
                    <li key={m.slug}>
                      <Link href={`/cars/${m.slug}`} className={n ? "has-cars" : undefined} prefetch={false}>
                        <span className="brand-grid__name notranslate" translate="no">{name}{alt && <small>{` ${alt}`}</small>}</span>
                        {n > 0 && <span className="brand-grid__count">{`${formatNumber(n)} ${n === 1 ? "car" : "cars"}`}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            {catalog.bodyTypes.length > 0 && (
              <div className="browse__card">
                <h3>Vehicle type</h3>
                <ul className="type-grid">
                  {catalog.bodyTypes.map((b) => <li key={b.value}><Link href={`/cars?body=${b.value}`} prefetch={false}><BodyArt type={b.value} /><span>{b.label}</span></Link></li>)}
                </ul>
              </div>
            )}
            <div className="quick-filters">
              {filters.filter((f) => f.links.length > 0).map((f) => (
                <div className="browse__card" key={f.art}>
                  <h3><FilterArt name={f.art} /> <span>{f.title}</span></h3>
                  <ul className={`chips${f.links.length > 6 ? " chips--4" : ""}`}>{f.links.map((l) => <li key={l.href}><Link href={l.href} prefetch={false}>{l.label}</Link></li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 매물이 8대 이하면 위 Hot deals에 모두 나오므로 같은 차를 두 번 보여 주지 않는다 */}
      {latest && latest.items.length > 0 && (sample || total > 8 || deals.length === 0) && (
        <section className="container section reveal" aria-labelledby="latest-heading">
          <div className="section__head">
            <div><p className="eyebrow">{sample ? "Examples" : "Just listed"}</p><h2 id="latest-heading">{sample ? "Popular models" : "New arrivals"}</h2></div>
            <Link href="/cars">{sample ? "Browse all models →" : `View all ${formatNumber(total)} cars →`}</Link>
          </div>
          <div className="grid">{latest.items.slice(0, 8).map((v) => <VehicleCard key={v.id} v={v} />)}</div>
        </section>
      )}

      <section className="section section--dark reveal" aria-labelledby="steps-heading">
        <div className="container">
          <p className="eyebrow eyebrow--light">Simple &amp; safe</p>
          <h2 id="steps-heading">How to buy a car from Korea in 5 simple steps</h2>
          <ol className="buy-steps">
            {BUY_STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="buy-steps__num">{i + 1}</span>
                <strong>{s.title}</strong>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
          <p><Link href="/how-it-works" className="btn btn--light">Full buying guide</Link></p>
        </div>
      </section>

      <section className="container section reveal" aria-labelledby="buyers-heading">
        <div className="section__head">
          <div>
            <p className="eyebrow">Customers</p>
            <h2 id="buyers-heading">Our buyers come from all over the world</h2>
            <p className="muted">Photos of our buyers and their cars.</p>
          </div>
          <Link href="/why-im#shipments-heading">See real shipment photos →</Link>
        </div>
        <ul className="buyers">
          {BUYERS.slice(0, 8).map((b) => (
            <li key={b.img}>
              <Image src={b.img} alt={`${site.name} customer from ${b.country}`} width={360} height={270} sizes="(max-width: 640px) 50vw, 25vw" />
              <span>{b.country}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section section--tint reveal" aria-labelledby="why-heading">
        <div className="container">
          <p className="eyebrow">Trust</p>
          <h2 id="why-heading">{`Why buyers choose ${site.name}`}</h2>
          <TrustCards />
          <p><Link href="/why-im">More about us →</Link></p>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="container section reveal" aria-labelledby="blog-heading">
          <div className="section__head">
            <div>
              <p className="eyebrow">Buying guides</p>
              <h2 id="blog-heading">From our blog</h2>
            </div>
            <a href={blogUrl} target="_blank" rel="noopener">All articles →</a>
          </div>
          <ul className="blog-cards">
            {posts.map((p) => (
              <li key={p.url}>
                <a href={p.url} target="_blank" rel="noopener">
                  {p.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" loading="lazy" decoding="async" />
                  )}
                  <span className="blog-cards__body">
                    <strong>{p.title}</strong>
                    <span>{p.excerpt}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container section reveal faq-wrap" aria-labelledby="faq-heading">
        <div>
          <p className="eyebrow">Questions</p>
          <h2 id="faq-heading">Need help? Quick answers</h2>
          <p className="muted">Still not sure? Message us – a sales manager answers in English.</p>
          <WhatsAppButton />
        </div>
        <div className="faq">
          {FAQ.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="container section reveal" aria-labelledby="alert-heading">
        <div className="alert-box">
          <div>
            <h2 id="alert-heading">Get new arrivals &amp; deals by email</h2>
            <p className="muted">Tell us what you are looking for – we send matching cars before they are gone. No spam, unsubscribe anytime.</p>
          </div>
          <DealAlertForm />
        </div>
      </section>
    </>
  );
}
