import "server-only";
import { createHmac } from "node:crypto";

// 회원가입 프로모션 (예: 첫 구매 US$50 할인 쿠폰). 금액은 영업 정책이므로 환경변수로 바꾼다.
export const PROMO_AMOUNT_USD = Number(process.env.PROMO_AMOUNT_USD ?? 50) || 50;

// 쿠폰 번호는 사이트 주소가 바뀌어도 그대로여야 한다. 그래서 처음 배포한 주소를 고정해 둔다 (바꾸면 이미 준 쿠폰이 무효가 된다).
const secret = () => process.env.INQUIRY_SECRET || `promo:${process.env.VERCEL ? "car-export-one.vercel.app" : "local"}`;

/** 이메일마다 고정된 쿠폰 코드 (같은 사람이 여러 번 가입해도 같은 코드) */
export function couponFor(email: string): string {
  const h = createHmac("sha256", secret()).update(email.trim().toLowerCase()).digest("hex").slice(0, 6).toUpperCase();
  return `IM${PROMO_AMOUNT_USD}-${h}`;
}
