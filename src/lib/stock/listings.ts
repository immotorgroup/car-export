import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { unstable_cache } from "next/cache";
import { LABELS, type BodyType, type FuelType, type Transmission } from "../catalog";
import { vehicleSlug, type Vehicle } from "../inventory/types";
import { photoUrl, type ListingStatus } from "./fields";
import { DB_KEY, readStored, removeStored, storedVersion, writeIfUnchanged, writeStored } from "./store";

/** 딜러가 등록한 매물. "비공개" 항목은 toPublicVehicle()을 거치면 빠지므로 손님 화면에 나가지 않는다. */
export interface Listing {
  id: string;
  status: ListingStatus;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  makeSlug: string;
  make: string;
  modelSlug: string;
  model: string;
  trim?: string;
  year: number;
  mileageKm: number;
  body: BodyType;
  fuel: FuelType;
  transmission: Transmission;
  drive?: string;
  color: string;
  engineCc?: number;
  seats?: number;
  accident: "none" | "repaired" | "unknown";
  inspection: boolean;
  options: string[];
  region: string;
  photos: string[];
  /** 승인할 때 회사가 정하는 수출가 (FOB, USD) */
  priceUsd: number | null;
  /** 최초 등록일 (YYYY-MM-DD) */
  firstRegistered?: string;
  /** 차대번호. 손님에게 공개한다 (차량번호는 비공개) */
  vin?: string;
  /** 특이정보 (HISTORY_KO의 값). 손님에게 알린다. */
  history?: string[];
  /** 알려진 하자 (DEFECT_KO의 값). 빈 배열 = 없다고 확인함 */
  defects?: string[];
  /** 사이트에 실제로 게시했던, 내리기 전 가격 */
  wasPriceUsd?: number;
  modelCode?: string;
  /** 제조 연월 (YYYY-MM) */
  manufactured?: string;
  /** 계기판 거리가 실제와 다를 수 있음. 손님에게 알린다. */
  kmNotActual?: boolean;
  /** 없으면 좌핸들 */
  steering?: "left" | "right";
  doors?: number;
  engineCode?: string;
  weightKg?: number;
  grossKg?: number;
  loadKg?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  /** 컨디션 시트 (fields.ts CONDITION의 key → 값) */
  condition?: Record<string, string>;
  /** 고객에게 전하는 말 (영어) */
  note?: string;
  /** 사진 위 안내 문구 (PROMO_KO의 값) */
  promo?: string;
  /** 유튜브 영상 ID */
  video?: string;
  // ── 비공개 ──
  /** null이면 회사가 직접 등록 */
  dealerId: string | null;
  dealerPriceManwon: number;
  plate: string;
  saleType?: "own" | "broker";
  /** 최대 할인 가능액 (만원) */
  discountManwon?: number;
  memo?: string;
  /** 게시 동의 시각 */
  consentAt: string;
  /** 회사 관리 메모 */
  adminMemo?: string;
  engineNo?: string;
  /** 말소증·수출면장 등. 관리자만 열 수 있다. */
  docs?: { name: string; kind: string; at: string }[];
  /** 누가 언제 무엇을 바꿨는지. 새 것이 앞 */
  log?: { at: string; who: string; what: string }[];
  /** 이 차로 받은 문의 수 */
  inquiries?: number;
  soldAt?: string;
  soldCountry?: string;
}

export interface Dealer {
  id: string;
  token: string;
  name: string;
  phone: string;
  active: boolean;
  createdAt: string;
}

export interface StockDb {
  listings: Listing[];
  dealers: Dealer[];
}

export const STOCK_TAG = "stock";
export const STOCK_ID = /^IM\d{6}$/;

export async function readDb(mustExist = false): Promise<StockDb> {
  const body = await readStored(DB_KEY);
  // 파일이 있는데 못 읽은 상태로 저장하면 전체 매물이 지워지므로 중단한다.
  if (!body && mustExist) throw new Error("매물 파일을 읽지 못했습니다. 잠시 후 다시 시도해 주세요.");
  return body ? (JSON.parse(body.toString("utf8")) as StockDb) : { listings: [], dealers: [] };
}

