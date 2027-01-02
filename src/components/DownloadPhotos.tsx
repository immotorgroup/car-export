"use client";

import { useState } from "react";
import { zip } from "@/lib/zip";

/** 매물 사진을 모두 받아 한 파일(.zip)로 저장한다. 묶는 일은 손님 브라우저가 한다. */
export function DownloadPhotos({ photos, stockId }: { photos: string[]; stockId: string }) {
  const [done, setDone] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const start = async () => {
    if (done !== null) return;
    setDone(0);
    setFailed(false);
    try {
      const files: { name: string; data: Uint8Array<ArrayBuffer> }[] = [];
      let next = 0;
      const work = async () => {
        while (next < photos.length) {
          const i = next++;
          const res = await fetch(photos[i]!);
          if (!res.ok) throw new Error(String(res.status));
          files[i] = { name: `${stockId}-${String(i + 1).padStart(2, "0")}.jpg`, data: new Uint8Array(await res.arrayBuffer()) };
          setDone((n) => (n ?? 0) + 1);
        }
      };
      await Promise.all([work(), work(), work()]);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(zip(files));
      link.download = `${stockId}-photos.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    } catch {
      setFailed(true);
    }
    setDone(null);
  };

  return (
    <div className="download">
      <button type="button" className="text-link" onClick={start} aria-disabled={done !== null}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 20h16" /></svg>
        <span key={String(done)}>{done === null ? "Download all photos" : `Downloading ${done} / ${photos.length}`}</span>
      </button>
      {failed && <p role="alert">The download did not finish. Please try again.</p>}
    </div>
  );
}
