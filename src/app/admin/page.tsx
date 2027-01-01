import type { Metadata } from "next";
import { dropInquiry, logoutAdmin, renewDealer, toggleDealer } from "@/app/actions/stock";
import { daysSince, shortDay } from "@/lib/stock/dates";
import { BulkBar, ConfirmButton, CopyLink, DealerForm, LoginForm, PickAll, PickBox, RowActions } from "@/components/AdminForms";
import { PhotoViewer } from "@/components/PhotoViewer";
import { StockForm } from "@/components/StockForm";
import { MAKES, baseName } from "@/lib/catalog";
import { usdKrw } from "@/lib/fx";
import { EXPORT_ADD_USD } from "@/lib/pricing";
import { readLost } from "@/lib/lost-inquiries";
import { INTENT } from "@/lib/notify/email";
import { absoluteUrl } from "@/lib/site";
import { MIN_PASSWORD, adminReady, dealerKey, isAdmin } from "@/lib/stock/auth";
import { FUEL_KO, MAKE_KO, REGION_KO, STATUS_KO, TRANS_KO, isFault, ko, photoUrl, type Choice } from "@/lib/stock/fields";
import { readDb, type Dealer, type Listing } from "@/lib/stock/listings";
import { FILTERS, NEED_KO, SORTS, TABS, findListings, inTab, type Query } from "@/lib/stock/search";
import { storageReady } from "@/lib/stock/store";

export const metadata: Metadata = { title: "매물 관리", description: "관리자 전용", robots: { index: false, follow: false }, alternates: {} };
export const dynamic = "force-dynamic";

const PER_PAGE = 30;
const time = (iso: string) => new Date(iso).toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }).slice(0, 16);
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const link = (q: Query) => {
  const s = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => Boolean(e[1]))).toString();
  return s ? `/admin?${s}` : "/admin";
};

