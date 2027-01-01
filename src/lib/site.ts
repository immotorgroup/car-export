/**
 * 대표 주소. 실제 배포본의 검색 주소·공유 링크·메일 링크는 모두 이 주소로 만든다.
 * Vercel이 im-car.com을 www.im-car.com으로 넘기므로 최종 주소인 www를 쓴다.
 */
const MAIN_URL = "https://www.im-car.com";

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
    "IM Motor Group exports inspected Korean used cars, new cars and auto parts worldwide. Search our stock, get a quotation and ship by Ro-Ro or container.",
  // 우선순위: 직접 지정한 주소 → 대표 주소(실제 배포본) → Vercel 주소(미리보기) → 로컬
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_ENV === "production" && MAIN_URL) ||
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
    "https://www.im-motorgroup.com",
  ] as string[],
  /** 같은 회사의 한국어 사이트 (하단에 표시) */
  koreanSites: [
    { href: "https://im-trade.org/", label: "im-trade.org" },
    { href: "https://blog.naver.com/im-motorgroup", label: "네이버 블로그" },
  ],
} as const;

export function absoluteUrl(path = "/"): string {
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/** 링크를 공유할 때 보이는 사진. 원본은 너무 크거나 WebP라서 WhatsApp 등이 못 읽는 일이 있어 줄인 JPEG로 준다. */
export const shareImage = (photo: string) =>
  photo.startsWith("/") ? { url: absoluteUrl(`/_next/image?url=${encodeURIComponent(photo)}&w=1080&q=75`), width: 1080, height: 810 } : { url: photo };

export function whatsappHref(phone: string, text?: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** 워드프레스 블로그 주소 (설정된 경우에만 메뉴에 표시) */
export const blogUrl = (process.env.NEXT_PUBLIC_BLOG_URL ?? "https://immotorexport.wordpress.com").replace(/\/$/, "");
