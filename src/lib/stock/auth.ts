import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { readDb, type Dealer } from "./listings";

// 관리자: ADMIN_PASSWORD 하나로 로그인. 비밀번호를 바꾸면 기존 로그인은 모두 풀린다.
// 딜러: 관리자가 만들어 준 전용 링크(/dealer/{키})로 접속. 관리자가 언제든 끌 수 있다.

const COOKIE = "im_admin";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
export const MIN_PASSWORD = 10;

// 붙여 넣을 때 섞인 앞뒤 빈칸·줄바꿈과 한글 조합 방식 차이는 무시한다.
const clean = (s: string) => s.normalize("NFC").trim();
const password = () => clean(process.env.ADMIN_PASSWORD ?? "");
export const adminReady = () => password().length >= MIN_PASSWORD;

const sha = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));
const sign = (exp: string) => createHmac("sha256", sha(`im-admin:${password()}`)).update(exp).digest("base64url");

export const passwordMatches = (given: string) => adminReady() && same(clean(given), password());

export async function startAdminSession() {
  const exp = String(Date.now() + SESSION_MS);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (!adminReady()) return false;
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(exp && sig) && same(sig, sign(exp)) && Number(exp) > Date.now();
}

export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("로그인이 필요합니다.");
}

/** 링크의 키가 맞고 사용 중인 딜러면 돌려준다. */
export async function dealerFromKey(key: string): Promise<Dealer | null> {
  if (!/^[0-9a-f]{40}$/.test(key)) return null;
  const dealer = (await readDb()).dealers.find((d) => d.id === key.slice(0, 8));
  return dealer?.active && same(key.slice(8), dealer.token) ? dealer : null;
}

export const dealerKey = (d: Dealer) => d.id + d.token;

/** 간단한 횟수 제한 (서버 인스턴스별). 초과하면 true. */
const hits = new Map<string, number[]>();
export function tooMany(bucket: string, limit: number, windowMs = 600_000): boolean {
  const now = Date.now();
  const recent = (hits.get(bucket) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(bucket, recent);
  return recent.length > limit;
}
