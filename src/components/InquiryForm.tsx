"use client";

import { useActionState } from "react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";

interface Props {
  token: string;
  vehicleId?: string;
  defaultSubject?: string;
}

const initial: InquiryState = { status: "idle" };

export function InquiryForm({ token, vehicleId, defaultSubject }: Props) {
  const [state, action, pending] = useActionState(submitInquiry, initial);
  const err = (k: string) => state.fieldErrors?.[k];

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
      <input type="hidden" name="token" value={token} />
      {vehicleId && <input type="hidden" name="vehicleId" value={vehicleId} />}
      {/* 허니팟: 화면과 보조기기 모두에서 숨김 */}
      <div className="hp" aria-hidden="true">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {field("name", "Full name", { required: true, autoComplete: "name", maxLength: 80 })}
      {field("email", "Email", { required: true, type: "email", autoComplete: "email", maxLength: 120 })}
      {field("phone", "Phone / WhatsApp", { type: "tel", autoComplete: "tel", maxLength: 30 })}
      {field("country", "Country", { required: true, autoComplete: "country-name", maxLength: 60 })}
      {field("port", "Destination port", { maxLength: 60 })}
      {field("subject", "Subject", { required: true, defaultValue: defaultSubject, maxLength: 150 })}
      <label className="field field--wide">
        <span>Message<abbr title="required"> *</abbr></span>
        <textarea name="message" rows={5} defaultValue={state.values?.message} maxLength={3000} aria-invalid={Boolean(err("message"))} aria-describedby={err("message") ? "message-err" : undefined} />
        {err("message") && <small id="message-err" className="field__error">{err("message")}</small>}
      </label>

      {state.status === "error" && <p className="notice notice--error" role="alert">{state.message}</p>}
      <button type="submit" className="btn btn--primary" disabled={pending}>
        {pending ? "Sending…" : "Send inquiry"}
      </button>
    </form>
  );
}
