import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: `${site.legalName} has exported Korean used cars, new cars and auto parts since ${site.foundingYear}. Head office in Seoul, buyers across Africa and the Middle East.`,
  alternates: { canonical: "/about" },
};

const history: [string, string][] = [
  ["2010", "IM MOTOR GROUP Co., Ltd. established"],
  ["Sep 2012", "Became an official supplier of DELKOR batteries"],
  ["Oct 2012", "Invited by the Korea Chamber of Commerce and Industry to lecture on selling cars online"],
  ["2013", "Began supplying ambulances to the Government of Ghana"],
  ["2014", "Signed a market MOU for Cambodia"],
  ["2015", "Signed a market MOU for Guatemala"],
];

const business: [string, string][] = [
  ["Used car export", "We sell only vehicles in safe, roadworthy condition, and we stand behind the condition we describe."],
  ["New car export and import", "Brand-new vehicles sourced to order."],
  ["Auto parts and supplies", "Engine oil, brake pads, oil/air/cabin filters, batteries and spare parts, recommended for your market, with exclusive supply contracts available."],
];

const partners = ["Hyundai Glovis", "DELKOR (official supplier)", "Daewoo International", "GS Caltex", "SpeedMate"];
const buyers = ["Ghana", "Libya", "Ethiopia", "Yemen", "Sudan", "Egypt", "Cameroon", "Morocco"];

export default function AboutPage() {
  return (
    <div className="container prose">
      <h1>{`About ${site.name}`}</h1>
      <p>
        {`${site.legalName} (${site.localName}) is a Korean vehicle and auto-parts exporter founded in ${site.foundingYear}. Led by President ${site.president}, we buy, inspect and ship Korean cars and parts to buyers around the world.`}
      </p>

      <h2>Company profile</h2>
      <dl className="profile">
        <div><dt>Company</dt><dd className="notranslate" translate="no">{site.legalName}</dd></div>
        <div><dt>President</dt><dd className="notranslate" translate="no">{site.president}</dd></div>
        <div><dt>Founded</dt><dd>{site.foundingYear}</dd></div>
        {site.offices.map((o) => (
          <div key={o.label}><dt>{o.label}</dt><dd className="notranslate" translate="no">{o.address}</dd></div>
        ))}
      </dl>

      <h2>What we do</h2>
      <ul>
        {business.map(([t, d]) => <li key={t}><strong>{t}.</strong> {d}</li>)}
      </ul>

      <h2>History</h2>
      <ul>
        {history.map(([d, e]) => <li key={d}><strong>{d}</strong> – {e}</li>)}
      </ul>

      <h2>Partners</h2>
      <p>{partners.join(" · ")}</p>

      <h2>Our buyers</h2>
      <p>We have shipped to buyers in these countries and more:</p>
      <p>{buyers.join(" · ")}</p>

      <h2>How we work</h2>
      <p>
        Our vision rests on three things: operational expertise, taking on new markets, and teamwork.
        We find buyers through overseas exhibitions and long-term local partners, and we ship by Ro-Ro, container or bulk vessel.
      </p>
      <p><Link href="/how-it-works">See how ordering works</Link> · <Link href="/contact">Contact us</Link></p>
    </div>
  );
}
