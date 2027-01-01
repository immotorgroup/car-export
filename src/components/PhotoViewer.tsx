"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";

const LABELS = { close: "Close photos", prev: "Previous photo", next: "Next photo" };

interface Props {
  photos: string[];
  title: string;
  /** `data-photo="순서"`가 붙은 링크를 누르면 그 사진부터 열린다. JS가 없으면 링크가 사진 파일을 연다. */
  children: ReactNode;
  className?: string;
  labels?: typeof LABELS;
  /** 작은 사진을 next/image로 받는다 (손님 페이지). 목록에서 이미 받은 크기라 새로 내려받지 않는다. */
  small?: boolean;
}

/** 같은 화면에 뜨는 사진 보기: 옆으로 밀기, 화살표, 작은 사진, 키보드로 이어서 본다. */
export function PhotoViewer({ photos, title, children, className, labels = LABELS, small }: Props) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const settle = useRef(0);
  /** 휴대폰의 뒤로 가기가 페이지를 떠나지 않고 사진만 닫도록 방문 기록을 하나 넣어 두었는지 */
  const pushed = useRef(false);

  const slideTo = (i: number, smooth = false) => {
    const t = track.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    t?.scrollTo({ left: i * t.clientWidth, behavior: smooth && !still ? "smooth" : "instant" });
  };
  const close = () => dialog.current?.close();

  const open = (e: MouseEvent) => {
    const link = (e.target as Element).closest<HTMLElement>("[data-photo]");
    if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const i = Number(link.dataset.photo);
    flushSync(() => setIndex(i));
    dialog.current?.showModal();
    slideTo(i);
    history.pushState(null, "");
    pushed.current = true;
  };

  const closed = () => {
    setIndex(null);
    if (!pushed.current) return;
    pushed.current = false;
    history.back();
  };

  useEffect(() => {
    const back = () => {
      if (!pushed.current) return;
      pushed.current = false;
      dialog.current?.close();
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);

  useEffect(() => {
    if (index === null) return;
    const s = strip.current;
    const thumb = s?.children[index] as HTMLElement | undefined;
    if (s && thumb) s.scrollTo({ left: thumb.offsetLeft - (s.clientWidth - thumb.offsetWidth) / 2, behavior: "instant" });
    // 화면을 돌리거나 창 크기를 바꿔도 보던 사진에 머문다
    const keep = () => slideTo(index);
    addEventListener("resize", keep);
    return () => removeEventListener("resize", keep);
  }, [index]);

  const go = (to: number) => {
    const next = (to + photos.length) % photos.length;
    slideTo(next, Math.abs(next - (index ?? 0)) === 1);
    setIndex(next);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (index === null) return;
    const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: photos.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };

  /** 손으로 민 뒤 멈춘 자리의 사진을 현재 사진으로 삼는다 */
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const t = track.current;
      if (t?.clientWidth) setIndex((i) => (i === null ? i : Math.round(t.scrollLeft / t.clientWidth)));
    }, 90);
  };

  /** PC에서 사진 바깥의 어두운 곳을 누르면 닫는다 */
  const onSlideClick = (e: MouseEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.naturalWidth || !matchMedia("(hover: hover)").matches) return;
    const box = img.getBoundingClientRect();
    const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
    const outside = (at: number, start: number, size: number, shown: number) => Math.abs(at - start - size / 2) > shown / 2;
    if (outside(e.clientX, box.left, box.width, img.naturalWidth * scale) || outside(e.clientY, box.top, box.height, img.naturalHeight * scale)) close();
  };

  const thumb = (src: string) =>
    small && src.startsWith("/") ? (
      <Image src={src} alt="" width={160} height={120} sizes="85px" />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
    );

  const many = photos.length > 1;
  return (
    <div className={className} onClick={open}>
      {children}
      <dialog ref={dialog} className="viewer" dir="ltr" aria-label={title} onClose={closed} onKeyDown={onKeyDown}>
        {index !== null && (
          <>
            <div className="viewer__bar">
              <button type="button" className="viewer__btn" aria-label={labels.close} onClick={close}>✕</button>
              <span className="notranslate" translate="no" aria-live="polite">{`${index + 1} / ${photos.length}`}</span>
            </div>
            <div className="viewer__stage">
              <div ref={track} className="viewer__track" tabIndex={-1} onScroll={onScroll}>
                {photos.map((src, i) => (
                  <div key={src} className="viewer__slide">
                    {Math.abs(i - index) <= 1 && (
                      <>
                        {small && thumb(src)}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={`${title} – photo ${i + 1}`} decoding="async" draggable={false} referrerPolicy="no-referrer" fetchPriority={i === index ? "high" : "low"} onClick={onSlideClick} />
                      </>
                    )}
                  </div>
                ))}
              </div>
              {many && (
                <>
                  <button type="button" className="viewer__btn viewer__btn--prev" aria-label={labels.prev} onClick={() => go(index - 1)}>‹</button>
                  <button type="button" className="viewer__btn viewer__btn--next" aria-label={labels.next} onClick={() => go(index + 1)}>›</button>
                </>
              )}
            </div>
            {many && (
              <div ref={strip} className="viewer__strip" aria-hidden="true" tabIndex={-1}>
                {photos.map((src, i) => (
                  <button key={src} type="button" tabIndex={-1} className={i === index ? "is-on" : undefined} onClick={() => go(i)}>{thumb(src)}</button>
                ))}
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
