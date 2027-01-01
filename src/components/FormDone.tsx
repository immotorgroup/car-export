import Link from "next/link";
import type { RefObject } from "react";
import { WhatsAppButton } from "./WhatsAppButton";

/** 폼을 보낸 뒤 나오는 큰 안내. 긴 폼이 사라져도 손님이 바로 보게 가운데로 옮긴다 (useShowResult). */
export function FormDone({ ref, message }: { ref: RefObject<HTMLDivElement | null>; message?: string }) {
  return (
    <div className="form-done" role="status" tabIndex={-1} ref={ref}>
      <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#16803c" /><path d="m14 25 7 7 14-15" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <p>{message}</p>
      <div className="hero__actions"><Link href="/cars" className="btn btn--accent">Search cars</Link><WhatsAppButton /></div>
    </div>
  );
}
