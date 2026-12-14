import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { after } from "next/server";
import { emailConfigured, sendInquiryEmail } from "./notify/email";
import { kakaoConfigured, sendInquiryKakao } from "./notify/kakao";

export type InquiryRecord = Record<string, string | undefined> & { receivedAt: string };

/**
 * 문의 전달.
 * - 항상 서버 로그에 남긴다 (알림이 모두 실패해도 호스팅 대시보드 Logs에서 복구 가능)
 * - 쓰기 가능한 서버(VPS 등)면 data/inquiries.jsonl 에도 저장
 * - 알림(이메일·카카오 알림톡·웹훅)은 응답을 보낸 뒤 백그라운드로 발송 → 방문자는 기다리지 않는다
 */
export async function deliverInquiry(record: InquiryRecord): Promise<boolean> {
  console.info("[inquiry]", JSON.stringify(record));

  if (!process.env.VERCEL) {
    try {
      const dir = path.join(process.cwd(), "data");
      await mkdir(dir, { recursive: true });
      await appendFile(path.join(dir, "inquiries.jsonl"), JSON.stringify(record) + "\n", "utf8");
    } catch (e) {
      console.error("[inquiry] file write failed", (e as Error).message);
    }
  }

  after(() => notifyAll(record));
  return true;
}

async function notifyAll(record: InquiryRecord) {
  const jobs: [string, () => Promise<boolean>][] = [];
  if (emailConfigured()) jobs.push(["email", () => sendInquiryEmail(record)]);
  if (kakaoConfigured()) jobs.push(["kakao", () => sendInquiryKakao(record)]);
  const hook = process.env.INQUIRY_WEBHOOK_URL;
  if (hook) {
    jobs.push([
      "webhook",
      async () =>
        (
          await fetch(hook, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "inquiry", ...record }),
            signal: AbortSignal.timeout(10_000),
          })
        ).ok,
    ]);
  }
  if (!jobs.length) {
    console.warn("[inquiry] no notification channel configured (RESEND_API_KEY / SOLAPI_* / INQUIRY_WEBHOOK_URL)");
    return;
  }
  const results = await Promise.allSettled(jobs.map(([, run]) => run()));
  results.forEach((r, i) => {
    const ok = r.status === "fulfilled" && r.value;
    const name = jobs[i][0];
    if (ok) console.info(`[notify:${name}] sent`);
    else console.error(`[notify:${name}] FAILED`, r.status === "rejected" ? String(r.reason) : "");
  });
}
