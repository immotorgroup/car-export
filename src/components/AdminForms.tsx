"use client";

import { useActionState, useState } from "react";
import { createDealer, loginAdmin, reviewListing, saveMemo, type FormState } from "@/app/actions/stock";
import { safely } from "@/lib/safe-action";
import type { ListingStatus } from "@/lib/stock/fields";
import { useRouter } from "next/navigation";

const idle: FormState = { status: "idle" };
const OFFLINE = "인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있습니다.";
const staff = { loginAdmin: safely(loginAdmin, OFFLINE), createDealer: safely(createDealer, OFFLINE), saveMemo: safely(saveMemo, OFFLINE), reviewListing: safely(reviewListing, OFFLINE) };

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

export const SORT_KO = { new: "매물 등록일 (최신순)", old: "매물 등록일 (오래된순)", high: "가격 (높은순)", low: "가격 (낮은순)" } as const;

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  return (
    <div className="mg-sort">
      <select aria-label="정렬" value={value} onChange={(e) => router.push(`/admin?sort=${e.target.value}`, { scroll: false })}>
        {Object.entries(SORT_KO).map(([v, ko]) => <option key={v} value={v}>{ko}</option>)}
      </select>
    </div>
  );
}

export function MemoForm({ id, memo }: { id: string; memo?: string }) {
  const [state, action, pending] = useActionState(staff.saveMemo, idle);
  return (
    <form action={action} className="mg-memo">
      <input type="hidden" name="id" value={id} />
      <input name="adminMemo" defaultValue={memo} maxLength={50} placeholder="관리 메모를 입력해 주세요. 최대 50자" aria-label="관리 메모" />
      <button className="btn btn--ghost btn--sm" disabled={pending}>{state.status === "ok" && !pending ? "저장됨" : "저장"}</button>
      {state.status === "error" && !pending && <p className="field__error" role="alert">{state.message}</p>}
    </form>
  );
}

type Op = "approve" | "save" | "reserve" | "sold" | "reject" | "delete";
const OPS: Record<ListingStatus, [Op, string][]> = {
  pending: [["approve", "승인하고 게시"], ["reject", "게시 안 함"], ["delete", "삭제"]],
  available: [["save", "가격·이름 저장"], ["sold", "판매완료"], ["reserve", "예약 중"], ["reject", "게시정지"]],
  reserved: [["save", "가격·이름 저장"], ["approve", "다시 게시"], ["sold", "판매완료"], ["reject", "게시정지"]],
  sold: [["approve", "다시 게시"], ["delete", "삭제"]],
  rejected: [["approve", "승인하고 게시"], ["delete", "삭제"]],
};

interface ReviewProps {
  id: string;
  /** 이 화면을 연 때의 수정 시각 */
  seen: string;
  status: ListingStatus;
  make: string;
  model: string;
  trim?: string;
  priceUsd: number | null;
  /** 마진을 뺀 희망가 환산액 */
  costUsd: number;
  /** 희망가에 자동으로 더하는 금액 (USD) */
  addUsd: number;
  /** 차량정보 칸 */
  info: React.ReactNode;
  /** 등록정보 칸 */
  dates: React.ReactNode;
}

/** 되돌리기 어려운 버튼: 누르면 한 번 더 물어본다 */
export function ConfirmButton({ ask, children }: { ask: string; children: React.ReactNode }) {
  return <button className="btn btn--ghost btn--sm" onClick={(e) => { if (!confirm(ask)) e.preventDefault(); }}>{children}</button>;
}

/** 매물 한 줄: 차량정보 | 등록정보 | 관리 */
export function ReviewForm({ id, seen, status, make, model, trim, priceUsd, costUsd, addUsd, info, dates }: ReviewProps) {
  const [state, action, pending] = useActionState(staff.reviewListing, idle);
  const auto = costUsd + addUsd;
  // 아직 가격을 정하지 않은 매물은 자동 가격을 미리 채운다. 이미 정한 가격은 바꾸지 않는다.
  const [price, setPrice] = useState(String(priceUsd ?? auto));
  const [names, setNames] = useState({ make, model, trim: trim ?? "" });
  const [selling, setSelling] = useState(false);
  const margin = Number(price.replace(/[,\s]/g, "")) - costUsd;
  const text = (key: keyof typeof names, label: string) => (
    <label className="field"><span>{label}</span>
      <input name={key} value={names[key]} onChange={(e) => setNames((n) => ({ ...n, [key]: e.target.value }))} />
    </label>
  );
  return (
    <form action={action} className="mg">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="seen" value={seen} />
      <div className="mg__info">
        {info}
        <div className="mg__fields">
          <div className="mg__price">
            <label className="field">
              <span>수출가 FOB (USD) *</span>
              <input name="priceUsd" inputMode="numeric" autoComplete="off" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={`자동 가격 ${auto.toLocaleString("en-US")}`} />
              <span className={price && margin < 0 ? "field__error" : "muted"}>
                {margin === addUsd
                  ? `자동 가격: 희망가 $${costUsd.toLocaleString("en-US")} + $${addUsd}`
                  : price && Number.isFinite(margin)
                    ? `희망가와 차이: ${margin < 0 ? "-" : "+"}$${Math.abs(margin).toLocaleString("en-US")}`
                    : `희망가는 약 $${costUsd.toLocaleString("en-US")}입니다`}
              </span>
            </label>
            {margin !== addUsd && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPrice(String(auto))}>{`자동 가격 $${auto.toLocaleString("en-US")} 넣기`}</button>}
          </div>
          {text("make", "제조사 (영어)")}
          {text("model", "모델 (영어)")}
          {text("trim", "등급 (영어)")}
        </div>
        <Message state={state} />
      </div>
      <div className="mg__dates">{dates}</div>
      <div className="mg__actions">
        {selling ? (
          <>
            <label className="field"><span>판매 국가</span><input name="soldCountry" maxLength={40} placeholder="예: 알바니아" autoFocus /></label>
            <button name="op" value="sold" disabled={pending} className="btn btn--sm btn--primary">판매완료로 바꾸기</button>
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelling(false)}>취소</button>
          </>
        ) : (
          <>
            {OPS[status].map(([op, label], i) => (
              <button
                key={op}
                name="op"
                value={op}
                disabled={pending}
                className={`btn btn--sm ${i === 0 ? "btn--primary" : "btn--ghost"}`}
                onClick={(e) => {
                  if (op === "delete" && !confirm("이 매물과 사진을 완전히 삭제할까요?")) e.preventDefault();
                  if (op === "sold") {
                    e.preventDefault();
                    setSelling(true);
                  }
                }}
              >
                {label}
              </button>
            ))}
            <a className="btn btn--sm btn--ghost" href={`/admin?edit=${id}`}>내용 수정</a>
            <a className="btn btn--sm btn--ghost" href={`/admin?edit=${id}&plates=1`}>번호판 가리기</a>
          </>
        )}
      </div>
    </form>
  );
}
