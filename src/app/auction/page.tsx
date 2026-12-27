import type { Metadata } from "next";
import { site } from "@/lib/site";
import { InquiryForm } from "@/components/InquiryForm";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export const metadata: Metadata = {
  title: "Buy from Korean car auctions",
  description: `Professional buyers can source cars from Korea's dealer auto auctions through ${site.name}: qualification, deposit, guided bidding, then export documents and shipping.`,
  alternates: { canonical: "/auction" },
};

// 보증금 금액은 영업 정책: 환경변수로 정한다 (없으면 "상담 시 안내" 문구)
const DEPOSIT = Number(process.env.AUCTION_DEPOSIT_USD ?? 0) || 0;

const AUCTIONS = [
  { name: "Hyundai Glovis Autobell", note: "One of Korea's largest dealer auctions" },
  { name: "Lotte Auto Auction", note: "Large weekly dealer auction" },
  { name: "K Car Auction", note: "Dealer auction run by K Car" },
  { name: "Autohub Auction", note: "Dealer auction" },
];

const STEPS = [
  { t: "Talk to a sales manager", b: "Tell us what you buy, your volume and target markets. Auction access is not open to every buyer." },
  { t: "Buyer qualification", b: "We check that you are an experienced importer who understands auction rules, risks and responsibilities." },
  { t: "Deposit", b: DEPOSIT ? `A US$${DEPOSIT.toLocaleString("en-US")} deposit is required before we bid for you.` : "A deposit is required before we bid for you – the amount is confirmed by our sales team." },
  { t: "Pick cars & set your max bid", b: "Choose cars from the auction lists with condition sheets. We review them with you and agree your maximum bid." },
  { t: "We bid for you", b: "We bid in the auction on your behalf. Your first bids are guided closely by your sales manager." },
  { t: "Payment, export & shipping", b: "After a successful bid we handle payment, deregistration, export documents and Ro-Ro or container shipping." },
];

const RULES = [
  ["Evaluate carefully", "Take the time to read the auction condition sheet and photos before bidding."],
  ["Bid at market price", "Prepare a budget that matches the current auction market."],
  ["No cancellation, no claims", "Auction houses do not accept cancellations or claims after a successful bid."],
];

export default function AuctionPage() {
  return (
    <>
      <section className="section--dark auction-hero">
        <div className="container">
          <p className="eyebrow eyebrow--light">For professional buyers</p>
          <h1>Buy from Korean car auctions</h1>
          <p className="hero__lead">
            Thousands of cars go through Korea&apos;s dealer auctions every week. {site.name} gives experienced importers access – we evaluate, bid, pay and ship for you.
          </p>
          <div className="hero__actions">
            <a href="#auction-request" className="btn btn--accent btn--lg">Request auction access</a>
            <WhatsAppButton text={`Hello ${site.name}, I'm a professional buyer and want to bid at Korean car auctions.`} label="Ask on WhatsApp" />
          </div>
        </div>
      </section>

      <div className="container">
        <section className="section reveal" aria-labelledby="auctions-heading">
          <p className="eyebrow">Korea&apos;s major auto auctions</p>
          <h2 id="auctions-heading">Where the cars come from</h2>
          <ul className="auction-list">
            {AUCTIONS.map((a) => <li key={a.name}><strong>{a.name}</strong><span>{a.note}</span></li>)}
          </ul>
          <p className="muted">Ask us which auctions we can bid at for you this week and for the latest schedule.</p>
        </section>

        <section className="section reveal" aria-labelledby="steps-heading">
          <p className="eyebrow">How it works</p>
          <h2 id="steps-heading">Auction buying in 6 steps</h2>
          <ol className="step-cards">
            {STEPS.map((s, i) => (
              <li key={s.t}><span className="step-cards__num">{String(i + 1).padStart(2, "0")}</span><strong>{s.t}</strong><p>{s.b}</p></li>
            ))}
          </ol>
        </section>

        <section className="section reveal warn-box" aria-labelledby="rules-heading">
          <h2 id="rules-heading">Not for first-time importers</h2>
          <p>Auctions carry more risk than buying from our stock. Before you bid, you must accept these rules:</p>
          <ul className="trust-grid">
            {RULES.map(([t, b]) => <li key={t}><strong>{t}</strong><p>{b}</p></li>)}
          </ul>
          <p className="muted">New to importing? Start with our <a href="/cars">ready-to-ship stock</a> – every price is fixed and we approve photos with you before shipping.</p>
        </section>

        <section className="section reveal" id="auction-request" aria-labelledby="req-heading">
          <h2 id="req-heading">Request auction access</h2>
          <p className="muted">Tell us about your business, the cars you buy and your monthly volume. A sales manager will contact you.</p>
          <InquiryForm defaultSubject="Auction access request" />
        </section>
      </div>
    </>
  );
}
