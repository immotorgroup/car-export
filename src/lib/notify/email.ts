import "server-only";
import { site } from "../site";
import { couponFor } from "../promo";
import type { InquiryRecord } from "../inquiry-delivery";

// Resend (https://resend.com) 이메일 발송.
// 필요: RESEND_API_KEY, INQUIRY_EMAIL_TO (쉼표로 여러 명)
// 선택: INQUIRY_EMAIL_FROM – 도메인 인증 전에는 기본값(onboarding@resend.dev)으로
//       Resend 가입 이메일 주소에게만 보낼 수 있다.

const BASE = (process.env.RESEND_BASE_URL ?? "https://api.resend.com").replace(/\/$/, "");

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.INQUIRY_EMAIL_TO);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** 메일 제목만 보고 급한 문의를 구분할 수 있게 한다 */
export const INTENT: Record<string, string> = { buy: "구매 신청 – 인보이스 요청", notify: "예약 풀리면 알림 요청" };

export async function sendInquiryEmail(r: InquiryRecord): Promise<boolean> {
  const vehicleUrl = r.vehicleId ? `${site.url}/vehicle/${r.vehicleId.toLowerCase()}` : undefined;
  const rows: [string, string | undefined][] = [
    ["Type", r.type],
    ["Request", INTENT[r.intent ?? ""]],
    ["Name", r.name],
    ["Email", r.email],
    ["Phone / WhatsApp", r.phone],
    ["Country", r.country],
    ["Destination port", r.port],
    ["Vehicle", r.vehicleId],
    ["Name on documents", r.consignee],
    ["Address on documents", r.address],
    ["Customer's estimate", r.quote],
    ["Coupon", r.coupon && `${r.coupon} ${r.email && r.coupon.toUpperCase() === couponFor(r.email) ? "(✓ 이 이메일로 발급한 쿠폰)" : "(⚠ 이 이메일로 발급한 쿠폰이 아님 – 확인 필요)"}`],
    ["Received", r.receivedAt],
  ];
  const filled = rows.filter((x): x is [string, string] => Boolean(x[1]));

  const html = `
    <h2 style="margin:0 0 12px">New inquiry – ${esc(r.subject ?? "")}</h2>
    <table cellpadding="6" style="border-collapse:collapse;font-size:14px">
      ${filled.map(([k, v]) => `<tr><td style="color:#5b6270">${k}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}
    </table>
    ${vehicleUrl ? `<p><a href="${esc(vehicleUrl)}">Open vehicle page</a></p>` : ""}
    <p style="white-space:pre-wrap;border-left:3px solid #1a35c8;padding-left:12px">${esc(r.message ?? "")}</p>
    <p style="color:#5b6270;font-size:12px">Reply to this email to answer the customer directly.</p>`;
  const text = [...filled.map(([k, v]) => `${k}: ${v}`), vehicleUrl ?? "", "", r.message ?? ""].join("\n");

  return sendEmail({ subject: `[${INTENT[r.intent ?? ""] ?? "Inquiry"}] ${r.subject ?? ""} – ${r.name ?? ""} (${r.country ?? ""})`, html, text, replyTo: r.email });
}

/** 딜러가 매물을 올리면 회사에 알린다. */
export async function sendStockEmail(title: string, rows: [string, string][]): Promise<boolean> {
  const admin = `${site.url}/admin`;
  const html = `
    <h2 style="margin:0 0 12px">새 매물 승인 요청 – ${esc(title)}</h2>
    <table cellpadding="6" style="border-collapse:collapse;font-size:14px">
      ${rows.map(([k, v]) => `<tr><td style="color:#5b6270">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}
    </table>
    <p><a href="${esc(admin)}">관리 페이지에서 확인하고 승인하기</a></p>`;
  return sendEmail({ subject: `[매물 등록] ${title}`, html, text: [...rows.map(([k, v]) => `${k}: ${v}`), "", admin].join("\n") });
}

async function sendEmail(mail: { subject: string; html: string; text: string; replyTo?: string }): Promise<boolean> {
  const to = process.env.INQUIRY_EMAIL_TO!.split(",").map((s) => s.trim()).filter(Boolean);
  const res = await fetch(`${BASE}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.INQUIRY_EMAIL_FROM || `${site.name} <onboarding@resend.dev>`,
      to,
      ...(mail.replyTo && { reply_to: mail.replyTo }),
      subject: mail.subject.replace(/\s+/g, " ").slice(0, 200),
      html: mail.html,
      text: mail.text,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) console.error("[notify:email] failed", res.status, (await res.text()).slice(0, 300));
  return res.ok;
}
