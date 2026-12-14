import Link from "next/link";
import type { SearchFilters } from "@/lib/inventory/types";
import { buildSearchUrl } from "@/lib/search-url";

export function Pagination({ f, page, pageCount }: { f: SearchFilters; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const pages = new Set([1, pageCount, page - 2, page - 1, page, page + 1, page + 2]);
  const list = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);

  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 && <Link href={buildSearchUrl(f, { page: page - 1 })} rel="prev">← Prev</Link>}
      {list.map((p, i) => (
        <span key={p} className="pagination__item">
          {i > 0 && list[i - 1] !== p - 1 && <span aria-hidden="true">…</span>}
          {p === page ? (
            <span aria-current="page" className="pagination__current">{p}</span>
          ) : (
            <Link href={buildSearchUrl(f, { page: p })}>{p}</Link>
          )}
        </span>
      ))}
      {page < pageCount && <Link href={buildSearchUrl(f, { page: page + 1 })} rel="next">Next →</Link>}
    </nav>
  );
}
