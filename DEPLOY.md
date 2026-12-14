# 배포 가이드 (Vercel)

## 1. Vercel에 올리기 (5분)

1. https://vercel.com/signup 에서 **GitHub 계정으로** 가입/로그인
2. https://vercel.com/new 에서 `immotorgroup/car-export` 저장소 **Import**
   - 목록에 없으면 "Adjust GitHub App Permissions"에서 저장소 접근 허용
3. Framework Preset은 **Next.js**로 자동 인식됨 – 그대로 둔다
4. **Environment Variables**에 아래 값을 넣는다 (최소 1개만 있어도 배포는 된다)
5. **Deploy** 클릭 → 1~2분 뒤 `https://car-export-xxxx.vercel.app` 주소가 생긴다

이후 GitHub `main`에 커밋이 올라가면 자동으로 다시 배포된다.

## 2. 환경변수

| 이름 | 필수 | 값 |
|---|---|---|
| `INQUIRY_SECRET` | 권장 | 아무 긴 무작위 문자열 (예: 비밀번호 생성기로 40자) – 문의 폼 스팸 방지 |
| `INQUIRY_WEBHOOK_URL` | 권장 | 문의를 받을 웹훅 주소 (아래 3번) |
| `NEXT_PUBLIC_SITE_URL` | 도메인 연결 후 | `https://www.내도메인.com` – 비워 두면 Vercel 기본 주소를 자동 사용 |
| `INVENTORY_PROVIDER` | 실매물 쓸 때 | `xapi` (기본값 `seed` = 샘플 600대) |
| `XAPI_KOREA_API_KEY` | 실매물 쓸 때 | XAPI Korea 키 |
| `PRICE_KRW_PER_USD` / `PRICE_MARKUP_PCT` / `PRICE_FIXED_FEE_KRW` | 실매물 쓸 때 | 수출가 계산 규칙 |

환경변수를 바꾼 뒤에는 Vercel → Deployments → 최신 배포 → **Redeploy** 해야 적용된다.

## 3. 문의 받기

Vercel은 서버에 파일을 남기지 않으므로 문의는 **웹훅**으로 받는다.
`INQUIRY_WEBHOOK_URL`을 설정하지 않으면 문의 내용은 Vercel → 프로젝트 → **Logs**에서 `[inquiry]`로 검색해야만 볼 수 있다.

웹훅 예시 (코딩 없이):
- **Make.com**: Scenario → Webhooks "Custom webhook" → 주소 복사 → 다음 모듈로 Gmail/Telegram/Slack 전송
- **Slack**: Incoming Webhook 주소 (메시지 형식은 Make 등을 거치는 편이 보기 좋다)

## 4. 도메인 연결

Vercel → 프로젝트 → Settings → **Domains** → 도메인 입력 → 안내대로 DNS(A/CNAME) 설정.
`www`와 루트 도메인 중 하나를 대표로 정하고 나머지는 Vercel에서 **Redirect**로 지정한다 (seobuk.org의 www 중복 문제 예방).
연결 후 `NEXT_PUBLIC_SITE_URL`을 대표 주소로 바꾸고 Redeploy.

## 5. 배포 후 확인

- `/robots.txt`, `/sitemap.xml` 이 대표 도메인 주소로 나오는지
- 차량 상세 페이지에서 문의 폼 → 웹훅으로 도착하는지
- Google Search Console에 도메인 등록 → 사이트맵 제출
