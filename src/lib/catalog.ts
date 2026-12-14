// 제조사/모델 카탈로그와 필터용 열거값.
// 실제 운영에서는 DB 또는 재고 API의 마스터 데이터로 교체한다.

export const BODY_TYPES = ["sedan", "suv", "hatchback", "van", "truck", "coupe"] as const;
export const FUEL_TYPES = ["gasoline", "diesel", "lpg", "hybrid", "electric"] as const;
export const TRANSMISSIONS = ["automatic", "manual"] as const;
export const SORTS = ["newest", "price_asc", "price_desc", "year_desc", "km_asc"] as const;

export type BodyType = (typeof BODY_TYPES)[number];
export type FuelType = (typeof FUEL_TYPES)[number];
export type Transmission = (typeof TRANSMISSIONS)[number];
export type SortKey = (typeof SORTS)[number];

export const LABELS = {
  body: {
    sedan: "Sedan",
    suv: "SUV / RV",
    hatchback: "Hatchback",
    van: "Van / Minibus",
    truck: "Truck / Cargo",
    coupe: "Coupe",
  } satisfies Record<BodyType, string>,
  fuel: {
    gasoline: "Gasoline",
    diesel: "Diesel",
    lpg: "LPG",
    hybrid: "Hybrid",
    electric: "Electric",
  } satisfies Record<FuelType, string>,
  transmission: {
    automatic: "Automatic",
    manual: "Manual",
  } satisfies Record<Transmission, string>,
  sort: {
    newest: "Newest listings",
    price_asc: "Price: low to high",
    price_desc: "Price: high to low",
    year_desc: "Year: newest first",
    km_asc: "Mileage: lowest first",
  } satisfies Record<SortKey, string>,
};

export interface ModelDef {
  slug: string;
  name: string;
  body: BodyType;
  fuels: FuelType[];
  /** 신차 기준 대략적 USD 가격 (시드 데이터 생성용) */
  basePrice: number;
  engineCc: number[];
  seats: number;
  years: [number, number];
  trims: string[];
}

export interface MakeDef {
  slug: string;
  name: string;
  origin: "korean" | "imported";
  models: ModelDef[];
}

const m = (
  slug: string,
  name: string,
  body: BodyType,
  fuels: FuelType[],
  basePrice: number,
  engineCc: number[],
  seats: number,
  years: [number, number],
  trims: string[],
): ModelDef => ({ slug, name, body, fuels, basePrice, engineCc, seats, years, trims });

