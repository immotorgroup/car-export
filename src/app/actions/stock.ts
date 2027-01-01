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
import { COLOR_KO, DEFECT_KO, DRIVE_KO, HISTORY_KO, MAX_PHOTOS, OPTION_KO, PHOTO_NAME, REGION_KO } from "@/lib/stock/fields";
import { STOCK_TAG, deleteListing, dropPhotos, mutateDb, newDealerKey, newListingId, readDb, type Dealer, type Listing } from "@/lib/stock/listings";
import { decodeVin, isVin, normalizeVin, type VinInfo } from "@/lib/stock/vin";

export interface FormState {
  status: "idle" | "ok" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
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
});

/** 여러 칸을 함께 봐야 아는 오류 */
function crossErrors(d: z.infer<typeof listingSchema>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!d.vin && d.plate.length < 4) e.plate = "차대번호를 모르면 차량번호를 적어 주세요";
  if (d.accident === "none" && d.history.some((h) => h === "Insurance total loss" || h === "Flood damage")) e.accident = "전손·침수 이력이 있으면 무사고로 올릴 수 없습니다";
  if ((d.discountManwon ?? 0) >= d.dealerPriceManwon) e.discountManwon = "할인 가능액은 희망가보다 작아야 합니다";
  return e;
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

  const names = Object.keys(listingSchema.shape).filter((k) => k !== "photos" && k !== "history" && k !== "defects");
  const parsed = listingSchema.safeParse({
    ...Object.fromEntries(names.map((k) => [k, str(fd, k)])),
    photos: [...new Set(fd.getAll("photos").map(String))],
    history: fd.getAll("history").map(String),
    defects: fd.getAll("defects").map(String),
    ...(id && { consent: "on" }),
  });
  const fieldErrors: Record<string, string> = {};
  if (parsed.success) Object.assign(fieldErrors, crossErrors(parsed.data));
  else for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  if (!parsed.success || Object.keys(fieldErrors).length) {
    return { status: "error", message: "빨간색으로 표시된 항목을 확인해 주세요.", fieldErrors };
  }

  const { consent: _consent, make, model, history, defects, ...rest } = parsed.data;
  const now = new Date().toISOString();
  const content = {
    ...rest,
    ...resolveNames(make, model),
    history: HISTORY_KO.map(([v]) => v).filter((v) => history.includes(v)),
    defects: DEFECT_KO.map(([v]) => v).filter((v) => defects.includes(v)),
    inspection: fd.get("inspection") === "on",
    options: OPTION_KO.map(([v]) => v).filter((v) => fd.getAll("options").includes(v)),
    updatedAt: now,
  };
  const dropped: string[] = [];
  const saved = await mutateDb((db): Listing | FormState => {
    dropped.length = 0;
    const same = rest.vin && db.listings.find((l) => l.vin === rest.vin && l.id !== id && OPEN.includes(l.status));
    if (same) return { status: "error", message: "이미 등록된 차입니다.", fieldErrors: { vin: "이미 등록된 차대번호입니다" } };
    if (id) {
      const l = db.listings.find((x) => x.id === id && (!dealer || (x.dealerId === dealer.id && x.status === "pending")));
      if (!l) return { status: "error", message: "고칠 수 없는 매물입니다. 이미 승인됐다면 회사에 알려 주세요." };
      if (isStale(fd, l)) return CHANGED;
      const shown = [content.make, content.model, content.trim ?? ""];
      if (l.status !== "pending" && l.status !== "rejected" && !shown.every((t) => ENGLISH.test(t))) {
        return { status: "error", message: "사이트에 나온 차는 제조사, 모델, 등급을 영어로 적어 주세요.", fieldErrors: { trim: "영어로 적거나 비워 주세요" } };
      }
      dropped.push(...l.photos.filter((x) => !rest.photos.includes(x)));
      return Object.assign(l, content);
    }
    const l: Listing = { ...content, id: newListingId(db), status: "pending", createdAt: now, priceUsd: null, dealerId: dealer?.id ?? null, consentAt: now };
    db.listings.unshift(l);
    return l;
  }).catch((e) => {
    console.error("[stock] save failed", (e as Error).message);
    return null;
  });
  if (!saved) return { status: "error", message: "저장하지 못했습니다. 적은 내용은 그대로 있으니 잠시 후 다시 눌러 주세요." };
  if (!("id" in saved)) return saved;
  const listing = saved;
  if (id) {
    // 사진 정리에 실패해도 수정한 내용은 이미 저장됐다
    await dropPhotos(dropped).catch((e) => console.error("[stock] photo cleanup failed", (e as Error).message));
    publish();
  }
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
  return { status: "ok", message: listing.id };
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
    l.status = l.status === "pending" ? "rejected" : "sold";
    if (l.status === "sold") l.soldAt = new Date().toISOString();
    l.updatedAt = new Date().toISOString();
  });
  publish();
  revalidatePath(`/dealer/${key}`);
}

