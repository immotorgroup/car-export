import Link from "next/link";
import { formatKm, formatUsd } from "@/lib/format";
import { CardPrice } from "./CardPrice";
import { saving, vehicleTitle, type Vehicle } from "@/lib/inventory/types";
import { PROMO_CAUTION } from "@/lib/stock/fields";
import { VehiclePhoto } from "./VehiclePhoto";
import { SaveButton } from "./SavedCars";

export function VehicleCard({ v, priority }: { v: Vehicle; priority?: boolean }) {
  const title = vehicleTitle(v);
  const sample = v.sample;
  const off = v.status === "sold" ? null : saving(v);
  return (
    <article className="card">
      <Link href={`/vehicle/${v.slug}`} className="card__link" prefetch={false}>
        <VehiclePhoto src={v.photos[0]} alt={title} label={`${v.make} ${v.model}`} priority={priority} />
        {v.promo && v.status !== "sold" && <span className={`promo-tag promo-tag--card${PROMO_CAUTION.includes(v.promo) ? " promo-tag--caution" : ""}`}>{v.promo}</span>}
        <div className="card__body">
          <h3 className="card__title notranslate" translate="no">{title}</h3>
          <ul className="card__specs">
            {[v.year || null, formatKm(v.mileageKm), v.fuel, v.transmission].filter(Boolean).map((s) => <li key={s}>{s}</li>)}
          </ul>
          {off && <p className="card__off"><s className="notranslate" translate="no">{formatUsd(v.wasPriceUsd!)}</s> <span className="badge badge--off">{`Save ${off.pct}%`}</span></p>}
          <CardPrice priceUsd={v.priceUsd} body={v.body} />
          <p className="card__meta">
            {sample ? <span className="badge badge--muted">Example</span> : <span>{`Stock #${v.id}`}</span>}
            {!sample && v.status === "reserved" && <span className="badge badge--warn">Under offer</span>}
            {!sample && v.status === "sold" && <span className="badge badge--muted">Sold</span>}
            {!sample && v.status === "available" && v.accidentFree && <span className="badge">No accident reported</span>}
          </p>
        </div>
      </Link>
      <SaveButton id={v.id} title={title} />
    </article>
  );
}
