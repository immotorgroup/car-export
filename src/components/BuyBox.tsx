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
  /** 예시 매물: "이 차"가 아니라 "이런 차" 문의로 바꾼다 */
  sample?: boolean;
}

/** 차량 상세의 가격·총액 계산 박스 + 핵심 CTA (문의 / WhatsApp). */
export function BuyBox({ priceUsd, body, stockId, title, url, sold, sample }: Props) {
  const ctx = useQuote();
  if (!ctx) return null;
  const { dest, setDest, inspection, setInspection, insurance, setInsurance, q } = ctx;
  const quoteOnly = freightFactor(body) === null;
  const waText = `Hello ${site.name}, ${sample ? `I'm looking for a car like ${title}` : `I'm interested in ${title} (Stock #${stockId})`}${q ? ` delivered to ${q.dest.port}, ${q.dest.country}` : ""}. ${url}`;

  return (
    <div className="buybox">
      <div className="buybox__row">
        <span>{sample ? "Example price (FOB Korea)" : "Car price (FOB Korea)"}</span>
        {priceUsd ? <strong className="notranslate" translate="no">{formatUsd(priceUsd)}</strong> : <strong>On request</strong>}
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
            Pre-export inspection <span className="muted notranslate" translate="no">{`(+${formatUsd(INSPECTION_USD)})`}</span>
          </label>
          <label className="buybox__check">
            <input type="checkbox" checked={insurance} onChange={(e) => setInsurance(e.target.checked)} />
            Marine insurance <span className="muted notranslate" translate="no">{`(${INSURANCE_PCT}%)`}</span>
          </label>
          {q && (
            <dl className="buybox__lines">
              <div><dt>Est. ocean freight (Ro-Ro)</dt><dd className="notranslate" translate="no">{formatUsd(q.freightUsd)}</dd></div>
              {q.inspectionUsd > 0 && <div><dt>Inspection</dt><dd className="notranslate" translate="no">{formatUsd(q.inspectionUsd)}</dd></div>}
              {q.insuranceUsd > 0 && <div><dt>Insurance</dt><dd className="notranslate" translate="no">{formatUsd(q.insuranceUsd)}</dd></div>}
            </dl>
          )}
          <div className="buybox__total">
            <span>Total price <span className="notranslate" translate="no">{`(${q?.incoterm ?? (insurance ? "CIF" : "C&F")})`}</span></span>
            {q ? <strong key="total" className="notranslate" translate="no">{formatUsd(q.totalUsd)}</strong> : <strong key="none">Select port</strong>}
          </div>
        </>
      ) : null}
      {quoteOnly && <p className="muted">Trucks, buses and machinery ship by container or bulk vessel – we will quote the freight for your port.</p>}

      <a href="#inquiry" className="btn btn--accent btn--block">
        {sample ? "Find me a car like this" : sold ? "Find me a similar car" : q ? "Get this price – Inquire now" : "Inquire now"}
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
