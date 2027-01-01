import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { absoluteUrl, blogUrl, site, whatsappHref } from "@/lib/site";
import { getCatalog } from "@/lib/inventory";
import { KoreaClock } from "@/components/KoreaClock";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SavedLink } from "@/components/SavedCars";
import { QuickSearch } from "@/components/QuickSearch";
import { HideOn } from "@/components/HideOn";
import { VisitStats } from "@/components/VisitStats";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { PromoBar } from "@/components/PromoBar";
import { ScrollEffects } from "@/components/ScrollEffects";
import { PROMO_AMOUNT_USD } from "@/lib/promo";
import { usdKrw } from "@/lib/fx";
import { JsonLd } from "@/components/JsonLd";
import "./globals.css";

// 제목 글꼴: 로고와 같은 둥근 기하학 글꼴 (OFL, fonts/OFL.txt)
const outfit = localFont({ src: "./fonts/outfit.woff2", weight: "100 900", variable: "--font-outfit", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Used Car Exporter from South Korea`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, locale: site.locale },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

// 반응형 단일 사이트: 확대를 막지 않는다 (접근성)
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1a35c8" };

const nav = [
  { href: "/cars", label: "Search cars" },
  { href: "/hot-deals", label: "Hot deals" },
  { href: "/auction", label: "Auction" },
  { href: "/why-im", label: "Why choose us" },
  { href: "/how-it-works", label: "How to buy" },
  ...(blogUrl ? [{ href: blogUrl, label: "Blog" }] : []),
  { href: "/contact", label: "Contact" },
];

/** 딜러·관리자용 한국어 화면: 손님용 상단·하단 메뉴를 숨긴다 */
/** 메일 서버가 느려도 문의를 저장소에 남길 시간을 준다 (메일 두 번 시도에 약 17초) */
export const maxDuration = 60;

const STAFF_PAGES = ["/admin", "/dealer"];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [catalog, fx] = await Promise.all([getCatalog().catch(() => null), usdKrw()]);
  return (
    <html lang="en" className={outfit.variable} suppressHydrationWarning>
      <head>
        {/* 이미 가입했거나 띠배너를 닫은 손님: 화면이 그려지기 전에 숨겨 위아래로 튀지 않게 한다 */}
        <script dangerouslySetInnerHTML={{ __html: 'try{if(localStorage.getItem("im-promo-closed")||localStorage.getItem("im-member"))document.documentElement.dataset.promo="off"}catch(e){}' }} />
      </head>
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
            logo: absoluteUrl("/brand/im-icon.png"),
            sameAs: [...site.social, ...site.koreanSites.map((s) => s.href), ...(blogUrl ? [blogUrl] : [])],
            email: site.contact.email,
            telephone: site.contact.whatsapp,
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
        <HideOn prefixes={STAFF_PAGES}>
        <PromoBar amount={PROMO_AMOUNT_USD} />
        <div className="topbar">
          <div className="container topbar__inner">
            <p className="topbar__bank">
              <span aria-hidden="true">🔒</span> Our bank accounts are all in Korea. The beneficiary is always: <strong className="notranslate" translate="no">&quot;{site.legalName}&quot;</strong>
            </p>
            <KoreaClock />
            <span className="topbar__item topbar__fx">
              <span className="topbar__label">USD/KRW</span>
              <strong className="notranslate" translate="no">{`₩${fx.rate.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}</strong>
            </span>
            <LanguageSwitcher />
          </div>
        </div>
        <header className="site-header">
          <div className="container site-header__inner">
            <Link href="/" className="logo" aria-label={`${site.name} – home`}>
              <img src="/brand/im-logo.svg" alt="" width={74} height={44} className="logo__img" />
            </Link>
            <nav aria-label="Main">
              <ul className="site-nav">
                {nav.map((n) => <li key={n.href}>{n.href.startsWith("http") ? <a href={n.href} target="_blank" rel="noopener">{n.label}</a> : <Link href={n.href}>{n.label}</Link>}</li>)}
              </ul>
            </nav>
            <SavedLink />
            <div className="site-header__cta">
              <Link href="/signup" className="btn btn--accent btn--sm btn--pill">{`Get $${PROMO_AMOUNT_USD} off`}</Link>
              <WhatsAppButton variant="compact" label="WhatsApp" />
            </div>
          </div>
          {catalog && (
            <HideOn prefixes={["/", "/cars"]}>
              <QuickSearch catalog={catalog} />
            </HideOn>
          )}
        </header>
        </HideOn>
        <main id="main">{children}</main>
        <HideOn prefixes={STAFF_PAGES}>
        <footer className="site-footer">
          <div className="container footer-cta">
            <div>
              <p className="footer-cta__title">Found a car you like?</p>
              <p>Send us the stock number or your budget – we send a full quote to your port, usually within 24 hours.</p>
            </div>
            <div className="footer-cta__actions">
              <Link href="/contact" className="btn btn--accent">Get a free quote</Link>
              <WhatsAppButton />
            </div>
          </div>
          <div className="container site-footer__inner">
            <div>
              <img src="/brand/im-logo-text-dark.svg" alt={`${site.name} – Korean used cars`} width={150} height={111} />
              <p>{site.tagline}</p>
              <div className="footer-sites">
                <strong>Our sites in Korean</strong>
                {site.koreanSites.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noopener" lang="ko" className="notranslate" translate="no">{s.label}</a>)}
              </div>
            </div>
            <address className="notranslate" translate="no">
              <strong>{site.legalName}</strong><br />
              {site.contact.address.street}, {site.contact.address.city}, South Korea<br />
              WhatsApp <a href={whatsappHref(site.contact.whatsapp)} rel="noopener">{site.contact.whatsapp}</a><br />
              <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
            </address>
            <nav aria-label="Footer">
              <ul>
                {nav.map((n) => <li key={n.href}><Link href={n.href} prefetch={false}>{n.label}</Link></li>)}
                <li><Link href="/about" prefetch={false}>About us</Link></li>
                <li><Link href="/privacy" prefetch={false}>Privacy policy</Link></li>
              </ul>
            </nav>
          </div>
          <div className="container"><LanguageSwitcher variant="footer" /></div>
          <p className="container site-footer__copy notranslate" translate="no">© {new Date().getFullYear()} {site.legalName}</p>
        </footer>
        <WhatsAppButton variant="float" />
        {process.env.VERCEL && <VisitStats />}
        </HideOn>
        <ScrollEffects />
      </body>
    </html>
  );
}
