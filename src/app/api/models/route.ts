import { getCatalog, getModels } from "@/lib/inventory";

// 검색 폼에서 제조사를 바꿀 때 모델 목록을 불러오는 엔드포인트
export async function GET(req: Request) {
  const make = new URL(req.url).searchParams.get("make")?.toLowerCase() ?? "";
  const catalog = await getCatalog().catch(() => null);
  if (!catalog?.makes.some((m) => m.slug === make)) return Response.json([], { status: 404 });
  const models = await getModels(make).catch(() => []);
  return Response.json(models, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
