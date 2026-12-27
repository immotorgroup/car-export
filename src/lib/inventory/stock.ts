import "server-only";
import { publicVehicles } from "../stock/listings";
import { createListProvider } from "./list-provider";

/** 딜러가 등록하고 회사가 승인한 실제 매물 (관리 화면: /admin) */
export const stockProvider = createListProvider("stock", publicVehicles);
