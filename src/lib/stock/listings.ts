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

/** 매물을 지우고, 다른 매물이 쓰지 않는 사진도 함께 지운다. */
export async function deleteListing(id: string): Promise<void> {
  const unused = await mutateDb((db) => {
    const gone = db.listings.find((l) => l.id === id);
    db.listings = db.listings.filter((l) => l.id !== id);
    const inUse = new Set(db.listings.flatMap((l) => l.photos));
    return gone?.photos.filter((p) => !inUse.has(p)) ?? [];
  });
  await removeStored(unused.map(photoKey));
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
  ["stock-public-v4"],
  { tags: [STOCK_TAG], revalidate: 3600 },
);
