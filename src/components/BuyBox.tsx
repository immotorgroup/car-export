"use client";

import { formatUsd } from "@/lib/format";
import { DESTINATIONS, destLabel, freightFactor, INSPECTION_USD, INSURANCE_PCT } from "@/lib/shipping";
import { site, whatsappHref } from "@/lib/site";
import { useQuote } from "./QuoteContext";

interface Props {
  priceUsd: number | null;
  body?: string;
  stockId: string;
  title: string;
  url: string;
  sold: boolean;
}

/** 차량 상세의 가격·총액 계산 박스 + 핵심 CTA (문의 / WhatsApp). */
export function BuyBox({ priceUsd, body, stockId, title, url, sold }: Props) {
  const ctx = useQuote();
  if (!ctx) return null;
  const { dest, setDest, inspection, setInspection, insurance, setInsurance, q } = ctx;
  const quoteOnly = freightFactor(body) === null;
  const waText = `Hello ${site.name}, I'm interested in ${title} (Stock #${stockId})${q ? ` delivered to ${q.dest.port}, ${q.dest.country}` : ""}. ${url}`;

  return (
    <div className="buybox">
      <div className="buybox__row">
        <span>Car price (FOB Korea)</span>
        <strong>{priceUsd ? formatUsd(priceUsd) : "On request"}</strong>
      </div>

      {priceUsd && !quoteOnly ? (
        <>
          <label className="buybox__dest">
            <span>Delivery to</span>
            <select value={dest} onChange={(e) => setDest(e.target.value)}>
              <option value="">Select destination port</option>
              {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{destLabel(d)}</option>)}
            </select>
          </label>
          <label className="buybox__check">
            <input type="checkbox" checked={inspection} onChange={(e) => setInspection(e.target.checked)} />
            Pre-export inspection <span className="muted">(+{formatUsd(INSPECTION_USD)})</span>
          </label>
          <label className="buybox__check">
            <input type="checkbox" checked={insurance} onChange={(e) => setInsurance(e.target.checked)} />
            Marine insurance <span className="muted">({INSURANCE_PCT}%)</span>
          </label>
          {q && (
            <dl className="buybox__lines">
              <div><dt>Est. ocean freight (Ro-Ro)</dt><dd>{formatUsd(q.freightUsd)}</dd></div>
              {q.inspectionUsd > 0 && <div><dt>Inspection</dt><dd>{formatUsd(q.inspectionUsd)}</dd></div>}
              {q.insuranceUsd > 0 && <div><dt>Insurance</dt><dd>{formatUsd(q.insuranceUsd)}</dd></div>}
            </dl>
          )}
          <div className="buybox__total">
            <span>Total price ({q?.incoterm ?? (insurance ? "CIF" : "C&F")})</span>
            <strong>{q ? formatUsd(q.totalUsd) : "Select port"}</strong>
          </div>
        </>
      ) : null}
      {quoteOnly && <p className="muted">Trucks, buses and machinery ship by container or bulk vessel – we will quote the freight for your port.</p>}

      <a href="#inquiry" className="btn btn--accent btn--block">
        {sold ? "Find me a similar car" : q ? "Get this price – Inquire now" : "Inquire now"}
      </a>
      <a href={whatsappHref(site.contact.whatsapp, waText)} className="btn btn--wa btn--block" target="_blank" rel="noopener">
        Ask on WhatsApp
      </a>
      <p className="buybox__note">You will not be charged yet. Freight is an estimate – your final price is confirmed in our written quote.</p>
      <ul className="buybox__trust">
        <li>Approve detailed photos before shipping</li>
        <li>70% deposit, 30% balance after B/L copy</li>
        <li>Payment to our company bank account only</li>
      </ul>
    </div>
  );
}
