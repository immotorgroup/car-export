"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEST_STORAGE_KEY, DESTINATIONS } from "./shipping";

// 방문자가 고른 목적지를 모든 카드·계산기가 함께 쓰도록 localStorage + 이벤트로 공유한다.
const EVENT = "im-dest-change";

function read(): string {
  try {
    const v = localStorage.getItem(DEST_STORAGE_KEY) ?? "";
    return DESTINATIONS.some((d) => d.id === v) ? v : "";
  } catch {
    return "";
  }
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
    try {
      if (id) localStorage.setItem(DEST_STORAGE_KEY, id);
      else localStorage.removeItem(DEST_STORAGE_KEY);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [dest, set];
}
