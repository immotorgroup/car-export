import type { Metadata } from "next";
import Link from "next/link";
import { dropInquiry, logoutAdmin, renewDealer, toggleDealer } from "@/app/actions/stock";
import { ConfirmButton, CopyLink, DealerForm, LoginForm, MemoForm, ReviewForm, SortSelect } from "@/components/AdminForms";
import { PhotoViewer } from "@/components/PhotoViewer";
import { StockForm } from "@/components/StockForm";
import { usdKrw } from "@/lib/fx";
import { EXPORT_ADD_USD } from "@/lib/pricing";
import { readLost } from "@/lib/lost-inquiries";
import { INTENT } from "@/lib/notify/email";
import { absoluteUrl } from "@/lib/site";
import { MIN_PASSWORD, adminReady, dealerKey, isAdmin } from "@/lib/stock/auth";
import { ACCIDENT_KO, BODY_KO, COLOR_KO, DEFECT_KO, DRIVE_KO, FUEL_KO, HISTORY_KO, OPTION_KO, REGION_KO, SALE_KO, STATUS_KO, TRANS_KO, ko, photoUrl } from "@/lib/stock/fields";
import { readDb, type Dealer, type Listing } from "@/lib/stock/listings";
import { storageReady } from "@/lib/stock/store";

export const metadata: Metadata = { title: "매물 관리", description: "관리자 전용", robots: { index: false, follow: false }, alternates: {} };
export const dynamic = "force-dynamic";

