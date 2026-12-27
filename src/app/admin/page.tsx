import type { Metadata } from "next";
import Link from "next/link";
import { logoutAdmin, toggleDealer } from "@/app/actions/stock";
import { CopyLink, DealerForm, LoginForm, ReviewForm } from "@/components/AdminForms";
import { StockForm } from "@/components/StockForm";
import { usdKrw } from "@/lib/fx";
import { absoluteUrl } from "@/lib/site";
import { MIN_PASSWORD, adminReady, dealerKey, isAdmin } from "@/lib/stock/auth";
import { ACCIDENT_KO, BODY_KO, COLOR_KO, DRIVE_KO, FUEL_KO, OPTION_KO, REGION_KO, STATUS_KO, TRANS_KO, ko, photoUrl } from "@/lib/stock/fields";
import { readDb, type Dealer, type Listing } from "@/lib/stock/listings";
import { storageReady } from "@/lib/stock/store";

export const metadata: Metadata = { title: "매물 관리", description: "관리자 전용", robots: { index: false, follow: false }, alternates: {} };
export const dynamic = "force-dynamic";

const Page = ({ children }: { children: React.ReactNode }) => (
  <div className="container stock-page notranslate" translate="no" lang="ko">{children}</div>
);
const day = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });

export default async function AdminPage() {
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

  const [db, fx] = await Promise.all([readDb(), usdKrw()]);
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
          : "지금은 사이트에 예시 차량이 나옵니다. 1대라도 승인하면 예시는 모두 사라지고 실제 매물만 나옵니다."}
      </p>

      <section className="section" aria-labelledby="a-pending">
        <h2 id="a-pending">승인 대기 ({pending.length})</h2>
        {pending.length ? pending.map(card) : <p className="muted">확인할 매물이 없습니다.</p>}
      </section>

      <section className="section" aria-labelledby="a-live">
        <h2 id="a-live">사이트에 게시 중 ({live.length})</h2>
        {live.length ? live.map(card) : <p className="muted">게시 중인 매물이 없습니다.</p>}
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
            </li>
          ))}
        </ul>
      </details>

      {done.length > 0 && (
        <details className="stock-details">
          <summary>판매 완료·게시 안 함 ({done.length})</summary>
          {done.map(card)}
        </details>
      )}
    </Page>
  );
}

function ListingCard({ l, dealer, rate }: { l: Listing; dealer?: Dealer; rate: number }) {
  const costUsd = Math.round((l.dealerPriceManwon * 10_000) / rate);
  const specs = [
    `${l.mileageKm.toLocaleString("ko-KR")} km`, ko(FUEL_KO, l.fuel), ko(TRANS_KO, l.transmission), ko(BODY_KO, l.body), l.drive && ko(DRIVE_KO, l.drive),
    ko(COLOR_KO, l.color), l.engineCc && `${l.engineCc.toLocaleString("ko-KR")} cc`, l.seats && `${l.seats}인승`, ko(ACCIDENT_KO, l.accident),
    l.inspection && "점검기록부 있음", ko(REGION_KO, l.region),
  ].filter(Boolean);
  return (
    <article className="stock-card">
      <header>
        <strong>{l.year} {l.make} {l.model} {l.trim}</strong>
        <span className={`badge badge--${l.status}`}>{STATUS_KO[l.status]}</span>
        <span className="muted">{l.id} · {day(l.createdAt)} 등록</span>
        {(l.status === "available" || l.status === "reserved") && <Link href={`/vehicle/${l.id.toLowerCase()}`} target="_blank">사이트에서 보기</Link>}
      </header>
      <div className="stock-card__photos">
        {l.photos.map((p) => (
          <a key={p} href={photoUrl(p)} target="_blank" rel="noopener">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p)} alt="" loading="lazy" width={120} height={90} />
          </a>
        ))}
      </div>
      <p>{specs.join(" · ")}</p>
      {l.options.length > 0 && <p className="muted">{l.options.map((o) => ko(OPTION_KO, o)).join(", ")}</p>}
      <dl className="stock-card__private">
        <div><dt>등록</dt><dd>{l.dealerId ? (dealer ? `${dealer.name} ${dealer.phone}` : "알 수 없는 딜러") : "본사 직접 등록"}</dd></div>
        <div><dt>차량번호</dt><dd>{l.plate}</dd></div>
        <div><dt>희망가</dt><dd>{l.dealerPriceManwon.toLocaleString("ko-KR")}만원 (약 ${costUsd.toLocaleString("en-US")}, 환율 {rate.toLocaleString("ko-KR")})</dd></div>
        {l.memo && <div><dt>메모</dt><dd>{l.memo}</dd></div>}
      </dl>
      <ReviewForm id={l.id} status={l.status} make={l.make} model={l.model} trim={l.trim} priceUsd={l.priceUsd} costUsd={costUsd} />
    </article>
  );
}
