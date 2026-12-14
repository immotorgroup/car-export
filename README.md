# Korea Auto Export (가칭) — 중고차 수출 사이트

seobuk.org 분석에서 나온 단점을 보완해 처음부터 다시 만든 사이트입니다.
디자인(이미지·색·폰트)은 기능 개발이 끝난 뒤 입힐 예정이라, 지금은 깔끔한 기본 스타일만 들어 있습니다.

## 실행

```bash
npm install
cp .env.example .env.local   # 값 수정
npm run dev                  # http://localhost:3000
npm run build && npm start   # 운영 모드
```

## 기술 구성

- Next.js 16 (App Router, 서버 렌더링) + TypeScript + React 19
- zod: 검색 조건·문의 폼 입력 검증
- 외부 스크립트 없음 (jQuery, 슬라이더, 채팅 위젯 없음)

## 구조

```
src/
  app/
    page.tsx                    홈 (빠른 검색, 제조사/차종/예산별, 최신 매물)
    cars/page.tsx               차량 검색 (필터 조합)
    cars/[make]/page.tsx        제조사 랜딩   /cars/hyundai
    cars/[make]/[model]/page.tsx 모델 랜딩    /cars/hyundai/palisade
    vehicle/[slug]/page.tsx     차량 상세     /vehicle/ka10001-2023-genesis-g70-standard
    how-it-works, about, contact
    actions/inquiry.ts          문의 접수 (서버 액션)
    sitemap.ts, robots.ts
  lib/
    catalog.ts      제조사·모델·필터 열거값
    inventory.ts    재고 데이터 + 검색 (지금은 시드 600대 → 나중에 DB로 교체)
    search-url.ts   검색 조건 파싱·정규화·URL 생성
    search-page.tsx 검색 결과 화면 + 메타데이터 정책
    form-token.ts   문의 폼 서명 토큰
  components/       검색폼, 차량카드, 페이지네이션, 문의폼 등
```

## seobuk.org 단점 → 이 사이트의 해결

| seobuk.org 문제 | 해결 |
|---|---|
| 모든 페이지 canonical = 홈 | 페이지마다 자기 canonical. 필터 조합은 `noindex,follow` + 대표 랜딩으로 canonical |
| 모든 페이지 title/description 동일, H1 비어 있음 | 페이지별 title·description·H1 자동 생성 (예: "Hyundai Palisade for export") |
| www / non-www 혼용, 사이트맵 불일치 | `NEXT_PUBLIC_SITE_URL` 하나로 canonical·사이트맵·OG 통일 (www 리다이렉트는 호스팅에서 설정) |
| 사이트맵이 빈 파라미터 검색 URL 5,000개 | 사이트맵 = 고정 페이지 + 제조사/모델 랜딩 + 차량 상세만 |
| 지저분한 검색 URL | 빈 값·순서·잘못된 값을 정리해 308 리다이렉트 (`/cars?make=kia` → `/cars/kia`) |
| 구조화 데이터 없음 | `Car`+`Offer`(상세), `BreadcrumbList`, `AutoDealer`+`SearchAction`(전역) |
| 별도 모바일 사이트(m.), 안드로이드 width=1500, 확대 금지 | 반응형 단일 사이트, 확대 허용, 모바일에선 필터 접힘 |
| 요청 190건·동기 스크립트·no-cache | 서버 렌더링 HTML, 클라이언트 JS 최소(셀렉트 연동·폼만), 사진은 next/image(지연로딩·WebP/AVIF) |
| 문의 폼 스팸 방지 없음 | 서버 액션(Origin 검사) + 허니팟 + 서명 타임스탬프(3초 미만/2시간 초과 거부) + IP 요청 제한 + zod 검증 |
| jQuery 3.4.1(취약점), 버전 미고정 CDN | 외부 라이브러리 없음, 의존성 고정(package-lock) |
| 관리자 주소 노출, 보안 헤더 부족 | 공개 페이지에 관리자 링크 없음, CSP·HSTS·nosniff·Referrer-Policy 등 적용 |
| 이미지 alt 누락 | 모든 차량 이미지에 차량명 alt |

## 다음 단계 (TODO)

1. **실제 재고 연결** — `lib/inventory.ts`의 `loadInventory()`/`searchVehicles()`를 DB(PostgreSQL 등) 또는 재고 API로 교체. 재고가 많아지면 DB 쿼리로 필터·정렬·페이지 처리.
2. **차량 사진** — `Vehicle.photos`에 URL을 넣으면 자동 표시. 외부 이미지 서버는 `next.config.ts`의 `images.remotePatterns`와 CSP `img-src`에 추가. 상세 페이지 갤러리.
3. **관리자 화면** — 매물 등록/수정/판매완료, 문의 목록 (인증 필수, 별도 경로·IP 제한).
4. **문의 알림** — 지금은 `data/inquiries.jsonl` 파일 저장. 이메일/텔레그램/CRM 연동.
5. **다국어** — 스페인어(중남미)·러시아어·아랍어 등 주요 바이어 국가 언어, `hreflang`.
6. **판매 완료 차량** — 410 응답 또는 "Sold" 표시 + 비슷한 차량 추천.
7. **분석** — GA4/GTM 추가 시 CSP에 도메인 추가, 동의 배너.
8. **디자인** — `globals.css`의 `:root` 변수(색·폰트·간격)부터 교체.
9. 사이트 설정 — `src/lib/site.ts`의 회사명·연락처·주소 수정.
