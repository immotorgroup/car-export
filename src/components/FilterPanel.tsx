"use client";

import { useEffect, useRef } from "react";

/** 데스크톱에선 항상 펼침, 모바일에선 접힌 상태로 시작하는 필터 패널. 준비되기 전에는 CSS로 숨겨 화면이 튀지 않게 한다 (data-ready). */
export function FilterPanel({ children, activeCount }: { children: React.ReactNode; activeCount: number }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    if (window.matchMedia("(max-width: 860px)").matches) ref.current.open = false;
    ref.current.dataset.ready = "1";
  }, []);
  return (
    <details ref={ref} open className="filter-panel">
      <summary>
        Filters{activeCount > 0 && <span className="filter-panel__count">{activeCount}</span>}
      </summary>
      {children}
    </details>
  );
}
