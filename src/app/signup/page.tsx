import type { Metadata } from "next";
import { PROMO_AMOUNT_USD } from "@/lib/promo";
import { SignupForm } from "@/components/SignupForm";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Sign up free – get US$${PROMO_AMOUNT_USD} off your first car`,
  description: `Create a free ${site.name} account and get a US$${PROMO_AMOUNT_USD} discount coupon, deal alerts and priority quotes on Korean used cars.`,
  alternates: { canonical: "/signup" },
};

const PERKS = [
  `US$${PROMO_AMOUNT_USD} off your first car`,
  "Deal alerts for the cars you want",
  "Priority quotes from a dedicated sales manager",
  "Ask us to hold a car while you decide",
];

export default function SignupPage() {
  return (
    <div className="container signup">
      <div className="signup__intro">
        <p className="eyebrow">Members only offer</p>
        <h1>Sign up free &amp; get <span className="text-accent notranslate" translate="no">{`US$${PROMO_AMOUNT_USD}`}</span> off your first car</h1>
        <ul className="perks">{PERKS.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
      <div className="signup__card">
        <SignupForm amount={PROMO_AMOUNT_USD} />
      </div>
    </div>
  );
}
