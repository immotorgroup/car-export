"use client";

import { useActionState, useState } from "react";
import { createDealer, loginAdmin, reviewListing, type FormState } from "@/app/actions/stock";
import type { ListingStatus } from "@/lib/stock/fields";

const idle: FormState = { status: "idle" };

function Message({ state }: { state: FormState }) {
  if (!state.message) return null;
  return <p className={`notice notice--${state.status === "ok" ? "ok" : "error"}`} role="status">{state.message}</p>;
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAdmin, idle);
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
  const [state, action, pending] = useActionState(createDealer, idle);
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

type Op = "approve" | "save" | "reserve" | "sold" | "reject" | "delete";
const OPS: Record<ListingStatus, [Op, string][]> = {
  pending: [["approve", "승인하고 게시"], ["reject", "게시 안 함"], ["delete", "삭제"]],
  available: [["save", "수정 저장"], ["reserve", "예약 중으로"], ["sold", "판매 완료"], ["reject", "내리기"]],
  reserved: [["approve", "다시 게시"], ["sold", "판매 완료"], ["reject", "내리기"]],
  sold: [["approve", "다시 게시"], ["delete", "삭제"]],
  rejected: [["approve", "승인하고 게시"], ["delete", "삭제"]],
};

interface ReviewProps {
  id: string;
  status: ListingStatus;
  make: string;
  model: string;
  trim?: string;
  priceUsd: number | null;
  /** 마진을 뺀 희망가 환산액 */
  costUsd: number;
}

export function ReviewForm({ id, status, make, model, trim, priceUsd, costUsd }: ReviewProps) {
  const [state, action, pending] = useActionState(reviewListing, idle);
  const [price, setPrice] = useState(priceUsd ? String(priceUsd) : "");
  const [names, setNames] = useState({ make, model, trim: trim ?? "" });
  const margin = Number(price.replace(/[,\s]/g, "")) - costUsd;
  const text = (key: keyof typeof names, label: string) => (
    <label className="field"><span>{label}</span>
      <input name={key} value={names[key]} onChange={(e) => setNames((n) => ({ ...n, [key]: e.target.value }))} />
    </label>
  );
  return (
    <form action={action} className="review">
      <input type="hidden" name="id" value={id} />
      <div className="stock-form__grid">
        <label className="field">
          <span>수출가 FOB (USD) *</span>
          <input name="priceUsd" inputMode="numeric" autoComplete="off" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={`원가 ${costUsd.toLocaleString("en-US")} + 비용 + 마진`} />
          <span className={price && margin < 0 ? "field__error" : "muted"}>
            {price && Number.isFinite(margin)
              ? `희망가와 차이: ${margin < 0 ? "-" : "+"}$${Math.abs(margin).toLocaleString("en-US")}`
              : `희망가는 약 $${costUsd.toLocaleString("en-US")}입니다`}
          </span>
        </label>
        {text("make", "제조사 (영어)")}
        {text("model", "모델 (영어)")}
        {text("trim", "등급 (영어)")}
      </div>
      <Message state={state} />
      <div className="review__actions">
        {OPS[status].map(([op, label], i) => (
          <button
            key={op}
            name="op"
            value={op}
            disabled={pending}
            className={`btn btn--sm ${i === 0 ? "btn--primary" : "btn--ghost"}`}
            onClick={(e) => {
              if (op === "delete" && !confirm("이 매물과 사진을 완전히 삭제할까요?")) e.preventDefault();
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </form>
  );
}
