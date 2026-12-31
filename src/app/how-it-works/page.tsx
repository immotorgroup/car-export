import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How to buy and import a used car from Korea",
  description: "Step-by-step: choosing a car, quotation, full T/T payment, export documents, Ro-Ro, container or bulk shipping and arrival at your port.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  ["Choose a car", "Search our inventory, or send us a link from Encar, KB Chachacha or a Korean auction. We can source cars we don't list."],
  ["Inspection and quotation", "Our staff inspect the vehicle in person and send you detailed photos, a condition report and a CIF price to your port."],
  ["Order and full payment", "Ask any last questions about the car, then confirm the order and we send a proforma invoice. Pay 100% in one payment by T/T to our registered company account within 48 hours and email us the T/T copy. If we do not receive it in time, the car is released for other buyers. We do not accept installments, and we never ask for payment to a personal account."],
  ["Vehicle collection", "As soon as your payment is confirmed we collect the car and prepare it for export."],
  ["Export documents", "We deregister the car, issue the export certificate and clear Korean export customs."],
  ["Shipping and documents", "We book Ro-Ro, container or bulk space and send you the shipping schedule, then copies of the shipping documents, including the B/L. The originals (commercial invoice, packing list, B/L) follow by EMS or DHL."],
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
      <p><Link href="/cars" className="btn btn--accent">Start searching</Link></p>
    </div>
  );
}
