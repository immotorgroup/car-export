import type { Metadata } from "next";
import { SearchView, redirectIfNonCanonical, resolveSearch, searchMetadata } from "@/lib/search-page";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return searchMetadata(await resolveSearch(await searchParams));
}

export default async function CarsPage({ searchParams }: Props) {
  const ctx = await resolveSearch(await searchParams);
  // 빈 값·순서가 다른 URL은 정규화. 제조사/모델만 있으면 랜딩 경로로 (/cars?make=kia → /cars/kia)
  redirectIfNonCanonical(ctx);
  return <SearchView ctx={ctx} />;
}
