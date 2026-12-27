"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { verifyFormToken } from "@/lib/form-token";
import { deliverInquiry } from "@/lib/inquiry-delivery";

export interface DealAlertState {
  status: "idle" | "ok" | "error";
  message?: string;
}

const schema = z.object({
  email: z.email().max(120),
  country: z.string().trim().max(60).optional().or(z.literal("")),
  wants: z.string().trim().max(200).optional().or(z.literal("")),
});

const hits = new Map<string, number[]>();

/** "신착·특가 알림" 신청 → 영업 담당자에게 리드로 전달 (문의와 같은 알림 채널 사용) */
export async function subscribeDealAlert(_prev: DealAlertState, formData: FormData): Promise<DealAlertState> {
  if (formData.get("website")) return { status: "ok", message: "Thanks! You're on the list." };
  if (!verifyFormToken(formData.get("token"), 1500)) {
    return { status: "error", message: "Please wait a moment and try again." };
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (recent.length > 5) return { status: "error", message: "Too many requests. Please try again later." };

  const parsed = schema.safeParse({
    email: String(formData.get("email") ?? ""),
    country: String(formData.get("country") ?? ""),
    wants: String(formData.get("wants") ?? ""),
  });
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address." };

  const { email, country, wants } = parsed.data;
  await deliverInquiry({
    type: "deal-alert",
    name: "Deal alert subscriber",
    email,
    country: country || undefined,
    subject: `Deal alert signup${wants ? `: ${wants}` : ""}`,
    message: `New deal-alert subscriber.\nLooking for: ${wants || "(not specified)"}\nCountry: ${country || "(not specified)"}`,
    receivedAt: new Date().toISOString(),
    ip,
  });
  return { status: "ok", message: "Thanks! We'll email you matching cars." };
}
