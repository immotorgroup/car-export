"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { deliverInquiry } from "@/lib/inquiry-delivery";
import { z } from "zod";
import { verifyFormToken } from "@/lib/form-token";
import { cleanPhone, phoneRule } from "@/lib/phone";
import { isFull, tooMany } from "@/lib/rate-limit";
import { STOCK_ID, countInquiry } from "@/lib/stock/listings";
import { storageReady } from "@/lib/stock/store";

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
  quote: "Thank you! Your message has been sent. We usually reply within 24 hours.",
  buy: "Thank you! We will check that the car is still available and email your proforma invoice. Please do not send any money before you receive it.",
  notify: "Thank you! We will email you if this car becomes available again.",
};

export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const values: Record<string, string> = {};
  for (const key of ["name", "email", "phone", "country", "port", "coupon", "subject", "message", "intent", "consignee", "address"]) {
    values[key] = String(formData.get(key) ?? "").slice(0, 3000);
  }
  values.phone = cleanPhone(values.phone);

  // 1) 허니팟: 사람에게는 보이지 않는 필드가 채워져 있으면 봇
  if (formData.get("website")) return { status: "ok", message: DONE.quote };

  // 2) 서명된 타임스탬프: 위조·재사용·초고속 자동 제출 차단
  if (!verifyFormToken(formData.get("token"))) {
    return { status: "error", message: "The form expired or was sent too quickly. Please wait a moment and try again.", values };
  }

  // 3) IP 기준 요청 제한: 보낸 것만 센다. 잘못 적어 다시 누른 손님을 막지 않는다 (자동 반복은 40번에서 막는다)
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (isFull(`inquiry:${ip}`, 5) || tooMany(`inquiry-try:${ip}`, 40)) return { status: "error", message: "Too many requests. Please try again later.", values };

  // 4) 서버측 입력 검증
  const parsed = schema.safeParse({ ...values, quote: String(formData.get("quote") ?? "").slice(0, 400), vehicleId: formData.get("vehicleId") ?? "" });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values };
  }

  // 5) 전달·저장
  const record = { ...parsed.data, receivedAt: new Date().toISOString(), ip };
  tooMany(`inquiry:${ip}`, 5);
  const delivered = await deliverInquiry(record);
  if (!delivered) {
    return { status: "error", message: "Sorry, we could not send your message. Please contact us on WhatsApp or by email.", values };
  }

  // 관리 화면의 문의 건수. 세지 못해도 문의는 이미 전달됐다
  const car = parsed.data.vehicleId ?? "";
  if (STOCK_ID.test(car) && storageReady()) after(() => countInquiry(car).catch((e) => console.error("[inquiry] count failed", (e as Error).message)));

  return { status: "ok", message: DONE[parsed.data.intent] };
}
