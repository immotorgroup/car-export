"use client";

import { getImageProps } from "next/image";
import { useState } from "react";

/** 차량 영상. 누르기 전에는 유튜브에 연결하지 않는다 (느린 통신·개인정보). */
export function VideoBox({ id, poster, title }: { id: string; poster?: string; title: string }) {
  const [on, setOn] = useState(false);
  const cover = poster?.startsWith("/") ? getImageProps({ src: poster, alt: "", width: 320, height: 240 }).props.src : poster;
  if (on) {
    return <iframe className="video-box" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />;
  }
  return (
    <button type="button" className="video-box video-box--off" onClick={() => setOn(true)} style={cover ? { backgroundImage: `linear-gradient(rgb(10 20 64 / .45), rgb(10 20 64 / .45)), url("${cover}")` } : undefined}>
      <svg viewBox="0 0 24 24" width="54" height="54" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#d42436" /><path d="M9.5 7.5v9l7.5-4.5z" fill="#fff" /></svg>
      <span>Watch the video</span>
    </button>
  );
}
