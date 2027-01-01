// 이 브라우저에서 받은 쿠폰 코드를 기억해 문의 양식에 자동으로 넣는다.
const KEY = "im-coupon";

export const saveCoupon = (code: string) => {
  try { localStorage.setItem(KEY, code); localStorage.setItem("im-member", "1"); } catch {}
};
export const readCoupon = (): string => {
  try { return /^IM\d+-[0-9A-F]{6}$/.exec(localStorage.getItem(KEY) ?? "")?.[0] ?? ""; } catch { return ""; }
};
