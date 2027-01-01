"use client";

import { useState } from "react";
import { site, whatsappHref } from "@/lib/site";
import { LinkArt } from "./StepArt";
import { WhatsAppIcon } from "./WhatsAppButton";

/** 한국 사이트에서 복사한 차량 링크를 붙여 넣어 견적을 요청한다. JS가 없어도 문의 페이지로는 넘어간다. */
export function CarLinkForm() {
  const [link, setLink] = useState("");
  const text = link.trim() ? `Hello ${site.name}, please send me a quote for this car from Korea: ${link.trim()}` : `Hello ${site.name}, I found a car on a Korean website. Can you send me a quote?`;
  return (
    <form action="/contact" className="link-form">
      <label className="field">
        <span className="link-box__step"><LinkArt name="send" /> <strong>Paste the link below and send it</strong></span>
        <input name="car" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste the link here" inputMode="url" autoComplete="off" maxLength={500} required dir="ltr" />
      </label>
      <button className="btn btn--accent">Get a quote for this car</button>
      <a className="btn btn--wa" href={whatsappHref(site.contact.whatsapp, text)} target="_blank" rel="noopener"><WhatsAppIcon /> <span>Send on WhatsApp</span></a>
    </form>
  );
}
