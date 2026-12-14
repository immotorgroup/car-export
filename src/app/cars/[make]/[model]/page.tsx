import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { MAKES, findMake, findModel } from "@/lib/catalog";
import { searchVehicles } from "@/lib/inventory";
import { nonCanonicalTarget, parseFilters } from "@/lib/search-url";
import { SearchView, searchMetadata } from "@/lib/search-page";

type Props = {
  params: Promise<{ make: string; model: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function generateStaticParams() {
  return MAKES.flatMap((mk) => mk.models.map((md) => ({ make: mk.slug, model: md.slug })));
}

async function resolve({ params, searchParams }: Props) {
  const { make, model } = await params;
  if (!findModel(findMake(make), model)) notFound();
  const raw = { ...(await searchParams) };
  delete raw.make;
  delete raw.model;
  const f = parseFilters(raw, { make, model });
  return { f, raw: await searchParams };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { f } = await resolve(props);
  return searchMetadata(f, searchVehicles(f).total);
}

export default async function ModelPage(props: Props) {
  const { make, model } = await props.params;
  const { f, raw } = await resolve(props);
  const target = nonCanonicalTarget(`/cars/${make}/${model}`, raw, f);
  if (target) permanentRedirect(target);
  return <SearchView f={f} />;
}
