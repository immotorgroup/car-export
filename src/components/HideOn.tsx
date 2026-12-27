"use client";

import { usePathname } from "next/navigation";

/** 지정한 경로(접두어)에서는 자식을 숨긴다. 예: 검색 페이지엔 상단 빠른검색 불필요 */
export function HideOn({ prefixes, children }: { prefixes: string[]; children: React.ReactNode }) {
  const path = usePathname() ?? "/";
  if (prefixes.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(p + "/")))) return null;
  return <>{children}</>;
}
