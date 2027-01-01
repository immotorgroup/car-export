"use server";

import { headers } from "next/headers";
import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { BODY_TYPES, FUEL_TYPES, MAKES, TRANSMISSIONS, baseName } from "@/lib/catalog";
import { slugify } from "@/lib/inventory/types";
import { dropLost } from "@/lib/lost-inquiries";
import { emailConfigured, sendStockEmail } from "@/lib/notify/email";
import { dealerFromKey, endAdminSession, isAdmin, passwordMatches, requireAdmin, startAdminSession, tooMany } from "@/lib/stock/auth";
import { COLOR_KO, CONDITION, DEFECT_KO, DOC_KO, DOC_NAME, DRIVE_KO, HISTORY_KO, MAX_PHOTOS, OPTION_KO, PHOTO_NAME, PROMO_KO, REGION_KO, STATUS_KO, isFault, ko, youtubeId } from "@/lib/stock/fields";
import { STOCK_TAG, addLog, deleteListing, dropPhotos, mutateDb, newDealerKey, newListingId, readDb, removeDocFile, setPrice, type Dealer, type Listing, type StockDb } from "@/lib/stock/listings";
import { decodeVin, isVin, normalizeVin, type VinInfo } from "@/lib/stock/vin";

export interface FormState {
  status: "idle" | "ok" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** 저장한 매물이 사이트에 나와 있는지 */
  live?: boolean;
}

const LOGGED_OUT: FormState = { status: "error", message: "로그인이 풀렸습니다. 화면을 새로 고쳐 다시 로그인해 주세요." };
const NOT_SAVED: FormState = { status: "error", message: "저장하지 못했습니다. 잠시 후 다시 눌러 주세요." };
const CHANGED: FormState = { status: "error", message: "그 사이 내용이 바뀌었습니다. 화면을 새로 고쳐 확인한 뒤 다시 해 주세요." };
/** 화면을 연 뒤 다른 사람이 고친 매물이면 true. 옛 화면의 내용으로 덮어쓰는 일을 막는다. */
const isStale = (fd: FormData, l: Listing) => Boolean(str(fd, "seen")) && str(fd, "seen") !== l.updatedAt;

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** 손님 화면(검색·상세·홈)과 관리 화면을 모두 새로 고친다. */
function publish() {
  updateTag(STOCK_TAG);
  revalidatePath("/admin");
}

/** 목록에 있는 차종이면 목록의 표기와 주소를 쓴다. ("Porter II" → porter-2) */
function resolveNames(makeName: string, modelName: string) {
  const eq = (a: string, b: string) => baseName(a).toLowerCase() === b.toLowerCase();
  const make = MAKES.find((m) => eq(m.name, makeName));
  const model = make?.models.find((m) => eq(m.name, modelName));
  return {
    make: make ? baseName(make.name) : makeName,
    makeSlug: make?.slug ?? slugify(makeName),
    model: model ? baseName(model.name) : modelName,
    modelSlug: model?.slug ?? slugify(modelName),
  };
}

/** 손님에게 보이는 이름은 영어만 쓴다 */
const ENGLISH = /^[\x20-\x7e]*$/;

// ── 관리자 로그인 ─────────────────────────────

export async function loginAdmin(_prev: FormState, fd: FormData): Promise<FormState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(`login:${ip}`, 8)) return { status: "error", message: "시도 횟수가 많습니다. 10분 뒤 다시 해 주세요." };
  if (!passwordMatches(String(fd.get("password") ?? ""))) return { status: "error", message: "비밀번호가 맞지 않습니다." };
  await startAdminSession();
  revalidatePath("/admin");
  return { status: "ok" };
}

export async function logoutAdmin() {
  await endAdminSession();
  revalidatePath("/admin");
}

// ── 매물 등록 (딜러 링크 또는 관리자) ───────────

const oneOf = (choices: readonly (readonly [string, string])[], message: string) =>
  z.string().refine((v) => choices.some(([c]) => c === v), message);
