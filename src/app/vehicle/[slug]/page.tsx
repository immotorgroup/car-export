import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { exportName } from "@/lib/export-names";
import { formatEngine, formatKm, formatUsd } from "@/lib/format";
import { getVehicle, idFromSlug, inventory, vehicleTitle, type Vehicle } from "@/lib/inventory";
import { absoluteUrl, shareImage, site } from "@/lib/site";
import { CONDITION, CONDITION_EN, OPTION_KO, PROMO_CAUTION, cubic, isFault } from "@/lib/stock/fields";
import { issueFormToken } from "@/lib/form-token";
import { CarPhotos } from "@/components/CarPhotos";
import { DownloadPhotos } from "@/components/DownloadPhotos";
import { JsonLd } from "@/components/JsonLd";
import { PhotoViewer } from "@/components/PhotoViewer";
import { PrintButton } from "@/components/PrintButton";
import { ShareButtons } from "@/components/ShareButtons";
import { StepArt, type StepArtName } from "@/components/StepArt";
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
    ["Model code", v.modelCode],
    ["First registered", monthYear(v.firstRegistered)],
    ["Manufactured", monthYear(v.manufactured)],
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
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

/** 가장 먼저 묻는 다섯 가지 */
const keySpecs = (v: Vehicle): [string, string][] =>
  ([["Mileage", formatKm(v.mileageKm)], ["Year", v.year ? String(v.year) : undefined], ["Engine", v.engineCc ? formatEngine(v.engineCc) : undefined], ["Transmission", v.transmission], ["Fuel", v.fuel]] as [string, string | undefined][])
    .filter((r): r is [string, string] => Boolean(r[1]));

/** 옵션 가운데 차의 장비가 아니라 자랑거리인 것 */
const SELLING_POINTS = ["One owner", "Non-smoking car"];
const FEATURES = OPTION_KO.map(([name]) => name).filter((o) => !SELLING_POINTS.includes(o));

const FLOW: { art: StepArtName; title: string; body: string }[] = [
  { art: "choose", title: "Order", body: "Ask for a quote and confirm your order." },
  { art: "pay", title: "Payment", body: "Pay the full amount by T/T within 48 hours." },
  { art: "ship", title: "Shipment", body: "We export the car and send you the documents." },
  { art: "arrive", title: "Delivery", body: "Your clearing agent receives the car at your port." },
];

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

  const features = v.options.filter((o) => !SELLING_POINTS.includes(o));
  const points = v.options.filter((o) => SELLING_POINTS.includes(o));
  const url = absoluteUrl(`/vehicle/${v.slug}`);

  const mainPhoto = <VehiclePhoto src={v.photos[0]} alt={`${title} – photo 1`} label={`${v.make} ${v.model}`} priority sizes="(max-width: 900px) 100vw, 60vw" />;
  const video = v.video && (
    <section id="video" className="car-video" aria-labelledby="video-heading">
      <h2 id="video-heading">Check out the video</h2>
      <VideoBox id={v.video} poster={v.photos[1] ?? v.photos[0]} title={title} />
    </section>
  );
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
      <p className="print-only notranslate" translate="no">{`${site.legalName} · ${url} · WhatsApp ${site.contact.whatsapp}`}</p>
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
          {v.photos.length > 0
            ? <CarPhotos photos={v.photos} title={title} first={mainPhoto} save={<SaveButton id={v.id} title={title} />} video={video} />
            : <>{mainPhoto}{video}</>}
          {!sample && (
            <div className="photo-tools">
              <ShareButtons url={url} text={v.priceUsd && v.status !== "sold" ? `${title} – ${formatUsd(v.priceUsd)} FOB Korea` : title} />
              {v.photos.length > 0 && v.photos.every((p) => p.startsWith("/")) && <DownloadPhotos photos={v.photos} stockId={v.id} />}
            </div>
          )}
          {!sample && <p className="muted">{v.inspectionAvailable ? "More photos and the inspection report are available on request." : "More photos are available on request."}</p>}
        </PhotoViewer>

        <div className="detail__summary">
          {v.promo && v.status !== "sold" && <p className={`promo-tag${PROMO_CAUTION.includes(v.promo) ? " promo-tag--caution" : ""}`}>{v.promo}</p>}
          {v.video && <a href="#video" className="video-link"><span aria-hidden="true">▶</span> <span>Check out the video</span></a>}
          <h1 className="notranslate" translate="no">{title}</h1>
          <p className="detail__sub">
            {[formatKm(v.mileageKm), v.fuel, v.engineCc ? formatEngine(v.engineCc) : null, v.transmission].filter(Boolean).join(" · ") + (sample ? "" : ` · Stock #${v.id}`)}
          </p>
          <PrintButton />
          <BuyBox
            priceUsd={v.priceUsd}
            body={v.body}
            stockId={v.id}
            title={title}
            url={url}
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
          <div className="specs-head">
            <h2>Specifications</h2>
            {v.location && <p><span>Location</span> <strong>{`${v.location}, South Korea`}</strong></p>}
          </div>
          <dl className="key-specs">
            {keySpecs(v).map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}
          </dl>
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
          {features.length > 0 && (
            <>
              <h2>Features</h2>
              <ul className="features">
                {[...FEATURES, ...features.filter((o) => !FEATURES.includes(o))].map((o) => (features.includes(o) ? <li key={o}>{o}</li> : <li key={o} className="is-off" aria-hidden="true">{o}</li>))}
              </ul>
              <p className="muted features__note">Grey items are not fitted or not confirmed. Ask us if you need one of them.</p>
            </>
          )}
          {points.length > 0 && (
            <>
              <h2>Selling points</h2>
              <ul className="features">{points.map((o) => <li key={o}>{o}</li>)}</ul>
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

      <section aria-labelledby="flow-heading" className="section flow">
        <div className="flow__head">
          <h2 id="flow-heading">How buying works</h2>
          <Link href="/how-it-works">See every step</Link>
        </div>
        <ol>
          {FLOW.map((f, i) => (
            <li key={f.art}>
              <StepArt name={f.art} />
              <div>
                <h3><span className="notranslate" translate="no">{i + 1}</span> <span>{f.title}</span></h3>
                <p>{f.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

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
