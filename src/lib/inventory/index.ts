import "server-only";
import { cache } from "react";
import { seedProvider } from "./seed";
import { xapiProvider } from "./xapi";
import { stockProvider } from "./stock";
import { STOCK_ID, publicVehicles } from "../stock/listings";
import { storageReady } from "../stock/store";
import { InventoryUnavailableError, type InventoryProvider, type SearchFilters, type Vehicle } from "./types";

export * from "./types";

export const PAGE_SIZE = 24;

/**
 * 재고 데이터 소스 선택
 * 1. INVENTORY_PROVIDER=xapi : XAPI Korea (XAPI_KOREA_API_KEY 필요)
 * 2. 자체 등록 매물 : 판매 중인 차가 1대라도 있으면 자동으로 사용
 * 3. 예시 600대 : 실제 매물이 아직 없을 때
 */
export const inventory = cache(async (): Promise<InventoryProvider> => {
  const id = process.env.INVENTORY_PROVIDER || "seed";
  if (id === "xapi") return xapiProvider;
  if (id !== "seed") throw new Error(`Unknown INVENTORY_PROVIDER "${id}"`);
  if (storageReady() && (await stockVehicles()).some((v) => v.status !== "sold")) return stockProvider;
  return seedProvider;
});

async function stockVehicles() {
  try {
    return await publicVehicles();
  } catch (e) {
    // 저장소 장애를 "매물 없음"으로 처리하면 실제 매물 대신 예시가 나오므로 오류로 알린다.
    console.error("[stock] read failed", (e as Error).message);
    // 배포(빌드) 중에는 저장소 문제로 배포 전체가 실패하지 않게 한다. 정적 페이지는 10분 안에 다시 만들어진다.
    if (process.env.NEXT_PHASE === "phase-production-build") return [];
    throw new InventoryUnavailableError("Stock storage is unavailable");
  }
}

/** 예시 데이터로 운영 중인지. true면 화면에 예시임을 밝히고 검색엔진 색인에서 뺀다. */
export const isSampleInventory = async () => (await inventory()).id === "seed";

// 한 요청 안에서 generateMetadata와 page가 같은 조회를 두 번 하지 않도록 cache로 감싼다.
export const getCatalog = cache(async () => (await inventory()).getCatalog());
export const getModels = cache(async (makeSlug: string) => (await inventory()).getModels(makeSlug));
export const getVehicle = cache(async (id: string) =>
  // 자체 매물은 모두 팔려 예시로 돌아간 뒤에도 "판매 완료" 페이지가 열려야 한다.
  storageReady() && STOCK_ID.test(id) ? stockProvider.getVehicle(id) : (await inventory()).getVehicle(id),
);
const searchCached = cache(async (key: string) => (await inventory()).search(JSON.parse(key) as SearchFilters, PAGE_SIZE));
export const searchVehicles = (f: SearchFilters) => searchCached(JSON.stringify(f));

/** 가격을 내린 차를 먼저, 그다음 2016년식 이후의 싼 차 */
export async function hotDeals(): Promise<Vehicle[]> {
  const best = searchVehicles({ sort: "price_asc", yearMin: 2016, page: 1 });
  if (!(await getCatalog()).extended) return (await best).items;
  const reduced = (await searchVehicles({ sort: "price_asc", deal: 1, page: 1 })).items;
  const seen = new Set(reduced.map((v) => v.id));
  return [...reduced, ...(await best).items.filter((v) => !seen.has(v.id))].slice(0, PAGE_SIZE);
}

/** slug(예: e42662587-2022-kia-sportage-...)에서 재고번호를 꺼낸다 */
export const idFromSlug = (slug: string) => slug.split("-")[0]?.toUpperCase() ?? "";