/** 읽기 → 수정 → 저장. 동시에 다른 사람이 저장했으면 최신 내용으로 다시 시도한다. */
export async function mutateDb<T>(change: (db: StockDb) => T): Promise<T> {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 80 * 2 ** attempt + Math.random() * 100));
    // 버전을 먼저 읽는다: 그 뒤에 바뀐 내용을 읽더라도 쓰기가 거절되어 다시 시도하게 된다.
    const version = await storedVersion(DB_KEY);
    const db = await readDb(version !== null);
    const result = change(db);
    if (await writeIfUnchanged(DB_KEY, Buffer.from(JSON.stringify(db)), "application/json", version)) return result;
  }
  throw new Error("매물 저장이 몰려 있습니다. 잠시 후 다시 시도해 주세요.");
}

export function newListingId(db: StockDb): string {
  for (;;) {
    const id = `IM${randomInt(100_000, 1_000_000)}`;
    if (!db.listings.some((l) => l.id === id)) return id;
  }
}

/** 딜러 전용 링크의 키: id 8자 + 비밀값 32자 */
export const newDealerKey = () => ({ id: randomBytes(4).toString("hex"), token: randomBytes(16).toString("hex") });

const photoKey = (name: string) => `photos/${name}`;
export async function savePhoto(jpeg: Buffer): Promise<string> {
  const name = `${randomBytes(16).toString("hex")}.jpg`;
  await writeStored(photoKey(name), jpeg, "image/jpeg");
  return name;
}
export const readPhoto = (name: string) => readStored(photoKey(name));

/** 아무 매물도 쓰지 않게 된 사진을 지운다. */
export async function dropPhotos(names: string[]): Promise<void> {
  if (!names.length) return;
  const inUse = new Set((await readDb()).listings.flatMap((l) => l.photos));
  await removeStored(names.filter((n) => !inUse.has(n)).map(photoKey));
}

const docKey = (name: string) => `docs/${name}`;
const DOC_TYPE: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png" };
/** 이름은 DOC_NAME(32자.확장자)을 통과한 것만 쓴다 */
export const docType = (name: string) => DOC_TYPE[name.slice(33)];
export const readDoc = (name: string) => readStored(docKey(name));
export const removeDocFile = (name: string) => removeStored([docKey(name)]);

/** 서류를 저장하고 매물에 붙인다. 매물이 없으면 false */
export async function addDoc(id: string, kind: string, label: string, body: Buffer, ext: "pdf" | "jpg" | "png"): Promise<boolean> {
  const name = `${randomBytes(16).toString("hex")}.${ext}`;
  await writeStored(docKey(name), body, DOC_TYPE[ext]);
  let found = false;
  try {
    found = await mutateDb((db) => {
      const l = db.listings.find((x) => x.id === id);
      if (!l) return false;
      l.docs = [...(l.docs ?? []), { name, kind, at: new Date().toISOString() }];
      addLog(l, null, `서류 올림: ${label}`);
      return true;
    });
  } finally {
    if (!found) await removeDocFile(name).catch(() => undefined);
  }
  return found;
}

const LOG_MAX = 60;
/** 조작 기록을 남긴다. who가 없으면 본사 */
export function addLog(l: Listing, who: string | null | undefined, what: string) {
  l.log = [{ at: new Date().toISOString(), who: who || "본사", what: what.slice(0, 300) }, ...(l.log ?? [])].slice(0, LOG_MAX);
}

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
/** 가격을 바꾼다. 사이트에 나온 차의 가격을 내리면 원래 가격을 남겨 할인으로 보여 주고, 다시 올리면 지운다. */
export function setPrice(l: Listing, priceUsd: number) {
  const onSite = l.status === "available" || l.status === "reserved";
  const before = Math.max(l.wasPriceUsd ?? 0, onSite ? l.priceUsd ?? 0 : 0);
  if (l.priceUsd !== priceUsd) addLog(l, null, `판매가 ${l.priceUsd ? `${usd(l.priceUsd)} → ` : ""}${usd(priceUsd)}`);
  l.priceUsd = priceUsd;
  l.wasPriceUsd = before > priceUsd ? before : undefined;
}

