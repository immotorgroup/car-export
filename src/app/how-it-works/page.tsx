import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How to buy and import a used car from Korea",
  description: "Step-by-step: choosing a car, quotation, 70/30 T/T payment, export documents, Ro-Ro, container or bulk shipping and arrival at your port.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  ["Choose a car", "Search our inventory, or send us a link from Encar, KB Chachacha or a Korean auction. We can source cars we don't list."],
  ["Inspection and quotation", "Our staff inspect the vehicle in person and send you detailed photos, a condition report and a CIF price to your port."],
  ["Order and 70% deposit", "Confirm the order and we send a proforma invoice. Pay 70% by T/T to our registered company account within 3 days and email us the T/T receipt. We never ask for payment to a personal account."],
  ["Vehicle collection", "We collect the vehicles to your specification and send detailed photos so you can make the final selection."],
  ["Export documents", "We deregister the car, issue the export certificate and clear Korean export customs."],
  ["Shipping and balance", "We book Ro-Ro, container or bulk space and send you copies of the shipping documents, including the B/L. The 30% balance is due on receipt of the B/L copy; originals (commercial invoice, packing list, B/L) follow by EMS or DHL."],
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
      <h2>Shipping methods</h2>
      <ul>
        <li><strong>Ro-Ro.</strong> Vehicles are driven on and off the vessel. Cost-effective, but calls at a limited number of ports.</li>
        <li><strong>Container.</strong> Vehicles are packed into containers. Regular sailings to ports worldwide.</li>
        <li><strong>Bulk vessel.</strong> For heavy machinery, buses and large trucks. Irregular schedule and limited ports.</li>
      </ul>
      <p><Link href="/cars" className="btn btn--primary">Start searching</Link></p>
    </div>
  );
}
