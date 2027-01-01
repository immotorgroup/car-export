"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { signup, type SignupState } from "@/app/actions/signup";
import { CountryField } from "./CountryField";
import { PhoneField } from "./PhoneField";

const initial: SignupState = { status: "idle" };

export function SignupForm({ amount }: { amount: number }) {
  const [state, action, pending] = useActionState(signup, initial);
  const [token, setToken] = useState("");
  const [dial, setDial] = useState("");
  useEffect(() => {
    fetch("/api/form-token", { cache: "no-store" }).then((r) => r.json()).then((d) => setToken(d.token)).catch(() => {});
  }, []);
  useEffect(() => {
    if (state.status === "ok") {
      try { localStorage.setItem("im-member", "1"); } catch {}
    }
  }, [state.status]);

  if (state.status === "ok" && state.coupon) {
    return (
      <div className="coupon">
        <p className="coupon__hello">{state.message}</p>
        <p>{`Your US$${amount} discount coupon:`}</p>
        <p className="coupon__code notranslate" translate="no">{state.coupon}</p>
        <p className="muted">Quote this code in your inquiry or on WhatsApp. It is valid for your first car purchase. We have also received your details and will send matching cars.</p>
        <div className="hero__actions">
          <Link href="/cars" className="btn btn--accent">Find my car</Link>
          <Link href="/hot-deals" className="btn btn--ghost">See hot deals</Link>
        </div>
      </div>
    );
  }

  const err = (k: string) => state.fieldErrors?.[k];
  const v = (k: string) => state.values?.[k];
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span>{label}{props.required && <abbr title="required"> *</abbr>}</span>
      <input name={name} defaultValue={v(name)} aria-invalid={Boolean(err(name))} {...props} />
      {err(name) && <small className="field__error">{err(name)}</small>}
    </label>
  );

  return (
    <form action={action} className="signup-form" noValidate>
      <input type="hidden" name="token" value={token} />
      <div className="hp" aria-hidden="true"><label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {field("name", "Full name", { required: true, autoComplete: "name", maxLength: 80 })}
      {field("email", "Email", { required: true, type: "email", autoComplete: "email", maxLength: 120 })}
      <CountryField label="Country" required defaultValue={v("country")} error={err("country")} onDial={setDial} />
      <PhoneField name="whatsapp" dial={dial} defaultValue={v("whatsapp")} error={err("whatsapp")} />
      <fieldset className="field field--wide signup-form__type">
        <legend>I am buying as</legend>
        <label><input type="radio" name="buyerType" value="personal" defaultChecked={v("buyerType") !== "dealer"} /> Personal buyer</label>
        <label><input type="radio" name="buyerType" value="dealer" defaultChecked={v("buyerType") === "dealer"} /> Dealer / importer</label>
      </fieldset>
      <label className="field field--wide">
        <span>What car are you looking for?</span>
        <input name="wants" defaultValue={v("wants")} maxLength={200} placeholder="e.g. Kia Sorento 2019+, diesel, under $15,000" />
      </label>
      {state.status === "error" && <p className="notice notice--error" role="alert">{state.message}</p>}
      <button type="submit" className="btn btn--accent btn--lg field--wide" disabled={pending || !token}>
        {pending ? "Creating…" : `Sign up free & get US$${amount} coupon`}
      </button>
      <p className="muted field--wide">Free, no obligation. We use your details only to send you quotes and offers. <a href="/privacy">Privacy policy</a></p>
    </form>
  );
}