const int = (min: number, max: number, message: string) =>
  z.string().transform((v) => Number(v.replace(/[,\s]/g, "") || NaN)).pipe(z.number(message).int(message).min(min, message).max(max, message));
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

/** "2008-10-01", "20081001", "2008.10.1" → "2008-10-01". 없는 날짜나 미래면 undefined */
function parseDay(v: string): string | undefined {
  const m = /^(\d{4})\D?(\d{1,2})\D?(\d{1,2})\D?$/.exec(v.trim());
  if (!m) return undefined;
  const day = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  const t = new Date(`${day}T00:00:00Z`);
  const valid = !Number.isNaN(t.getTime()) && t.toISOString().startsWith(day) && Number(m[1]) >= 1980 && t.getTime() < Date.now() + 86_400_000;
  return valid ? day : undefined;
}

/** "2019-03", "201903", "2019.3" → "2019-03" */
const parseMonth = (v: string) => parseDay(`${v.trim().replace(/^(\d{4})(\d{2})$/, "$1-$2")}-01`)?.slice(0, 7);
const code = (max: number) => optional(z.string().max(max, `${max}자까지 쓸 수 있습니다`).regex(ENGLISH, "영어와 숫자로 적어 주세요"));
const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/;

const listingSchema = z.object({
  vin: optional(z.string().transform(normalizeVin).refine(isVin, "차대번호 17자리를 확인해 주세요")),
  firstRegistered: z.string().transform((v, ctx) => {
    const day = parseDay(v);
    if (!day) ctx.addIssue({ code: "custom", message: "최초 등록일을 8자리로 적어 주세요 (예: 20190315)" });
    return day ?? "";
  }),
  saleType: z.enum(["own", "broker"], "매매유형을 골라 주세요"),
  discountManwon: optional(int(0, 100_000, "할인 가능액을 만원 단위로 적어 주세요")),
  make: z.string().min(1, "제조사를 골라 주세요").max(40),
  model: z.string().min(1, "모델을 골라 주세요").max(60),
  trim: optional(z.string().max(60, "60자까지 쓸 수 있습니다")),
  year: int(1990, 2100, "연식을 4자리로 적어 주세요 (예: 2019)").refine((y) => y <= new Date().getFullYear() + 1, "연식을 확인해 주세요"),
  mileageKm: int(0, 1_500_000, "주행거리를 숫자로 적어 주세요"),
  body: z.enum(BODY_TYPES, "차종을 골라 주세요"),
  fuel: z.enum(FUEL_TYPES, "연료를 골라 주세요"),
  transmission: z.enum(TRANSMISSIONS, "변속기를 골라 주세요"),
  drive: optional(oneOf(DRIVE_KO, "구동 방식을 확인해 주세요")),
  color: oneOf(COLOR_KO, "색상을 골라 주세요"),
  engineCc: optional(int(0, 20_000, "배기량을 숫자로 적어 주세요 (예: 2199)")),
  seats: optional(int(1, 70, "인승을 숫자로 적어 주세요")),
  accident: z.enum(["none", "repaired", "unknown"], "사고 이력을 골라 주세요"),
  region: oneOf(REGION_KO, "차량이 있는 지역을 골라 주세요"),
  plate: z.string().max(20, "20자까지 쓸 수 있습니다"),
  dealerPriceManwon: int(10, 100_000, "희망가를 만원 단위로 적어 주세요 (예: 1250)"),
  memo: optional(z.string().max(500, "500자까지 쓸 수 있습니다")),
  photos: z.array(z.string().regex(PHOTO_NAME)).min(1, "사진을 1장 이상 올려 주세요").max(MAX_PHOTOS, `사진은 ${MAX_PHOTOS}장까지 올릴 수 있습니다`),
  history: z.array(z.string()).min(1, "해당하는 항목을 고르거나 \"모두 해당 없음\"에 체크해 주세요"),
  defects: z.array(z.string()).min(1, "해당하는 하자를 고르거나 \"알려진 하자 없음\"에 체크해 주세요"),
  consent: z.literal("on", "게시 동의에 체크해 주세요"),
  modelCode: code(30),
  manufactured: optional(z.string().transform((v, ctx) => {
    const month = parseMonth(v);
    if (!month) ctx.addIssue({ code: "custom", message: "제조 연월을 6자리로 적어 주세요 (예: 201903)" });
    return month;
  })),
  steering: optional(z.enum(["left", "right"])),
  doors: optional(int(1, 9, "문 개수를 숫자로 적어 주세요")),
  engineCode: code(30),
  engineNo: optional(z.string().max(40, "40자까지 쓸 수 있습니다")),
  weightKg: optional(int(100, 60_000, "중량을 kg 숫자로 적어 주세요")),
  grossKg: optional(int(100, 90_000, "총중량을 kg 숫자로 적어 주세요")),
  loadKg: optional(int(0, 60_000, "적재량을 kg 숫자로 적어 주세요")),
  lengthCm: optional(int(100, 2_500, "길이를 cm 숫자로 적어 주세요 (예: 470)")),
  widthCm: optional(int(80, 400, "너비를 cm 숫자로 적어 주세요 (예: 182)")),
  heightCm: optional(int(80, 500, "높이를 cm 숫자로 적어 주세요 (예: 146)")),
});

