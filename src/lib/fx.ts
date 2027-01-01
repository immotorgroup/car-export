import "server-only";
import { pricing, setActiveRate } from "./pricing";

/**
 * USD/KRW 환율 — 상단 표시와 차량 가격 계산에 같은 값을 쓴다.
 * - PRICE_KRW_PER_USD 를 설정했으면 그 값(고정 환율)
 * - 없으면 무료 공개 환율 API를 1시간마다 받아온 실시간 환율, 실패 시 마지막 환율이나 1,400
 * live가 false면 오늘 환율이 아니므로 관리 화면에서 경고한다.
 */
let last: number | undefined;
export async function usdKrw(): Promise<{ rate: number; live: boolean }> {
  if (process.env.PRICE_KRW_PER_USD) return { rate: pricing.krwPerUsd, live: true };
  const url = process.env.FX_API_URL ?? "https://open.er-api.com/v6/latest/USD";
  try {
    const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      const rate = data.rates?.KRW;
      if (rate && rate > 500 && rate < 5000) return { rate: (last = Math.round(rate * 100) / 100), live: true };
    }
  } catch {
    // 네트워크 실패 시 마지막으로 받은 환율, 그것도 없으면 기본값 사용
  }
  return { rate: last ?? pricing.krwPerUsd, live: false };
}

/** 가격 계산 전에 호출: 표시 환율과 계산 환율을 맞춘다. */
export async function syncPricingRate(): Promise<void> {
  setActiveRate((await usdKrw()).rate);
}
