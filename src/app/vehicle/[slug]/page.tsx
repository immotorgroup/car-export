import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { exportName } from "@/lib/export-names";
import { formatEngine, formatKm, formatUsd } from "@/lib/format";
import { getVehicle, idFromSlug, inventory, vehicleTitle, type Vehicle } from "@/lib/inventory";
import { absoluteUrl, shareImage, site } from "@/lib/site";
import { CONDITION, CONDITION_EN, PROMO_CAUTION, cubic, isFault } from "@/lib/stock/fields";
import { issueFormToken } from "@/lib/form-token";
import { JsonLd } from "@/components/JsonLd";
import { PhotoViewer } from "@/components/PhotoViewer";
import { VehiclePhoto } from "@/components/VehiclePhoto";
import { VideoBox } from "@/components/VideoBox";
import { VehicleCard } from "@/components/VehicleCard";
import { SampleNotice } from "@/components/SampleNotice";
import { InquiryForm } from "@/components/InquiryForm";
import { QuoteProvider } from "@/components/QuoteContext";
import { BuyBox } from "@/components/BuyBox";
import { RecentlyViewed, SaveButton, TrackView } from "@/components/SavedCars";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic"; // 문의 폼 토큰을 요청마다 발급

const load = async (slug: string) => getVehicle(idFromSlug(slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await load((await params).slug);
  if (!v) return { title: "Vehicle not found", robots: { index: false } };
  const sample = Boolean(v.sample);
  const title = vehicleTitle(v);
  const price = v.priceUsd ? `${formatUsd(v.priceUsd)} FOB Korea` : "Price on request";
  const description = [title, formatKm(v.mileageKm), v.fuel, v.transmission, price, `Stock #${v.id}`]
    .filter(Boolean)
    .join(" · ") + (sample ? ". Example listing." : ". Photos and full quote on request.");
  return {
    title,
    description,
    alternates: { canonical: `/vehicle/${v.slug}` },
    robots: sample || v.status === "sold" ? { index: false, follow: true } : undefined,
    // WhatsApp·페이스북에 링크를 보내면 이 제목과 사진이 보인다
    openGraph: {
      type: "website",
      siteName: site.name,
      title: sample ? title : v.status === "sold" ? `SOLD – ${title}` : `${title} – ${price}`,
      description,
      url: absoluteUrl(`/vehicle/${v.slug}`),
      images: [v.photos[0] ? shareImage(v.photos[0]) : "/opengraph-image.png"],
    },
  };
}

const monthYear = (ym: string | undefined) => (ym ? new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", year: "numeric" }) : undefined);
const kg = (n: number | undefined) => (n ? `${n.toLocaleString("en-US")} kg` : undefined);

function specsOf(v: Vehicle, sample: boolean): [string, string][] {
  const rows: [string, string | undefined][] = [
    ["Chassis number (VIN)", sample ? undefined : v.vin ?? "Available on request"],
    ["Stock #", sample ? undefined : v.id],
    ["Year", v.year ? String(v.year) : undefined],
    ["Model code", v.modelCode],
    ["First registered", monthYear(v.firstRegistered)],
    ["Manufactured", monthYear(v.manufactured)],
    ["Mileage", formatKm(v.mileageKm)],
    ["Fuel", v.fuel],
    ["Transmission", v.transmission],
    ["Engine", v.engineCc ? formatEngine(v.engineCc) : undefined],
    ["Engine code", v.engineCode],
    ["Vehicle type", v.body],
    ["Drive", v.drive],
    ["Steering", v.rightHand ? "Right-hand drive" : "Left-hand drive"],
    ["Doors", v.doors ? String(v.doors) : undefined],
    ["Seats", v.seats ? String(v.seats) : undefined],
    ["Color", v.color],
    ["Accident history", sample ? undefined : v.accidentFree === true ? "None reported" : v.accidentFree === false ? "Repaired – ask for report" : undefined],
    ["Recorded history", v.history?.length ? v.history.join(", ") : undefined],
    ["Inspection report", !sample && v.inspectionAvailable ? "Available on request" : undefined],
    ["Size (L × W × H)", v.sizeCm ? `${v.sizeCm.join(" × ")} cm` : undefined],
    ["Volume", v.sizeCm ? `${cubic(...v.sizeCm)} m³` : undefined],
    ["Weight", kg(v.weightKg)],
    ["Gross weight", kg(v.grossKg)],
    ["Maximum load", kg(v.loadKg)],
    ["Location", v.location ? `${v.location}, South Korea` : undefined],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

/** 처음에 보이는 사진 수. 나머지는 펼칠 때 불러와 느린 통신에서도 페이지가 빨리 열린다. */
const GALLERY_FIRST = 13;

function Gallery({ photos, from, to, title }: { photos: string[]; from: number; to: number; title: string }) {
  return (
    <div className="gallery">
      {photos.slice(from, to).map((p, i) => {
        const alt = `${title} – photo ${from + i + 1}`;
        return (
          <a key={p} href={p} data-photo={from + i}>
            {p.startsWith("/") ? (
              <Image src={p} alt={alt} width={160} height={120} sizes="85px" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            )}
          </a>
        );
      })}
    </div>
  );
}

export default async function VehiclePage({ params }: Props) {
  const { slug } = await params;
  const v = await load(slug);
  if (!v) notFound();
  if (slug !== v.slug) permanentRedirect(`/vehicle/${v.slug}`);

  const title = vehicleTitle(v);
  const sample = Boolean(v.sample);
  const issues = [...(v.kmNotActual ? ["The odometer may not show the real mileage"] : []), ...(v.defects ?? [])];
  const checks = CONDITION.filter((c) => v.condition?.[c.key]);
  const similar = await inventory().then((i) => i.similar(v, 4)).catch(() => []);

  const mainPhoto = <VehiclePhoto src={v.photos[0]} alt={`${title} – photo 1`} label={`${v.make} ${v.model}`} priority sizes="(max-width: 900px) 100vw, 60vw" />;
  return (
    <div className="container">
      {!sample && <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": ["Product", "Car"],
          name: title,
          sku: v.id,
          ...(v.vin && { vehicleIdentificationNumber: v.vin }),
          url: absoluteUrl(`/vehicle/${v.slug}`),
          brand: { "@type": "Brand", name: v.make },
          model: v.model,
          ...(v.trim && { vehicleConfiguration: v.trim }),
          ...(v.year && { vehicleModelDate: String(v.year) }),
          ...(v.body && { bodyType: v.body }),
          ...(v.fuel && { fuelType: v.fuel }),
          ...(v.transmission && { vehicleTransmission: v.transmission }),
          ...(v.drive && { driveWheelConfiguration: v.drive }),
          ...(v.color && { color: v.color }),
          ...(v.seats && { seatingCapacity: v.seats }),
          itemCondition: "https://schema.org/UsedCondition",
          ...(!v.kmNotActual && { mileageFromOdometer: { "@type": "QuantitativeValue", value: v.mileageKm, unitCode: "KMT" } }),
          ...(v.engineCc && {
            vehicleEngine: { "@type": "EngineSpecification", engineDisplacement: { "@type": "QuantitativeValue", value: v.engineCc, unitCode: "CMQ" } },
          }),
          ...(v.photos.length && { image: v.photos.slice(0, 5).map((p) => (p.startsWith("/") ? absoluteUrl(p) : p)) }),
          ...(v.priceUsd && {
            offers: {
              "@type": "Offer",
              price: v.priceUsd,
              priceCurrency: "USD",
              availability: v.status === "available" ? "https://schema.org/InStock" : v.status === "reserved" ? "https://schema.org/LimitedAvailability" : "https://schema.org/SoldOut",
              seller: { "@type": "AutoDealer", name: site.name, url: site.url },
            },
          }),
        }}
      />}
      {!sample && <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [["Cars", "/cars"], [v.make, `/cars/${v.makeSlug}`], [exportName(v.modelSlug, v.model), `/cars/${v.makeSlug}/${v.modelSlug}`], [title, `/vehicle/${v.slug}`]]
            .map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: absoluteUrl(url) })),
        }}
      />}
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/cars">Cars</Link></li>
          <li className="notranslate" translate="no"><Link href={`/cars/${v.makeSlug}`}>{v.make}</Link></li>
          <li className="notranslate" translate="no"><Link href={`/cars/${v.makeSlug}/${v.modelSlug}`}>{exportName(v.modelSlug, v.model)}</Link></li>
          <li><span aria-current="page">{sample ? "Example listing" : `Stock #${v.id}`}</span></li>
        </ol>
      </nav>

      {sample && <SampleNotice />}
      {!sample && v.status === "sold" && <p className="notice notice--warn" role="status">This car has been sold. See similar vehicles below or send us a request.</p>}
      {!sample && v.status === "reserved" && <p className="notice notice--warn" role="status">This car is under contract. Ask us – we can find you a similar one.</p>}

      <TrackView car={{ id: v.id, slug: v.slug, title, photo: v.photos[0] }} />
      <QuoteProvider priceUsd={v.priceUsd} body={v.body} year={v.year} fuel={v.fuel} firstRegistered={v.firstRegistered} engineCc={v.engineCc} initialIntent={!sample && v.status === "reserved" ? "notify" : "quote"}>
      <div className="detail">
        <PhotoViewer photos={v.photos} title={title} className="detail__media" small>
          {v.photos.length > 0 ? (
            <a href={v.photos[0]} data-photo={0} className="photo-open">
              {mainPhoto}
              <span className="photo-open__count notranslate" translate="no" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg> {v.photos.length}
              </span>
            </a>
          ) : mainPhoto}
          {v.photos.length > 1 && <Gallery photos={v.photos} from={1} to={GALLERY_FIRST} title={title} />}
          {v.photos.length > GALLERY_FIRST && (
            <details className="gallery-more">
              <summary>{`Show all ${v.photos.length} photos`}</summary>
              <Gallery photos={v.photos} from={GALLERY_FIRST} to={v.photos.length} title={title} />
            </details>
          )}
          {v.video && <VideoBox id={v.video} poster={v.photos[1] ?? v.photos[0]} title={title} />}
          {!sample && <p className="muted">{v.inspectionAvailable ? "More photos and the inspection report are available on request." : "More photos are available on request."}</p>}
        </PhotoViewer>

        <div className="detail__summary">
          {v.promo && v.status !== "sold" && <p className={`promo-tag${PROMO_CAUTION.includes(v.promo) ? " promo-tag--caution" : ""}`}>{v.promo}</p>}
          <h1 className="notranslate" translate="no">{title}</h1>
          <p className="detail__sub">
            {[formatKm(v.mileageKm), v.fuel, v.engineCc ? formatEngine(v.engineCc) : null, v.transmission].filter(Boolean).join(" · ") + (sample ? "" : ` · Stock #${v.id}`)}
          </p>
          <BuyBox
            priceUsd={v.priceUsd}
            body={v.body}
            stockId={v.id}
            title={title}
            url={absoluteUrl(`/vehicle/${v.slug}`)}
            status={v.status}
            wasPriceUsd={v.wasPriceUsd}
            sample={sample}
          />
          <SaveButton id={v.id} title={title} withText />
          {v.note && (
            <section className="seller-note" aria-labelledby="note-heading">
              <h2 id="note-heading">Message from our sales team</h2>
              <p dir="auto">{v.note}</p>
            </section>
          )}
          {!sample && (v.defects || v.kmNotActual) && (
            <section className={`known${issues.length ? "" : " known--none"}`} aria-labelledby="known-heading">
              <h2 id="known-heading">Known issues</h2>
              {issues.length > 0 ? <ul>{issues.map((d) => <li key={d}>{d}</li>)}</ul> : <p>The seller reports no known issues.</p>}
              <p className="muted">We tell you before you pay. Ask us for close-up photos or a video of any part.</p>
            </section>
          )}
        </div>

        <div className="detail__specs">
          <h2>Specifications</h2>
          <dl className="specs">
            {specsOf(v, sample).map(([k, val]) => (
              <div key={k} className={k.startsWith("Chassis") ? "specs__wide" : undefined}><dt>{k}</dt><dd>{val}</dd></div>
            ))}
          </dl>
          {checks.length > 0 && (
            <>
              <h2>Condition report</h2>
              <dl className="specs condition">
                {checks.map((c) => <div key={c.key} className={isFault(v.condition![c.key]) ? "is-fault" : undefined}><dt>{c.en}</dt><dd>{CONDITION_EN[v.condition![c.key]]}</dd></div>)}
              </dl>
            </>
          )}
          {v.options.length > 0 && (
            <>
              <h2>Options</h2>
              <ul className="options">{v.options.map((o) => <li key={o}>{o}</li>)}</ul>
            </>
          )}
        </div>

        <section className="detail__inquiry" id="inquiry" aria-labelledby="inquiry-heading">
          <h2 id="inquiry-heading">{sample ? "Get a quote for a car like this" : "Get your price for this car"}</h2>
          {v.status !== "reserved" && <p className="muted">Tell us your port and we&apos;ll email a full quote with photos – usually within 24 hours. You will not be charged yet.</p>}
          <InquiryForm token={issueFormToken()} vehicleId={sample ? undefined : v.id} canBuy={!sample && v.status === "available" && Boolean(v.priceUsd)} defaultSubject={sample ? `Looking for a car like: ${title}` : `Inquiry: ${title} (Stock #${v.id})`} />
        </section>
      </div>
      </QuoteProvider>

      {similar.length > 0 && (
        <section aria-labelledby="similar-heading" className="section">
          <h2 id="similar-heading">Similar vehicles</h2>
          <div className="grid">{similar.map((s) => <VehicleCard key={s.id} v={s} />)}</div>
        </section>
      )}
      <RecentlyViewed except={v.id} />
    </div>
  );
}
