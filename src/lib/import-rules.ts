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
  /** 나이 제한이 승용차에만 적용되는 나라 (트럭·버스는 기준이 달라 따로 확인) */
  carsOnly?: boolean;
  /** 자유무역지대에서만 중고차를 받는 나라 */
  freeZoneOnly?: boolean;
  /** 한국에서 나갈 때 정부 허가가 필요할 수 있는 나라 */
  exportPermit?: boolean;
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
  // 아래 네 나라는 2027-01-01에 확인: 이집트는 올해·작년 연식만(trade.gov, YallaMotor), 도미니카공화국은 법 4-07로 승용차 5년(trade.gov, ICEX),
  // 칠레는 법 18.483으로 자유무역지대에서만(aduana.cl). 러시아는 2024-02부터 2,000cc 초과 승용차에 한국 정부 허가가 필요하다(관세청 보도).
  Egypt: { maxAge: 1 },
  "Dominican Republic": { maxAge: 5, carsOnly: true },
  Chile: { freeZoneOnly: true },
  Russia: { exportPermit: true },
};

/** 주문부터 도착까지 걸리는 대략의 기간 */
const TRANSIT_DAYS = 60;

export interface ImportCheck {
  level: "stop" | "ok" | "ask";
  text: string;
}

export function importCheck(destId: string, car: { year: number; firstRegistered?: string; fuel?: string; body?: string; engineCc?: number }): ImportCheck | null {
  const country = DESTINATIONS.find((d) => d.id === destId)?.country;
  if (!country) return null;
  const rule = RULES[country];
  const ask: ImportCheck = { level: "ask", text: `Korean cars are left-hand drive. Ask your customs agent about age and emission limits in ${country}.` };
  const heavy = /truck|bus/i.test(car.body ?? "");
  if (!rule || (rule.carsOnly && heavy)) return ask;
  if (rule.freeZoneOnly) return { level: "ask", text: `${country} accepts used cars only in its free zones, such as Iquique. Ask your customs agent before you order.` };
  if (rule.exportPermit) {
    // 배기량을 모르거나 하이브리드·전기차면 기준이 확실하지 않으므로 먼저 상담한다
    const small = car.engineCc && car.engineCc <= 2000 && !/hybrid|electric/i.test(car.fuel ?? "");
    return small ? ask : { level: "stop", text: `This car may need a Korean government permit for export to ${country}. Please talk to us before you order.` };
  }
  if (rule.rightHandOnly) return { level: "stop", text: `${country} accepts right-hand-drive cars only. Korean cars are left-hand drive. Please talk to us before you order.` };
  if (rule.electricOnly && car.fuel !== "Electric") return { level: "stop", text: `${country} has stopped imports of petrol and diesel cars. Only electric cars are accepted. Please talk to us before you order.` };
  if (rule.noDieselCars && car.fuel === "Diesel" && !heavy) return { level: "stop", text: `${country} does not accept diesel passenger cars. Please talk to us before you order.` };
  if (rule.maxAge) {
    const arrival = new Date(Date.now() + TRANSIT_DAYS * 86_400_000).getUTCFullYear();
    const oldest = arrival - rule.maxAge;
    // 나라마다 기준이 연식 또는 최초 등록일이라 더 엄격한 쪽으로 본다
    const year = Math.min(car.year, Number(car.firstRegistered?.slice(0, 4)) || car.year);
    if (year < oldest) return { level: "stop", text: `${country} accepts cars from ${oldest} or newer. This car is too old. Please talk to us before you order.` };
    // 제조월·최초 등록월부터 세는 나라가 많아, 경계에 있는 해의 차는 도착할 때 이미 넘었을 수 있다
    if (year === oldest) return { level: "stop", text: `${country} accepts cars from ${oldest} or newer. This car is at the age limit. Please talk to us before you order.` };
    return { level: "ok", text: `${country} accepts cars from ${oldest} or newer. This car appears to be within the age limit.${rule.extraDutyAge && year < arrival - rule.extraDutyAge ? ` Extra duty may apply to cars over ${rule.extraDutyAge} years old.` : ""}` };
  }
  return { level: "ok", text: `Electric cars are accepted in ${country}.` };
}
