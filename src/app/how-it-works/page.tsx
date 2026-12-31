import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CarLinkForm } from "@/components/CarLinkForm";
import { ShippingCards } from "@/components/ShippingCards";
import { LinkArt, StepArt, type StepArtName } from "@/components/StepArt";
import { formatNumber } from "@/lib/format";
import { usdKrw } from "@/lib/fx";
import { KOREAN_CAR_SITES } from "@/lib/sales-content";

export const metadata: Metadata = {
  title: "How to buy and import a used car from Korea",
  description: "Step-by-step picture guide: choosing a car, quotation, full T/T payment, export documents, Ro-Ro or container shipping and arrival at your port.",
  alternates: { canonical: "/how-it-works" },
};

const STEPS: { art: StepArtName; you?: boolean; title: string; body: string }[] = [
  { art: "choose", you: true, title: "Choose a car", body: "Search our stock, or find a car on a Korean website and send us the link." },
  { art: "inspect", title: "Inspection and quotation", body: "Our staff inspect the vehicle in person and send you detailed photos, a condition report and a CIF price to your port." },
  { art: "pay", you: true, title: "Order and full payment", body: "Confirm the order and pay 100% of the proforma invoice by T/T to our company account within 48 hours." },
  { art: "collect", title: "Vehicle collection", body: "As soon as your payment is confirmed we collect the car and prepare it for export." },
  { art: "documents", title: "Export documents", body: "We deregister the car, issue the export certificate and clear Korean export customs." },
  { art: "ship", title: "Shipping and documents", body: "We book the vessel, then send you the shipping schedule and copies of the documents. The originals, including the B/L, follow by EMS or DHL." },
  { art: "arrive", you: true, title: "Arrival", body: "Your clearing agent receives the car at the destination port. We stay available for any questions." },
];

const PAYMENT_RULES = [
  { d: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z", title: "See it before you pay", body: "Ask for close-up photos or a video of any part. You decide before you pay." },
  { d: "M3 6h18v12H3zM3 10h18M7 15h4", title: "One payment only", body: "Pay the full amount once. We do not accept installments." },
  { d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3.500 2", title: "Within 48 hours", body: "Email us the T/T copy in time. If not, the car is released for other buyers." },
  { d: "M12 3 4 6v6c0 5 3.500 8 8 9 4.500-1 8-4 8-9V6zM8.500 12l2.500 2.500 4.500-5", title: "Company account only", body: "We never ask you to pay a personal account. Bank details are on your proforma invoice." },
];

/** 한국 사이트에서 찾은 차의 링크를 보내게 한다. */
function KoreanSites({ rate }: { rate: number }) {
  return (
    <section id="korean-sites" className="link-box" aria-labelledby="sites-heading">
      <h2 id="sites-heading">Found a car on a Korean website?</h2>
      <p>Send us the link. We check the car and quote the full price to your port.</p>
      <p className="link-box__step"><LinkArt name="open" /> <strong>Open a website and choose a car</strong></p>
      <ul className="site-links">
        {KOREAN_CAR_SITES.map((s) => (
          <li key={s.name}>
            <a href={s.url} target="_blank" rel="noopener noreferrer nofollow">
              <span className="notranslate" translate="no"><strong>{s.name}</strong> <span lang="ko">{s.local}</span></span>
              <span className="site-links__go"><span className="sr-only">Open website</span><span aria-hidden="true">↗</span></span>
            </a>
          </li>
        ))}
      </ul>
      <CarLinkForm />
      <details className="won-tip">
        <summary>How to read the prices</summary>
        <p>Prices on these websites are in units of 10,000 Korean won.</p>
        <p className="won-tip__eq notranslate" translate="no" dir="ltr"><span lang="ko">1,000만원</span> = ₩10,000,000 ≈ US${formatNumber(Math.round(1e7 / rate / 10) * 10)}</p>
        <p className="won-tip__note">Export costs and freight are not included. These websites belong to other companies, and a car may already be sold.</p>
      </details>
    </section>
  );
}

export default async function HowItWorksPage() {
  const { rate } = await usdKrw();
  return (
    <div className="container guide">
      <header className="guide__head">
        <h1>How to buy a used car from Korea</h1>
        <p className="guide__lead">You do 3 things. We do the rest.</p>
      </header>

      <div className="start">
        <Link href="/cars" className="start__stock">
          <span className="start__pic"><Image src="/brand/yard-cars.jpg" alt="" fill sizes="(max-width: 960px) 100vw, 640px" priority /></span>
          <span className="start__text">
            <h2>Search our stock</h2>
            <span className="btn btn--accent btn--lg">Start searching</span>
          </span>
        </Link>
        <KoreanSites rate={rate} />
      </div>

      <ol className="journey">
        {STEPS.map((s, i) => (
          <li key={s.art} className="journey__step">
            <div className="journey__pic">
              <StepArt name={s.art} />
              <span className="journey__num notranslate" translate="no">{i + 1}</span>
            </div>
            <div className="journey__text">
              <span className={s.you ? "who who--you" : "who"}>{s.you ? "You do this" : "We do this"}</span>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </div>
          </li>
        ))}
        <li>
          <Link href="/cars" className="journey__end">
            <strong>Search our stock</strong>
            <span className="btn btn--accent">Start searching</span>
          </Link>
        </li>
      </ol>

      <section className="section" aria-labelledby="pay-heading">
        <h2 id="pay-heading">Order and full payment</h2>
        <ul className="pay-rules">
          {PAYMENT_RULES.map((r) => (
            <li key={r.title}>
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={r.d} /></svg>
              <strong>{r.title}</strong>
              <p>{r.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="ship-heading">
        <h2 id="ship-heading">Two ways to ship</h2>
        <ShippingCards />
      </section>
    </div>
  );
}
