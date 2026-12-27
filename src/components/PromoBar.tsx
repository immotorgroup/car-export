"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** 상단 이벤트 띠배너 (회원가입 쿠폰). 닫으면 다시 보이지 않는다. 가입한 사람에게도 숨긴다. */
export function PromoBar({ amount }: { amount: number }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("im-promo-closed") || localStorage.getItem("im-member")) setHidden(true);
    } catch {}
  }, []);
  if (hidden) return null;
  return (
    <div className="promo-bar" role="region" aria-label="Special offer">
      <div className="container promo-bar__inner">
        <p className="promo-bar__big">SIGN UP FREE</p>
        <p className="promo-bar__deal">&amp; get <strong>{`US$${amount}`}</strong> off your first car</p>
        <ul className="promo-bar__list">
          <li>Deal alerts</li>
          <li>Hold a car</li>
          <li>Priority quotes</li>
        </ul>
        <Link href="/signup" className="btn btn--promo btn--sm">Sign up now</Link>
        <button
          type="button"
          className="promo-bar__close"
          aria-label="Close offer"
          onClick={() => {
            setHidden(true);
            try { localStorage.setItem("im-promo-closed", "1"); } catch {}
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
}
