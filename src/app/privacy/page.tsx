import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `What personal information ${site.name} collects on this website, why, and how to have it deleted.`,
  alternates: { canonical: "/privacy" },
};

// 실제 사이트 동작 기준으로 쓴 안내문. 수집 항목·외부 서비스가 바뀌면 함께 고친다.
export default function PrivacyPage() {
  return (
    <div className="container prose">
      <h1>Privacy policy</h1>
      <p>
        {`${site.legalName} ("we") runs this website from Seoul, South Korea. This page explains what personal information we collect here and what we do with it.`}
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Inquiries:</strong> name, email, phone or WhatsApp number, country, destination port, coupon code and your message. If you ask for a proforma invoice, also the name and address for the documents.</li>
        <li><strong>Free sign-up:</strong> name, email, phone or WhatsApp number, country, buyer type and the car you are looking for.</li>
        <li><strong>Deal alerts:</strong> email, country and the car you are looking for.</li>
        <li><strong>Partner dealers in Korea:</strong> name, phone number, and the registration number, chassis number (VIN) and asking price of the cars they offer. Of these, we show only the chassis number on the website.</li>
        <li><strong>Technical data:</strong> your IP address when you send a form, used to stop spam.</li>
        <li><strong>Visitor statistics:</strong> pages viewed, country, device type and the website you came from. We use no cookies for this and cannot identify you.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To answer your inquiry, prepare quotes and arrange your order.</li>
        <li>To issue your discount coupon and send you offers you asked for.</li>
        <li>To protect our forms from spam and abuse.</li>
        <li>To see which pages and cars interest visitors.</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>Services that process it for us</h2>
      <ul>
        <li><strong>Vercel</strong> hosts this website, stores our car listings and photos, keeps server logs and counts visits.</li>
        <li><strong>Resend</strong> delivers form messages to our email inbox.</li>
        <li><strong>WhatsApp</strong> handles your chat if you contact us there.</li>
      </ul>
      <p>These services may process data outside your country.</p>

      <h2>Stored in your browser</h2>
      <p>We remember your destination port, language, saved cars, recently viewed cars, and whether you closed the offer banner or signed up. Clear your browser data to remove this.</p>

      <h2>How long we keep it</h2>
      <p>We keep your details while we handle your inquiry or order, and until you ask us to delete them, unless the law requires us to keep transaction records longer.</p>

      <h2>Your choices</h2>
      <p>
        To see, correct or delete your information, or to stop receiving offers, email{" "}
        <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>.
      </p>
    </div>
  );
}
