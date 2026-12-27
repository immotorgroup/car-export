import type { Metadata } from "next";
import Link from "next/link";
import { isSampleInventory, searchVehicles, type SearchResult } from "@/lib/inventory";
import { VehicleCard } from "@/components/VehicleCard";
import { SampleNotice } from "@/components/SampleNotice";
import { DestinationPicker } from "@/components/DestinationPicker";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  return {
  title: "Hot deals – best-value Korean used cars",
  description: "Best-value Korean used cars from 2016 or newer. See the delivered price to your port and get a quote in 24 hours.",
  alternates: { canonical: "/hot-deals" },
  robots: (await isSampleInventory()) ? { index: false, follow: true } : undefined,
  };
}

export default async function HotDealsPage() {
  const result = await searchVehicles({ sort: "price_asc", yearMin: 2016, page: 1 }).catch((): SearchResult | null => null);

  const sample = await isSampleInventory();

  return (
    <div className="container">
      <section className="page-head">
        <div>
          <h1>Hot deals</h1>
          <p className="muted">
            {sample
              ? "Typical prices for best-value cars from 2016 or newer. Pick your port to see the delivered price."
              : "Our best-value cars from 2016 or newer. Prices move fast – ask us to hold a car while you decide."}
          </p>
        </div>
        <DestinationPicker compact />
      </section>
      {sample && <SampleNotice />}
      {result && result.items.length > 0 ? (
        <div className="grid">{result.items.map((v, i) => <VehicleCard key={v.id} v={v} priority={i < 4} />)}</div>
      ) : (
        <p className="empty">Deals are being updated. Please check back shortly or contact us.</p>
      )}
      <div className="cta-strip">
        <p><strong>Can&apos;t find the right car?</strong> Tell us the model and budget – we source from Korea&apos;s dealers and auctions every day.</p>
        <div className="cta-strip__actions">
          <Link href="/contact" className="btn btn--accent">Request a car</Link>
          <WhatsAppButton />
        </div>
      </div>
    </div>
  );
}
