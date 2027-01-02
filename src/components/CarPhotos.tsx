"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";

interface Props {
  photos: string[];
  title: string;
  /** 첫 사진. 페이지를 여는 즉시 보이도록 서버에서 그려 넘긴다 */
  first: ReactNode;
  /** 큰 사진 위의 찜 버튼 */
  save: ReactNode;
  /** 큰 사진과 작은 사진 사이에 놓는 차량 영상 */
  video?: ReactNode;
}

// 작은 사진은 두 줄씩 넘긴다: PC 7칸, 휴대폰 5칸 (globals.css의 .thumbs와 같은 기준)
const PHONE = "(max-width: 640px)";
const watchPhone = (f: () => void) => {
  const m = matchMedia(PHONE);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};

const slide = (t: HTMLElement | null, i: number, smooth = true) =>
  t?.scrollTo({ left: i * t.clientWidth, behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });

const Thumb = ({ src, lazy }: { src: string; lazy?: boolean }) =>
  src.startsWith("/") ? (
    <Image src={src} alt="" width={160} height={120} sizes="120px" loading={lazy ? "lazy" : "eager"} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading={lazy ? "lazy" : "eager"} decoding="async" referrerPolicy="no-referrer" />
  );

/** 차량 상세의 사진: 큰 사진(밀기·화살표) → 영상 → 작은 사진. 작은 사진은 큰 사진을 바꾸고, 큰 사진을 누르면 팝업이 열린다. */
export function CarPhotos({ photos, title, first, save, video }: Props) {
  const [at, setAt] = useState(0);
  /** 손님이 사진을 넘기기 전에는 다음 사진을 미리 받지 않는다 (느린 통신) */
  const [moved, setMoved] = useState(false);
  const [page, setPage] = useState(0);
  const [seen, setSeen] = useState(0);
  const [all, setAll] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const settle = useRef(0);
  const per = useSyncExternalStore(watchPhone, () => matchMedia(PHONE).matches, () => false) ? 10 : 14;

  const many = photos.length > 1;
  const pages = Array.from({ length: Math.ceil(photos.length / per) }, (_, i) => photos.slice(i * per, (i + 1) * per));

  const turn = (p: number) => {
    setSeen((s) => Math.max(s, p));
    slide(thumbs.current, p);
  };

  // 큰 사진이 바뀌면 그 사진이 있는 작은 사진 줄로 넘긴다
  useEffect(() => {
    if (moved && !all) turn(Math.floor(at / per));
  }, [at, per, moved, all]);

  // 화면을 돌리거나 창 크기를 바꿔도 보던 사진에 머문다
  useEffect(() => {
    const keep = () => slide(stage.current, at, false);
    addEventListener("resize", keep);
    return () => removeEventListener("resize", keep);
  }, [at]);

  const go = (to: number) => {
    const next = (to + photos.length) % photos.length;
    setMoved(true);
    setAt(next);
    slide(stage.current, next, Math.abs(next - at) === 1);
  };

  const onStage = () => {
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const t = stage.current;
      if (!t?.clientWidth) return;
      const i = Math.round(t.scrollLeft / t.clientWidth);
      if (i !== at) { setMoved(true); setAt(i); }
    }, 90);
  };

  const pick = (e: MouseEvent, i: number) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(i);
  };

  return (
    <>
      <div className="stage" role="group" aria-label={`Photos of ${title}`}>
        <div ref={stage} className="stage__track" dir="ltr" onScroll={onStage} tabIndex={-1}>
          {photos.map((src, i) => (
            <a key={src} href={src} data-photo={i} className="stage__slide" tabIndex={i === at ? undefined : -1} aria-label={`${title} – photo ${i + 1}`}>
              {i === 0 ? first : Math.abs(i - at) <= 1 && (
                <>
                  <Thumb src={src} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {moved && <img src={src} alt="" decoding="async" draggable={false} referrerPolicy="no-referrer" fetchPriority={i === at ? "high" : "low"} />}
                </>
              )}
            </a>
          ))}
        </div>
        <div className="stage__tools">
          {save}
          <button type="button" className="stage__zoom" data-photo={at} aria-label="Enlarge photo">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5M10.5 7.8v5.4M7.8 10.5h5.4" /></svg>
          </button>
        </div>
        {many && (
          <>
            <button type="button" className="stage__arrow stage__arrow--prev" aria-label="Previous photo" onClick={() => go(at - 1)}>‹</button>
            <button type="button" className="stage__arrow stage__arrow--next" aria-label="Next photo" onClick={() => go(at + 1)}>›</button>
          </>
        )}
        <span className="stage__count notranslate" translate="no">{`${at + 1} / ${photos.length}`}</span>
      </div>

      {video}

      {many && (
        <>
          <div ref={thumbs} className={all ? "thumbs thumbs--all" : "thumbs"} dir="ltr" tabIndex={-1} onScroll={(e) => {
            const t = e.currentTarget;
            const p = Math.round(t.scrollLeft / t.clientWidth);
            if (p !== page) { setPage(p); setSeen((s) => Math.max(s, p)); }
          }}>
            {pages.map((list, p) => (
              <div key={p} className="thumbs__page">
                {list.map((src, k) => {
                  const i = p * per + k;
                  return (
                    <a key={src} href={src} className={i === at ? "is-on" : undefined} aria-current={i === at ? "true" : undefined} aria-label={`${title} – photo ${i + 1}`} tabIndex={all || p === page ? undefined : -1} onClick={(e) => pick(e, i)}>
                      {(all || p <= seen) && <Thumb src={src} lazy />}
                    </a>
                  );
                })}
              </div>
            ))}
          </div>
          {pages.length > 1 && (
            <div className="thumbs__nav">
              {!all && (
                <div className="dots" dir="ltr">
                  {pages.map((_, p) => <button key={p} type="button" className={p === page ? "is-on" : undefined} aria-label={`Photo page ${p + 1}`} aria-current={p === page ? "true" : undefined} onClick={() => turn(p)} />)}
                </div>
              )}
              <button type="button" className="text-link" aria-expanded={all} onClick={() => { setAll(!all); setPage(0); }}>
                <span key={String(all)}>{all ? "Show fewer photos" : `Show all ${photos.length} photos`}</span>
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
