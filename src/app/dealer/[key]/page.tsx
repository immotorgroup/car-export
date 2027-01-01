import type { Metadata } from "next";
import { dealerClose } from "@/app/actions/stock";
import { ConfirmButton } from "@/components/AdminForms";
import { StockForm } from "@/components/StockForm";
import { site } from "@/lib/site";
import { dealerFromKey } from "@/lib/stock/auth";
import { STATUS_KO, photoUrl } from "@/lib/stock/fields";
import { readDb, type Listing } from "@/lib/stock/listings";
import { storageReady } from "@/lib/stock/store";

export const metadata: Metadata = { title: "딜러 매물 등록", description: "딜러 전용 매물 등록 페이지", robots: { index: false, follow: false }, referrer: "same-origin", alternates: {} };
export const dynamic = "force-dynamic";

/** 회사만 아는 내용(수출가·관리 메모·판매 정보)은 딜러 화면으로 보내지 않는다 */
const forDealer = (l: Listing): Listing => ({
  ...l, priceUsd: null, wasPriceUsd: undefined, adminMemo: undefined, soldCountry: undefined, soldAt: undefined, dealerId: null,
  note: undefined, promo: undefined, video: undefined, docs: undefined, log: undefined, inquiries: undefined,
});

/** 딜러 전용 링크. 관리자가 만들어 준 키가 있어야 열린다. */
export default async function DealerPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ edit?: string }> }) {
  const [{ key }, { edit }] = await Promise.all([params, searchParams]);
  const dealer = storageReady() ? await dealerFromKey(key) : null;
  if (!dealer) {
    return (
      <div className="container stock-page stock-page--dealer notranslate" translate="no" lang="ko">
        <h1>링크를 확인해 주세요</h1>
        <p>사용할 수 없는 링크입니다. {site.localName}에 새 링크를 요청해 주세요.</p>
      </div>
    );
  }
  const mine = (await readDb()).listings.filter((l) => l.dealerId === dealer.id);

  const editing = edit && mine.find((l) => l.id === edit && l.status === "pending");
  if (editing) {
    return (
      <div className="container stock-page stock-page--dealer notranslate" translate="no" lang="ko">
        <h1>매물 수정</h1>
        <p><a href={`/dealer/${key}`}>← 목록으로</a> · {editing.id}</p>
        <StockForm dealerKey={key} initial={forDealer(editing)} backTo={`/dealer/${key}`} />
      </div>
    );
  }

  return (
    <div className="container stock-page stock-page--dealer notranslate" translate="no" lang="ko">
      <h1>매물 등록</h1>
      <p className="muted">{dealer.name}님 전용 페이지입니다. 이 주소를 다른 사람에게 보내지 마세요.</p>

      <StockForm dealerKey={key} />

      <section className="section" aria-labelledby="mine">
        <h2 id="mine">내가 올린 차 ({mine.length})</h2>
        {mine.length === 0 && <p className="muted">아직 올린 차가 없습니다.</p>}
        <ul className="stock-list">
          {mine.map((l) => (
            <li key={l.id} className="stock-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(l.photos[0])} alt="" loading="lazy" width={96} height={72} />
              <div>
                <strong>{l.year} {l.make} {l.model} {l.trim}</strong>
                <span className="muted">{l.id} · {l.vin || l.plate} · {l.dealerPriceManwon.toLocaleString("ko-KR")}만원</span>
                <span className={`badge badge--${l.status}`}>{STATUS_KO[l.status]}</span>
              </div>
              {l.status === "pending" && <a className="btn btn--ghost btn--sm" href={`/dealer/${key}?edit=${l.id}`}>수정</a>}
              {(l.status === "pending" || l.status === "available" || l.status === "reserved") && (
                <form action={dealerClose}>
                  <input type="hidden" name="dealerKey" value={key} />
                  <input type="hidden" name="id" value={l.id} />
                  <ConfirmButton ask={l.status === "pending" ? "이 차의 등록을 취소할까요?" : "이 차를 사이트에서 판매 완료로 바꿀까요? 되돌리려면 회사에 말씀해 주셔야 합니다."}>{l.status === "pending" ? "등록 취소" : "팔렸어요"}</ConfirmButton>
                </form>
              )}
            </li>
          ))}
        </ul>
        <p className="muted">차가 다른 곳에서 팔리면 바로 &quot;팔렸어요&quot;를 눌러 주세요. 해외 손님이 없는 차를 주문하는 일을 막을 수 있습니다.</p>
      </section>

      <p className="muted">
        이름, 전화번호, 차량번호, 희망가는 매물 확인과 거래 연락에만 쓰고 사이트에 공개하지 않습니다. 차대번호는 손님이 차를 확인할 수 있게 사이트에 공개합니다. 삭제를 원하면 {site.contact.email}로 알려 주세요.
      </p>
    </div>
  );
}
