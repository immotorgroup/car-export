import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How to buy and import a used car from Korea",
  description: "Step-by-step: choosing a car, inspection, payment, export documents, RoRo or container shipping and customs clearance at your port.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  ["Choose a car", "Search our inventory, or send us a link from Encar, KB Chachacha or a Korean auction. We can source cars we don't list."],
  ["Inspection and quotation", "Our staff inspect the vehicle in person and send you detailed photos, a condition report and a CIF price to your port."],
  ["Reservation and payment", "Confirm the order and pay by bank transfer to our registered company account. We never ask for payment to a personal account."],
  ["Export documents", "We deregister the car, issue the export certificate and clear Korean export customs."],
  ["Shipping", "We book RoRo or container space from Incheon or Pyeongtaek and send you the bill of lading and tracking."],
  ["Arrival", "Your clearing agent receives the car at the destination port. We stay available for any questions."],
];

export default function HowItWorksPage() {
  return (
    <div className="container prose">
      <h1>How to buy a used car from Korea</h1>
      <ol className="steps steps--vertical">
        {steps.map(([title, body]) => (
          <li key={title}><h2>{title}</h2><p>{body}</p></li>
        ))}
      </ol>
      <p><Link href="/cars" className="btn btn--primary">Start searching</Link></p>
    </div>
  );
}
