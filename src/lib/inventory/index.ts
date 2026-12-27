import "server-only";
import { cache } from "react";
import { seedProvider } from "./seed";
import { xapiProvider } from "./xapi";
import type { InventoryProvider, SearchFilters } from "./types";

export * from "./types";

export const PAGE_SIZE = 24;

/**
 * 재고 데이터 소스 선택 (환경변수 INVENTORY_PROVIDER)
 * - seed : 샘플 600대 (기본값, API 키 불필요)
 * - xapi : XAPI Korea – 엔카/KB차차차 실매물 (XAPI_KOREA_API_KEY 필요)
 * 새 소스(카매니저, 자체 DB 등)는 InventoryProvider를 구현해 여기에 추가한다.
 */
const providers: Record<string, InventoryProvider> = { seed: seedProvider, xapi: xapiProvider };

export function inventory(): InventoryProvider {
  const id = process.env.INVENTORY_PROVIDER ?? "seed";
  const p = providers[id];
  if (!p) throw new Error(`Unknown INVENTORY_PROVIDER "${id}"`);
  return p;
}

/** 예시 데이터로 운영 중인지. true면 화면에 예시임을 밝히고 검색엔진 색인에서 뺀다. */
export const isSampleInventory = () => inventory().id === "seed";

// 한 요청 안에서 generateMetadata와 page가 같은 조회를 두 번 하지 않도록 cache로 감싼다.
export const getCatalog = cache(() => inventory().getCatalog());
export const getModels = cache((makeSlug: string) => inventory().getModels(makeSlug));
export const getVehicle = cache((id: string) => inventory().getVehicle(id));
const searchCached = cache((key: string) => inventory().search(JSON.parse(key) as SearchFilters, PAGE_SIZE));
export const searchVehicles = (f: SearchFilters) => searchCached(JSON.stringify(f));

/** slug(예: e42662587-2022-kia-sportage-...)에서 재고번호를 꺼낸다 */
export const idFromSlug = (slug: string) => slug.split("-")[0]?.toUpperCase() ?? "";
