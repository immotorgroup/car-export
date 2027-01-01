import { z } from "zod";

const PHONE_HELP = "Please enter your phone number with the country code";
/** 연락처에서 복사할 때 붙는 보이지 않는 기호를 지우고, 아랍어 숫자는 0-9로 바꾼다 */
export const cleanPhone = (s: string) =>
  s.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) & 15)).trim();

/** 필수 전화번호: 숫자 7~15자리, +국가번호로 시작하면 9자리부터 (회원가입·문의 공용) */
export const phoneRule = z.string().min(1, PHONE_HELP).max(30, PHONE_HELP).regex(/^[+\d\s().-]*$/, "Digits, spaces, + - ( ) only")
  .refine((s) => { const n = s.replace(/\D/g, "").length; return n >= (s.startsWith("+") ? 9 : 7) && n <= 15; }, PHONE_HELP);
