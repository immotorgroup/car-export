"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { importCheck, type ImportCheck } from "@/lib/import-rules";
import { quote, type Quote } from "@/lib/shipping";
import { useDestination } from "@/lib/useDestination";

/** quote=문의, buy=구매 신청(인보이스 요청), notify=예약이 풀리면 알림 */
export type Intent = "quote" | "buy" | "notify";

interface QuoteState {
  intent: Intent;
  setIntent: (v: Intent) => void;
  dest: string;
  setDest: (id: string) => void;
  inspection: boolean;
  setInspection: (v: boolean) => void;
  insurance: boolean;
  setInsurance: (v: boolean) => void;
  q: Quote | null;
  check: ImportCheck | null;
}

interface Props {
  priceUsd: number | null;
  body?: string;
  year: number;
  fuel?: string;
  firstRegistered?: string;
  engineCc?: number;
  initialIntent?: Intent;
  children: React.ReactNode;
}

const Ctx = createContext<QuoteState | null>(null);

/** 차량 상세: 가격 계산기와 문의 폼이 같은 견적(목적지·옵션)을 공유한다. */
export function QuoteProvider({ priceUsd, body, year, fuel, firstRegistered, engineCc, initialIntent = "quote", children }: Props) {
  const [dest, setDest] = useDestination();
  const [chosen, setIntent] = useState<Intent>(initialIntent);
  const check = importCheck(dest, { year, fuel, body, firstRegistered, engineCc });
  // 그 나라에 들어갈 수 없는 차는 구매 신청을 받지 않고 상담으로 돌린다
  const intent = chosen === "buy" && check?.level === "stop" ? "quote" : chosen;
  const [inspection, setInspection] = useState(false);
  const [insurance, setInsurance] = useState(true);
  const q = useMemo(
    () => (priceUsd && dest ? quote(priceUsd, body, dest, { inspection, insurance }) : null),
    [priceUsd, body, dest, inspection, insurance],
  );
  return <Ctx.Provider value={{ intent, setIntent, dest, setDest, inspection, setInspection, insurance, setInsurance, q, check }}>{children}</Ctx.Provider>;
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
