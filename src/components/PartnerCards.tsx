import Link from "next/link";
import { PARTNERS } from "@/lib/sales-content";
import { SourceArt } from "./StepArt";

/** 선적 회사·경매장·중고차 사이트를 같은 크기 카드로 보여 준다. 남의 로고는 쓰지 않는다. */
export function PartnerCards() {
  return (
    <ul className="partner-cards">
      {PARTNERS.map((p) => (
        <li key={p.name}>
          <SourceArt name={p.art} />
          <strong className="notranslate" translate="no">{p.name}</strong>
          <p>{p.note}</p>
        </li>
      ))}
      <li className="partner-cards__more"><Link href="/auction">Buy from Korean car auctions</Link></li>
    </ul>
  );
}
