"use client";

import { useActionState, useState } from "react";
import { bulkListings, createDealer, loginAdmin, reviewListing, type FormState } from "@/app/actions/stock";
import { safely } from "@/lib/safe-action";
import type { ListingStatus } from "@/lib/stock/fields";

const idle: FormState = { status: "idle" };
const OFFLINE = "인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있습니다.";
const staff = { loginAdmin: safely(loginAdmin, OFFLINE), createDealer: safely(createDealer, OFFLINE), bulkListings: safely(bulkListings, OFFLINE), reviewListing: safely(reviewListing, OFFLINE) };

function Message({ state }: { state: FormState }) {
  if (!state.message) return null;
  return <p className={`notice notice--${state.status === "ok" ? "ok" : "error"}`} role="status">{state.message}</p>;
}

export function LoginForm() {
  const [state, action, pending] = useActionState(staff.loginAdmin, idle);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="admin-login">
      <Message state={state} />
      <label className="field"><span>관리자 비밀번호</span><input type={show ? "text" : "password"} name="password" autoComplete="current-password" autoCapitalize="none" spellCheck={false} required /></label>
      <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> 입력한 글자 보기</label>
      <button className="btn btn--primary btn--block" disabled={pending}>로그인</button>
    </form>
  );
}

export function DealerForm() {
  const [state, action, pending] = useActionState(staff.createDealer, idle);
  return (
    <form action={action} className="stock-form__grid">
      <label className="field"><span>상호 또는 이름</span><input name="name" required minLength={2} maxLength={60} placeholder="예: 한빛모터스 김OO" /></label>
      <label className="field"><span>전화번호</span><input name="phone" type="tel" required maxLength={30} placeholder="예: 010-1234-5678" /></label>
      <button className="btn btn--primary" disabled={pending}>딜러 링크 만들기</button>
      <Message state={state} />
    </form>
  );
}

export function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          prompt("아래 주소를 복사하세요", url);
        }
      }}
    >
      {done ? "복사했습니다" : "링크 복사"}
    </button>
  );
}

/** 되돌리기 어려운 버튼: 누르면 한 번 더 물어본다 */
export function ConfirmButton({ ask, children }: { ask: string; children: React.ReactNode }) {
  return <button className="btn btn--ghost btn--sm" onClick={(e) => { if (!confirm(ask)) e.preventDefault(); }}>{children}</button>;
}

const BULK = "bulk";
const boxes = () => [...document.querySelectorAll<HTMLInputElement>(`input[form=${BULK}][name=ids]`)];

/** 목록 줄의 선택 칸. 아래 BulkBar의 양식에 묶인다. */
export function PickBox({ id, label }: { id: string; label: string }) {
  return <label className="adm-pick"><input type="checkbox" form={BULK} name="ids" value={id} aria-label={`${label} 선택`} /></label>;
}
export function PickAll() {
  return <label className="adm-pick">모두 선택<input type="checkbox" form={BULK} onChange={(e) => boxes().forEach((b) => (b.checked = e.target.checked))} /></label>;
}

/** 고른 차를 한꺼번에 바꾼다 */
export function BulkBar() {
  const [state, action, pending] = useActionState(staff.bulkListings, idle);
  const ask = (what: string) => (e: React.MouseEvent) => {
    const n = boxes().filter((b) => b.checked).length;
    if (n && !confirm(`고른 차 ${n}대를 ${what}`)) e.preventDefault();
  };
  return (
    <form id={BULK} action={action} className="adm-bulk">
      <div>
        <span>선택 차량을 다음 상태로 변경</span>
        <button name="op" value="approve" className="btn btn--sm bf-teal" disabled={pending} onClick={ask("판매가능으로 바꿀까요?")}>판매가능</button>
        <button name="op" value="reject" className="btn btn--sm bf-red" disabled={pending} onClick={ask("사이트에서 내릴까요?")}>판매불가</button>
      </div>
      <div>
        <span>선택 차량의</span>
        <select name="way" aria-label="가격 인하 또는 인상"><option value="down">가격 인하</option><option value="up">가격 인상</option></select>
        <input name="amount" inputMode="numeric" autoComplete="off" placeholder="예: 100" aria-label="금액 (USD)" onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
        <span>USD</span>
        <button name="op" value="price" className="btn btn--sm bf-teal" disabled={pending} onClick={ask("가격을 바꿀까요? 사이트 가격이 바로 바뀝니다.")}>실행</button>
      </div>
      <Message state={state} />
    </form>
  );
}

/** 목록 줄의 정보수정 칸 */
export function RowActions({ id, seen, status }: { id: string; seen: string; status: ListingStatus }) {
  const [state, action, pending] = useActionState(staff.reviewListing, idle);
  const down = status === "available" || status === "reserved";
  const up = status === "rejected" || status === "sold";
  return (
    <form action={action} className="adm-row__actions">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="seen" value={seen} />
      {status === "pending" && <a className="btn btn--sm btn--accent" href={`/admin?edit=${id}#sale`}>확인·승인</a>}
      {down && <button name="op" value="reject" className="btn btn--sm bf-red" disabled={pending} onClick={(e) => { if (!confirm("이 차를 사이트에서 내릴까요?")) e.preventDefault(); }}>판매불가</button>}
      {up && <button name="op" value="approve" className="btn btn--sm bf-teal" disabled={pending}>판매가능</button>}
      <a className="btn btn--sm bf-green" href={`/admin?edit=${id}`}>수정</a>
      {state.status === "error" && !pending && <p className="field__error" role="alert">{state.message}</p>}
    </form>
  );
}
