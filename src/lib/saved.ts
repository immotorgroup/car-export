"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { MAX_SAVED_IDS } from "./saved-limit";

// 찜한 차와 최근 본 차. 회원가입 없이 손님 브라우저에만 저장한다.
const EVENT = "im-saved-change";
const SAVED_KEY = "im-saved";
const RECENT_KEY = "im-recent";
const MAX_RECENT = 8;

export interface RecentCar {
  id: string;
  slug: string;
  title: string;
  photo?: string;
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "[]";
  } catch {
    return "[]";
  }
};
const parse = <T,>(json: string): T[] => {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
};
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
function useList<T>(key: string): T[] {
  const json = useSyncExternalStore(subscribe, () => read(key), () => "[]");
  return useMemo(() => parse<T>(json), [json]);
}

export function useSaved(): [string[], (id: string) => void] {
  const ids = useList<string>(SAVED_KEY);
  const toggle = useCallback((id: string) => {
    const now = parse<string>(read(SAVED_KEY));
    write(SAVED_KEY, now.includes(id) ? now.filter((x) => x !== id) : [id, ...now].slice(0, MAX_SAVED_IDS));
  }, []);
  return [ids, toggle];
}

/** 목록에서 지워진 차를 찜에서 뺀다 (하트 숫자와 화면의 차 수가 맞도록) */
export function forgetSaved(gone: string[]) {
  const now = parse<string>(read(SAVED_KEY));
  if (now.some((id) => gone.includes(id))) write(SAVED_KEY, now.filter((id) => !gone.includes(id)));
}

export const useRecent = () => useList<RecentCar>(RECENT_KEY);
export function addRecent(car: RecentCar) {
  write(RECENT_KEY, [car, ...parse<RecentCar>(read(RECENT_KEY)).filter((c) => c.id !== car.id)].slice(0, MAX_RECENT));
}
