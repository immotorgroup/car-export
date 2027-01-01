"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site, whatsappHref } from "@/lib/site";

/**
 * 스크롤 연출 (jumvea 참고)
 * - 스크롤하면 헤더가 떠 있는 둥근 바 형태로 바뀜 (html.is-scrolled)
 * - .reveal 요소가 화면에 들어오면 서서히 나타남 (움직임 줄이기 설정 시 생략)
 * - 맨 위로 버튼
 * - 차량 화면에서 WhatsApp을 누르면 보고 있는 차 이름과 주소를 문장에 넣는다
 */
export function ScrollEffects() {
  const path = usePathname();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      document.documentElement.classList.toggle("is-scrolled", y > 40);
      setShowTop(y > 800);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    document.documentElement.classList.add("js-reveal");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path]);

  useEffect(() => {
    if (!path.startsWith("/vehicle/")) return;
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[data-wa]");
      const car = document.querySelector("h1")?.textContent?.trim();
      if (!link || !car) return;
      const before = (link.dataset.href ??= link.href);
      link.href = whatsappHref(site.contact.whatsapp, `Hello ${site.name}, I'm interested in ${car}. ${location.origin}${location.pathname}`);
      setTimeout(() => { link.href = before; }, 500);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [path]);

  if (!showTop) return null;
  return (
    <button type="button" className="to-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
      ↑
    </button>
  );
}
