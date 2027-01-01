import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { keepLost } from "./lost-inquiries";
import { emailConfigured, sendInquiryEmail } from "./notify/email";
import { storageReady } from "./stock/store";

export type InquiryRecord = Record<string, string | undefined> & { receivedAt: string };

/**
 * 문의 전달. 회사가 받을 수 있게 된 것을 확인한 뒤에만 true ("감사합니다" 화면).
 * 1. 알림(이메일·웹훅)을 보낸다. 실패하면 한 번 더 시도한다.
 * 2. 그래도 안 되면 매물 저장소에 남긴다 → /admin 위쪽에 "메일로 못 받은 문의"로 나온다.
 * 3. 둘 다 안 되면 false → 손님에게 이메일·WhatsApp으로 연락해 달라고 알린다.
 * 서버 로그에도 항상 남긴다. 쓰기 가능한 서버(VPS 등)면 data/inquiries.jsonl 에도 저장한다.
 */
export async function deliverInquiry(record: InquiryRecord): Promise<boolean> {
  console.info("[inquiry]", JSON.stringify(record));

  let filed = false;
  if (!process.env.VERCEL) {
    try {
      const dir = path.join(process.cwd(), "data");
      await mkdir(dir, { recursive: true });
      await appendFile(path.join(dir, "inquiries.jsonl"), JSON.stringify(record) + "\n", "utf8");
      filed = true;
    } catch (e) {
      console.error("[inquiry] file write failed", (e as Error).message);
    }
  }

  if (await notifyAll(record)) return true;
  if (storageReady()) {
    try {
      await keepLost(record);
      console.warn("[inquiry] kept in storage – see /admin");
      return true;
    } catch (e) {
      console.error("[inquiry] storage failed", (e as Error).message);
    }
  }
  return filed;
}

/** 알림 통로 하나라도 성공하면 true */
async function notifyAll(record: InquiryRecord): Promise<boolean> {
  const jobs: [string, () => Promise<boolean>][] = [];
  if (emailConfigured()) jobs.push(["email", () => sendInquiryEmail(record)]);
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
            signal: AbortSignal.timeout(8000),
          })
        ).ok,
    ]);
  }
  if (!jobs.length) console.warn("[inquiry] no notification channel configured (RESEND_API_KEY / INQUIRY_WEBHOOK_URL)");

  const results = await Promise.all(
    jobs.map(async ([name, run]) => {
      for (let attempt = 1; attempt <= 2; attempt++) {
        if (attempt > 1) await new Promise((r) => setTimeout(r, 800));
        const ok = await run().catch((e) => (console.error(`[notify:${name}]`, String(e)), false));
        if (ok) return console.info(`[notify:${name}] sent`), true;
      }
      console.error(`[notify:${name}] FAILED`);
      return false;
    }),
  );
  return results.some(Boolean);
}
