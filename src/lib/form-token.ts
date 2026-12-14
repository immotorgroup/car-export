import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const secret = () => {
  const s = process.env.INQUIRY_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("INQUIRY_SECRET is not set");
  return s ?? "dev-only-secret";
};

const sign = (ts: string) => createHmac("sha256", secret()).update(ts).digest("base64url");

/** 폼을 렌더링한 시각을 서명해서 숨김 필드로 넣는다. */
export function issueFormToken(): string {
  const ts = Date.now().toString();
  return `${ts}.${sign(ts)}`;
}

/** 서명이 맞고, 너무 빠르지(봇) 않고, 너무 오래되지 않았는지 확인한다. */
export function verifyFormToken(token: unknown, minMs = 3000, maxMs = 2 * 60 * 60 * 1000): boolean {
  if (typeof token !== "string") return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig) return false;
  const expected = Buffer.from(sign(ts));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  const age = Date.now() - Number(ts);
  return age >= minMs && age <= maxMs;
}
