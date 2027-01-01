"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEST_STORAGE_KEY, DESTINATIONS } from "./shipping";

// 방문자가 고른 목적지를 모든 카드·계산기가 함께 쓰도록 localStorage + 이벤트로 공유한다.
const EVENT = "im-dest-change";
/** 저장이 막힌 브라우저(비공개 창 등)에서도 이 화면 안에서는 고른 항구를 기억한다 */
let memory: string | null = null;

function read(): string {
  let v: string | null = null;
  try { v = localStorage.getItem(DEST_STORAGE_KEY); } catch {}
  v ??= memory;
  return DESTINATIONS.some((d) => d.id === v) ? v! : "";
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useDestination(): [string, (id: string) => void] {
  const dest = useSyncExternalStore(subscribe, read, () => "");
  const set = useCallback((id: string) => {
    memory = id;
    try {
      if (id) localStorage.setItem(DEST_STORAGE_KEY, id);
      else localStorage.removeItem(DEST_STORAGE_KEY);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [dest, set];
}
