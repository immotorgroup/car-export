"use client";

import { useEffect, useRef, useState } from "react";
import type { PlateBox } from "@/lib/plates";

interface Props {
  /** 가리기 전 사진 */
  src: string;
  plates: PlateBox[];
  onSave: (plates: PlateBox[]) => void;
  onClose: () => void;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 자동으로 놓친 번호판을 손으로 가리거나, 잘못 가린 곳을 지운다 */
export function PlateEditor({ src, plates, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState(plates);
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<PlateBox | null>(null);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  const at = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };
  const place = (b: PlateBox) => ({ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` });

  return (
    <dialog ref={dialog} className="plate-editor" aria-labelledby="plate-title" onClose={onClose}>
      <h3 id="plate-title">번호판 가리기</h3>
      <p>가릴 곳을 손가락이나 마우스로 끌어 네모로 덮어 주세요. 잘못 가린 곳은 ×를 누르면 지워집니다.</p>
      <div
        ref={stage}
        className="plate-editor__stage"
        onPointerDown={(e) => {
          if ((e.target as Element).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFrom(at(e));
        }}
        onPointerMove={(e) => {
          if (!from) return;
          const to = at(e);
          setDraft({ x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), w: Math.abs(to.x - from.x), h: Math.abs(to.y - from.y) });
        }}
        onPointerUp={() => {
          if (draft && draft.w > 0.01 && draft.h > 0.008) setBoxes((all) => [...all, draft]);
          setFrom(null);
          setDraft(null);
        }}
        onPointerCancel={() => {
          setFrom(null);
          setDraft(null);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="가릴 사진" draggable={false} />
        {boxes.map((b, i) => (
          <span key={i} className="plate-editor__box" style={place(b)}>
            <button type="button" aria-label="이 가림 지우기" onClick={() => setBoxes((all) => all.filter((_, n) => n !== i))}>×</button>
          </span>
        ))}
        {draft && <span className="plate-editor__box" style={place(draft)} />}
      </div>
      <div className="plate-editor__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>취소</button>
        <button type="button" className="btn btn--primary" onClick={() => onSave(boxes)}>이대로 가리기</button>
      </div>
    </dialog>
  );
}