function Page({ children, on, lost = 0 }: { children: React.ReactNode; on?: string; lost?: number }) {
  const menu: [string, string, string][] = [["list", "/admin", "매물 관리"], ["new", "/admin?view=new", "매물 등록"], ["dealers", "/admin?view=dealers", "딜러"], ["inbox", "/admin?view=inbox", `못 받은 문의${lost ? ` (${lost})` : ""}`]];
  return (
    <div className="adm notranslate" translate="no" lang="ko">
      {on && (
        <header className="adm-nav">
          <nav aria-label="관리 메뉴">{menu.map(([key, href, label]) => <a key={key} href={href} aria-current={key === on ? "page" : undefined} className={key === "inbox" && lost ? "is-alert" : undefined}>{label}</a>)}</nav>
          <a href="/" target="_blank">사이트 보기</a>
          <form action={logoutAdmin}><button>로그아웃</button></form>
        </header>
      )}
      <div className="adm__body stock-page">{children}</div>
    </div>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query: Query = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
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
  const dealers = new Map(db.dealers.map((d) => [d.id, d]));
  const company = { rate: fx.rate, live: fx.live, addUsd: EXPORT_ADD_USD };

  const editing = query.edit && db.listings.find((l) => l.id === query.edit);
  if (editing) {
    return (
      <Page on="list" lost={lost.length}>
        <div className="adm-head">
          <h1>매물 수정</h1>
          <p>{/* 저장 전에 나가면 물어보도록 일반 링크를 쓴다 */}<a href="/admin">← 목록으로</a> · <strong>{editing.id}</strong> · {editing.year} {editing.make} {editing.model} {editing.trim}</p>
        </div>
        <StockForm key={editing.id} initial={editing} backTo="/admin" coverPlates={query.plates === "1"} admin={{ ...company, owner: ownerOf(editing, dealers) }} />
        <LogTable l={editing} />
      </Page>
    );
  }
  if (query.view === "new") {
    return (
      <Page on="new" lost={lost.length}>
        <div className="adm-head"><h1>매물 등록</h1></div>
        <StockForm admin={company} />
      </Page>
    );
  }
  if (query.view === "dealers") return <Page on="dealers" lost={lost.length}><Dealers db={db} /></Page>;
  if (query.view === "inbox") return <Page on="inbox" lost={lost.length}><Inbox lost={lost} /></Page>;

  // 아직 가격을 정하지 않은 차는 자동 가격(희망가 환산 + 정해 둔 금액)으로 견준다
  const costOf = (l: Listing) => Math.round((l.dealerPriceManwon * 10_000) / fx.rate);
  const found = findListings(db.listings, query, (l) => l.priceUsd ?? costOf(l) + EXPORT_ADD_USD);
  const count = (tab: string) => found.filter((l) => inTab(l, tab)).length;
  const searching = FILTERS.some((k) => query[k]);
  const tab = TABS.some(([k]) => k === query.tab) ? query.tab! : searching ? "all" : count("pending") ? "pending" : count("available") ? "available" : "all";
  const shown = found.filter((l) => inTab(l, tab));
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(query.page)) || 1));
  const keep: Query = Object.fromEntries([...FILTERS, "sort"].map((k) => [k, query[k]]));
  const live = db.listings.filter((l) => l.status === "available" || l.status === "reserved").length;
  const sortLink = (label: string, first: string, second: string) => <a href={link({ ...keep, tab, sort: query.sort === first ? second : first })}>{label}</a>;
  const csv = new URLSearchParams(Object.entries({ ...keep, tab }).filter((e): e is [string, string] => Boolean(e[1]))).toString();

  return (
    <Page on="list" lost={lost.length}>
      <div className="adm-head">
        <h1>매물 관리</h1>
        <p className={fx.live ? "muted" : "field__error"}>{`${fx.live ? "" : "⚠ 오늘 환율을 받지 못했습니다. 자동 가격을 확인하고 쓰세요. "}1달러 = ${fx.rate.toLocaleString("ko-KR")}원 · 자동 가격 = 희망가 + $${EXPORT_ADD_USD}`}</p>
      </div>
      {!live && (
        <p className="notice notice--info">
          {db.listings.some((l) => l.status === "sold")
            ? "지금 파는 차가 없습니다. 손님에게는 판매 완료 차와 \"원하는 차를 찾아 드립니다\" 안내가 나옵니다."
            : "지금은 사이트에 예시 차량이 나옵니다. 1대라도 승인하면 예시는 모두 사라지고 실제 매물만 나옵니다."}
        </p>
      )}
      {lost.length > 0 && <p className="notice notice--error"><a href="/admin?view=inbox">메일로 못 보낸 문의가 {lost.length}건 있습니다. 눌러서 확인하세요.</a></p>}

      <SearchForm query={query} dealers={db.dealers} open={searching} />
      <BulkBar />

      <div className="adm-tabs">
        <nav aria-label="상태별 보기">
          {TABS.map(([key, label]) => <a key={key} href={link({ ...keep, tab: key })} aria-current={key === tab ? "page" : undefined} className={key === "pending" && count(key) ? "is-alert" : undefined}>{label}{key !== "all" || searching ? ` (${count(key)})` : ` (${db.listings.length})`}</a>)}
        </nav>
        <a className="btn btn--sm bf-teal" href={`/admin/csv?${csv}`} download>⬇ 엑셀(CSV)</a>
      </div>

      <table className="adm-table">
        <thead>
          <tr>
            <th><PickAll /></th><th>사진</th><th>번호</th><th>제조사 · 모델 · 등급</th><th>{sortLink("연식", "yearnew", "yearold")} / {sortLink("주행거리", "kmlow", "kmhigh")}</th><th>차대번호<br />차량번호</th>
            <th>{sortLink("판매가격", "high", "low")}<br />희망가</th><th>올린 사람<br />재고 장소</th><th>상태<br />광고 시작일</th><th>{sortLink("등록일", "new", "old")}<br />최근 수정</th><th>문의</th><th>정보수정</th><th>시트 · 서류 · 사진</th>
          </tr>
        </thead>
        <tbody>
          {shown.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((l) => <Row key={`${l.id}-${l.updatedAt}`} l={l} owner={ownerOf(l, dealers)} cost={costOf(l)} />)}
        </tbody>
      </table>
      {shown.length === 0 && (
        <p className="adm-empty">{searching ? "조건에 맞는 차가 없습니다." : "여기에 해당하는 차가 없습니다."} <a href={searching ? "/admin" : "/admin?view=new"}>{searching ? "검색조건 초기화" : "매물 등록하기"}</a></p>
      )}
      {pages > 1 && (
        <nav className="adm-pages" aria-label="쪽">
          {Array.from({ length: pages }, (_, i) => <a key={i} href={link({ ...keep, tab, page: String(i + 1) })} aria-current={i + 1 === page ? "page" : undefined}>{i + 1}</a>)}
        </nav>
      )}
    </Page>
  );
}

