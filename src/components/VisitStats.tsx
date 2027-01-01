"use client";

import { Analytics } from "@vercel/analytics/next";

/** 방문자 통계(쿠키 없음). 관리자·딜러 링크는 주소가 비밀이라 보내지 않고, 검색어·쿠폰 등이 담긴 ? 뒤쪽도 뺀다. */
export function VisitStats() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        if (/^\/(admin|dealer|stock-photo|api)(\/|$)/.test(url.pathname)) return null;
        return { ...event, url: url.origin + url.pathname };
      }}
    />
  );
}