/** 관리자만 적는 칸 */
const companySchema = z.object({
  priceUsd: optional(int(100, 1_000_000, "판매가격을 달러로 적어 주세요 (예: 5800)")),
  note: optional(z.string().max(1000, "1,000자까지 쓸 수 있습니다").refine((v) => !HANGUL.test(v), "손님이 읽는 글입니다. 영어로 적어 주세요")),
  promo: optional(oneOf(PROMO_KO, "안내 문구를 확인해 주세요")),
  video: optional(z.string().transform((v, ctx) => {
    const id = youtubeId(v);
    if (!id) ctx.addIssue({ code: "custom", message: "유튜브 주소나 11자리 ID를 적어 주세요" });
    return id;
  })),
  adminMemo: optional(z.string().max(200, "200자까지 쓸 수 있습니다")),
});

/** 여러 칸을 함께 봐야 아는 오류 */
function crossErrors(d: z.infer<typeof listingSchema>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!d.vin && d.plate.length < 4) e.plate = "차대번호를 모르면 차량번호를 적어 주세요";
  if (d.accident === "none" && d.history.some((h) => h === "Insurance total loss" || h === "Flood damage")) e.accident = "전손·침수 이력이 있으면 무사고로 올릴 수 없습니다";
  if ((d.discountManwon ?? 0) >= d.dealerPriceManwon) e.discountManwon = "할인 가능액은 희망가보다 작아야 합니다";
  const size = [d.lengthCm, d.widthCm, d.heightCm].filter((v) => v !== undefined).length;
  if (size === 1 || size === 2) e.lengthCm = "길이, 너비, 높이를 모두 적어 주세요";
  return e;
}

/** 컨디션 시트: 고른 칸만 남긴다 */
function readCondition(fd: FormData): Listing["condition"] {
  const filled = CONDITION.map((c) => [c.key, str(fd, `c_${c.key}`)]).filter(([key, v]) => CONDITION.find((c) => c.key === key)!.choices.some(([x]) => x === v));
  return filled.length ? Object.fromEntries(filled) : undefined;
}

/** 사이트에 나가는 차가 갖춰야 할 것 */
function liveErrors(l: Pick<Listing, "make" | "model" | "trim">, priceUsd: number | null | undefined): Record<string, string> {
  const e: Record<string, string> = {};
  if (!ENGLISH.test(l.make)) e.make = "영어로 적어 주세요";
  if (!ENGLISH.test(l.model)) e.model = "영어로 적어 주세요";
  if (!ENGLISH.test(l.trim ?? "")) e.trim = "영어로 적거나 비워 주세요";
  if (!priceUsd) e.priceUsd = "판매가격을 달러로 적어 주세요";
  return e;
}

