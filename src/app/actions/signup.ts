"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { verifyFormToken } from "@/lib/form-token";
import { deliverInquiry } from "@/lib/inquiry-delivery";
import { couponFor, PROMO_AMOUNT_USD } from "@/lib/promo";

export interface SignupState {
  status: "idle" | "ok" | "error";
  message?: string;
  coupon?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
}

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.email("Please enter a valid email").max(120),
  whatsapp: z.string().trim().max(30).regex(/^[+\d\s()-]*$/, "Digits, spaces, + - ( ) only").optional().or(z.literal("")),
  country: z.string().trim().min(2, "Please enter your country").max(60),
  wants: z.string().trim().max(200).optional().or(z.literal("")),
  buyerType: z.enum(["personal", "dealer"]).catch("personal"),
});

const hits = new Map<string, number[]>();

/** 무료 회원가입 → 쿠폰 코드 발급 + 영업팀에 고객 정보 전달 */
export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const values: Record<string, string> = {};
  for (const k of ["name", "email", "whatsapp", "country", "wants", "buyerType"]) values[k] = String(formData.get(k) ?? "").slice(0, 300);

  if (formData.get("website")) return { status: "ok", coupon: "IM-THANKYOU", message: "Thank you!" };
  if (!verifyFormToken(formData.get("token"), 2000)) {
    return { status: "error", message: "The form expired or was sent too quickly. Please try again.", values };
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (recent.length > 5) return { status: "error", message: "Too many requests. Please try again later.", values };

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values };
  }

  const d = parsed.data;
  const coupon = couponFor(d.email);
  await deliverInquiry({
    type: "signup",
    name: d.name,
    email: d.email,
    phone: d.whatsapp || undefined,
    country: d.country,
    subject: `New member signup (${d.buyerType}) – coupon ${coupon}`,
    message: [
      `New free member signup.`,
      `Buyer type: ${d.buyerType}`,
      `Looking for: ${d.wants || "(not specified)"}`,
      `Coupon issued: ${coupon} (US$${PROMO_AMOUNT_USD} off first purchase)`,
    ].join("\n"),
    receivedAt: new Date().toISOString(),
    ip,
  });

  return { status: "ok", coupon, message: `Welcome, ${d.name}!` };
}
