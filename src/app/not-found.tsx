import Link from "next/link";
import { getCatalog } from "@/lib/inventory";
import { SearchForm } from "@/components/SearchForm";

export default async function NotFound() {
  const catalog = await getCatalog().catch(() => null);
  return (
    <div className="container prose">
      <h1>Page not found</h1>
      <p>This car may have been sold, or the link is wrong. Try a new search:</p>
      {catalog && <SearchForm compact catalog={catalog} />}
      <p><Link href="/">Back to home</Link></p>
    </div>
  );
}
