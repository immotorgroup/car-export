"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";
import { DESTINATIONS } from "@/lib/shipping";
import { formatUsd } from "@/lib/format";
import { readCoupon } from "@/lib/coupon";
import { useDestination } from "@/lib/useDestination";
import { safely } from "@/lib/safe-action";
import { useFormToken, useShowResult } from "@/lib/useForm";
import { CountryField } from "./CountryField";
import { FormDone } from "./FormDone";
import { PhoneField } from "./PhoneField";
import { quoteSummary, useQuote } from "./QuoteContext";

interface Props {
  /** 없으면 마운트 후 /api/form-token 에서 받아온다 (정적 페이지용) */
  token?: string;
  vehicleId?: string;
  defaultSubject?: string;
  defaultMessage?: string;
  /** 바로 살 수 있는 차면 "구매 신청"을 고를 수 있게 한다 */
  canBuy?: boolean;
}

const initial: InquiryState = { status: "idle" };

const send = safely(submitInquiry);

export function InquiryForm({ token, vehicleId, defaultSubject, defaultMessage, canBuy }: Props) {
  const [state, action, pending] = useActionState(send, initial);
  const err = (k: string) => state.fieldErrors?.[k];
  const tok = useFormToken(token, state);
  const form = useShowResult<HTMLFormElement>(state);
  const done = useShowResult<HTMLDivElement>(state);
  const [dial, setDial] = useState("");
  // 계산기에서 고른 목적지·견적을 폼에 자동으로 채운다. 항구는 늘 계산기를 따라가고,
  // 나라·국가번호는 손님이 전화번호를 적기 전까지만 바꾼다 (적은 번호가 다른 나라 번호가 되지 않게)
  const [destId] = useDestination();
  const dest = DESTINATIONS.find((d) => d.id === destId);
  const portBox = useRef<HTMLInputElement>(null);
  const phoneTyped = useRef(false);
  const [country, setCountry] = useState<string>();
  useEffect(() => {
    if (!dest) return;
    if (portBox.current) portBox.current.value = dest.port;
    if (!phoneTyped.current) setCountry(dest.country);
  }, [dest]);
  const couponBox = useRef<HTMLInputElement>(null);
  useEffect(() => { if (couponBox.current && !couponBox.current.value) couponBox.current.value = readCoupon(); }, [state]);
  const ctx = useQuote();
  const q = ctx?.q;
  const intent = ctx?.intent ?? "quote";

  if (state.status === "ok") {
    return <FormDone ref={done} message={state.message} />;
  }

  const field = (name: string, label: string, { defaultValue, ...props }: React.ComponentProps<"input"> = {}) => (
    <label className="field">
      <span>{label}{props.required && <abbr title="required"> *</abbr>}</span>
      <input name={name} defaultValue={state.values?.[name] ?? defaultValue} aria-invalid={Boolean(err(name))} aria-describedby={err(name) ? `${name}-err` : undefined} {...props} />
      {err(name) && <small id={`${name}-err`} className="field__error">{err(name)}</small>}
    </label>
  );

  return (
    <form action={action} className="inquiry" noValidate ref={form}>
      <input type="hidden" name="token" value={tok} />
      {q && <input type="hidden" name="quote" value={quoteSummary(q)} />}
      {vehicleId && <input type="hidden" name="vehicleId" value={vehicleId} />}
      {/* 허니팟: 화면과 보조기기 모두에서 숨김 */}
      <div className="hp" aria-hidden="true">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <input type="hidden" name="intent" value={intent} />
      {canBuy && ctx && ctx.check?.level !== "stop" && (
        <fieldset className="intent field--wide">
          <legend>What would you like to do?</legend>
          {([["quote", "Ask a question or get a quote"], ["buy", "Buy this car – send me a proforma invoice"]] as const).map(([v, label]) => (
            <label key={v} className={intent === v ? "is-on" : undefined}>
              {/* 전송 뒤 브라우저가 폼을 초기화해도 고른 항목이 유지되게 기본값도 맞춘다 */}
              <input ref={(el) => { if (el) el.defaultChecked = intent === v; }} type="radio" checked={intent === v} onChange={() => ctx.setIntent(v)} /> <span>{label}</span>
            </label>
          ))}
        </fieldset>
      )}
      {intent === "buy" && <p key="buy-note" className="notice notice--info">We check that the car is still available, then email your proforma invoice with our company bank details. Nothing is charged now.</p>}
      {intent === "notify" && <p key="notify-note" className="notice notice--info">This car is under offer. Leave your email and we will write to you if the sale does not go through.</p>}

      {field("name", "Full name", { required: true, autoComplete: "name", maxLength: 80 })}
      {field("email", "Email", { required: true, type: "email", autoComplete: "email", maxLength: 120 })}
      <CountryField label="Country" required defaultValue={country} error={err("country")} onDial={setDial} />
      <PhoneField name="phone" dial={dial} defaultValue={state.values?.phone} error={err("phone")} onTyped={() => { phoneTyped.current = true; }} />
      {field("port", "Destination port", { required: true, maxLength: 60, placeholder: "e.g. Tema, Mombasa", ref: portBox })}
      {intent === "buy" && (
        <span key="buy-fields" style={{ display: "contents" }}>
          {field("consignee", "Name on the documents (consignee)", { required: true, maxLength: 120, autoComplete: "off" })}
          {field("address", "Address on the documents", { maxLength: 300, autoComplete: "street-address" })}
        </span>
      )}
      {field("coupon", "Coupon code (optional)", { maxLength: 30, placeholder: "IM50-XXXXXX", ref: couponBox })}
      {field("subject", "Subject", { required: true, defaultValue: defaultSubject, maxLength: 150 })}
      <label className="field field--wide">
        <span>Message{intent === "quote" ? <abbr key="req" title="required"> *</abbr> : <span key="opt"> (optional)</span>}</span>
        <textarea name="message" rows={5} defaultValue={state.values?.message ?? defaultMessage} maxLength={3000} aria-invalid={Boolean(err("message"))} aria-describedby={err("message") ? "message-err" : undefined} />
        {err("message") && <small id="message-err" className="field__error">{err("message")}</small>}
      </label>

      {q && <p className="notice notice--info" key={`${q.dest.id}${q.totalUsd}`}><span>Your estimate will be attached:</span> <strong><span>Total price</span> <span className="notranslate" translate="no">{`(${q.incoterm} ${q.dest.port}) ${formatUsd(q.totalUsd)}`}</span></strong></p>}
      {state.status === "error" && <p className="notice notice--error" role="alert" tabIndex={-1}>{state.message}</p>}
      <button type="submit" className="btn btn--accent" disabled={pending}>
        <span key={pending ? "p" : intent}>{pending ? "Sending…" : intent === "buy" ? "Request proforma invoice" : intent === "notify" ? "Notify me" : "Send inquiry"}</span>
      </button>
      <p className="muted field--wide">We use your details only to answer you. <a href="/privacy">Privacy policy</a></p>
    </form>
  );
}
