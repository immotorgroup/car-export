// 사이트 전역 설정. 브랜드명/연락처가 정해지면 이 파일만 수정하면 된다.
export const site = {
  name: "Korea Auto Export",
  shortName: "KAE",
  tagline: "Quality used cars from South Korea, inspected and shipped worldwide",
  description:
    "Search thousands of inspected Korean used cars, SUVs, vans and trucks. We buy on your behalf, inspect on site and handle export paperwork and shipping.",
  // 우선순위: 직접 지정한 주소 → Vercel 프로덕션 주소(자동 제공) → 로컬
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000"
  ).replace(/\/$/, ""),
  locale: "en_US",
  contact: {
    email: "sales@example.com",
    phone: "+82-32-000-0000",
    whatsapp: "+82-10-0000-0000",
    address: {
      street: "123 Example-ro, Yeonsu-gu",
      city: "Incheon",
      country: "KR",
    },
  },
  social: [] as string[],
} as const;

export function absoluteUrl(path = "/"): string {
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}
