import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { BUYERS, COUNTRIES_SERVED, SHIPMENTS, VISITS } from "@/lib/sales-content";
import { PartnerCards } from "@/components/PartnerCards";
import { PhotoCards } from "@/components/PhotoCards";
import { ShippingCards } from "@/components/ShippingCards";
import { StepArt, StockArt, type StepArtName } from "@/components/StepArt";
import { TrustCards } from "@/components/TrustCards";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export const metadata: Metadata = {
  title: `Why choose ${site.name}`,
  description: `Korean car export specialists. Why buyers in Africa, the Middle East and beyond import cars with ${site.name}: since ${site.foundingYear}, photos before you pay, one clear payment and trusted shipping partners.`,
  alternates: { canonical: "/why-im" },
};

const WORK: { art: StepArtName; title: string; body: string }[] = [
  { art: "choose", title: "We find the car", body: "Tell us the model and budget – we source from Korea's dealers and auctions every day." },
  { art: "inspect", title: "We inspect it in person", body: "Our staff inspect the vehicle in person and send you detailed photos, a condition report and a CIF price to your port." },
  { art: "documents", title: "We prepare the export papers", body: "We deregister the car, issue the export certificate and clear Korean export customs." },
  { art: "ship", title: "We ship it to your port", body: "By Ro-Ro vessel or in a container. We book the space and send you the shipping documents." },
];

export default function WhyImPage() {
  return (
    <div className="container">
      <section className="why-hero">
        <div className="why-hero__text">
          <p className="why-hero__kicker">Korean car specialists</p>
          <h1>{`Why choose ${site.name}`}</h1>
          <p className="hero__lead">
            {`Since ${site.foundingYear} we have exported Korean cars from Seoul to buyers across Africa, the Middle East and beyond.`}{" "}
            We make importing simple: a clear price to your port, photos before you pay and one clear payment to our company account.
          </p>
          <div className="hero__actions">
            <Link href="/cars" className="btn btn--accent">Browse cars</Link>
            <WhatsAppButton />
          </div>
          <ul className="hero__trust">
            <li><strong>{`${new Date().getFullYear() - site.foundingYear}+ years exporting`}</strong></li>
            <li><strong>{`${COUNTRIES_SERVED.length}+ countries served`}</strong></li>
            <li><strong>Ro-Ro · Container</strong></li>
          </ul>
        </div>
        <div className="why-hero__pic"><StockArt /></div>
      </section>

      <section className="section" aria-labelledby="work-heading">
        <h2 id="work-heading">Car specialists from start to finish</h2>
        <ul className="journey">
          {WORK.map((w) => (
            <li key={w.art} className="journey__step">
              <div className="journey__pic"><StepArt name={w.art} /></div>
              <div className="journey__text"><h3>{w.title}</h3><p>{w.body}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="trust-band" aria-labelledby="trust-heading">
        <h2 id="trust-heading">{`Why buyers choose ${site.name}`}</h2>
        <TrustCards />
      </section>

      <section className="section" aria-labelledby="ship-heading">
        <h2 id="ship-heading">Two ways to ship</h2>
        <ShippingCards />
      </section>

      <section className="section" aria-labelledby="shipments-heading">
        <h2 id="shipments-heading">Real shipments to our buyers</h2>
        <PhotoCards items={SHIPMENTS} />
      </section>

      <div className="cta-strip">
        <p><strong>Found a car you like?</strong> Ask us for the total price to your port.</p>
        <div className="cta-strip__actions">
          <Link href="/cars" className="btn btn--accent">Search cars</Link>
          <WhatsAppButton />
        </div>
      </div>

      <section className="section" aria-labelledby="buyers-heading">
        <h2 id="buyers-heading">{`Trusted by buyers in ${COUNTRIES_SERVED.length}+ countries`}</h2>
        <ul className="buyers">
          {BUYERS.map((b) => (
            <li key={b.img}>
              <Image src={b.img} alt={`${site.name} customer from ${b.country}`} width={360} height={270} sizes="(max-width: 640px) 50vw, 25vw" />
              <span>{b.country}</span>
            </li>
          ))}
        </ul>
        <p className="muted">We also supplied ambulances to the Government of Ghana (2013) and signed market MOUs for Cambodia (2014) and Guatemala (2015).</p>
      </section>

      <section className="section" aria-labelledby="visits-heading">
        <h2 id="visits-heading">We visit our buyers</h2>
        <p>We travel to meet our buyers in their own countries.</p>
        <PhotoCards items={VISITS} />
      </section>

      <section className="section" aria-labelledby="partners-heading">
        <h2 id="partners-heading">Partners and where we find cars</h2>
        <p>We ship with Hyundai Glovis and find cars at Korea&apos;s dealer auctions and on Encar.</p>
        <PartnerCards />
        <p><Link href="/about">Company profile and history →</Link></p>
      </section>
    </div>
  );
}