export const MAKES: MakeDef[] = [
  {
    slug: "hyundai",
    name: "Hyundai",
    origin: "korean",
    models: [
      m("avante", "Avante (Elantra)", "sedan", ["gasoline", "lpg", "hybrid"], 19000, [1598], 5, [2016, 2025], ["Smart", "Modern", "Inspiration"]),
      m("sonata", "Sonata", "sedan", ["gasoline", "lpg", "hybrid"], 26000, [1999, 2497], 5, [2015, 2025], ["Premium", "Exclusive", "Inspiration"]),
      m("grandeur", "Grandeur (Azera)", "sedan", ["gasoline", "lpg", "hybrid"], 33000, [2497, 3470], 5, [2016, 2025], ["Premium", "Exclusive", "Calligraphy"]),
      m("tucson", "Tucson", "suv", ["gasoline", "diesel", "hybrid"], 27000, [1598, 1995], 5, [2015, 2025], ["Modern", "Premium", "Inspiration"]),
      m("santa-fe", "Santa Fe", "suv", ["gasoline", "diesel", "hybrid"], 33000, [2151, 2497], 7, [2015, 2025], ["Prestige", "Exclusive", "Calligraphy"]),
      m("palisade", "Palisade", "suv", ["gasoline", "diesel"], 40000, [2199, 3778], 8, [2019, 2025], ["Exclusive", "Prestige", "Calligraphy"]),
      m("kona", "Kona", "suv", ["gasoline", "hybrid", "electric"], 22000, [1598, 0], 5, [2018, 2025], ["Modern", "Inspiration"]),
      m("ioniq-5", "Ioniq 5", "suv", ["electric"], 42000, [0], 5, [2021, 2025], ["Exclusive", "Prestige"]),
      m("staria", "Staria", "van", ["diesel", "lpg"], 32000, [2199, 3470], 11, [2021, 2025], ["Tourer", "Lounge", "Cargo"]),
      m("starex", "Grand Starex", "van", ["diesel", "lpg"], 25000, [2497], 12, [2012, 2021], ["Smart", "Modern", "Urban"]),
      m("porter-2", "Porter II", "truck", ["diesel", "electric"], 18000, [2497, 0], 3, [2012, 2025], ["Super Cab", "Double Cab", "Standard Cab"]),
    ],
  },
  {
    slug: "kia",
    name: "Kia",
    origin: "korean",
    models: [
      m("morning", "Morning (Picanto)", "hatchback", ["gasoline", "lpg"], 12000, [998], 5, [2014, 2025], ["Standard", "Prestige", "Signature"]),
      m("k3", "K3 (Forte)", "sedan", ["gasoline"], 18000, [1598], 5, [2016, 2024], ["Trendy", "Prestige", "Noblesse"]),
      m("k5", "K5 (Optima)", "sedan", ["gasoline", "lpg", "hybrid"], 25000, [1999, 2497], 5, [2015, 2025], ["Prestige", "Noblesse", "Signature"]),
      m("k8", "K8", "sedan", ["gasoline", "lpg", "hybrid"], 35000, [2497, 3470], 5, [2021, 2025], ["Noblesse", "Signature"]),
      m("sportage", "Sportage", "suv", ["gasoline", "diesel", "hybrid", "lpg"], 26000, [1598, 1995], 5, [2015, 2025], ["Trendy", "Prestige", "Signature"]),
      m("sorento", "Sorento", "suv", ["gasoline", "diesel", "hybrid"], 33000, [2151, 2497], 7, [2015, 2025], ["Prestige", "Noblesse", "Signature"]),
      m("carnival", "Carnival", "van", ["gasoline", "diesel", "hybrid"], 36000, [2151, 3470], 9, [2015, 2025], ["Prestige", "Noblesse", "Signature"]),
      m("ev6", "EV6", "suv", ["electric"], 44000, [0], 5, [2021, 2025], ["Light", "Earth", "GT-Line"]),
      m("bongo-3", "Bongo III", "truck", ["diesel", "lpg", "electric"], 17000, [2497, 2359, 0], 3, [2012, 2025], ["King Cab", "Double Cab", "Standard Cab"]),
    ],
  },
  {
    slug: "genesis",
    name: "Genesis",
    origin: "korean",
    models: [
      m("g70", "G70", "sedan", ["gasoline"], 40000, [1998, 3342], 5, [2017, 2025], ["Standard", "Sport"]),
      m("g80", "G80", "sedan", ["gasoline", "electric"], 52000, [2497, 3470, 0], 5, [2016, 2025], ["Standard", "Premium"]),
      m("gv70", "GV70", "suv", ["gasoline", "diesel", "electric"], 48000, [2497, 3470, 0], 5, [2020, 2025], ["Standard", "Sport"]),
      m("gv80", "GV80", "suv", ["gasoline", "diesel"], 60000, [2497, 3470, 2996], 7, [2020, 2025], ["Standard", "Premium"]),
    ],
  },
  {
    slug: "kgm",
    name: "KG Mobility (SsangYong)",
    origin: "korean",
    models: [
      m("tivoli", "Tivoli", "suv", ["gasoline", "diesel"], 19000, [1497, 1597], 5, [2015, 2025], ["V3", "V5", "V7"]),
      m("torres", "Torres", "suv", ["gasoline", "electric"], 28000, [1497, 0], 5, [2022, 2025], ["T5", "T7"]),
      m("rexton", "Rexton", "suv", ["diesel"], 33000, [2157], 7, [2017, 2025], ["Prestige", "Noblesse"]),
      m("rexton-sports", "Rexton Sports", "truck", ["diesel"], 27000, [2157], 5, [2018, 2025], ["Wild", "Prestige", "Khan"]),
    ],
  },
  {
    slug: "chevrolet",
    name: "Chevrolet (GM Korea)",
    origin: "korean",
    models: [
      m("spark", "Spark", "hatchback", ["gasoline"], 10000, [999], 5, [2014, 2022], ["LS", "LT", "Premier"]),
      m("trax", "Trax", "suv", ["gasoline"], 20000, [1199, 1362], 5, [2016, 2025], ["LS", "LT", "RS"]),
      m("trailblazer", "Trailblazer", "suv", ["gasoline"], 23000, [1341], 5, [2020, 2025], ["LT", "Premier", "RS"]),
    ],
  },
  {
    slug: "renault-korea",
    name: "Renault Korea",
    origin: "korean",
    models: [
      m("sm6", "SM6", "sedan", ["gasoline", "lpg"], 24000, [1332, 1998], 5, [2016, 2023], ["SE", "LE", "RE"]),
      m("qm6", "QM6", "suv", ["gasoline", "lpg"], 25000, [1997, 1998], 5, [2016, 2025], ["SE", "LE", "RE"]),
    ],
  },
  {
    slug: "bmw",
    name: "BMW",
    origin: "imported",
    models: [
      m("3-series", "3 Series", "sedan", ["gasoline", "diesel"], 45000, [1998, 2993], 5, [2015, 2025], ["320i", "320d", "330i M Sport"]),
      m("5-series", "5 Series", "sedan", ["gasoline", "diesel", "hybrid"], 58000, [1998, 2993], 5, [2015, 2025], ["520i", "520d", "530e"]),
      m("x5", "X5", "suv", ["gasoline", "diesel"], 75000, [2993], 5, [2016, 2025], ["xDrive30d", "xDrive40i"]),
    ],
  },
  {
    slug: "mercedes-benz",
    name: "Mercedes-Benz",
    origin: "imported",
    models: [
      m("c-class", "C-Class", "sedan", ["gasoline", "diesel"], 48000, [1497, 1991], 5, [2015, 2025], ["C200", "C220d", "C300"]),
      m("e-class", "E-Class", "sedan", ["gasoline", "diesel", "hybrid"], 62000, [1991, 2925], 5, [2016, 2025], ["E250", "E220d", "E300 4MATIC"]),
      m("glc", "GLC", "suv", ["gasoline", "diesel"], 60000, [1991], 5, [2016, 2025], ["GLC 220d 4MATIC", "GLC 300 4MATIC"]),
    ],
  },
  {
    slug: "audi",
    name: "Audi",
    origin: "imported",
    models: [
      m("a4", "A4", "sedan", ["gasoline", "diesel"], 44000, [1984, 1968], 5, [2015, 2025], ["35 TDI", "40 TFSI", "45 TFSI quattro"]),
      m("a6", "A6", "sedan", ["gasoline", "diesel"], 58000, [1984, 1968, 2967], 5, [2015, 2025], ["40 TDI", "45 TFSI quattro"]),
    ],
  },
  {
    slug: "volkswagen",
    name: "Volkswagen",
    origin: "imported",
    models: [
      m("golf", "Golf", "hatchback", ["gasoline", "diesel"], 30000, [1395, 1968], 5, [2015, 2025], ["TSI", "TDI", "GTI"]),
      m("tiguan", "Tiguan", "suv", ["diesel", "gasoline"], 38000, [1968], 5, [2016, 2025], ["2.0 TDI Premium", "2.0 TDI Prestige", "R-Line"]),
      m("t-roc", "T-Roc", "suv", ["diesel"], 33000, [1968], 5, [2020, 2025], ["2.0 TDI Style", "2.0 TDI Premium"]),
    ],
  },
];

export function findMake(slug: string | undefined): MakeDef | undefined {
  return slug ? MAKES.find((mk) => mk.slug === slug) : undefined;
}

export function findModel(make: MakeDef | undefined, slug: string | undefined): ModelDef | undefined {
  return make && slug ? make.models.find((md) => md.slug === slug) : undefined;
}
