import "server-only";
import { site } from "../site";
import type { InquiryRecord } from "../inquiry-delivery";

// Resend (https://resend.com) 이메일 발송.
// 필요: RESEND_API_KEY, INQUIRY_EMAIL_TO (쉼표로 여러 명)
// 선택: INQUIRY_EMAIL_FROM – 도메인 인증 전에는 기본값(onboarding@resend.dev)으로
//       Resend 가입 이메일 주소에게만 보낼 수 있다.

const BASE = (process.env.RESEND_BASE_URL ?? "https://api.resend.com").replace(/\/$/, "");

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.INQUIRY_EMAIL_TO);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendInquiryEmail(r: InquiryRecord): Promise<boolean> {
  const to = process.env.INQUIRY_EMAIL_TO!.split(",").map((s) => s.trim()).filter(Boolean);
  const vehicleUrl = r.vehicleId ? `${site.url}/vehicle/${r.vehicleId.toLowerCase()}` : undefined;
  const rows: [string, string | undefined][] = [
    ["Type", r.type],
    ["Name", r.name],
    ["Email", r.email],
    ["Phone / WhatsApp", r.phone],
    ["Country", r.country],
    ["Destination port", r.port],
    ["Vehicle", r.vehicleId],
    ["Customer's estimate", r.quote],
    ["Coupon", r.coupon],
    ["Received", r.receivedAt],
  ];
  const filled = rows.filter((x): x is [string, string] => Boolean(x[1]));

  const html = `
    <h2 style="margin:0 0 12px">New inquiry – ${esc(r.subject ?? "")}</h2>
    <table cellpadding="6" style="border-collapse:collapse;font-size:14px">
      ${filled.map(([k, v]) => `<tr><td style="color:#5b6270">${k}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}
    </table>
    ${vehicleUrl ? `<p><a href="${esc(vehicleUrl)}">Open vehicle page</a></p>` : ""}
    <p style="white-space:pre-wrap;border-left:3px solid #1d4ed8;padding-left:12px">${esc(r.message ?? "")}</p>
    <p style="color:#5b6270;font-size:12px">Reply to this email to answer the customer directly.</p>`;
  const text = [...filled.map(([k, v]) => `${k}: ${v}`), vehicleUrl ?? "", "", r.message ?? ""].join("\n");

  const res = await fetch(`${BASE}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.INQUIRY_EMAIL_FROM || `${site.name} <onboarding@resend.dev>`,
      to,
      reply_to: r.email,
      subject: `[Inquiry] ${r.subject ?? ""} – ${r.name ?? ""} (${r.country ?? ""})`.slice(0, 200),
      html,
      text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error("[notify:email] failed", res.status, (await res.text()).slice(0, 300));
  return res.ok;
}
