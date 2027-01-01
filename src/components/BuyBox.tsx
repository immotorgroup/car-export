"use client";

import { formatUsd } from "@/lib/format";
import { DESTINATIONS, destLabel, freightFactor, INSPECTION_USD, INSURANCE_PCT } from "@/lib/shipping";
import { site, whatsappHref } from "@/lib/site";
import { saving, type VehicleStatus } from "@/lib/inventory/types";
import { WhatsAppIcon } from "./WhatsAppButton";
import { useQuote } from "./QuoteContext";

interface Props {
  priceUsd: number | null;
  body?: string;
  stockId: string;
  title: string;
  url: string;
  status: VehicleStatus;
  wasPriceUsd?: number;
  /** 예시 매물: "이 차"가 아니라 "이런 차" 문의로 바꾼다 */
  sample?: boolean;
}

/** 차량 상세의 가격·총액 계산 박스 + 핵심 CTA (문의 / WhatsApp). */
export function BuyBox({ priceUsd, body, stockId, title, url, status, sample, wasPriceUsd }: Props) {
  const ctx = useQuote();
  if (!ctx) return null;
  const { dest, setDest, inspection, setInspection, insurance, setInsurance, q, check, setIntent } = ctx;
  const off = status === "sold" ? null : saving({ priceUsd, wasPriceUsd });
  const canBuy = !sample && status === "available" && Boolean(priceUsd) && check?.level !== "stop";
  const quoteOnly = freightFactor(body) === null;
  const waText = `Hello ${site.name}, ${sample ? `I'm looking for a car like ${title}` : `I'm interested in ${title} (Stock #${stockId})`}${q ? ` delivered to ${q.dest.port}, ${q.dest.country}. Your website shows an estimated total of ${formatUsd(q.totalUsd)} (${q.incoterm} ${q.dest.port})` : ""}. ${url}`;

  return (
    <div className="buybox">
      <div className="buybox__row">
        <span>{sample ? "Example price (FOB Korea)" : "Car price (FOB Korea)"}</span>
        {priceUsd ? <strong className="notranslate" translate="no">{formatUsd(priceUsd)}</strong> : <strong>On request</strong>}
      </div>

      {off && (
        <p className="buybox__off">
          <span>Price reduced</span> <s className="notranslate" translate="no">{formatUsd(wasPriceUsd!)}</s> <strong className="badge badge--off">{`Save ${formatUsd(off.usd)} (${off.pct}%)`}</strong>
        </p>
      )}

      {priceUsd && !quoteOnly ? (
        <>
          <label className="buybox__dest">
            <span>Delivery to</span>
            <select value={dest} onChange={(e) => setDest(e.target.value)}>
              <option value="">Select destination port</option>
              {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{destLabel(d)}</option>)}
            </select>
            {!dest && <small>Port not in the list? Ask us for a quote.</small>}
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
          <div className="buybox__total" role="status">
            <span>Total price <span className="notranslate" translate="no">{`(${q?.incoterm ?? (insurance ? "CIF" : "C&F")})`}</span></span>
            {q ? <strong key="total" className="notranslate" translate="no">{formatUsd(q.totalUsd)}</strong> : <strong key="none" className="buybox__none">Select port</strong>}
          </div>
          <p className="buybox__duty">Import duty, taxes and port charges in your country are not included.</p>
          {check && (
            <p key={dest} className={`import-check import-check--${check.level}`} role={check.level === "stop" ? "alert" : "status"}>
              <span>{check.text}</span> <small>Import rules change. Confirm with your customs agent before you pay.</small>
            </p>
          )}
        </>
      ) : null}
      {quoteOnly && <p className="muted">We will quote the ocean freight for this vehicle to your port.</p>}

      {canBuy && (
        <a href="#inquiry" className="btn btn--accent btn--block" onClick={() => setIntent("buy")}>Buy this car – request invoice</a>
      )}
      <a href="#inquiry" className={`btn btn--block ${canBuy ? "btn--ghost" : "btn--accent"}`} onClick={() => setIntent(status === "reserved" ? "notify" : "quote")}>
        {sample ? "Find me a car like this" : status === "sold" ? "Find me a similar car" : status === "reserved" ? "Notify me if it becomes available" : "Ask a question"}
      </a>
      <a href={whatsappHref(site.contact.whatsapp, waText)} className="btn btn--wa btn--block" target="_blank" rel="noopener">
        <WhatsAppIcon /> Ask on WhatsApp
      </a>
      <p className="buybox__note">You will not be charged yet. Freight is an estimate – your final price is confirmed in our written quote.</p>
      <ul className="buybox__trust">
        <li>Ask for close-up photos or a video before you pay</li>
        <li>One full payment by T/T within 48 hours of your invoice</li>
        <li>Payment to our company bank account only</li>
      </ul>
    </div>
  );
}
