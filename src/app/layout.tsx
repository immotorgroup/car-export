import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { absoluteUrl, site, telHref, whatsappHref } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Used Car Exporter from South Korea`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, locale: site.locale },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

// 반응형 단일 사이트: 확대를 막지 않는다 (접근성)
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

const nav = [
  { href: "/cars", label: "Search cars" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "AutoDealer",
            name: site.name,
            legalName: site.legalName,
            alternateName: site.localName,
            foundingDate: String(site.foundingYear),
            url: site.url,
            sameAs: site.social,
            email: site.contact.email,
            telephone: site.contact.phone,
            address: {
              "@type": "PostalAddress",
              streetAddress: site.contact.address.street,
              addressLocality: site.contact.address.city,
              addressCountry: site.contact.address.country,
            },
            potentialAction: {
              "@type": "SearchAction",
              target: `${absoluteUrl("/cars")}?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          }}
        />
        <a href="#main" className="skip-link">Skip to content</a>
        <header className="site-header">
          <div className="container site-header__inner">
            <Link href="/" className="logo">{site.name}</Link>
            <nav aria-label="Main">
              <ul className="site-nav">
                {nav.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}
              </ul>
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="container site-footer__inner">
            <div>
              <p className="logo">{site.name}</p>
              <p>{site.tagline}</p>
            </div>
            <address>
              {site.legalName}<br />
              {site.contact.address.street}, {site.contact.address.city}, South Korea<br />
              Tel <a href={telHref(site.contact.phone)}>{site.contact.phone}</a> ({site.contact.person})<br />
              WhatsApp <a href={whatsappHref(site.contact.whatsapp)} rel="noopener">{site.contact.whatsapp}</a><br />
              <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
            </address>
            <nav aria-label="Footer">
              <ul>
                {nav.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}
              </ul>
            </nav>
          </div>
          <p className="container site-footer__copy">© {new Date().getFullYear()} {site.legalName}</p>
        </footer>
      </body>
    </html>
  );
}
