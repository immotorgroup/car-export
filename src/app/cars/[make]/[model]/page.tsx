import type { Metadata } from "next";
import { SearchView, redirectIfNonCanonical, resolveSearch, searchMetadata } from "@/lib/search-page";

type Props = {
  params: Promise<{ make: string; model: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const ctxOf = async ({ params, searchParams }: Props) => resolveSearch(await searchParams, await params);

export async function generateMetadata(props: Props): Promise<Metadata> {
  return searchMetadata(await ctxOf(props));
}

export default async function ModelPage(props: Props) {
  const ctx = await ctxOf(props);
  redirectIfNonCanonical(ctx);
  return <SearchView ctx={ctx} />;
}
