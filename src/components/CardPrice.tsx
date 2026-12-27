"use client";

import { formatUsd } from "@/lib/format";
import { quote } from "@/lib/shipping";
import { useDestination } from "@/lib/useDestination";

/** 카드 가격: 목적지를 골랐으면 운임 포함 예상 총액(C&F)을 크게, FOB는 작게. */
export function CardPrice({ priceUsd, body }: { priceUsd: number | null; body?: string }) {
  const [dest] = useDestination();
  if (!priceUsd) return <p className="card__price">Price on request</p>;
  const q = dest ? quote(priceUsd, body, dest) : null;
  if (!q) {
    return (
      <p className="card__price">
        {formatUsd(priceUsd)} <small>FOB Korea</small>
      </p>
    );
  }
  return (
    <div className="card__price-box">
      <p className="card__total"><small>Total C&amp;F {q.dest.port}</small> {formatUsd(q.totalUsd)}</p>
      <p className="card__fob">Car {formatUsd(priceUsd)} FOB + est. freight</p>
    </div>
  );
}
