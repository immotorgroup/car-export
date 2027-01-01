import { site, whatsappHref } from "@/lib/site";

export const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm5.8 14.06c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.92-4.66-4.1-.13-.18-1.11-1.48-1.11-2.82s.7-2 .95-2.27a1 1 0 0 1 .72-.34h.52c.17 0 .39-.06.61.47.24.57.79 1.97.86 2.11.07.14.12.31.02.49-.09.18-.14.3-.28.46-.14.16-.29.36-.42.48-.14.14-.28.29-.12.57.16.28.72 1.18 1.54 1.91 1.06.94 1.95 1.24 2.23 1.38.28.14.44.12.6-.07.17-.19.7-.82.89-1.1.18-.28.37-.23.62-.14.25.09 1.6.76 1.88.89.27.14.46.2.52.32.07.11.07.66-.17 1.33Z" />
  </svg>
);

interface Props {
  text?: string;
  label?: string;
  variant?: "button" | "float" | "compact";
}

/** WhatsApp 문의 버튼. 해외 바이어의 1순위 연락 수단이라 모든 페이지에 노출한다. */
export function WhatsAppButton({ text, label = "Chat on WhatsApp", variant = "button" }: Props) {
  // 차량 화면에서 누르면 ScrollEffects가 보고 있는 차 이름을 문장에 넣는다 (data-wa)
  const tag = text ? undefined : "";
  const href = whatsappHref(site.contact.whatsapp, text ?? `Hello ${site.name}, I'm interested in buying a car from Korea.`);
  if (variant === "float") {
    return (
      <a href={href} data-wa={tag} className="wa-float" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
        <WhatsAppIcon />
        <span className="wa-float__text">WhatsApp</span>
      </a>
    );
  }
  return (
    <a href={href} data-wa={tag} className={variant === "compact" ? "btn btn--wa btn--sm" : "btn btn--wa"} target="_blank" rel="noopener">
      <WhatsAppIcon /> {label}
    </a>
  );
}
