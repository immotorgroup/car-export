"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { verifyFormToken } from "@/lib/form-token";
import { deliverInquiry } from "@/lib/inquiry-delivery";
import { isFull, tooMany } from "@/lib/rate-limit";

export interface DealAlertState {
  status: "idle" | "ok" | "error";
  message?: string;
  values?: Record<string, string>;
}

const schema = z.object({
  email: z.email().max(120),
  country: z.string().trim().max(60).optional().or(z.literal("")),
  wants: z.string().trim().max(200).optional().or(z.literal("")),
});

/** "신착·특가 알림" 신청 → 영업 담당자에게 리드로 전달 (문의와 같은 알림 채널 사용) */
export async function subscribeDealAlert(_prev: DealAlertState, formData: FormData): Promise<DealAlertState> {
  const values = Object.fromEntries(["email", "country", "wants"].map((k) => [k, String(formData.get(k) ?? "").slice(0, 300)]));
  if (formData.get("website")) return { status: "ok", message: "Thanks! You're on the list." };
  if (!verifyFormToken(formData.get("token"), 1500)) {
    return { status: "error", message: "Please wait a moment and try again.", values };
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isFull(`alert:${ip}`, 5) || tooMany(`alert-try:${ip}`, 40)) return { status: "error", message: "Too many requests. Please try again later.", values };

  const parsed = schema.safeParse(values);
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address.", values };

  const { email, country, wants } = parsed.data;
  tooMany(`alert:${ip}`, 5);
  const delivered = await deliverInquiry({
    type: "deal-alert",
    name: "Deal alert subscriber",
    email,
    country: country || undefined,
    subject: `Deal alert signup${wants ? `: ${wants}` : ""}`,
    message: `New deal-alert subscriber.\nLooking for: ${wants || "(not specified)"}\nCountry: ${country || "(not specified)"}`,
    receivedAt: new Date().toISOString(),
    ip,
  });
  if (!delivered) return { status: "error", message: "Sorry, we could not send your message. Please contact us on WhatsApp or by email.", values };
  return { status: "ok", message: "Thanks! We'll email you matching cars." };
}
