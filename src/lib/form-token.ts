import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

let warned = false;
const secret = () => {
  // 따로 정하지 않았으면 이미 서버에만 있는 긴 키를 쓴다.
  // 관리자 비밀번호는 쓰지 않는다: 서명은 누구나 받아 볼 수 있어, 사람이 만든 짧은 비밀번호는 맞혀 볼 수 있다.
  const s = process.env.INQUIRY_SECRET || process.env.RESEND_API_KEY;
  if (s) return s;
  if (process.env.NODE_ENV === "production" && !warned) {
    warned = true;
    console.warn("[form-token] INQUIRY_SECRET is not set – using a derived fallback. Set it in production.");
  }
  // 비밀값이 없어도 페이지가 깨지지 않도록 배포 환경 정보로 대체값을 만든다 (스팸 방지 강도는 낮아짐)
  return createHash("sha256")
    .update(`inquiry:${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "local"}`)
    .digest("hex");
};

const sign = (ts: string) => createHmac("sha256", secret()).update(ts).digest("base64url");

/** 폼을 렌더링한 시각을 서명해서 숨김 필드로 넣는다. */
export function issueFormToken(): string {
  const ts = Date.now().toString();
  return `${ts}.${sign(ts)}`;
}

/** 서명이 맞고, 너무 빠르지(봇) 않고, 너무 오래되지 않았는지 확인한다. */
export function verifyFormToken(token: unknown, minMs = 3000, maxMs = 24 * 60 * 60 * 1000): boolean {
  if (typeof token !== "string") return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig) return false;
  const expected = Buffer.from(sign(ts));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  const age = Date.now() - Number(ts);
  return age >= minMs && age <= maxMs;
}
