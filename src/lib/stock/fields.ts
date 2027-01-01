// 매물 등록 양식의 선택지와 한국어 이름. 값(value)은 손님에게 보이는 영어 표기다.
// 클라이언트·서버 공용 (비밀값 없음).
import type { BodyType, FuelType, Transmission } from "../catalog";

export type Choice<T extends string = string> = readonly [value: T, ko: string];

export const MAKE_KO: Record<string, string> = {
  hyundai: "현대", kia: "기아", genesis: "제네시스", kgm: "KG모빌리티 (쌍용)", chevrolet: "쉐보레 (한국GM)",
  "renault-korea": "르노코리아 (삼성)", bmw: "BMW", "mercedes-benz": "벤츠", audi: "아우디", volkswagen: "폭스바겐",
};

export const MODEL_KO: Record<string, string> = {
  avante: "아반떼", sonata: "쏘나타", grandeur: "그랜저", tucson: "투싼", "santa-fe": "싼타페", palisade: "팰리세이드",
  kona: "코나", "ioniq-5": "아이오닉 5", staria: "스타리아", starex: "그랜드 스타렉스", "porter-2": "포터 2",
  morning: "모닝", k3: "K3", k5: "K5", k8: "K8", sportage: "스포티지", sorento: "쏘렌토", carnival: "카니발", ev6: "EV6", "bongo-3": "봉고 3",
  g70: "G70", g80: "G80", gv70: "GV70", gv80: "GV80",
  tivoli: "티볼리", torres: "토레스", rexton: "렉스턴", "rexton-sports": "렉스턴 스포츠",
  spark: "스파크", trax: "트랙스", trailblazer: "트레일블레이저", sm6: "SM6", qm6: "QM6",
  "3-series": "3시리즈", "5-series": "5시리즈", x5: "X5", "c-class": "C클래스", "e-class": "E클래스", glc: "GLC",
  a4: "A4", a6: "A6", golf: "골프", tiguan: "티구안", "t-roc": "티록",
};

export const BODY_KO: Choice<BodyType>[] = [
  ["sedan", "세단"], ["suv", "SUV / RV"], ["hatchback", "해치백 · 경차"], ["van", "승합 · 밴"], ["truck", "트럭 · 화물"], ["coupe", "쿠페"],
];
export const FUEL_KO: Choice<FuelType>[] = [
  ["gasoline", "휘발유"], ["diesel", "경유"], ["lpg", "LPG"], ["hybrid", "하이브리드"], ["electric", "전기"],
];
export const TRANS_KO: Choice<Transmission>[] = [["automatic", "자동"], ["manual", "수동"]];
export const DRIVE_KO: Choice[] = [["FWD", "전륜 (2WD)"], ["RWD", "후륜 (2WD)"], ["AWD", "4륜 (4WD/AWD)"]];
export const COLOR_KO: Choice[] = [
  ["White", "흰색"], ["Pearl White", "진주색"], ["Black", "검정"], ["Silver", "은색"], ["Gray", "회색"], ["Dark Gray", "쥐색"],
  ["Blue", "파랑"], ["Red", "빨강"], ["Brown", "갈색"], ["Beige", "베이지"], ["Green", "초록"], ["Yellow", "노랑"], ["Other", "기타"],
];
export const REGION_KO: Choice[] = [
  ["Seoul", "서울"], ["Incheon", "인천"], ["Gyeonggi", "경기"], ["Gangwon", "강원"], ["Daejeon", "대전"], ["Sejong", "세종"],
  ["Chungcheong", "충청"], ["Gwangju", "광주"], ["Jeolla", "전라"], ["Daegu", "대구"], ["Gyeongsang", "경상"], ["Busan", "부산"],
  ["Ulsan", "울산"], ["Jeju", "제주"],
];
export const ACCIDENT_KO: Choice<"none" | "repaired" | "unknown">[] = [
  ["none", "무사고"], ["repaired", "사고 · 수리 이력 있음"], ["unknown", "모름 (확인 필요)"],
];
/** 특이정보. 손님 화면에도 그대로 알린다. */
export const HISTORY_KO: Choice[] = [
  ["Insurance total loss", "전손 보험사고"], ["Flood damage", "침수 보험사고"], ["Theft claim", "도난 보험사고"], ["Government use", "관용 사용"],
  ["Commercial use", "영업용 (일반) 사용"], ["Rental use", "영업용 (대여) 사용"], ["Fuel system converted", "연료 개조"], ["Seats modified", "좌석 개조"],
];
/** 알려진 하자. 도착한 뒤 "사진과 다르다"는 분쟁을 막으려고 손님에게 미리 알린다. */
export const DEFECT_KO: Choice[] = [
  ["Scratches or dents", "긁힘 · 찍힘"], ["Rust or corrosion", "녹 · 부식"], ["Repainted or repaired panels", "판금 · 도색한 곳"], ["Oil or fluid leak", "누유 · 누수"],
  ["Engine or gearbox issue", "엔진 · 변속기 이상"], ["Warning light on", "경고등 켜짐"], ["Air conditioner not working", "에어컨 안 됨"], ["Electrical fault", "전기장치 고장"],
  ["Damaged glass or lamps", "유리 · 램프 파손"], ["Worn tyres", "타이어 교체 필요"], ["Interior wear or stains", "실내 찢김 · 오염"], ["Smoke smell", "담배 냄새"],
];
export const SALE_KO: Choice<"own" | "broker">[] = [["own", "직접매매"], ["broker", "매매알선"]];
export const OPTION_KO: Choice[] = [
  ["Air conditioner", "에어컨"], ["Power steering", "파워 핸들"], ["Power windows", "파워 윈도우"], ["Airbags", "에어백"], ["ABS", "ABS"],
  ["Navigation", "내비게이션"], ["Rear camera", "후방 카메라"], ["360° camera", "360도 카메라"], ["Smart key", "스마트키"], ["Push start", "버튼 시동"],
  ["Leather seats", "가죽 시트"], ["Heated seats", "열선 시트"], ["Ventilated seats", "통풍 시트"], ["Power seats", "파워 시트"], ["Power mirrors", "파워 미러"],
  ["Sunroof", "선루프"], ["Alloy wheels", "알로이 휠"], ["Fog lamps", "안개등"], ["LED headlamps", "LED 헤드램프"], ["Central locking", "중앙 잠금장치"],
  ["Adaptive cruise control", "스마트 크루즈"], ["Lane keeping assist", "차선 유지"], ["Blind spot monitor", "후측방 경보"], ["Stability control (ESC)", "ESC"], ["Side airbags", "사이드 에어백"],
  ["Power tailgate", "전동 트렁크"], ["Power sliding doors", "파워 슬라이드 도어"], ["Apple CarPlay / Android Auto", "카플레이 / 안드로이드"], ["AM/FM radio", "AM/FM 라디오"], ["CD player", "CD 플레이어"],
  ["DVD player", "DVD"], ["TV", "TV"], ["Turbo", "터보"], ["Body kit", "바디 키트"], ["Rear spoiler", "리어 스포일러"],
  ["Front lip spoiler", "프론트 립"], ["Side skirts", "사이드 스커트"], ["Grille guard", "그릴 가드"], ["One owner", "1인 소유"], ["Non-smoking car", "비흡연 차량"],
  ["Spare tyre", "스페어 타이어"], ["Jack", "잭"], ["Wheel wrench", "휠 렌치"],
];
export const STEERING_KO: Choice<"left" | "right">[] = [["left", "좌핸들"], ["right", "우핸들"]];
/** 사진 위에 붙는 안내 문구 */
export const PROMO_KO: Choice[] = [
  ["New arrival", "새로 들어온 차"], ["Special offer", "특가"], ["Low mileage", "주행거리 짧음"], ["Needs repair", "주의: 수리 필요"], ["For parts only", "주의: 부품용"],
];
export const PROMO_CAUTION: readonly string[] = ["Needs repair", "For parts only"];

