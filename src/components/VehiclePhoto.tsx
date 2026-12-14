import Image from "next/image";

interface Props {
  src?: string;
  alt: string;
  label: string;
  priority?: boolean;
  sizes?: string;
}

/**
 * 차량 사진. 사진이 없으면 가벼운 SVG 플레이스홀더를 그린다.
 * 실제 사진이 들어오면 next/image가 리사이즈·WebP/AVIF 변환·지연 로딩을 처리한다.
 */
export function VehiclePhoto({ src, alt, label, priority, sizes = "(max-width: 640px) 100vw, 300px" }: Props) {
  if (src) {
    return (
      <div className="photo">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} style={{ objectFit: "cover" }} />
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
      <span>{label}</span>
    </div>
  );
}
