import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { BUYERS, TRUST_POINTS } from "@/lib/sales-content";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export const metadata: Metadata = {
  title: `Why choose ${site.name}`,
  description: `Why buyers in Africa, the Middle East and beyond import Korean cars with ${site.name}: since ${site.foundingYear}, photos before you pay, one clear payment and trusted shipping partners.`,
  alternates: { canonical: "/why-im" },
};

const SHIPPING = [
  { title: "Ro-Ro", img: "/brand/roro.jpg", body: "Cars are driven onto the vessel – the most cost-effective option for ports with Ro-Ro service." },
  { title: "Container", img: "/brand/container.jpg", body: "Regular sailings to ports worldwide. Share a container and add parts to the same shipment." },
  { title: "Bulk vessel", img: "/brand/bulk.jpg", body: "For heavy machinery, buses and large trucks that don't fit Ro-Ro or containers." },
];

export default function WhyImPage() {
  return (
    <div className="container">
      <section className="page-head page-head--hero">
        <div>
          <h1>{`Why choose ${site.name}`}</h1>
          <p className="hero__lead">
            {`Since ${site.foundingYear} we have exported Korean cars and auto parts from Seoul to buyers across Africa, the Middle East and beyond.`}{" "}
            We make importing simple: a clear price to your port, photos before you pay and one clear payment to our company account.
          </p>
          <div className="hero__actions">
            <Link href="/cars" className="btn btn--accent">Browse cars</Link>
            <WhatsAppButton />
          </div>
        </div>
      </section>

      <ul className="trust-grid">
        {TRUST_POINTS.map((t) => <li key={t.title}><strong>{t.title}</strong><p>{t.body}</p></li>)}
      </ul>

      <section className="section" aria-labelledby="ship-heading">
        <h2 id="ship-heading">Three ways to ship</h2>
        <ul className="ship-cards">
          {SHIPPING.map((s) => (
            <li key={s.title}>
              <Image src={s.img} alt={`${s.title} shipping`} width={480} height={320} sizes="(max-width: 800px) 100vw, 33vw" />
              <strong>{s.title}</strong>
              <p>{s.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="buyers-heading">
        <h2 id="buyers-heading">{`Trusted by buyers in ${BUYERS.length}+ countries`}</h2>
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

      <section className="section" aria-labelledby="partners-heading">
        <h2 id="partners-heading">Partners</h2>
        <p>Hyundai Glovis · DELKOR (official supplier) · Daewoo International · GS Caltex · SpeedMate</p>
        <p><Link href="/about">Company profile and history →</Link></p>
      </section>
    </div>
  );
}