/** 상태를 바꾸고 기록한다 */
function setStatus(l: Listing, next: Listing["status"], who?: string, soldCountry?: string) {
  const now = new Date().toISOString();
  if (l.status !== next) addLog(l, who, `상태 ${STATUS_KO[l.status]} → ${STATUS_KO[next]}${soldCountry ? ` (${soldCountry})` : ""}`);
  l.status = next;
  if (next === "available") l.approvedAt ??= now;
  l.soldAt = next === "sold" ? now : undefined;
  l.soldCountry = next === "sold" ? soldCountry : undefined;
  l.updatedAt = now;
}

/** 같은 차대번호로 이미 올라 있는 다른 매물 */
const twinOf = (db: StockDb, vin: string | undefined, id: string) => (vin ? db.listings.find((l) => l.vin === vin && l.id !== id && OPEN.includes(l.status)) : undefined);

/** 기록에 남길 칸 이름 */
const FIELD_KO: Partial<Record<keyof Listing, string>> = {
  vin: "차대번호", make: "제조사", model: "모델", modelCode: "모델코드", trim: "등급", year: "연식", firstRegistered: "최초 등록일", manufactured: "제조 연월",
  mileageKm: "주행거리", kmNotActual: "실제 거리 아님 표시", body: "차종", fuel: "연료", transmission: "변속기", drive: "구동", steering: "핸들", color: "색상",
  engineCc: "배기량", engineCode: "엔진 코드", engineNo: "엔진 번호", doors: "문 개수", seats: "인승", weightKg: "중량", grossKg: "총중량", loadKg: "적재량",
  lengthCm: "길이", widthCm: "너비", heightCm: "높이", accident: "사고 이력", inspection: "점검기록부", history: "특이정보", defects: "하자", condition: "컨디션 시트",
  options: "옵션", region: "차량 위치", dealerPriceManwon: "희망가(만원)", discountManwon: "할인 가능액(만원)", saleType: "매매유형", plate: "차량번호", memo: "메모",
  note: "고객에게 전하는 말", promo: "안내 문구", video: "영상", adminMemo: "회사 메모",
};
const LONG: (keyof Listing)[] = ["memo", "note", "adminMemo", "inspection", "kmNotActual"];
function changesOf(before: Listing, after: Partial<Listing>): string {
  const out: string[] = [];
  for (const [key, label] of Object.entries(FIELD_KO) as [keyof Listing, string][]) {
    if (!(key in after)) continue;
    const [a, b] = [before[key], after[key]];
    if (JSON.stringify(a || null) === JSON.stringify(b || null)) continue;
    out.push(typeof a === "object" || typeof b === "object" || LONG.includes(key) ? label : `${label} ${a || "없음"} → ${b || "없음"}`);
  }
  const photos = after.photos ?? before.photos;
  if (photos.join() !== before.photos.join()) out.push(photos.length === before.photos.length ? "사진" : `사진 ${before.photos.length}장 → ${photos.length}장`);
  return out.join(", ");
}

const OPEN: Listing["status"][] = ["pending", "available", "reserved"];
/** 등록·수정·조회를 할 수 있는 사람인지 확인한다. 권한이 없으면 undefined, 관리자면 null */
async function submitter(key: string): Promise<Dealer | null | undefined> {
  if (key) return (await dealerFromKey(key)) ?? undefined;
  return (await isAdmin()) ? null : undefined;
}

// ── 차대번호 조회 ───────────────────────────────

/** 전에 승인한 같은 종류의 차에서 가져온 제원 */
export type VinSpec = Partial<Pick<Listing, "body" | "fuel" | "transmission" | "drive" | "engineCc" | "seats">>;
export type VinLookup = { error: string } | (VinInfo & { vin: string; spec?: VinSpec; duplicate?: string });

