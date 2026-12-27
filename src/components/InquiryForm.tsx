"use client";

import { useActionState, useEffect, useState } from "react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";
import { DESTINATIONS } from "@/lib/shipping";
import { useDestination } from "@/lib/useDestination";
import { quoteSummary, useQuote } from "./QuoteContext";

interface Props {
  /** 없으면 마운트 후 /api/form-token 에서 받아온다 (정적 페이지용) */
  token?: string;
  vehicleId?: string;
  defaultSubject?: string;
}

const initial: InquiryState = { status: "idle" };

export function InquiryForm({ token, vehicleId, defaultSubject }: Props) {
  const [state, action, pending] = useActionState(submitInquiry, initial);
  const err = (k: string) => state.fieldErrors?.[k];
  const [tok, setTok] = useState(token ?? "");
  useEffect(() => {
    if (token) return;
    fetch("/api/form-token", { cache: "no-store" }).then((r) => r.json()).then((d) => setTok(d.token)).catch(() => {});
  }, [token]);
  // 계산기에서 고른 목적지·견적을 폼에 자동으로 채운다
  const [destId] = useDestination();
  const dest = DESTINATIONS.find((d) => d.id === destId);
  const q = useQuote()?.q;

  if (state.status === "ok") {
    return <p className="notice notice--ok" role="status">{state.message}</p>;
  }

  const field = (name: string, label: string, { defaultValue, ...props }: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span>{label}{props.required && <abbr title="required"> *</abbr>}</span>
      <input name={name} defaultValue={state.values?.[name] ?? defaultValue} aria-invalid={Boolean(err(name))} aria-describedby={err(name) ? `${name}-err` : undefined} {...props} />
      {err(name) && <small id={`${name}-err`} className="field__error">{err(name)}</small>}
    </label>
  );

  return (
    <form action={action} className="inquiry" noValidate>
      <input type="hidden" name="token" value={tok} />
      {q && <input type="hidden" name="quote" value={quoteSummary(q)} />}
      {vehicleId && <input type="hidden" name="vehicleId" value={vehicleId} />}
      {/* 허니팟: 화면과 보조기기 모두에서 숨김 */}
      <div className="hp" aria-hidden="true">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {field("name", "Full name", { required: true, autoComplete: "name", maxLength: 80 })}
      {field("email", "Email", { required: true, type: "email", autoComplete: "email", maxLength: 120 })}
      {field("phone", "Phone / WhatsApp", { type: "tel", autoComplete: "tel", maxLength: 30 })}
      <span key={`c-${destId}`} style={{ display: "contents" }}>
        {field("country", "Country", { required: true, autoComplete: "country-name", maxLength: 60, defaultValue: dest?.country })}
        {field("port", "Destination port", { maxLength: 60, defaultValue: dest?.port })}
      </span>
      {field("coupon", "Coupon code (optional)", { maxLength: 30, placeholder: "e.g. IM50-XXXXXX" })}
      {field("subject", "Subject", { required: true, defaultValue: defaultSubject, maxLength: 150 })}
      <label className="field field--wide">
        <span>Message<abbr title="required"> *</abbr></span>
        <textarea name="message" rows={5} defaultValue={state.values?.message} maxLength={3000} aria-invalid={Boolean(err("message"))} aria-describedby={err("message") ? "message-err" : undefined} />
        {err("message") && <small id="message-err" className="field__error">{err("message")}</small>}
      </label>

      {q && <p className="notice notice--info"><span>Your estimate will be attached:</span> <span className="notranslate" translate="no">{quoteSummary(q)}</span></p>}
      {state.status === "error" && <p className="notice notice--error" role="alert">{state.message}</p>}
      <button type="submit" className="btn btn--primary" disabled={pending}>
        {pending ? "Sending…" : "Send inquiry"}
      </button>
      <p className="muted field--wide">We use your details only to answer you. <a href="/privacy">Privacy policy</a></p>
    </form>
  );
}
