import Link from "next/link";
import { site, whatsappHref } from "@/lib/site";
import { StepArt } from "./StepArt";
import { WhatsAppIcon } from "./WhatsAppButton";

/** 찾는 차가 없을 때 그냥 나가지 않게, 찾아 달라고 바로 부탁하는 카드. what = 고른 제조사·모델 */
export function RequestCar({ what = "", wide }: { what?: string; wide?: boolean }) {
  const text = `Hello ${site.name}, I am looking for this car: ${what || "(model, year, budget)"}`;
  return (
    <section className={`request${wide ? " request--wide" : ""}`} aria-labelledby="request-heading">
      <div className="request__pic"><StepArt name="choose" /></div>
      <div className="request__text">
        <h2 id="request-heading">We can find this car for you</h2>
        <p>We look at Korea&apos;s dealers and auctions every day. Tell us the model, year and budget.</p>
        <Link href={what ? `/contact?want=${encodeURIComponent(what)}` : "/contact"} className="btn btn--accent">Request this car</Link>
        <a href={whatsappHref(site.contact.whatsapp, text)} className="btn btn--wa" target="_blank" rel="noopener"><WhatsAppIcon /> <span>Ask on WhatsApp</span></a>
      </div>
    </section>
  );
}