const Page = ({ children }: { children: React.ReactNode }) => (
  <div className="container stock-page stock-page--wide notranslate" translate="no" lang="ko">{children}</div>
);
const day = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "2-digit", month: "2-digit", day: "2-digit" }).replace(/\s/g, "").replace(/\.$/, "");

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ sort?: string; edit?: string; plates?: string }> }) {
  const { sort = "new", edit, plates } = await searchParams;
  if (!adminReady() || !storageReady()) {
    return (
      <Page>
        <h1>매물 관리 준비</h1>
        <p>Vercel에서 아래 두 가지를 마치고 다시 배포하면 이 페이지를 쓸 수 있습니다.</p>
        <ul className="stock-setup">
          <li>{storageReady() ? "✅" : "⬜"} 사진·매물 저장소 연결 (Storage → Blob, Private)</li>
          <li>{adminReady() ? "✅" : "⬜"} 환경변수 <code>ADMIN_PASSWORD</code> ({MIN_PASSWORD}자 이상)</li>
        </ul>
      </Page>
    );
  }
  if (!(await isAdmin())) {
    return <Page><h1>매물 관리</h1><LoginForm /></Page>;
  }

  const [db, fx, lost] = await Promise.all([readDb(), usdKrw(), readLost().catch(() => [])]);
  const editing = edit && db.listings.find((l) => l.id === edit);
  if (editing) {
    return (
      <Page>
        <h1>매물 수정</h1>
        <p>{/* 저장 전에 나가면 물어보도록 일반 링크를 쓴다 */}<a href="/admin">← 목록으로</a> · {editing.id} · {STATUS_KO[editing.status]}</p>
        <StockForm initial={editing} backTo="/admin" coverPlates={plates === "1"} />
      </Page>
    );
  }

  const price = (l: Listing) => l.priceUsd ?? Math.round((l.dealerPriceManwon * 10_000) / fx.rate);
  const order: Record<string, (a: Listing, b: Listing) => number> = {
    old: (a, b) => a.createdAt.localeCompare(b.createdAt),
    high: (a, b) => price(b) - price(a),
    low: (a, b) => price(a) - price(b),
  };
  db.listings.sort(order[sort] ?? ((a, b) => b.createdAt.localeCompare(a.createdAt)));
  const dealers = new Map(db.dealers.map((d) => [d.id, d]));
  const group = (...s: Listing["status"][]) => db.listings.filter((l) => s.includes(l.status));
  const pending = group("pending");
  const live = group("available", "reserved");
  const done = group("sold", "rejected");
  const card = (l: Listing) => <ListingCard key={`${l.id}-${l.updatedAt}`} l={l} dealer={l.dealerId ? dealers.get(l.dealerId) : undefined} rate={fx.rate} />;

  return (
    <Page>
      <div className="stock-page__head">
        <h1>매물 관리</h1>
        <form action={logoutAdmin}><button className="btn btn--ghost btn--sm">로그아웃</button></form>
      </div>
      <p className="notice notice--info">
        {live.length
          ? `사이트에 실제 매물 ${live.length}대가 나오고 있습니다. 예시 차량은 숨겨졌습니다.`
          : done.some((l) => l.status === "sold")
            ? "지금 파는 차가 없습니다. 손님에게는 판매 완료 차와 \"원하는 차를 찾아 드립니다\" 안내가 나옵니다."
            : "지금은 사이트에 예시 차량이 나옵니다. 1대라도 승인하면 예시는 모두 사라지고 실제 매물만 나옵니다."}
      </p>

      <p className={fx.live ? "muted" : "notice notice--error"}>
        {`${fx.live ? "" : "⚠ 오늘 환율을 받지 못했습니다. 자동 가격을 확인하고 쓰세요. "}자동 가격에 쓰는 환율: 1달러 = ${fx.rate.toLocaleString("ko-KR")}원`}
      </p>

      {lost.length > 0 && (
        <section className="section" aria-labelledby="a-lost">
          <h2 id="a-lost">⚠ 메일로 못 보낸 문의 ({lost.length})</h2>
          <p className="muted">메일 발송이 막혀 여기에 남겨 둔 문의입니다. 손님에게 직접 답장한 뒤 지워 주세요.</p>
          <ul className="stock-list">
            {lost.map((r) => (
              <li key={r.receivedAt} className="stock-row">
                <div>
                  {INTENT[r.intent ?? ""] && <span className="badge">{INTENT[r.intent ?? ""]}</span>}
                  <strong>{[r.name, r.country, r.port].filter(Boolean).join(" · ") || r.email}</strong>
                  <span className="muted">{new Date(r.receivedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</span>
                  <span>{[r.email, r.phone].filter(Boolean).join(" · ")}</span>
                  {r.subject && <span>{r.subject}</span>}
                  {r.vehicleId && <a href={`/vehicle/${r.vehicleId.toLowerCase()}`} target="_blank">차량 {r.vehicleId}</a>}
                  {(r.consignee || r.address) && <span>인보이스 받을 사람: {[r.consignee, r.address].filter(Boolean).join(" · ")}</span>}
                  {r.coupon && <span>쿠폰: {r.coupon}</span>}
                  {r.quote && <span>{r.quote}</span>}
                  {r.message && <span style={{ whiteSpace: "pre-wrap" }}>{r.message}</span>}
                </div>
                <form action={dropInquiry}><input type="hidden" name="receivedAt" value={r.receivedAt} /><ConfirmButton ask="이 문의를 지울까요?">답장했어요 (지우기)</ConfirmButton></form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {db.listings.length > 1 && <SortSelect value={sort in order ? sort : "new"} />}
      <section className="section" aria-labelledby="a-pending">
        <h2 id="a-pending">승인 대기 ({pending.length})</h2>
        {pending.length ? <List>{pending.map(card)}</List> : <p className="muted">확인할 매물이 없습니다.</p>}
      </section>

      <section className="section" aria-labelledby="a-live">
        <h2 id="a-live">사이트에 게시 중 ({live.length})</h2>
        {live.length ? <List>{live.map(card)}</List> : <p className="muted">게시 중인 매물이 없습니다.</p>}
      </section>

      <details className="stock-details">
        <summary>직접 매물 등록하기</summary>
        <StockForm />
      </details>

      <details className="stock-details" open>
        <summary>딜러 링크 ({db.dealers.filter((d) => d.active).length})</summary>
        <p className="muted">딜러마다 링크를 만들어 카카오톡이나 문자로 보내세요. 딜러는 로그인 없이 그 링크에서 차를 올립니다.</p>
        <DealerForm />
        <ul className="stock-list">
          {db.dealers.map((d) => (
            <li key={d.id} className="stock-row">
              <div>
                <strong>{d.name}</strong>
                <span className="muted">{d.phone} · 등록 {db.listings.filter((l) => l.dealerId === d.id).length}대{d.active ? "" : " · 사용 중지"}</span>
              </div>
              {d.active && <CopyLink url={absoluteUrl(`/dealer/${dealerKey(d)}`)} />}
              <form action={toggleDealer}>
                <input type="hidden" name="id" value={d.id} />
                <button className="btn btn--ghost btn--sm">{d.active ? "사용 중지" : "다시 사용"}</button>
              </form>
              <form action={renewDealer}>
                <input type="hidden" name="id" value={d.id} />
                <ConfirmButton ask={`${d.name}님의 지금 링크는 바로 못 쓰게 됩니다. 새 링크를 만들까요?`}>새 링크로 바꾸기</ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </details>

      {done.length > 0 && (
        <details className="stock-details">
          <summary>판매 완료·게시 안 함 ({done.length})</summary>
          <List>{done.map(card)}</List>
        </details>
      )}
    </Page>
  );
}

function List({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="mg-head" aria-hidden="true"><span>차량정보</span><span>등록정보</span><span>관리</span></div>
      {children}
    </>
  );
}

function ListingCard({ l, dealer, rate }: { l: Listing; dealer?: Dealer; rate: number }) {
  const costUsd = Math.round((l.dealerPriceManwon * 10_000) / rate);
  const onSite = l.status === "available" || l.status === "reserved";
  const specs = [
    `${l.mileageKm.toLocaleString("ko-KR")}km`, ko(FUEL_KO, l.fuel), l.engineCc && `${l.engineCc.toLocaleString("ko-KR")}cc`, ko(TRANS_KO, l.transmission),
    l.drive && ko(DRIVE_KO, l.drive), ko(BODY_KO, l.body), ko(COLOR_KO, l.color), l.seats && `${l.seats}인승`, ko(ACCIDENT_KO, l.accident),
    l.inspection && "점검기록부 있음", ko(REGION_KO, l.region),
  ].filter(Boolean);
  const dates: [string, string | undefined][] = [
    ["등록일", day(l.createdAt)],
    ["게시 시작일", l.approvedAt && day(l.approvedAt)],
    ["판매 완료일", l.soldAt && day(l.soldAt)],
    ["판매 국가", l.soldCountry],
    ["최초 등록일", l.firstRegistered],
    ["매매유형", l.saleType && ko(SALE_KO, l.saleType)],
    ["올린 사람", l.dealerId ? (dealer ? `${dealer.name} ${dealer.phone}` : "알 수 없는 딜러") : "본사"],
  ];
  const info = (
    <PhotoViewer photos={l.photos.map(photoUrl)} title={`${l.year} ${l.make} ${l.model}`} labels={{ close: "사진 닫기", prev: "이전 사진", next: "다음 사진" }}>
      <div className="mg__top">
        <div className="mg__photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <a href={photoUrl(l.photos[0])} data-photo={0}><img src={photoUrl(l.photos[0])} alt="" loading="lazy" width={180} height={135} /></a>
          <span className={`badge badge--${l.status}`}>{STATUS_KO[l.status]}</span>
        </div>
        <div>
          <strong className="mg__title">{l.year} {l.make} {l.model} {l.trim}</strong>
          <p>{specs.join(" | ")}</p>
          <p>{[l.vin, l.plate, l.id].filter(Boolean).join(" | ")}</p>
          {l.history?.length ? <p className="mg__warn">⚠ {l.history.map((h) => ko(HISTORY_KO, h)).join(", ")}</p> : null}
          {l.defects && <p className={l.defects.length ? "mg__warn" : undefined}>하자: {l.defects.length ? l.defects.map((d) => ko(DEFECT_KO, d)).join(", ") : "없음"}</p>}
          {onSite && <p><Link href={`/vehicle/${l.id.toLowerCase()}`} target="_blank">사이트에서 보기</Link></p>}
          <dl className="mg__prices">
            <div><dt>희망가</dt><dd>{l.dealerPriceManwon.toLocaleString("ko-KR")}만원 <small>약 ${costUsd.toLocaleString("en-US")}</small></dd></div>
            {l.wasPriceUsd ? <div><dt>할인 표시 중</dt><dd>${l.wasPriceUsd.toLocaleString("en-US")} → ${l.priceUsd?.toLocaleString("en-US")}</dd></div> : null}
            {l.discountManwon ? <div><dt>최대 할인 가능액</dt><dd>{l.discountManwon.toLocaleString("ko-KR")}만원</dd></div> : null}
          </dl>
        </div>
      </div>
      <details className="mg__more">
        <summary>사진 {l.photos.length}장{l.options.length ? ` · 옵션 ${l.options.length}개` : ""}{l.memo ? " · 메모" : ""}</summary>
        {l.memo && <p>메모: {l.memo}</p>}
        {l.options.length > 0 && <p>{l.options.map((o) => ko(OPTION_KO, o)).join(", ")}</p>}
        <div className="stock-card__photos">
          {l.photos.map((p, i) => (
            <a key={p} href={photoUrl(p)} data-photo={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(p)} alt="" loading="lazy" width={120} height={90} />
            </a>
          ))}
        </div>
      </details>
    </PhotoViewer>
  );
  return (
    <article className="stock-card">
      <ReviewForm
        id={l.id} seen={l.updatedAt} status={l.status} make={l.make} model={l.model} trim={l.trim} priceUsd={l.priceUsd} costUsd={costUsd} addUsd={EXPORT_ADD_USD} info={info}
        dates={<dl>{dates.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      />
      <MemoForm id={l.id} memo={l.adminMemo} />
    </article>
  );
}
