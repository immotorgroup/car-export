// 사이트 전역 설정. 회사 정보는 회사 소개서(IM_Introduction_english.ppt) 기준.
export const site = {
  name: "IM Motor Group",
  legalName: "IM MOTOR GROUP Co., Ltd.",
  localName: "㈜아이엠모터그룹",
  shortName: "IM",
  president: "Ray Chung",
  foundingYear: 2005,
  tagline: "Korean used cars, new cars and auto parts, exported worldwide since 2005",
  description:
    "IM Motor Group exports inspected Korean used cars, new cars and auto parts worldwide. Search our stock, get a quotation and ship by Ro-Ro, container or bulk vessel.",
  // 우선순위: 직접 지정한 주소 → Vercel 프로덕션 주소(자동 제공) → 로컬
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000"
  ).replace(/\/$/, ""),
  locale: "en_US",
  contact: {
    email: "im.motorgroup@gmail.com",
    phone: "+82-10-3207-3214",
    person: "Ted Chung",
    whatsapp: "+82-10-5597-0608",
    address: {
      street: "6F Semyung Bldg, 230 Yeoksam-ro, Gangnam-gu",
      city: "Seoul",
      country: "KR",
    },
  },
  offices: [
    { label: "Korea (Head office)", address: "6F Semyung Bldg, 230 Yeoksam-ro, Gangnam-gu, Seoul, South Korea" },
    { label: "Japan", address: "3611-3 Arinocho Karato, Kita-ku, Kobe, Hyogo, Japan" },
  ],
  social: [
    "https://www.facebook.com/immotors",
    "https://www.im-car.com",
    "https://www.im-motorgroup.com",
  ] as string[],
} as const;

export function absoluteUrl(path = "/"): string {
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}

export function whatsappHref(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}
