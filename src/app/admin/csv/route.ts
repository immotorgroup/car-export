import { usdKrw } from "@/lib/fx";
import { EXPORT_ADD_USD } from "@/lib/pricing";
import { isAdmin } from "@/lib/stock/auth";
import { ACCIDENT_KO, BODY_KO, COLOR_KO, DRIVE_KO, FUEL_KO, REGION_KO, STATUS_KO, TRANS_KO, ko } from "@/lib/stock/fields";
import { readDb } from "@/lib/stock/listings";
import { findListings, inTab } from "@/lib/stock/search";
import { storageReady } from "@/lib/stock/store";

/** 엑셀이 수식으로 읽는 글자로 시작하면 앞에 '를 붙인다 */
const cell = (v: unknown) => {
  const s = String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) && !/^-?[\d.]+$/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }) : "");

/** 지금 보고 있는 목록을 엑셀 파일(CSV)로 받는다 (관리자만) */
export async function GET(req: Request) {
  if (!storageReady() || !(await isAdmin())) return new Response(null, { status: 404 });
  const query = Object.fromEntries(new URL(req.url).searchParams);
  const [db, fx] = await Promise.all([readDb(), usdKrw()]);
  const cost = (manwon: number) => Math.round((manwon * 10_000) / fx.rate);
  const dealers = new Map(db.dealers.map((d) => [d.id, d.name]));
  const list = findListings(db.listings, query, (l) => l.priceUsd ?? cost(l.dealerPriceManwon) + EXPORT_ADD_USD).filter((l) => inTab(l, query.tab ?? "all"));
  const rows = [
    ["번호", "상태", "제조사", "모델", "모델코드", "등급", "연식", "최초 등록일", "차대번호", "차량번호", "주행거리(km)", "연료", "변속기", "구동", "배기량(cc)", "차종", "색상", "인승", "사고 이력", "지역",
      "희망가(만원)", "최대 할인(만원)", "판매가(USD)", "할인 전(USD)", "올린 사람", "등록일", "게시일", "판매일", "판매 국가", "문의", "사진", "서류", "메모", "회사 메모"],
    ...list.map((l) => [
      l.id, STATUS_KO[l.status], l.make, l.model, l.modelCode, l.trim, l.year, l.firstRegistered, l.vin, l.plate, l.mileageKm, ko(FUEL_KO, l.fuel), ko(TRANS_KO, l.transmission), ko(DRIVE_KO, l.drive),
      l.engineCc, ko(BODY_KO, l.body), ko(COLOR_KO, l.color), l.seats, ko(ACCIDENT_KO, l.accident), ko(REGION_KO, l.region), l.dealerPriceManwon, l.discountManwon, l.priceUsd, l.wasPriceUsd,
      l.dealerId ? (dealers.get(l.dealerId) ?? "") : "본사", day(l.createdAt), day(l.approvedAt), day(l.soldAt), l.soldCountry, l.inquiries ?? 0, l.photos.length, l.docs?.length ?? 0, l.memo, l.adminMemo,
    ]),
  ];
  // 앞의 표식이 있어야 엑셀에서 한글이 깨지지 않는다
  return new Response("\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="im-stock-${day(new Date().toISOString())}.csv"`, "Cache-Control": "private, no-store" },
  });
}
