import { isAdmin } from "@/lib/stock/auth";

// 문의 알림 설정 점검용 (/admin 에 로그인한 상태에서만 열린다). 값은 절대 노출하지 않고 "설정됨/유효함" 여부만 알려준다. 메일은 보내지 않는다.
export const dynamic = "force-dynamic";

const mask = (email: string) =>
  email.replace(/^(.)(.*)(@.*)$/, (_, a: string, b: string, c: string) => `${a}${"*".repeat(Math.min(b.length, 6))}${c}`);

export async function GET() {
  if (!(await isAdmin())) return new Response(null, { status: 404 });
  const key = process.env.RESEND_API_KEY ?? "";
  const to = (process.env.INQUIRY_EMAIL_TO ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  let keyCheck: string = "not set";
  if (key) {
    try {
      // 도메인 목록 조회로 키 유효성만 확인 (발송 전용 키는 restricted 응답 = 키 자체는 유효)
      const res = await fetch(`${process.env.RESEND_BASE_URL ?? "https://api.resend.com"}/domains`, {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
      const body = (await res.json().catch(() => ({}))) as { name?: string; message?: string };
      keyCheck = res.ok || body.name === "restricted_api_key" ? "valid" : `invalid (${res.status} ${body.name ?? ""})`;
    } catch (e) {
      keyCheck = `check failed: ${(e as Error).message}`;
    }
  }

  return Response.json(
    {
      deployment: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      email: {
        RESEND_API_KEY: key ? `set (${key.startsWith("re_") ? "starts with re_" : "does NOT start with re_"})` : "missing",
        keyCheck,
        INQUIRY_EMAIL_TO: to.length ? to.map(mask) : "missing",
        from: process.env.INQUIRY_EMAIL_FROM ? "custom" : "onboarding@resend.dev (only delivers to the Resend account email)",
      },
      webhook: process.env.INQUIRY_WEBHOOK_URL ? "set" : "not set",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