const ownerOf = (l: Listing, dealers: Map<string, Dealer>) => {
  const d = l.dealerId ? dealers.get(l.dealerId) : null;
  return d ? `${d.name} ${d.phone}` : l.dealerId ? "알 수 없는 딜러" : "본사";
};

function SearchForm({ query, dealers, open }: { query: Query; dealers: Dealer[]; open: boolean }) {
  const input = (name: string, label: string, placeholder = "") => (
    <label><span>{label}</span><input name={name} defaultValue={query[name]} placeholder={placeholder} autoComplete="off" inputMode={name === "q" ? undefined : "numeric"} /></label>
  );
  const range = (label: string, from: string, to: string, hint: string) => (
    <div><span>{label}</span><span className="adm-range"><input name={from} defaultValue={query[from]} placeholder={hint} inputMode="numeric" autoComplete="off" aria-label={`${label} 부터`} />~<input name={to} defaultValue={query[to]} inputMode="numeric" autoComplete="off" aria-label={`${label} 까지`} /></span></div>
  );
  const select = (name: string, label: string, choices: readonly Choice[], any = "전체") => (
    <label><span>{label}</span>
      <select name={name} defaultValue={query[name] ?? ""}>{any && <option value="">{any}</option>}{choices.map(([v, name_ko]) => <option key={v} value={v}>{name_ko}</option>)}</select>
    </label>
  );
  return (
    <details className="adm-search" open={open || undefined}>
      <summary>매물 검색</summary>
      {/* 주소에 조건이 남는 일반 검색 양식 */}
      <form action="/admin" className="adm-search__form">
        {input("q", "검색어", "번호, 차대번호, 차량번호, 모델, 메모")}
        {select("make", "제조사", MAKES.map((m) => [baseName(m.name), MAKE_KO[m.slug] ?? m.name] as const))}
        {range("연식", "yearMin", "yearMax", "예: 2015")}
        {input("kmMax", "주행거리 (km 이하)", "예: 100000")}
        {range("판매가 (USD)", "priceMin", "priceMax", "예: 3000")}
        {select("fuel", "연료", FUEL_KO)}
        {select("trans", "미션", TRANS_KO)}
        {select("region", "재고 장소", REGION_KO)}
        {select("dealer", "올린 사람", [["hq", "본사"], ...dealers.map((d) => [d.id, d.name] as const)])}
        {select("need", "빠진 것 찾기", NEED_KO, "선택 안 함")}
        {select("sort", "정렬", SORTS, "")}
        <p className="adm-search__go"><a className="btn btn--ghost" href="/admin">검색조건 초기화</a><button className="btn bf-blue">검색</button></p>
      </form>
    </details>
  );
}

