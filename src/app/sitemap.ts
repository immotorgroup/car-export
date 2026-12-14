import type { MetadataRoute } from "next";
import { MAKES } from "@/lib/catalog";
import { loadInventory } from "@/lib/inventory";
import { absoluteUrl } from "@/lib/site";

// 색인 대상만 넣는다: 고정 페이지, 제조사/모델 랜딩, 차량 상세.
// 필터 조합 URL은 넣지 않는다. 재고가 5만 대를 넘으면 generateSitemaps로 분할한다.
export default function sitemap(): MetadataRoute.Sitemap {
  const inventory = loadInventory();
  const withStock = new Set(inventory.map((v) => `${v.makeSlug}/${v.modelSlug}`));
  const fixed = ["/", "/cars", "/how-it-works", "/about", "/contact"];

  return [
    ...fixed.map((p) => ({ url: absoluteUrl(p) })),
    ...MAKES.map((m) => ({ url: absoluteUrl(`/cars/${m.slug}`) })),
    ...MAKES.flatMap((m) =>
      m.models
        .filter((md) => withStock.has(`${m.slug}/${md.slug}`))
        .map((md) => ({ url: absoluteUrl(`/cars/${m.slug}/${md.slug}`) })),
    ),
    ...inventory.map((v) => ({ url: absoluteUrl(`/vehicle/${v.slug}`), lastModified: v.listedAt })),
  ];
}
