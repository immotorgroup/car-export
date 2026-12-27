// 사이트 전역 설정. 회사 정보는 회사 소개서(IM_Introduction_english.ppt) 기준.
export const site = {
  name: "IM Motor Group",
  legalName: "IM MOTOR GROUP Co., Ltd.",
  localName: "㈜아이엠모터그룹",
  shortName: "IM",
  president: "Naewon Chung",
  foundingYear: 2010,
  timeZone: "Asia/Seoul",
  tagline: "Korean used cars, new cars and auto parts, exported worldwide since 2010",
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
    whatsapp: "+82-10-5597-0608",
    address: {
      street: "2F Hyundai Tower, 423 Teheran-ro, Gangnam-gu",
      city: "Seoul",
      country: "KR",
    },
  },
  offices: [
    { label: "Korea (Head office)", address: "2F Hyundai Tower, 423 Teheran-ro, Gangnam-gu, Seoul, South Korea" },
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

export function whatsappHref(phone: string, text?: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** 워드프레스 블로그 주소 (설정된 경우에만 메뉴에 표시) */
export const blogUrl = (process.env.NEXT_PUBLIC_BLOG_URL ?? "https://immotorexport.wordpress.com").replace(/\/$/, "");
