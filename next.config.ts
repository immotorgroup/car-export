import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// 외부 스크립트(GA, 채팅 등)를 붙일 때는 해당 도메인만 여기에 추가한다.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // 외부 재고 API의 차량 사진(https)을 표시하기 위해 https: 허용
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "connect-src 'self'",
  // 차량 영상 (손님이 재생을 누를 때만 연결한다)
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 사진은 내용이 바뀌지 않으므로 변환본을 오래 두고, 크기 종류를 줄여 변환 횟수(무료 플랜 월 5,000회)를 아낀다.
  images: { minimumCacheTTL: 31 * 24 * 60 * 60, imageSizes: [256, 384], deviceSizes: [640, 1080, 1600] },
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
      // 로고·회사 사진: 다시 올 때마다 묻지 않게 한다. 그림을 바꿀 때는 파일 이름도 바꾼다
      { source: "/:dir(brand|buyers|shipments|visits)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      // 회사 서류(PDF·사진): 브라우저의 PDF 보기 기능이 막히지 않게 한다. 이 주소는 PDF·JPG·PNG만 내보낸다
      { source: "/admin/doc/:name", headers: [{ key: "Content-Security-Policy", value: "script-src 'none'; form-action 'none'; frame-ancestors 'none'" }] },
      // 번호판 찾기 프로그램(WebAssembly)은 이 작업자 파일 안에서만 허용하고, 사이트 화면의 규칙은 그대로 둔다
      { source: "/plate/worker.js", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'" }] },
      { source: "/plate/:file(plate-640.onnx|ort.*)", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
    ];
  },
};

export default nextConfig;
