import Link from "next/link";
import { formatKm, formatUsd } from "@/lib/format";
import { vehicleTitle, type Vehicle } from "@/lib/inventory/types";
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
            {[v.year || null, formatKm(v.mileageKm), v.fuel, v.transmission].filter(Boolean).map((s) => <li key={s}>{s}</li>)}
          </ul>
          <p className="card__price">
            {v.priceUsd ? <>{formatUsd(v.priceUsd)} <small>FOB Korea</small></> : "Price on request"}
          </p>
          <p className="card__meta">
            Stock #{v.id}
            {v.status === "reserved" && <span className="badge badge--warn">Reserved</span>}
            {v.status === "sold" && <span className="badge badge--muted">Sold</span>}
            {v.status === "available" && v.accidentFree && <span className="badge">No accident</span>}
          </p>
        </div>
      </Link>
    </article>
  );
}
