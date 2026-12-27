import type { MetadataRoute } from "next";
import { getCatalog, getModels, inventory, isSampleInventory } from "@/lib/inventory";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 86_400;

// 색인 대상만 넣는다: 고정 페이지, 제조사/모델 랜딩, 차량 상세(최신 일부).
// 필터 조합 URL은 넣지 않는다. 예시 재고일 때는 차량 관련 페이지를 모두 뺀다.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sample = isSampleInventory();
  const fixed = ["/", ...(sample ? [] : ["/cars", "/hot-deals"]), "/auction", "/signup", "/why-im", "/how-it-works", "/about", "/contact", "/privacy"].map((p) => ({ url: absoluteUrl(p) }));
  if (sample) return fixed;
  try {
    const catalog = await getCatalog();
    const modelPages = (
      await Promise.all(
        catalog.makes.map(async (m) => (await getModels(m.slug).catch(() => [])).map((md) => ({ url: absoluteUrl(`/cars/${m.slug}/${md.slug}`) }))),
      )
    ).flat();
    const vehicles = await inventory().sitemapVehicles(Number(process.env.SITEMAP_VEHICLE_LIMIT ?? 500)).catch(() => []);
    return [
      ...fixed,
      ...catalog.makes.map((m) => ({ url: absoluteUrl(`/cars/${m.slug}`) })),
      ...modelPages,
      ...vehicles.map((v) => ({ url: absoluteUrl(`/vehicle/${v.slug}`), ...(v.listedAt && { lastModified: v.listedAt }) })),
    ];
  } catch {
    return fixed;
  }
}
