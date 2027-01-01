"use client";

import { formatUsd } from "@/lib/format";
import { quote } from "@/lib/shipping";
import { useDestination } from "@/lib/useDestination";

/** 카드 가격: 목적지를 골랐으면 운임·보험 포함 예상 총액(CIF)을 (상세 화면과 같은 금액) 크게, FOB는 작게. */
export function CardPrice({ priceUsd, body }: { priceUsd: number | null; body?: string }) {
  const [dest] = useDestination();
  if (!priceUsd) return <p className="card__price">Price on request</p>;
  const q = dest ? quote(priceUsd, body, dest, { insurance: true }) : null;
  if (!q) {
    return (
      <p className="card__price">
        <span className="notranslate" translate="no">{formatUsd(priceUsd)}</span> <small>FOB Korea</small>
      </p>
    );
  }
  return (
    <div className="card__price-box" key={q.dest.id}>
      <p className="card__total"><small>Total <span className="notranslate" translate="no">{`${q.incoterm} ${q.dest.port}`}</span></small> <span className="notranslate" translate="no">{formatUsd(q.totalUsd)}</span></p>
      <p className="card__fob"><span className="notranslate" translate="no">{`FOB ${formatUsd(priceUsd)}`}</span> + estimated freight and insurance</p>
    </div>
  );
}
