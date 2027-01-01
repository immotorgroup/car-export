import { TRUST_POINTS } from "@/lib/sales-content";
import { TrustArt } from "./StepArt";

/** 믿을 수 있는 이유 6가지 (첫 화면·선택하는 이유 페이지 공용) */
export function TrustCards() {
  return (
    <ul className="trust-cards">
      {TRUST_POINTS.map((t) => (
        <li key={t.title}>
          <TrustArt name={t.art} />
          <div><h3>{t.title}</h3><p>{t.body}</p></div>
        </li>
      ))}
    </ul>
  );
}
