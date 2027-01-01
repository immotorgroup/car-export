import type { Metadata } from "next";
import Link from "next/link";
import { getVehicle, vehicleTitle, type Vehicle } from "@/lib/inventory";
import { STOCK_ID, listingIds } from "@/lib/stock/listings";
import { MAX_SAVED_IDS } from "@/lib/saved-limit";
import { absoluteUrl, site, whatsappHref } from "@/lib/site";
import { DestinationPicker } from "@/components/DestinationPicker";
import { SavedSync } from "@/components/SavedCars";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { VehicleCard } from "@/components/VehicleCard";

export const metadata: Metadata = {
  title: "Saved cars",
  description: "Cars you saved. Compare delivered prices and send the list to our sales team.",
  alternates: { canonical: "/saved" },
  robots: { index: false, follow: true },
};

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const raw = (await searchParams).ids;
  const shown = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const ids = [...new Set(shown.toUpperCase().split(","))].filter((id) => /^[A-Z]{1,2}\d{4,12}$/.test(id)).slice(0, MAX_SAVED_IDS);
  // null = 잠깐 못 읽음 (찜에서 지우지 않는다), undefined = 지워졌거나 잠시 내린 차
  const found = await Promise.all(ids.map((id) => getVehicle(id).catch(() => null)));
  const cars = found.filter((v): v is Vehicle => Boolean(v));
  const missing = ids.filter((_, i) => found[i] === undefined);
  // 잠시 내린 차는 다시 올라올 수 있으므로 지운 차만 찜에서 뺀다
  const paused = missing.some((id) => STOCK_ID.test(id)) ? await listingIds().catch(() => missing) : [];
  const gone = missing.filter((id) => !paused.includes(id)).join(",");
  const text = [
    `Hello ${site.name}, please send me a quote for these cars:`,
    ...cars.map((v) => `- ${vehicleTitle(v)}${v.sample ? "" : ` (Stock #${v.id})`}`),
    absoluteUrl(`/saved?ids=${cars.map((v) => v.id).join(",")}`),
  ].join("\n");

  return (
    <div className="container">
      <SavedSync shown={shown} gone={gone} />
      <section className="page-head">
        <div>
          <h1>Saved cars</h1>
          <p className="muted">Compare delivered prices, then send the whole list to our sales team in one message.</p>
        </div>
        {cars.length > 0 && <DestinationPicker compact />}
      </section>
      {cars.length > 0 ? (
        <>
          <div className="grid">{cars.map((v) => <VehicleCard key={v.id} v={v} />)}</div>
          <p className="saved-send"><a href={whatsappHref(site.contact.whatsapp, text)} className="btn btn--wa btn--lg" target="_blank" rel="noopener"><WhatsAppIcon /> Send this list on WhatsApp</a></p>
        </>
      ) : (
        <div className="empty">
          <h2>No saved cars yet</h2>
          <p>Tap the heart on any car to keep it here. No sign-up needed.</p>
          <p><Link href="/cars" className="btn btn--accent">Search cars</Link></p>
        </div>
      )}
    </div>
  );
}
