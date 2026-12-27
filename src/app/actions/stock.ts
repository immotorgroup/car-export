"use server";

import { headers } from "next/headers";
import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { BODY_TYPES, FUEL_TYPES, MAKES, TRANSMISSIONS, baseName } from "@/lib/catalog";
import { slugify } from "@/lib/inventory/types";
import { emailConfigured, sendStockEmail } from "@/lib/notify/email";
import { dealerFromKey, endAdminSession, isAdmin, passwordMatches, requireAdmin, startAdminSession, tooMany } from "@/lib/stock/auth";
import { COLOR_KO, DRIVE_KO, MAX_PHOTOS, OPTION_KO, PHOTO_NAME, REGION_KO } from "@/lib/stock/fields";
import { STOCK_TAG, deleteListing, mutateDb, newDealerKey, newListingId, type Listing } from "@/lib/stock/listings";

export interface FormState {
  status: "idle" | "ok" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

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

const listingSchema = z.object({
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
  plate: z.string().min(4, "차량번호나 차대번호를 적어 주세요").max(20, "20자까지 쓸 수 있습니다"),
  dealerPriceManwon: int(10, 100_000, "희망가를 만원 단위로 적어 주세요 (예: 1250)"),
  memo: optional(z.string().max(500, "500자까지 쓸 수 있습니다")),
  photos: z.array(z.string().regex(PHOTO_NAME)).min(1, "사진을 1장 이상 올려 주세요").max(MAX_PHOTOS, `사진은 ${MAX_PHOTOS}장까지 올릴 수 있습니다`),
  consent: z.literal("on", "게시 동의에 체크해 주세요"),
});

export async function submitListing(_prev: FormState, fd: FormData): Promise<FormState> {
  const key = str(fd, "dealerKey");
  const dealer = key ? await dealerFromKey(key) : null;
  if (!dealer && (key || !(await isAdmin()))) {
    return { status: "error", message: "등록 권한이 없습니다. 링크를 다시 받거나 로그인해 주세요." };
  }

  const names = Object.keys(listingSchema.shape).filter((k) => k !== "photos");
  const parsed = listingSchema.safeParse({
    ...Object.fromEntries(names.map((k) => [k, str(fd, k)])),
    photos: [...new Set(fd.getAll("photos").map(String))],
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "빨간색으로 표시된 항목을 확인해 주세요.", fieldErrors };
  }

  const { consent: _consent, make, model, ...rest } = parsed.data;
  const now = new Date().toISOString();
  const saved = await mutateDb((db): Listing => {
    const l: Listing = {
      ...rest,
      ...resolveNames(make, model),
      id: newListingId(db),
      status: "pending",
      createdAt: now,
      updatedAt: now,
      inspection: fd.get("inspection") === "on",
      options: OPTION_KO.map(([v]) => v).filter((v) => fd.getAll("options").includes(v)),
      priceUsd: null,
      dealerId: dealer?.id ?? null,
      consentAt: now,
    };
    db.listings.unshift(l);
    return l;
  }).catch((e) => {
    console.error("[stock] save failed", (e as Error).message);
    return null;
  });
  if (!saved) return { status: "error", message: "저장하지 못했습니다. 적은 내용은 그대로 있으니 잠시 후 다시 눌러 주세요." };
  const listing = saved;
  revalidatePath("/admin");
  if (key) revalidatePath(`/dealer/${key}`);

  if (dealer && emailConfigured()) {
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
    l.updatedAt = new Date().toISOString();
  });
  publish();
  revalidatePath(`/dealer/${key}`);
}

// ── 관리자: 매물 심사 ───────────────────────────

const ENGLISH = /^[\x20-\x7e]*$/;
const reviewSchema = z.object({
  make: z.string().min(1, "제조사를 영어로 적어 주세요").max(40).regex(ENGLISH, "제조사를 영어로 적어 주세요"),
  model: z.string().min(1, "모델을 영어로 적어 주세요").max(60).regex(ENGLISH, "모델을 영어로 적어 주세요"),
  trim: optional(z.string().max(60).regex(ENGLISH, "등급을 영어로 적거나 비워 주세요")),
  priceUsd: int(100, 1_000_000, "수출가를 달러로 적어 주세요"),
});

const NEXT_STATUS = { approve: "available", reserve: "reserved", sold: "sold", reject: "rejected" } as const;

export async function reviewListing(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(fd, "id");
  const op = str(fd, "op");

  if (op === "delete") {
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
    const now = new Date().toISOString();
    if (edits?.success) {
      const { make, model, trim, priceUsd } = edits.data;
      Object.assign(l, resolveNames(make, model), { trim, priceUsd });
    }
    if (next) {
      // 가격 없이 게시되는 일을 막는다 (예: 승인 전 매물을 바로 "예약"으로 바꾸는 요청)
      if ((next === "reserved" || next === "sold") && l.priceUsd === null) return false;
      l.status = next;
      if (next === "available") l.approvedAt ??= now;
    }
    l.updatedAt = now;
    return true;
  });
  if (!found) return { status: "error", message: "매물을 찾을 수 없거나 아직 가격이 없습니다. 화면을 새로 고쳐 주세요." };
  publish();
  return { status: "ok", message: op === "save" ? "저장했습니다." : "변경했습니다." };
}

// ── 관리자: 딜러 링크 ───────────────────────────

export async function createDealer(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(fd, "name").slice(0, 60);
  const phone = str(fd, "phone").slice(0, 30);
  if (name.length < 2 || !/^[+\d\s()-]{8,}$/.test(phone)) return { status: "error", message: "상호(이름)와 전화번호를 적어 주세요." };
  await mutateDb((db) => {
    db.dealers.unshift({ ...newDealerKey(), name, phone, active: true, createdAt: new Date().toISOString() });
  });
  revalidatePath("/admin");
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
