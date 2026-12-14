import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { LABELS } from "@/lib/catalog";
import { formatEngine, formatKm, formatUsd } from "@/lib/format";
import { getVehicleBySlug, similarVehicles, vehicleTitle } from "@/lib/inventory";
import { absoluteUrl, site } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { VehiclePhoto } from "@/components/VehiclePhoto";
import { VehicleCard } from "@/components/VehicleCard";
import { InquiryForm } from "@/components/InquiryForm";
import { issueFormToken } from "@/lib/form-token";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic"; // 문의 폼 토큰을 요청마다 발급

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = getVehicleBySlug((await params).slug);
  if (!v) return { title: "Vehicle not found", robots: { index: false } };
  const title = vehicleTitle(v);
  const description = `${title} · ${formatKm(v.mileageKm)} · ${LABELS.fuel[v.fuel]} · ${LABELS.transmission[v.transmission]} · ${formatUsd(v.priceUsd)} FOB Korea. Stock #${v.id}. Inspected and ready for export.`;
  return {
    title,
    description,
    alternates: { canonical: `/vehicle/${v.slug}` },
    openGraph: { type: "website", title, description, url: absoluteUrl(`/vehicle/${v.slug}`), images: v.photos.slice(0, 1) },
  };
}

export default async function VehiclePage({ params }: Props) {
  const { slug } = await params;
  const v = getVehicleBySlug(slug);
  if (!v) notFound();
  if (slug !== v.slug) permanentRedirect(`/vehicle/${v.slug}`);

  const title = vehicleTitle(v);
  const specs: [string, string][] = [
    ["Stock #", v.id],
    ["Year", String(v.year)],
    ["Mileage", formatKm(v.mileageKm)],
    ["Fuel", LABELS.fuel[v.fuel]],
    ["Transmission", LABELS.transmission[v.transmission]],
    ["Engine", formatEngine(v.engineCc)],
    ["Body type", LABELS.body[v.body]],
    ["Drive", v.drive],
    ["Seats", String(v.seats)],
    ["Color", v.color],
    ["Accident history", v.accidentFree ? "None reported" : "Repaired – ask for report"],
    ["Location", `${v.location}, South Korea`],
  ];

  return (
    <div className="container">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Car",
          name: title,
          sku: v.id,
          url: absoluteUrl(`/vehicle/${v.slug}`),
          brand: { "@type": "Brand", name: v.make },
          model: v.model,
          vehicleConfiguration: v.trim,
          vehicleModelDate: String(v.year),
          bodyType: LABELS.body[v.body],
          fuelType: LABELS.fuel[v.fuel],
          vehicleTransmission: LABELS.transmission[v.transmission],
          driveWheelConfiguration: v.drive,
          color: v.color,
          seatingCapacity: v.seats,
          itemCondition: "https://schema.org/UsedCondition",
          mileageFromOdometer: { "@type": "QuantitativeValue", value: v.mileageKm, unitCode: "KMT" },
          ...(v.engineCc > 0 && {
            vehicleEngine: { "@type": "EngineSpecification", engineDisplacement: { "@type": "QuantitativeValue", value: v.engineCc, unitCode: "CMQ" } },
          }),
          ...(v.photos.length && { image: v.photos }),
          offers: {
            "@type": "Offer",
            price: v.priceUsd,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            seller: { "@type": "AutoDealer", name: site.name, url: site.url },
          },
        }}
      />
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/cars">Cars</Link></li>
          <li><Link href={`/cars/${v.makeSlug}`}>{v.make}</Link></li>
          <li><Link href={`/cars/${v.makeSlug}/${v.modelSlug}`}>{v.model}</Link></li>
          <li><span aria-current="page">Stock #{v.id}</span></li>
        </ol>
      </nav>

      <div className="detail">
        <div className="detail__media">
          <VehiclePhoto
            src={v.photos[0]}
            alt={`${title} – front view`}
            label={`${v.make} ${v.model}`}
            priority
            sizes="(max-width: 900px) 100vw, 60vw"
          />
          <p className="muted">Full photo set and inspection report available on request.</p>
        </div>

        <div className="detail__summary">
          <h1>{title}</h1>
          <p className="detail__price">
            {formatUsd(v.priceUsd)} <small>FOB Korea</small>
          </p>
          <p className="muted">
            Shipping (RoRo / container) to your port is quoted separately. Ask us for a CIF price.
          </p>
          <dl className="specs">
            {specs.map(([k, val]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
          {v.options.length > 0 && (
            <>
              <h2>Options</h2>
              <ul className="options">
                {v.options.map((o) => <li key={o}>{o}</li>)}
              </ul>
            </>
          )}
        </div>

        <section className="detail__inquiry" aria-labelledby="inquiry-heading">
          <h2 id="inquiry-heading">Ask about this car</h2>
          <InquiryForm token={issueFormToken()} vehicleId={v.id} defaultSubject={`Inquiry: ${title} (Stock #${v.id})`} />
        </section>
      </div>

      <section aria-labelledby="similar-heading" className="section">
        <h2 id="similar-heading">Similar vehicles</h2>
        <div className="grid">
          {similarVehicles(v).map((s) => <VehicleCard key={s.id} v={s} />)}
        </div>
      </section>
    </div>
  );
}