/** 이 차로 문의가 왔을 때 수를 센다. 수정 시각은 그대로 둔다. */
export const countInquiry = (id: string) =>
  mutateDb((db) => {
    const l = db.listings.find((x) => x.id === id);
    if (l) l.inquiries = (l.inquiries ?? 0) + 1;
  });

/** 매물을 지우고, 서류와 다른 매물이 쓰지 않는 사진도 함께 지운다. */
export async function deleteListing(id: string): Promise<void> {
  const unused = await mutateDb((db) => {
    const gone = db.listings.find((l) => l.id === id);
    db.listings = db.listings.filter((l) => l.id !== id);
    const inUse = new Set(db.listings.flatMap((l) => l.photos));
    const photos = (gone?.photos ?? []).filter((p) => !inUse.has(p));
    return [...photos.map(photoKey), ...(gone?.docs ?? []).map((d) => docKey(d.name))];
  });
  await removeStored(unused);
}

function toPublicVehicle(l: Listing): Vehicle {
  const base = { id: l.id, year: l.year, makeSlug: l.makeSlug, modelSlug: l.modelSlug, trim: l.trim };
  return {
    ...base,
    slug: vehicleSlug(base),
    make: l.make,
    model: l.model,
    mileageKm: l.mileageKm,
    priceUsd: l.priceUsd,
    wasPriceUsd: l.wasPriceUsd,
    fuel: LABELS.fuel[l.fuel],
    transmission: LABELS.transmission[l.transmission],
    body: LABELS.body[l.body],
    color: l.color,
    engineCc: l.engineCc,
    seats: l.seats,
    firstRegistered: l.firstRegistered?.slice(0, 7),
    vin: l.vin,
    history: l.history,
    defects: l.defects,
    drive: l.drive,
    modelCode: l.modelCode,
    manufactured: l.manufactured,
    kmNotActual: l.kmNotActual,
    rightHand: l.steering === "right",
    doors: l.doors,
    engineCode: l.engineCode,
    weightKg: l.weightKg,
    grossKg: l.grossKg,
    loadKg: l.loadKg,
    sizeCm: l.lengthCm && l.widthCm && l.heightCm ? [l.lengthCm, l.widthCm, l.heightCm] : undefined,
    condition: l.condition,
    note: l.note,
    promo: l.promo,
    video: l.video,
    accidentFree: l.accident === "none" ? true : l.accident === "repaired" ? false : null,
    inspectionAvailable: l.inspection,
    options: l.options,
    location: l.region,
    listedAt: l.approvedAt,
    photos: l.photos.map(photoUrl),
    status: l.status === "sold" ? "sold" : l.status === "reserved" ? "reserved" : "available",
  };
}

/** 딜러 번호 목록 (비밀값 제외). 딜러를 추가하면 STOCK_TAG로 갱신된다. */
export const knownDealers = unstable_cache(async () => (await readDb()).dealers.map((d) => d.id), ["stock-dealers-v1"], { tags: [STOCK_TAG], revalidate: 3600 });

/** 지워지지 않은 매물 번호 전부. 잠시 내린 차를 손님의 찜에서 지우지 않기 위해 쓴다. */
export const listingIds = unstable_cache(async () => (await readDb()).listings.map((l) => l.id), ["stock-ids-v1"], { tags: [STOCK_TAG], revalidate: 3600 });

/** 손님에게 보이는 매물 (게시 중·예약 중·판매 완료). 매물이 바뀌면 STOCK_TAG로 즉시 갱신된다. */
export const publicVehicles = unstable_cache(
  async (): Promise<Vehicle[]> =>
    (await readDb()).listings
      .filter((l) => l.status === "available" || l.status === "reserved" || l.status === "sold")
      .map(toPublicVehicle),
  ["stock-public-v5"],
  { tags: [STOCK_TAG], revalidate: 3600 },
);
