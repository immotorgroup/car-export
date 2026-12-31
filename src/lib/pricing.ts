// 국내 판매가(KRW) → 수출 표시가(USD, FOB) 변환 규칙.
// 환율·마진·수출 수수료는 영업 정책이므로 환경변수로 관리한다.

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const pricing = {
  /** 1 USD = ? KRW */
  krwPerUsd: num(process.env.PRICE_KRW_PER_USD, 1400),
  /** 차량가에 붙는 마진 (%) */
  markupPct: Number(process.env.PRICE_MARKUP_PCT ?? 0) || 0,
  /** 대당 고정 비용: 말소·수출통관·국내 탁송 등 (KRW) */
  fixedFeeKrw: Number(process.env.PRICE_FIXED_FEE_KRW ?? 0) || 0,
};

/** 관리 화면에서 새 매물의 수출가를 자동으로 채울 때 딜러 희망가(달러 환산)에 더하는 금액 */
export const EXPORT_ADD_USD = 250;

/** 이번 요청에 쓰는 환율. PRICE_KRW_PER_USD가 없으면 실시간 환율로 갱신된다 (lib/fx.ts). */
let activeKrwPerUsd = pricing.krwPerUsd;
export function setActiveRate(rate: number) {
  if (Number.isFinite(rate) && rate > 500 && rate < 5000) activeKrwPerUsd = rate;
}

export function krwToUsd(krw: number | null | undefined): number | null {
  if (!krw || krw <= 0) return null;
  const usd = ((krw * (1 + pricing.markupPct / 100)) + pricing.fixedFeeKrw) / activeKrwPerUsd;
  return Math.round(usd / 50) * 50;
}

/** 검색 필터용 역변환 (USD 예산 → 국내 판매가 KRW) */
export function usdToKrw(usd: number): number {
  return Math.max(0, Math.round((usd * activeKrwPerUsd - pricing.fixedFeeKrw) / (1 + pricing.markupPct / 100)));
}
