import type { Metadata } from "next";
import { site, whatsappHref } from "@/lib/site";
import { InquiryForm } from "@/components/InquiryForm";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { issueFormToken } from "@/lib/form-token";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Send ${site.name} a request for a car, a shipping quote or any question. We usually reply within 24 hours.`,
  alternates: { canonical: "/contact" },
};

export const dynamic = "force-dynamic"; // 폼 토큰을 요청마다 새로 발급

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ car?: string | string[]; want?: string | string[] }> }) {
  // 구매 방법 페이지에서 붙여 넣은 차량 링크
  const { car, want } = await searchParams;
  const link = typeof car === "string" ? car.replace(/\s+/g, " ").trim().slice(0, 500) : "";
  // 검색 화면의 "이 차 찾아 주세요"에서 넘어온 제조사·모델
  const wish = typeof want === "string" ? want.replace(/\s+/g, " ").trim().slice(0, 100) : "";
  return (
    <div className="container contact">
      <div className="prose">
        <h1>Contact us</h1>
        <p>Looking for a specific car or need a shipping quote? Send us a message. We usually reply within 24 hours.</p>
        <p><WhatsAppButton /></p>
        <ul>
          <li>Email: <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a></li>
          <li>WhatsApp: <a href={whatsappHref(site.contact.whatsapp)} rel="noopener">{site.contact.whatsapp}</a></li>
          {site.offices.map((o) => <li key={o.label}>{o.label}: <span className="notranslate" translate="no">{o.address}</span></li>)}
          <li>Facebook: <a href="https://www.facebook.com/immotors" rel="noopener">facebook.com/immotors</a></li>
        </ul>
      </div>
      <InquiryForm token={issueFormToken()} defaultSubject={link ? "Quote for a car I found in Korea" : wish && `Looking for: ${wish}`} defaultMessage={link ? `Please send me a quote for this car:\n${link}\n` : wish && `I am looking for: ${wish}\nYear: \nBudget (USD): \n`} />
    </div>
  );
}
