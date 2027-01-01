"use server";

import { headers } from "next/headers";
import { deliverInquiry } from "@/lib/inquiry-delivery";
import { z } from "zod";
import { verifyFormToken } from "@/lib/form-token";
import { cleanPhone, phoneRule } from "@/lib/phone";

export interface InquiryState {
  status: "idle" | "ok" | "error";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  /** 오류 시 입력값을 되돌려줘 사용자가 다시 쓰지 않게 한다. */
  values?: Record<string, string>;
}

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.email("Please enter a valid email").max(120),
  phone: phoneRule,
  country: z.string().trim().min(2, "Please enter your country").max(60),
  port: z.string().trim().min(2, "Please enter your destination port. Not sure? Write the nearest port").max(60),
  subject: z.string().trim().min(3, "Please add a subject").max(150),
  message: z.string().trim().max(3000),
  intent: z.enum(["quote", "buy", "notify"]).catch("quote"),
  consignee: z.string().trim().max(120).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  coupon: z.string().trim().max(30).regex(/^[A-Za-z0-9-]*$/, "Letters, numbers and - only").optional().or(z.literal("")),
  quote: z.string().trim().max(400).optional().or(z.literal("")),
  vehicleId: z.string().regex(/^(IM|KA|E|K)\d{4,12}$/).optional().or(z.literal("")),
}).superRefine((d, ctx) => {
  // 구매·알림 신청은 메시지 없이도 받는다
  if (d.intent === "quote" && d.message.length < 10) ctx.addIssue({ code: "custom", path: ["message"], message: "Please write at least 10 characters" });
  if (d.intent === "buy" && (d.consignee ?? "").length < 2) ctx.addIssue({ code: "custom", path: ["consignee"], message: "Please enter the name for the documents" });
});

const DONE = {
  quote: "Thank you! We will reply within 24 hours.",
  buy: "Thank you! We will check that the car is still available and email your proforma invoice. Please do not send any money before you receive it.",
  notify: "Thank you! We will email you if this car becomes available again.",
};

// 간단한 메모리 기반 IP 제한 (서버 1대 기준). 여러 대로 늘리면 Redis 등으로 옮긴다.
const hits = new Map<string, number[]>();
function rateLimited(ip: string, limit = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limit;
}

export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const values: Record<string, string> = {};
  for (const key of ["name", "email", "phone", "country", "port", "coupon", "subject", "message", "intent", "consignee", "address"]) {
    values[key] = String(formData.get(key) ?? "").slice(0, 3000);
  }
  values.phone = cleanPhone(values.phone);

  // 1) 허니팟: 사람에게는 보이지 않는 필드가 채워져 있으면 봇
  if (formData.get("website")) return { status: "ok", message: "Thank you! We will reply within 24 hours." };

  // 2) 서명된 타임스탬프: 위조·재사용·초고속 자동 제출 차단
  if (!verifyFormToken(formData.get("token"))) {
    return { status: "error", message: "The form expired or was sent too quickly. Please wait a moment and try again.", values };
  }

  // 3) IP 기준 요청 제한
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) return { status: "error", message: "Too many requests. Please try again later.", values };

  // 4) 서버측 입력 검증
  const parsed = schema.safeParse({ ...values, quote: String(formData.get("quote") ?? "").slice(0, 400), vehicleId: formData.get("vehicleId") ?? "" });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values };
  }

  // 5) 전달·저장
  const record = { ...parsed.data, receivedAt: new Date().toISOString(), ip };
  const delivered = await deliverInquiry(record);
  if (!delivered) {
    return { status: "error", message: "Sorry, we could not send your message. Please email us directly.", values };
  }

  return { status: "ok", message: DONE[parsed.data.intent] };
}