// ── 관리자: 매물 심사 ───────────────────────────

const reviewSchema = z.object({
  make: z.string().min(1, "제조사를 영어로 적어 주세요").max(40).regex(ENGLISH, "제조사를 영어로 적어 주세요"),
  model: z.string().min(1, "모델을 영어로 적어 주세요").max(60).regex(ENGLISH, "모델을 영어로 적어 주세요"),
  trim: optional(z.string().max(60).regex(ENGLISH, "등급을 영어로 적거나 비워 주세요")),
  priceUsd: int(100, 1_000_000, "수출가를 달러로 적어 주세요"),
});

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

  // 게시하거나 내용을 저장할 때만 가격·영문 표기를 검사한다.
  const edits = op === "approve" || op === "save" ? reviewSchema.safeParse(Object.fromEntries(["make", "model", "trim", "priceUsd"].map((k) => [k, str(fd, k)]))) : null;
  if (edits && !edits.success) return { status: "error", message: edits.error.issues[0].message };
  const next = NEXT_STATUS[op as keyof typeof NEXT_STATUS];
  if (!edits && !next) return { status: "error", message: "알 수 없는 작업입니다." };

  const found = await mutateDb((db) => {
    const l = db.listings.find((x) => x.id === id);
    if (!l) return false;
    if (isStale(fd, l)) return "stale";
    const now = new Date().toISOString();
    if (edits?.success) {
      const { make, model, trim, priceUsd } = edits.data;
      // 게시 중인 차의 가격을 내리면 원래 가격을 남겨 할인으로 보여 준다. 다시 올리면 지운다.
      const onSite = l.status === "available" || l.status === "reserved";
      const before = Math.max(l.wasPriceUsd ?? 0, onSite ? l.priceUsd ?? 0 : 0);
      Object.assign(l, resolveNames(make, model), { trim, priceUsd, wasPriceUsd: before > priceUsd ? before : undefined });
    }
    if (next) {
      // 가격 없이 게시되는 일을 막는다 (예: 승인 전 매물을 바로 "예약"으로 바꾸는 요청)
      if ((next === "reserved" || next === "sold") && l.priceUsd === null) return false;
      l.status = next;
      if (next === "available") l.approvedAt ??= now;
      if (next === "sold") Object.assign(l, { soldAt: now, soldCountry: str(fd, "soldCountry").slice(0, 40) || undefined });
      else Object.assign(l, { soldAt: undefined, soldCountry: undefined });
    }
    l.updatedAt = now;
    return true;
  });
  if (found === "stale") return CHANGED;
  if (!found) return { status: "error", message: "매물을 찾을 수 없거나 아직 가격이 없습니다. 화면을 새로 고쳐 주세요." };
  publish();
  return { status: "ok", message: op === "save" ? "저장했습니다." : "변경했습니다." };
}

/** 회사만 보는 관리 메모 */
export async function saveMemo(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return LOGGED_OUT;
  const id = str(fd, "id");
  const saved = await mutateDb((db) => {
    const l = db.listings.find((x) => x.id === id);
    if (l) l.adminMemo = str(fd, "adminMemo").slice(0, 50) || undefined;
    return true;
  }).catch((e) => (console.error("[stock] memo failed", (e as Error).message), false));
  if (!saved) return NOT_SAVED;
  revalidatePath("/admin");
  return { status: "ok", message: "저장했습니다" };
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
