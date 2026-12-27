"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { quote, type Quote } from "@/lib/shipping";
import { useDestination } from "@/lib/useDestination";

interface QuoteState {
  dest: string;
  setDest: (id: string) => void;
  inspection: boolean;
  setInspection: (v: boolean) => void;
  insurance: boolean;
  setInsurance: (v: boolean) => void;
  q: Quote | null;
}

const Ctx = createContext<QuoteState | null>(null);

/** 차량 상세: 가격 계산기와 문의 폼이 같은 견적(목적지·옵션)을 공유한다. */
export function QuoteProvider({ priceUsd, body, children }: { priceUsd: number | null; body?: string; children: React.ReactNode }) {
  const [dest, setDest] = useDestination();
  const [inspection, setInspection] = useState(false);
  const [insurance, setInsurance] = useState(true);
  const q = useMemo(
    () => (priceUsd && dest ? quote(priceUsd, body, dest, { inspection, insurance }) : null),
    [priceUsd, body, dest, inspection, insurance],
  );
  return <Ctx.Provider value={{ dest, setDest, inspection, setInspection, insurance, setInsurance, q }}>{children}</Ctx.Provider>;
}

export const useQuote = () => useContext(Ctx);

export function quoteSummary(q: Quote): string {
  const parts = [
    `Car FOB $${q.carUsd}`,
    `Freight $${q.freightUsd}`,
    q.inspectionUsd ? `Inspection $${q.inspectionUsd}` : "",
    q.insuranceUsd ? `Insurance $${q.insuranceUsd}` : "",
  ].filter(Boolean);
  return `Estimated ${q.incoterm} ${q.dest.port}, ${q.dest.country}: $${q.totalUsd} (${parts.join(" + ")})`;
}