export async function lookupVin(input: string, dealerKey?: string): Promise<VinLookup> {
  const dealer = await submitter(String(dealerKey ?? ""));
  if (dealer === undefined) return { error: "조회 권한이 없습니다. 링크를 다시 받거나 로그인해 주세요." };
  if (tooMany(`vin:${dealer?.id ?? "admin"}`, 300)) return { error: "조회가 많습니다. 10분 뒤 다시 해 주세요." };
  const vin = normalizeVin(String(input).slice(0, 40));
  if (!isVin(vin)) return { error: vin.length === 17 ? "차대번호를 다시 확인해 주세요. 끝 4자리는 숫자입니다." : `차대번호는 17자리입니다. 지금 ${vin.length}자리를 적었습니다.` };

  const info = decodeVin(vin);
  // 저장소를 못 읽어도 번호 규칙으로 알아낸 내용은 보여 준다
  const listings = await readDb().then((db) => db.listings, () => [] as Listing[]);
  const same = listings.find((l) => l.vin === vin && OPEN.includes(l.status));
  const duplicate = same && (!dealer || same.dealerId === dealer.id ? `이미 등록한 차입니다. (번호 ${same.id})` : "다른 곳에서 이미 등록한 차입니다. 회사에 문의해 주세요.");

  // 관리자가 승인한 차 가운데 앞 8자리(차종·엔진)가 같은 차가 있으면 그 내용을 쓴다. 쌓일수록 정확해진다.
  const near = (l: Listing) => l.vin && l.approvedAt && Math.abs(l.year - (info.year ?? l.year)) <= 4;
  const twin = listings.find((l) => near(l) && l.vin!.slice(0, 8) === vin.slice(0, 8));
  const cousin = twin ?? (info.models.length === 1 ? undefined : listings.find((l) => near(l) && l.vin!.slice(0, 5) === vin.slice(0, 5)));
  if (cousin) Object.assign(info, { make: cousin.make, models: [cousin.model] });
  const spec: VinSpec | undefined = twin && { body: twin.body, fuel: twin.fuel, transmission: twin.transmission, drive: twin.drive, engineCc: twin.engineCc, seats: twin.seats };
  return { ...info, vin, spec, duplicate };
}