function Row({ l, owner, cost }: { l: Listing; owner: string; cost: number }) {
  const name = `${l.year} ${l.make} ${l.model}`;
  const onSite = l.status === "available" || l.status === "reserved";
  const faults = (l.defects?.length ?? 0) + Object.values(l.condition ?? {}).filter(isFault).length;
  const edit = `/admin?edit=${l.id}`;
  return (
    <tr className="stock-card">
      <td><PickBox id={l.id} label={l.id} /></td>
      <td className="adm-photo">
        <PhotoViewer photos={l.photos.map(photoUrl)} title={name} labels={{ close: "사진 닫기", prev: "이전 사진", next: "다음 사진" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <a href={photoUrl(l.photos[0])} data-photo={0}><img src={photoUrl(l.photos[0])} alt="" loading="lazy" width={120} height={90} /><span>{l.photos.length}장</span></a>
        </PhotoViewer>
      </td>
      <td data-label="번호"><a href={edit}>{l.id}</a></td>
      <td className="adm-name"><strong>{l.make} {l.model}</strong><span>{[l.trim, l.modelCode].filter(Boolean).join(" · ") || "-"}</span>{faults > 0 && <span className="adm-warn">⚠ 하자 {faults}</span>}{l.memo || l.adminMemo ? <span className="adm-memo">{[l.adminMemo, l.memo].filter(Boolean).join(" / ")}</span> : null}</td>
      <td data-label="연식 / 주행"><span>{l.year}</span><span>{l.mileageKm.toLocaleString("ko-KR")} km</span></td>
      <td data-label="차대번호" className="adm-vin"><span>{l.vin ?? "-"}</span><span>{l.plate || "-"}</span></td>
      <td data-label="판매가 / 희망가" className="adm-price">
        {l.priceUsd ? <strong>{usd(l.priceUsd)}</strong> : <span className="muted">자동 {usd(cost + EXPORT_ADD_USD)}</span>}
        {l.wasPriceUsd ? <s>{usd(l.wasPriceUsd)}</s> : null}
        <span>{l.dealerPriceManwon.toLocaleString("ko-KR")}만원 <small>약 {usd(cost)}</small></span>
      </td>
      <td data-label="올린 사람"><span>{owner}</span><span>{ko(REGION_KO, l.region)}</span></td>
      <td data-label="상태"><span className={`badge badge--${l.status}`}>{STATUS_KO[l.status]}</span>{onSite && l.approvedAt && <span>{shortDay(l.approvedAt)} ({daysSince(l.approvedAt)}일째)</span>}{l.soldAt && <span>{[shortDay(l.soldAt), l.soldCountry].filter(Boolean).join(" ")}</span>}{onSite && <a href={`/vehicle/${l.id.toLowerCase()}`} target="_blank">사이트에서 보기</a>}</td>
      <td data-label="등록 / 수정"><span>{shortDay(l.createdAt)}</span><span>{time(l.updatedAt)}</span></td>
      <td data-label="문의">{l.inquiries ?? 0}건</td>
      <td className="adm-do"><RowActions id={l.id} seen={l.updatedAt} status={l.status} /></td>
      <td className="adm-files">
        <a className="btn btn--sm bf-blue" href={`${edit}#condition`}>{l.condition ? "✓ " : ""}컨디션 시트</a>
        <a className="btn btn--sm bf-blue" href={`${edit}#docs`}>{l.docs?.length ? `✓ 서류 ${l.docs.length}` : "서류"}</a>
        <a className="btn btn--sm bf-blue" href={`${edit}&plates=1`}>사진 · 번호판</a>
      </td>
    </tr>
  );
}

function LogTable({ l }: { l: Listing }) {
  const log = l.log ?? [];
  return (
    <section className="adm-log" aria-labelledby="log-title">
      <h2 id="log-title">조작 로그</h2>
      {log.length === 0 && <p className="muted">아직 기록이 없습니다. 지금부터 바꾸는 내용이 여기에 남습니다.</p>}
      {log.length > 0 && (
        <table>
          <thead><tr><th>날짜</th><th>사람</th><th>내용</th></tr></thead>
          <tbody>{log.map((r, i) => <tr key={`${r.at}-${i}`}><td>{time(r.at)}</td><td>{r.who}</td><td>{r.what}</td></tr>)}</tbody>
        </table>
      )}
    </section>
  );
}

function Dealers({ db }: { db: Awaited<ReturnType<typeof readDb>> }) {
  return (
    <>
      <div className="adm-head"><h1>딜러 ({db.dealers.filter((d) => d.active).length})</h1></div>
      <p className="muted">딜러마다 링크를 만들어 카카오톡이나 문자로 보내세요. 딜러는 로그인 없이 그 링크에서 차를 올립니다.</p>
      <DealerForm />
      <ul className="stock-list">
        {db.dealers.map((d) => (
          <li key={d.id} className="stock-row">
            <div>
              <strong>{d.name}</strong>
              <span className="muted">{d.phone} · <a href={`/admin?dealer=${d.id}`}>등록 {db.listings.filter((l) => l.dealerId === d.id).length}대</a>{d.active ? "" : " · 사용 중지"}</span>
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
    </>
  );
}

function Inbox({ lost }: { lost: Awaited<ReturnType<typeof readLost>> }) {
  return (
    <>
      <div className="adm-head"><h1>메일로 못 보낸 문의 ({lost.length})</h1></div>
      <p className="muted">문의는 회사 메일로 갑니다. 메일 발송이 막혔을 때만 여기에 남습니다. 손님에게 직접 답장한 뒤 지워 주세요.</p>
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
    </>
  );
}
