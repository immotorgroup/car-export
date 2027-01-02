import { WhatsAppIcon } from "./WhatsAppButton";

const Facebook = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M13.7 21v-7.7h2.7l.4-3.1h-3.1V8.2c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.3H7.8v3.1h2.7V21z" /></svg>;
const Viber = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M7.2 3.5 5 5.2C4 6 3.8 7.2 4.2 8.5c1.8 5.4 5.4 9.2 10.8 11.4 1.3.5 2.5.2 3.3-.8l1.7-2.2-4-3-1.9 1.5c-2.6-1.2-4.3-3-5.3-5.6L10.3 8zM13 3.5c4.3.2 7.3 3.2 7.5 7.5M13.3 7c2.2.2 3.5 1.5 3.7 3.7" /></svg>;

/** 차 소개를 친구나 가족에게 보내는 버튼. 세 버튼의 크기는 똑같다. */
export function ShareButtons({ url, text }: { url: string; text: string }) {
  const message = encodeURIComponent(`${text}\n${url}`);
  const links = [
    { key: "fb", label: "Share on Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, icon: <Facebook /> },
    { key: "viber", label: "Share on Viber", href: `viber://forward?text=${message}`, icon: <Viber /> },
    { key: "wa", label: "Share on WhatsApp", href: `https://wa.me/?text=${message}`, icon: <WhatsAppIcon /> },
  ];
  return (
    <ul className="share">
      {links.map((l) => (
        <li key={l.key}>
          <a href={l.href} className={`share__btn share__btn--${l.key}`} aria-label={l.label} {...(l.key !== "viber" && { target: "_blank", rel: "noopener noreferrer" })}>
            {l.icon} <span>Share</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
