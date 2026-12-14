import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import type { InquiryRecord } from "../inquiry-delivery";

// 카카오 알림톡 – 솔라피(https://solapi.com) 경유.
// 필요: SOLAPI_API_KEY, SOLAPI_API_SECRET, KAKAO_PF_ID(카카오 채널 연동 ID),
//       KAKAO_TEMPLATE_ID(검수 승인된 템플릿), KAKAO_NOTIFY_TO(받을 휴대폰, 쉼표로 여러 명),
//       SOLAPI_SENDER(솔라피에 등록한 발신번호 – 알림톡 실패 시 문자로 대신 발송)
// 템플릿 문구는 DEPLOY.md 참고. 변수: #{name} #{country} #{vehicle} #{subject} #{contact}

const BASE = (process.env.SOLAPI_BASE_URL ?? "https://api.solapi.com").replace(/\/$/, "");

export const kakaoConfigured = () =>
  ["SOLAPI_API_KEY", "SOLAPI_API_SECRET", "KAKAO_PF_ID", "KAKAO_TEMPLATE_ID", "KAKAO_NOTIFY_TO", "SOLAPI_SENDER"].every(
    (k) => Boolean(process.env[k]),
  );

function authHeader(): string {
  const date = new Date().toISOString();
  const salt = randomBytes(16).toString("hex");
  const signature = createHmac("sha256", process.env.SOLAPI_API_SECRET!).update(date + salt).digest("hex");
  return `HMAC-SHA256 apiKey=${process.env.SOLAPI_API_KEY}, date=${date}, salt=${salt}, signature=${signature}`;
}

const digits = (s: string) => s.replace(/\D/g, "");
const clip = (s: string | undefined, n: number) => {
  const v = (s ?? "").replace(/\s+/g, " ").trim();
  return v.length > n ? `${v.slice(0, n - 1)}…` : v || "-";
};

export async function sendInquiryKakao(r: InquiryRecord): Promise<boolean> {
  const variables = {
    "#{name}": clip(r.name, 40),
    "#{country}": clip(r.country, 30),
    "#{vehicle}": clip(r.vehicleId, 20),
    "#{subject}": clip(r.subject, 60),
    "#{contact}": clip([r.email, r.phone].filter(Boolean).join(" / "), 80),
  };
  const messages = process.env.KAKAO_NOTIFY_TO!.split(",").map(digits).filter(Boolean).map((to) => ({
    to,
    from: digits(process.env.SOLAPI_SENDER!),
    kakaoOptions: {
      pfId: process.env.KAKAO_PF_ID,
      templateId: process.env.KAKAO_TEMPLATE_ID,
      variables,
      disableSms: false, // 알림톡 실패 시 문자로 대체 발송
    },
  }));

  const res = await fetch(`${BASE}/messages/v4/send-many/fast`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.text();
  if (!res.ok) {
    console.error("[notify:kakao] failed", res.status, body.slice(0, 300));
    return false;
  }
  try {
    const json = JSON.parse(body) as { failedMessageList?: unknown[]; groupInfo?: { count?: { total?: number; registeredFailed?: number } } };
    const failed = json.failedMessageList?.length ?? 0;
    if (failed) console.error("[notify:kakao] some messages failed", JSON.stringify(json.failedMessageList).slice(0, 300));
    return failed < messages.length;
  } catch {
    return true;
  }
}
