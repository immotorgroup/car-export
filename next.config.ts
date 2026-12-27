import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// 외부 스크립트(GA, 채팅 등)를 붙일 때는 해당 도메인만 여기에 추가한다.
const csp = [
  "default-src 'self'",
  // 언어 변경(구글 번역 위젯)
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://translate.google.com https://translate.googleapis.com https://translate-pa.googleapis.com`,
  "style-src 'self' 'unsafe-inline' https://www.gstatic.com",
  // 외부 재고 API의 차량 사진(https)을 표시하기 위해 https: 허용
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "connect-src 'self' https://translate.googleapis.com https://translate-pa.googleapis.com",
  "frame-src https://translate.google.com https://translate.googleapis.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
