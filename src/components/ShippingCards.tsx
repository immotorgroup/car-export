import Image from "next/image";
import { SHIPPING_METHODS } from "@/lib/sales-content";

/** 선적 방법 사진 카드 (회사 소개·구매 방법 페이지 공용) */
export function ShippingCards() {
  return (
    <ul className="ship-cards">
      {SHIPPING_METHODS.map((s) => (
        <li key={s.title}>
          <Image src={s.img} alt={`${s.title} shipping`} width={720} height={480} sizes="(max-width: 640px) 100vw, 50vw" />
          <strong>{s.title}</strong>
          <p>{s.body}</p>
        </li>
      ))}
    </ul>
  );
}