/** 새로 등록하거나(id 없음) 내용을 고친다(id 있음). 딜러는 승인 전인 자기 차만 고칠 수 있다. */
export async function submitListing(_prev: FormState, fd: FormData): Promise<FormState> {
  const key = str(fd, "dealerKey");
  const id = str(fd, "id");
  const dealer = await submitter(key);
  if (dealer === undefined) return { status: "error", message: "등록 권한이 없습니다. 링크를 다시 받거나 로그인해 주세요." };
  if (tooMany(`submit:${dealer?.id ?? "admin"}`, 60)) return { status: "error", message: "저장이 너무 많습니다. 10분 뒤 다시 해 주세요." };

  // 관리자가 누른 버튼: 저장만 하거나(save) 바로 사이트에 올린다(approve)
  const approve = !dealer && str(fd, "op") === "approve";
  const names = Object.keys(listingSchema.shape).filter((k) => k !== "photos" && k !== "history" && k !== "defects");
  const parsed = listingSchema.safeParse({
    ...Object.fromEntries(names.map((k) => [k, str(fd, k)])),
    photos: [...new Set(fd.getAll("photos").map(String))],
    history: fd.getAll("history").map(String),
    defects: fd.getAll("defects").map(String),
    ...(id && { consent: "on" }),
  });
  // 딜러가 보낸 요청에서는 회사 칸을 아예 읽지 않는다
  const company = dealer ? null : companySchema.safeParse(Object.fromEntries(Object.keys(companySchema.shape).map((k) => [k, str(fd, k)])));
  const condition = readCondition(fd);
  const fieldErrors: Record<string, string> = {};
  for (const issue of [...(parsed.error?.issues ?? []), ...(company?.error?.issues ?? [])]) fieldErrors[String(issue.path[0])] ??= issue.message;
  if (parsed.success) {
    Object.assign(fieldErrors, crossErrors(parsed.data));
    if (!DEFECT_KO.some(([v]) => parsed.data.defects.includes(v)) && Object.values(condition ?? {}).some(isFault)) {
      fieldErrors.defects = "컨디션 시트에 이상이 있는 항목이 있습니다. 해당하는 하자를 골라 주세요";
    }
  }
  if (!parsed.success || (company && !company.success) || Object.keys(fieldErrors).length) {
    return { status: "error", message: "빨간색으로 표시된 항목을 확인해 주세요.", fieldErrors };
  }

  const { consent: _consent, make, model, history, defects, ...rest } = parsed.data;
  const { priceUsd, ...companyFields } = company?.data ?? {};
  const now = new Date().toISOString();
  const content = {
    ...rest,
    ...companyFields,
    ...resolveNames(make, model),
    history: HISTORY_KO.map(([v]) => v).filter((v) => history.includes(v)),
    defects: DEFECT_KO.map(([v]) => v).filter((v) => defects.includes(v)),
    inspection: fd.get("inspection") === "on",
    kmNotActual: fd.get("kmNotActual") === "on" || undefined,
    condition,
    options: OPTION_KO.map(([v]) => v).filter((v) => fd.getAll("options").includes(v)),
    updatedAt: now,
  };
  const dropped: string[] = [];
  const saved = await mutateDb((db): Listing | FormState => {
    dropped.length = 0;
    if (twinOf(db, rest.vin, id)) return { status: "error", message: "이미 등록된 차입니다.", fieldErrors: { vin: "이미 등록된 차대번호입니다" } };
    const old = id ? db.listings.find((x) => x.id === id && (!dealer || (x.dealerId === dealer.id && x.status === "pending"))) : undefined;
    if (id && !old) return { status: "error", message: "고칠 수 없는 매물입니다. 이미 승인됐다면 회사에 알려 주세요." };
    if (old && isStale(fd, old)) return CHANGED;
    if (approve || (old && old.status !== "pending" && old.status !== "rejected")) {
      const missing = liveErrors(content, priceUsd);
      if (Object.keys(missing).length) return { status: "error", message: "사이트에 나가는 차입니다. 빨간색으로 표시된 항목을 확인해 주세요.", fieldErrors: missing };
    }
    const l: Listing = old ?? { ...content, id: newListingId(db), status: "pending", createdAt: now, priceUsd: null, dealerId: dealer?.id ?? null, consentAt: now };
    if (old) {
      dropped.push(...old.photos.filter((x) => !rest.photos.includes(x)));
      const what = changesOf(old, content);
      if (what) addLog(old, dealer?.name, `수정: ${what}`);
      Object.assign(old, content);
    } else {
      addLog(l, dealer?.name, "매물 등록");
      db.listings.unshift(l);
    }
    if (priceUsd) setPrice(l, priceUsd);
    if (approve) setStatus(l, "available");
    return l;
  }).catch((e) => {
    console.error("[stock] save failed", (e as Error).message);
    return null;
  });
  if (!saved) return { status: "error", message: "저장하지 못했습니다. 적은 내용은 그대로 있으니 잠시 후 다시 눌러 주세요." };
  if (!("id" in saved)) return saved;
  const listing = saved;
  // 사진 정리에 실패해도 수정한 내용은 이미 저장됐다
  await dropPhotos(dropped).catch((e) => console.error("[stock] photo cleanup failed", (e as Error).message));
  if (id || approve) publish();
  revalidatePath("/admin");
  if (key) revalidatePath(`/dealer/${key}`);

  if (dealer && !id && emailConfigured()) {
    const title = [listing.year, listing.make, listing.model, listing.trim].filter(Boolean).join(" ");
    after(() =>
      sendStockEmail(title, [
        ["딜러", `${dealer.name} (${dealer.phone})`],
        ["희망가", `${listing.dealerPriceManwon.toLocaleString("ko-KR")}만원`],
        ["주행거리", `${listing.mileageKm.toLocaleString("ko-KR")} km`],
        ["사진", `${listing.photos.length}장`],
      ]).catch((e) => console.error("[notify:stock] failed", (e as Error).message)),
    );
  }
  return { status: "ok", message: listing.id, live: listing.status === "available" || listing.status === "reserved" };
}

