"use client";

import { useActionState } from "react";
import { subscribeDealAlert, type DealAlertState } from "@/app/actions/deal-alert";
import { safely } from "@/lib/safe-action";
import { useFormToken, useShowResult } from "@/lib/useForm";
import { CountryField } from "./CountryField";
import { FormDone } from "./FormDone";

const initial: DealAlertState = { status: "idle" };

const send = safely(subscribeDealAlert);

/** 신착·특가 알림 신청 (이메일 리드 수집). 정적 페이지라 토큰은 마운트 후 받아온다. */
export function DealAlertForm() {
  const [state, action, pending] = useActionState(send, initial);
  const token = useFormToken("", state);
  const form = useShowResult<HTMLFormElement>(state);
  const done = useShowResult<HTMLDivElement>(state);

  if (state.status === "ok") return <FormDone ref={done} message={state.message} />;

  return (
    <form action={action} className="alert-form" ref={form}>
      <input type="hidden" name="token" value={token} />
      <div className="hp" aria-hidden="true"><label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="field">
        <span>Email</span>
        <input type="email" name="email" required autoComplete="email" maxLength={120} placeholder="you@example.com" defaultValue={state.values?.email} />
      </label>
      <label className="field">
        <span>Looking for</span>
        <input name="wants" maxLength={200} defaultValue={state.values?.wants} placeholder="e.g. Hyundai Tucson 2019+, under $12,000" />
      </label>
      <CountryField label="Country" />
      {state.status === "error" && <p className="notice notice--error" role="alert" tabIndex={-1}>{state.message}</p>}
      <button type="submit" className="btn btn--accent" disabled={pending}>{pending ? "Sending…" : "Send me deals"}</button>
      <p className="muted alert-form__privacy"><a href="/privacy">Privacy policy</a></p>
    </form>
  );
}
