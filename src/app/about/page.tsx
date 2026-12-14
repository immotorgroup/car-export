import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: `${site.name} is a used car exporter based in ${site.contact.address.city}, South Korea.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="container prose">
      <h1>About {site.name}</h1>
      {/* TODO: 회사 소개, 설립연도, 수출 실적(검증 가능한 수치), 사업자 정보, 팀 소개를 채운다 */}
      <p>{site.tagline}.</p>
      <p>Company history, export records, business registration details and team introduction will go here.</p>
    </div>
  );
}