/** 딜러가 자기 차를 내린다: 승인 전이면 취소, 게시 중이면 판매 완료 */
export async function dealerClose(fd: FormData) {
  const key = str(fd, "dealerKey");
  const dealer = await dealerFromKey(key);
  if (!dealer) return;
  const id = str(fd, "id");
  await mutateDb((db) => {
    const l = db.listings.find((x) => x.id === id && x.dealerId === dealer.id);
    if (!l || l.status === "sold" || l.status === "rejected") return;
    setStatus(l, l.status === "pending" ? "rejected" : "sold", dealer.name);
  });
  publish();
  revalidatePath(`/dealer/${key}`);
}

// ── 관리자: 매물 심사 ───────────────────────────

const NEXT_STATUS = { approve: "available", reserve: "reserved", sold: "sold", reject: "rejected" } as const;

export async function reviewListing(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return LOGGED_OUT;
  try {
    return await review(fd);
  } catch (e) {
    console.error("[stock] review failed", (e as Error).message);
    return NOT_SAVED;
  }
}

async function review(fd: FormData): Promise<FormState> {
  const id = str(fd, "id");
  const op = str(fd, "op");

  if (op === "delete") {
    const l = (await readDb()).listings.find((x) => x.id === id);
    if (l && isStale(fd, l)) return CHANGED;
    await deleteListing(id);
    publish();
    return { status: "ok", message: "삭제했습니다." };
  }

  const next = NEXT_STATUS[op as keyof typeof NEXT_STATUS];
  if (!next) return { status: "error", message: "알 수 없는 작업입니다." };

  const result = await mutateDb((db): FormState | null => {
    const l = db.listings.find((x) => x.id === id);
    if (!l) return { status: "error", message: "매물을 찾을 수 없습니다. 화면을 새로 고쳐 주세요." };
    if (isStale(fd, l)) return CHANGED;
    const problem = cannotMove(db, l, next);
    if (problem) return { status: "error", message: problem };
    setStatus(l, next, undefined, str(fd, "soldCountry").slice(0, 40) || undefined);
    return null;
  });
  if (result) return result;
  publish();
  return { status: "ok", message: `상태를 바꿨습니다: ${STATUS_KO[next]}` };
}

/** 내용을 보지 않고 상태만 바꿀 때 막아야 하는 경우. 처음 게시하는 차는 수정 화면에서 가격과 영어 표기를 확인하고 올린다. */
function cannotMove(db: StockDb, l: Listing, next: Listing["status"]): string | undefined {
  if (next === "rejected") return undefined;
  if (l.priceUsd === null || !l.approvedAt) return "처음 올리는 차입니다. '수정'을 눌러 가격을 확인하고 승인해 주세요.";
  if (next === "available" && Object.keys(liveErrors(l, l.priceUsd)).length) return "제조사, 모델, 등급을 영어로 고친 뒤 올려 주세요.";
  if (next !== "sold" && twinOf(db, l.vin, l.id)) return "같은 차대번호의 다른 매물이 이미 올라 있습니다.";
  return undefined;
}

