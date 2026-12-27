import "server-only";
import { pricing } from "./pricing";

/**
 * 상단 표시용 USD/KRW 환율.
 * 무료 공개 환율 API에서 1시간마다 받아오고, 실패하면 가격 계산에 쓰는 설정 환율(PRICE_KRW_PER_USD)을 보여준다.
 */
export async function usdKrw(): Promise<{ rate: number; live: boolean }> {
  const url = process.env.FX_API_URL ?? "https://open.er-api.com/v6/latest/USD";
  try {
    const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      const rate = data.rates?.KRW;
      if (rate && rate > 500 && rate < 5000) return { rate, live: true };
    }
  } catch {
    // 네트워크 실패 시 설정값 사용
  }
  return { rate: pricing.krwPerUsd, live: false };
}
