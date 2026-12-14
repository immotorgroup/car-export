import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { searchVehicles } from "@/lib/inventory";
import { nonCanonicalTarget, parseFilters } from "@/lib/search-url";
import { SearchView, searchMetadata } from "@/lib/search-page";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  return searchMetadata(f, searchVehicles(f).total);
}

export default async function CarsPage({ searchParams }: Props) {
  const raw = await searchParams;
  const f = parseFilters(raw);

  // 빈 값·순서가 다른 URL은 정규화된 URL로 보낸다.
  // 제조사/모델만 있는 검색은 색인용 랜딩 경로가 된다 (/cars?make=kia → /cars/kia)
  const target = nonCanonicalTarget("/cars", raw, f);
  if (target) permanentRedirect(target);

  return <SearchView f={f} />;
}
