// 관리 화면 날짜 (서울 기준). 서버·클라이언트 공용
export const shortDay = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
/** 시작한 날이 1일째 */
export const daysSince = (iso: string) => Math.max(1, Math.round((Date.parse(shortDay(new Date().toISOString())) - Date.parse(shortDay(iso))) / 86_400_000) + 1);
