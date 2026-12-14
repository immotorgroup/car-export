import Link from "next/link";
import { LABELS } from "@/lib/catalog";
import { formatKm, formatUsd } from "@/lib/format";
import { vehicleTitle, type Vehicle } from "@/lib/inventory";
import { VehiclePhoto } from "./VehiclePhoto";

export function VehicleCard({ v, priority }: { v: Vehicle; priority?: boolean }) {
  const title = vehicleTitle(v);
  return (
    <article className="card">
      <Link href={`/vehicle/${v.slug}`} className="card__link">
        <VehiclePhoto src={v.photos[0]} alt={title} label={`${v.make} ${v.model}`} priority={priority} />
        <div className="card__body">
          <h3 className="card__title">{title}</h3>
          <ul className="card__specs">
            <li>{v.year}</li>
            <li>{formatKm(v.mileageKm)}</li>
            <li>{LABELS.fuel[v.fuel]}</li>
            <li>{LABELS.transmission[v.transmission]}</li>
          </ul>
          <p className="card__price">
            {formatUsd(v.priceUsd)} <small>FOB Korea</small>
          </p>
          <p className="card__meta">
            Stock #{v.id}
            {v.accidentFree && <span className="badge">No accident</span>}
          </p>
        </div>
      </Link>
    </article>
  );
}