/** 목록에서 고른 차를 한꺼번에 바꾼다: 판매가능 · 판매불가 · 가격 인하/인상 */
export async function bulkListings(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return LOGGED_OUT;
  const ids = new Set(fd.getAll("ids").map(String));
  if (!ids.size) return { status: "error", message: "왼쪽 네모 칸에서 차를 먼저 골라 주세요." };
  const op = str(fd, "op");
  const amount = Number(str(fd, "amount").replace(/[,\s]/g, "") || NaN);
  if (op !== "approve" && op !== "reject" && op !== "price") return { status: "error", message: "알 수 없는 작업입니다." };
  if (op === "price" && !(Number.isInteger(amount) && amount >= 1 && amount <= 100_000)) return { status: "error", message: "바꿀 금액을 달러 숫자로 적어 주세요 (예: 100)" };
  const step = str(fd, "way") === "up" ? amount : -amount;

  const count = await mutateDb((db) => {
    let done = 0;
    for (const l of db.listings.filter((x) => ids.has(x.id))) {
      if (op === "price") {
        if (l.priceUsd === null || l.status === "sold" || l.priceUsd + step < 100) continue;
        setPrice(l, l.priceUsd + step);
        l.updatedAt = new Date().toISOString();
      } else {
        const next = NEXT_STATUS[op];
        if (l.status === "sold" || l.status === next || cannotMove(db, l, next)) continue;
        setStatus(l, next);
      }
      done++;
    }
    return done;
  }).catch((e) => (console.error("[stock] bulk failed", (e as Error).message), null));
  if (count === null) return NOT_SAVED;
  publish();
  const skipped = ids.size - count;
  const text = `${count}대를 바꿨습니다.${skipped ? ` ${skipped}대는 바꿀 수 없어서 그대로 두었습니다 (판매 완료, 아직 승인 전, 이미 같은 상태 등).` : ""}`;
  return { status: count ? "ok" : "error", message: text };
}

/** 매물에 붙인 서류를 지운다 */
export async function removeDoc(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return LOGGED_OUT;
  const [id, name] = [str(fd, "id"), str(fd, "name")];
  if (!DOC_NAME.test(name)) return NOT_SAVED;
  try {
    const removed = await mutateDb((db) => {
      const l = db.listings.find((x) => x.id === id);
      const doc = l?.docs?.find((d) => d.name === name);
      if (!l || !doc) return false;
      l.docs = l.docs!.filter((d) => d !== doc);
      addLog(l, null, `서류 삭제: ${ko(DOC_KO, doc.kind)}`);
      return true;
    });
    if (removed) await removeDocFile(name);
  } catch (e) {
    console.error("[stock] doc removal failed", (e as Error).message);
    return NOT_SAVED;
  }
  revalidatePath("/admin");
  return { status: "ok", message: "서류를 지웠습니다." };
}

// ── 관리자: 딜러 링크 ───────────────────────────

export async function createDealer(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return LOGGED_OUT;
  const name = str(fd, "name").slice(0, 60);
  const phone = str(fd, "phone").slice(0, 30);
  if (name.length < 2 || !/^[+\d\s()-]{8,}$/.test(phone)) return { status: "error", message: "상호(이름)와 전화번호를 적어 주세요." };
  const saved = await mutateDb((db) => {
    db.dealers.unshift({ ...newDealerKey(), name, phone, active: true, createdAt: new Date().toISOString() });
    return true;
  }).catch((e) => (console.error("[stock] dealer failed", (e as Error).message), false));
  if (!saved) return NOT_SAVED;
  publish();
  return { status: "ok", message: `${name} 링크를 만들었습니다.` };
}

export async function toggleDealer(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  await mutateDb((db) => {
    const d = db.dealers.find((x) => x.id === id);
    if (d) d.active = !d.active;
  });
  revalidatePath("/admin");
}

/** 링크가 다른 사람에게 넘어갔을 때: 비밀값만 바꿔 예전 링크를 못 쓰게 한다. 올린 매물은 그대로 남는다. */
export async function renewDealer(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  await mutateDb((db) => {
    const d = db.dealers.find((x) => x.id === id);
    if (d) d.token = newDealerKey().token;
  });
  revalidatePath("/admin");
}

// ── 관리자: 메일로 받지 못한 문의 ────────────────

export async function dropInquiry(fd: FormData) {
  await requireAdmin();
  await dropLost(str(fd, "receivedAt"));
  revalidatePath("/admin");
}
