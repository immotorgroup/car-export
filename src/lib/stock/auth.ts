import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { tooMany } from "../rate-limit";
import { knownDealers, readDb, type Dealer } from "./listings";

export { tooMany };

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

/** 폼이 아닌 단순 버튼용. 폼에서는 isAdmin()으로 확인하고 안내 문구를 돌려준다. */
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("로그인이 필요합니다.");
}

/** 링크의 키가 맞고 사용 중인 딜러면 돌려준다. */
export async function dealerFromKey(key: string): Promise<Dealer | null> {
  if (!/^[0-9a-f]{40}$/.test(key)) return null;
  // 아무 주소나 넣어 보는 요청이 저장소를 계속 읽지 않게 한다. 기억해 둔 목록에 없어도 방금 만든 링크일 수 있어 몇 번은 직접 확인한다
  if (!(await knownDealers()).includes(key.slice(0, 8)) && tooMany("dealer-unknown", 30)) return null;
  const dealer = (await readDb()).dealers.find((d) => d.id === key.slice(0, 8));
  return dealer?.active && same(key.slice(8), dealer.token) ? dealer : null;
}

export const dealerKey = (d: Dealer) => d.id + d.token;
