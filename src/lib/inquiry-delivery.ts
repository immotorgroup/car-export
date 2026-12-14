import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

export type InquiryRecord = Record<string, string | undefined> & { receivedAt: string };

/**
 * 문의 전달. 하나라도 성공하면 true.
 * 1) INQUIRY_WEBHOOK_URL 이 있으면 JSON으로 POST (Make·Zapier·n8n·Slack 등으로 이메일/메신저 알림)
 * 2) 쓰기 가능한 서버(VPS 등)면 data/inquiries.jsonl 파일에 저장
 *    (Vercel 같은 서버리스는 파일이 남지 않으므로 1번이나 DB를 써야 한다)
 * 3) 항상 서버 로그에 남긴다 (호스팅 대시보드의 로그에서 확인 가능)
 */
export async function deliverInquiry(record: InquiryRecord): Promise<boolean> {
  let ok = false;
  console.info("[inquiry]", JSON.stringify(record));

  const hook = process.env.INQUIRY_WEBHOOK_URL;
  if (hook) {
    try {
      const res = await fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "inquiry", ...record }),
        signal: AbortSignal.timeout(10_000),
      });
      ok ||= res.ok;
      if (!res.ok) console.error("[inquiry] webhook failed", res.status);
    } catch (e) {
      console.error("[inquiry] webhook error", (e as Error).message);
    }
  }

  if (!process.env.VERCEL) {
    try {
      const dir = path.join(process.cwd(), "data");
      await mkdir(dir, { recursive: true });
      await appendFile(path.join(dir, "inquiries.jsonl"), JSON.stringify(record) + "\n", "utf8");
      ok = true;
    } catch (e) {
      console.error("[inquiry] file write failed", (e as Error).message);
    }
  }

  // 웹훅도 파일도 없는 환경(설정 전 Vercel)에서는 로그만 남기고 사용자에게는 성공으로 처리한다.
  return ok || (!hook && Boolean(process.env.VERCEL));
}
