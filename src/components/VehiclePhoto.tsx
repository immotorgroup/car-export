import Image from "next/image";

interface Props {
  src?: string;
  alt: string;
  label: string;
  priority?: boolean;
  sizes?: string;
}

/**
 * 차량 사진.
 * - 내부 경로(/...)의 사진: next/image가 리사이즈·WebP/AVIF 변환
 * - 외부 재고 API의 사진: 지연 로딩되는 일반 img (원본 서버에서 바로 받음)
 * - 사진 없음: 가벼운 SVG 플레이스홀더
 */
export function VehiclePhoto({ src, alt, label, priority, sizes = "(max-width: 640px) 100vw, 300px" }: Props) {
  if (src?.startsWith("/")) {
    return (
      <div className="photo">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} style={{ objectFit: "cover" }} />
      </div>
    );
  }
  if (src && /^https:\/\//.test(src)) {
    return (
      <div className="photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          referrerPolicy="no-referrer"
          className="photo__img"
        />
      </div>
    );
  }
  return (
    <div className="photo photo--empty" role="img" aria-label={alt}>
      <svg viewBox="0 0 64 32" aria-hidden="true" width="64" height="32">
        <path
          d="M6 24h4a5 5 0 0 0 10 0h24a5 5 0 0 0 10 0h4v-7l-6-2-8-7H20l-8 7-6 2z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span className="notranslate" translate="no">{label}</span>
    </div>
  );
}
