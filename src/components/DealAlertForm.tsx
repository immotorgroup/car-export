"use client";

import { useActionState, useEffect, useState } from "react";
import { subscribeDealAlert, type DealAlertState } from "@/app/actions/deal-alert";

const initial: DealAlertState = { status: "idle" };

/** 신착·특가 알림 신청 (이메일 리드 수집). 정적 페이지라 토큰은 마운트 후 받아온다. */
export function DealAlertForm() {
  const [state, action, pending] = useActionState(subscribeDealAlert, initial);
  const [token, setToken] = useState("");
  useEffect(() => {
    fetch("/api/form-token", { cache: "no-store" }).then((r) => r.json()).then((d) => setToken(d.token)).catch(() => {});
  }, []);

  if (state.status === "ok") return <p className="notice notice--ok" role="status">{state.message}</p>;

  return (
    <form action={action} className="alert-form">
      <input type="hidden" name="token" value={token} />
      <div className="hp" aria-hidden="true"><label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="field">
        <span>Email</span>
        <input type="email" name="email" required autoComplete="email" maxLength={120} placeholder="you@example.com" />
      </label>
      <label className="field">
        <span>Looking for</span>
        <input name="wants" maxLength={200} placeholder="e.g. Hyundai Tucson 2019+, under $12,000" />
      </label>
      <label className="field">
        <span>Country</span>
        <input name="country" autoComplete="country-name" maxLength={60} />
      </label>
      {state.status === "error" && <p className="notice notice--error" role="alert">{state.message}</p>}
      <button type="submit" className="btn btn--accent" disabled={pending || !token}>{pending ? "Sending…" : "Send me deals"}</button>
      <p className="muted alert-form__privacy"><a href="/privacy">Privacy policy</a></p>
    </form>
  );
}
