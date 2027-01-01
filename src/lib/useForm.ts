"use client";

import { useEffect, useRef, useState } from "react";

const HOUR = 3_600_000;

/**
 * 폼 전송용 토큰. 오래 열어 둔 화면으로 돌아오거나 오류가 나면 새로 받아 두어, 늦게 보내도 막히지 않는다.
 * @param given 서버가 미리 넣어 준 토큰 (없으면 화면이 뜬 뒤 받아온다)
 * @param failed 전송이 실패할 때마다 바뀌는 값
 */
export function useFormToken(given = "", failed?: unknown): string {
  const [token, setToken] = useState(given);
  const at = useRef(0);
  useEffect(() => {
    at.current ||= given ? Date.now() : 0;
    let timer: ReturnType<typeof setTimeout> | undefined, stop = false;
    const load = async (attempt = 0) => {
      if (Date.now() - at.current < HOUR) return;
      try {
        const res = await fetch("/api/form-token", { cache: "no-store" });
        const d = (await res.json()) as { token: string };
        if (stop) return;
        at.current = Date.now();
        setToken(d.token);
      } catch {
        if (!stop && attempt < 6) timer = setTimeout(() => load(attempt + 1), 1000 * 2 ** attempt);
      }
    };
    const back = () => { if (document.visibilityState === "visible") void load(); };
    void load();
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
    };
  }, [given, failed]);
  return token;
}

/** 전송 결과가 화면 밖에 있지 않게 한다: 오류면 첫 번째 잘못된 칸으로, 성공이면 안내 상자로 옮긴다. */
export function useShowResult<T extends HTMLElement>(state: { status: "idle" | "ok" | "error" }) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (state.status === "idle" || !ref.current) return;
    const bad = ref.current.querySelector<HTMLElement>('[aria-invalid="true"]') ?? ref.current.querySelector<HTMLElement>('[role="alert"]');
    const target = state.status === "error" ? bad : ref.current;
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  }, [state]);
  return ref;
}
