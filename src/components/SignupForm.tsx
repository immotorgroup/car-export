"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { signup, type SignupState } from "@/app/actions/signup";
import { readCoupon, saveCoupon } from "@/lib/coupon";
import { site, whatsappHref } from "@/lib/site";
import { safely } from "@/lib/safe-action";
import { useFormToken, useShowResult } from "@/lib/useForm";
import { CountryField } from "./CountryField";
import { PhoneField } from "./PhoneField";
import { WhatsAppIcon } from "./WhatsAppButton";

const initial: SignupState = { status: "idle" };

const send = safely(signup);

export function SignupForm({ amount }: { amount: number }) {
  const [state, action, pending] = useActionState(send, initial);
  const token = useFormToken("", state);
  const form = useShowResult<HTMLFormElement>(state);
  const done = useShowResult<HTMLDivElement>(state);
  const [dial, setDial] = useState("");
  // 이 브라우저에서 이미 받은 쿠폰. 창을 닫았다 와도 다시 보여 준다
  const [kept, setKept] = useState("");
  useEffect(() => {
    if (state.status === "ok" && state.coupon) saveCoupon(state.coupon);
    else if (state.status === "idle") setKept(readCoupon());
  }, [state]);

  const coupon = (state.status === "ok" && state.coupon) || kept;
  if (coupon) {
    return (
      <div className="coupon" role="status" tabIndex={-1} ref={done}>
        {state.message && <p className="coupon__hello">{state.message}</p>}
        <p>{`Your US$${amount} discount coupon:`}</p>
        <p className="coupon__code notranslate" translate="no">{coupon}</p>
        <p className="muted">Quote this code in your inquiry or on WhatsApp. It is valid for your first car purchase. We have also received your details and will send matching cars.</p>
        <div className="hero__actions">
          <a className="btn btn--wa" href={whatsappHref(site.contact.whatsapp, `Hello ${site.name}, my coupon code is ${coupon}. I am looking for: `)} target="_blank" rel="noopener"><WhatsAppIcon /> <span>Send on WhatsApp</span></a>
          <Link href="/cars" className="btn btn--accent">Find my car</Link>
        </div>
        {kept && state.status === "idle" && <p><button type="button" className="link-btn" onClick={() => setKept("")}>Sign up with another email</button></p>}
      </div>
    );
  }

  const err = (k: string) => state.fieldErrors?.[k];
  const v = (k: string) => state.values?.[k];
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span>{label}{props.required && <abbr title="required"> *</abbr>}</span>
      <input name={name} defaultValue={v(name)} aria-invalid={Boolean(err(name))} aria-describedby={err(name) ? `${name}-err` : undefined} {...props} />
      {err(name) && <small id={`${name}-err`} className="field__error">{err(name)}</small>}
    </label>
  );

  return (
    <form action={action} className="signup-form" noValidate ref={form}>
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
      {state.status === "error" && <p className="notice notice--error" role="alert" tabIndex={-1}>{state.message}</p>}
      <button type="submit" className="btn btn--accent btn--lg field--wide" disabled={pending}>
        {pending ? "Creating…" : `Get my US$${amount} coupon`}
      </button>
      <p className="muted field--wide">Free, no obligation. We use your details only to send you quotes and offers. <a href="/privacy">Privacy policy</a></p>
    </form>
  );
}
