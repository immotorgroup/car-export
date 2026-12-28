// 목적지 나라의 수입 제한 안내. 손님이 통관 못 하는 차를 사는 일을 막는다.
// ⚠️ 2026년 12월에 공개 자료(각국 세관·표준청 보도, IEA, 물류사 안내)로 확인한 내용이다.
//    규정은 자주 바뀌므로 화면에서도 항상 현지 통관사 확인을 권한다. 확인하지 못한 나라는 넣지 않는다.
import { DESTINATIONS } from "./shipping";

interface Rule {
  /** 도착하는 해 - 연식(또는 최초 등록 연도)이 이 값을 넘으면 들어갈 수 없다 */
  maxAge?: number;
  /** 이 나이를 넘으면 들어갈 수는 있어도 세금이 더 붙을 수 있다 */
  extraDutyAge?: number;
  /** 디젤 승용차를 받지 않는 나라 (트럭·버스는 별도 기준) */
  noDieselCars?: boolean;
  /** 오른쪽 핸들 차만 받는 나라. 한국 내수차는 왼쪽 핸들이다. */
  rightHandOnly?: boolean;
  electricOnly?: boolean;
}

const RULES: Record<string, Rule> = {
  Kenya: { maxAge: 7, rightHandOnly: true },
  Tanzania: { rightHandOnly: true },
  Ethiopia: { electricOnly: true },
  // 가나 표준청(GSA) 2026-08-14 공고: 2026-10-01부터 제조 15년 초과 금지
  Ghana: { maxAge: 15, extraDutyAge: 10 },
  Nigeria: { maxAge: 12 },
  Morocco: { maxAge: 5 },
  Jordan: { maxAge: 5, noDieselCars: true },
};

/** 주문부터 도착까지 걸리는 대략의 기간 */
const TRANSIT_DAYS = 60;

export interface ImportCheck {
  level: "stop" | "ok" | "ask";
  text: string;
}

export function importCheck(destId: string, car: { year: number; firstRegistered?: string; fuel?: string; body?: string }): ImportCheck | null {
  const country = DESTINATIONS.find((d) => d.id === destId)?.country;
  if (!country) return null;
  const rule = RULES[country];
  if (!rule) return { level: "ask", text: `Korean cars are left-hand drive. Ask your customs agent about age and emission limits in ${country}.` };
  if (rule.rightHandOnly) return { level: "stop", text: `${country} accepts right-hand-drive cars only. Korean cars are left-hand drive. Please talk to us before you order.` };
  if (rule.electricOnly && car.fuel !== "Electric") return { level: "stop", text: `${country} has stopped imports of petrol and diesel cars. Only electric cars are accepted. Please talk to us before you order.` };
  if (rule.noDieselCars && car.fuel === "Diesel" && !/truck|bus/i.test(car.body ?? "")) return { level: "stop", text: `${country} does not accept diesel passenger cars. Please talk to us before you order.` };
  if (rule.maxAge) {
    const arrival = new Date(Date.now() + TRANSIT_DAYS * 86_400_000).getUTCFullYear();
    const oldest = arrival - rule.maxAge;
    // 나라마다 기준이 연식 또는 최초 등록일이라 더 엄격한 쪽으로 본다
    const year = Math.min(car.year, Number(car.firstRegistered?.slice(0, 4)) || car.year);
    return year < oldest
      ? { level: "stop", text: `${country} accepts cars from ${oldest} or newer. This car is too old. Please talk to us before you order.` }
      : { level: "ok", text: `${country} accepts cars from ${oldest} or newer. This car is within the age limit.${rule.extraDutyAge && year < arrival - rule.extraDutyAge ? ` Extra duty may apply to cars over ${rule.extraDutyAge} years old.` : ""}` };
  }
  return { level: "ok", text: `Electric cars are accepted in ${country}.` };
}