/** 컨디션 시트. 적은 칸만 손님에게 보인다. */
const YES_KO: Choice[] = [["no", "없음"], ["yes", "있음"]];
const WORKS_KO: Choice[] = [["ok", "작동"], ["bad", "작동 안 함"], ["none", "없음"]];
export const CONDITION: readonly { key: string; en: string; ko: string; choices: readonly Choice[] }[] = [
  { key: "rust", en: "Rust", ko: "부식", choices: YES_KO },
  { key: "holes", en: "Rust holes underneath", ko: "하체 부식에 의한 구멍", choices: YES_KO },
  { key: "cracks", en: "Rust cracks underneath", ko: "하체 부식에 의한 깨짐", choices: YES_KO },
  { key: "engine", en: "Engine", ko: "엔진", choices: WORKS_KO },
  { key: "brakes", en: "Brakes", ko: "브레이크", choices: WORKS_KO },
  { key: "gearbox", en: "Transmission", ko: "미션", choices: WORKS_KO },
  { key: "awd", en: "Four-wheel drive", ko: "4륜", choices: WORKS_KO },
  { key: "aircon", en: "Air conditioner", ko: "에어컨", choices: WORKS_KO },
  { key: "heater", en: "Heater", ko: "히터", choices: WORKS_KO },
  { key: "windows", en: "Power windows", ko: "파워 윈도우", choices: WORKS_KO },
  { key: "audio", en: "Audio", ko: "오디오", choices: WORKS_KO },
];
export const CONDITION_EN: Record<string, string> = { no: "No", yes: "Yes", ok: "Working", bad: "Not working", none: "Not fitted" };
export const isFault = (value: string | undefined) => value === "yes" || value === "bad";

/** 회사만 보는 서류 */
export const DOC_KO: Choice[] = [["dereg", "말소증"], ["export", "수출면장"], ["invoice", "인보이스"], ["bl", "선하증권 (B/L)"], ["etc", "기타 서류"]];
export const DOC_NAME = /^[0-9a-f]{32}\.(pdf|jpg|png)$/;
export const docUrl = (name: string) => `/admin/doc/${name}`;

/** 유튜브 주소나 11자리 ID → ID. 알 수 없으면 undefined */
export function youtubeId(input: string): string | undefined {
  const v = input.trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  return /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})(?![\w-])/.exec(v)?.[1];
}

/** 길이·너비·높이(cm) → 부피(m³) */
export const cubic = (l?: number, w?: number, h?: number) => (l && w && h ? Math.round((l * w * h) / 1000) / 1000 : undefined);

export const ko = (choices: readonly Choice[], value: string | undefined) => choices.find(([v]) => v === value)?.[1] ?? value ?? "";

export const MAX_PHOTOS = 60;
export const PHOTO_NAME = /^[0-9a-f]{32}\.jpg$/;
export const photoUrl = (name: string) => `/stock-photo/${name}`;

export type ListingStatus = "pending" | "available" | "reserved" | "sold" | "rejected";
export const STATUS_KO: Record<ListingStatus, string> = {
  pending: "승인 대기", available: "판매가능", reserved: "예약 중", sold: "판매 완료", rejected: "판매불가",
};
