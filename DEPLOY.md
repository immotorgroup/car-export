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
| `NEXT_PUBLIC_SITE_URL` | 도메인 연결 후 | 비워 두면 `https://www.im-car.com` 을 쓴다. 도메인을 바꿀 때만 넣는다 |
| `ADMIN_PASSWORD` | 매물 등록 쓸 때 | 관리자 비밀번호 10자 이상 (아래 2-1) |
| `INVENTORY_PROVIDER` | XAPI 쓸 때 | `xapi` (기본값 `seed` = 자체 등록 매물, 없으면 샘플 600대) |
| `XAPI_KOREA_API_KEY` | 실매물 쓸 때 | XAPI Korea 키 |
| `PRICE_KRW_PER_USD` / `PRICE_MARKUP_PCT` / `PRICE_FIXED_FEE_KRW` | 실매물 쓸 때 | 수출가 계산 규칙 |

환경변수를 바꾼 뒤에는 Vercel → Deployments → 최신 배포 → **Redeploy** 해야 적용된다.

## 2-1. 실제 매물 등록 켜기 (`/admin`, 딜러 링크)

1. Vercel → `car-export` 프로젝트 → **Storage** → **Create** → **Blob** → 접근 방식 **Private** → 이 프로젝트에 연결
   - 만든 뒤에는 Private/Public을 바꿀 수 없다. Public으로 만들었으면 새로 만든다.
2. Settings → **Environment Variables** → `ADMIN_PASSWORD` = 관리자 비밀번호 (10자 이상)
3. Deployments → 최신 배포 → **Redeploy**
4. `/admin` 접속 → 로그인 → "딜러 링크 만들기" → 링크를 딜러에게 전송

- 딜러가 올린 차는 **승인 대기**로 들어온다. 관리자가 수출가(FOB USD)를 정하고 승인해야 사이트에 나온다.
- 1대라도 게시되면 예시 차량은 모두 사라진다. 그 뒤에는 모두 팔려도 예시로 돌아가지 않고, 빈 목록에는 "원하는 차를 찾아 드립니다" 안내가 나온다.
- 등록 양식 맨 위에 차대번호를 넣으면 제조사·모델·연식을 채운다 (`src/lib/stock/vin.ts`, 외부 조회 없음). 승인한 차가 쌓이면 앞 8자리가 같은 차의 배기량·연료·구동·인승도 채운다. 틀린 규칙은 이 파일의 표에서 고친다.
- 차량번호 조회, 사고 이력, 세부 등급, 최초 등록일은 카히스토리 같은 유료 조회 서비스와 계약해야 자동으로 가져올 수 있다.
- 같은 차대번호는 두 번 등록할 수 없다. 전손·침수 등 특이정보와 최초 등록 연월은 손님 화면에 나온다.
- 희망가·차량번호·할인 가능액·딜러 연락처·메모는 손님 화면에 나오지 않는다 (`toPublicVehicle`).
- **차대번호는 차량 상세 화면에 공개한다.** 사진 속 차대번호도 가리지 않는다. 번호판만 가린다. 블로그에는 차대번호를 올리지 않는다 (대표 결정).
- 매물 목록은 저장소의 `stock/db.json`, 사진은 `photos/`에 있다.
- 무료(Hobby) 플랜의 저장소 한도는 월 1GB·쓰기 2,000회다. 사진 1장이 쓰기 1회라서 한 대에 60장씩 올리면 한 달에 30대 정도가 한계다. 한도를 넘으면 30일 동안 멈춘다. Hobby는 비상업용 플랜이다.
- 관리자 비밀번호를 바꾸면 기존 로그인은 모두 풀린다.

## 3. 문의 알림 (이메일)

문의가 들어오면 알림을 보내고, 도착이 확인된 뒤에 손님에게 "감사합니다"를 보여 준다. 설정한 채널만 동작한다.
알림이 두 번 다 실패하면 매물 저장소의 `stock/inquiries.json`에 남기고 `/admin` 맨 위에 "메일로 못 보낸 문의"로 보여 준다.
문의 내용은 Vercel → 프로젝트 → **Logs**에서 `[inquiry]`로 검색해도 볼 수 있다.
발송 결과도 Logs에 `[notify:email] sent` 또는 `[notify:email] FAILED`로 남는다.

### 3-1. 이메일 – Resend (무료: 하루 100통)

1. https://resend.com 가입 → **API Keys** → Create API Key (권한: Sending access)
2. Vercel 환경변수
   - `RESEND_API_KEY` = 발급한 키 (`re_`로 시작)
   - `INQUIRY_EMAIL_TO` = 받을 주소 (여러 명은 쉼표로)
3. **도메인 인증 전**에는 보내는 주소가 `onboarding@resend.dev`이고, **Resend 가입 이메일로만** 받을 수 있다.
   다른 주소로 받거나 스팸함을 피하려면: Resend → Domains → 내 도메인 추가 → 안내된 DNS 레코드 등록 →
   `INQUIRY_EMAIL_FROM` = `Korea Auto Export <inquiry@내도메인.com>`
4. 받은 메일에서 **답장**하면 고객에게 바로 간다 (Reply-To = 고객 이메일).

### 3-2. 기타 웹훅 (선택)

`INQUIRY_WEBHOOK_URL`에 Make·Zapier·n8n·Slack 웹훅 주소를 넣으면 JSON으로도 전달된다.

환경변수를 넣은 뒤 **Redeploy**를 해야 적용된다.

## 4. 도메인 연결

Vercel → 프로젝트 → Settings → **Domains** → 도메인 입력 → 안내대로 DNS(A/CNAME) 설정.
`www`와 루트 도메인 중 하나를 대표로 정하고 나머지는 Vercel에서 **Redirect**로 지정한다 (seobuk.org의 www 중복 문제 예방).
대표 주소는 `https://www.im-car.com` 이며(`im-car.com`은 Vercel이 www로 넘긴다) `src/lib/site.ts`의 `MAIN_URL`에 적혀 있다. 다른 도메인으로 바꿀 때만 그 값을 고치거나 `NEXT_PUBLIC_SITE_URL`을 넣고 Redeploy.
$50 쿠폰 번호는 처음 주소(`car-export-one.vercel.app`)로 만들어져 있으니 `src/lib/promo.ts`의 그 글자는 바꾸지 않는다.

## 5. 배포 후 확인

- `/robots.txt`, `/sitemap.xml` 이 대표 도메인 주소로 나오는지
- 차량 상세 페이지에서 문의 폼 → 웹훅으로 도착하는지
- Google Search Console에 도메인 등록 → 사이트맵 제출

## 세일즈 기능 설정 (선택)

| 변수 | 설명 | 기본값 |
|---|---|---|
| `NEXT_PUBLIC_BLOG_URL` | 워드프레스 블로그 주소. 메뉴 "Blog"와 홈 최신 글에 사용. 빈 값이면 숨김 | https://immotorexport.wordpress.com |
| `PROMO_AMOUNT_USD` | 회원가입 쿠폰 금액 (상단 띠배너·가입 페이지) | 50 |
| `AUCTION_DEPOSIT_USD` | 경매 대행 보증금 (USD) | 5000 |
| `FX_API_URL` | 실시간 USD/KRW 환율 API. `PRICE_KRW_PER_USD`를 설정하면 실시간 대신 고정 환율을 쓰고, 상단 표시·가격 계산 모두 같은 환율 | open.er-api.com |

- 실제 매물을 한 번도 게시하지 않아 예시 재고가 나올 때는 차량마다 "Example" 표시가 붙고 차량 페이지가 검색엔진에서 빠집니다.
- 방문자 통계: Vercel → 프로젝트 → **Analytics** → **Enable**. 쿠키를 쓰지 않아 동의 창이 필요 없습니다 (`src/components/VisitStats.tsx`).
- 나라별 수입 규정 안내: `src/lib/import-rules.ts` (규정이 바뀌면 이 표를 고칩니다)
- 개인정보 안내문: `src/app/privacy/page.tsx`
- 목적지별 예상 운임·검사비·보험료율: `src/lib/shipping.ts` 의 표를 실제 선사 견적으로 수정하세요.
- 회원가입·딜 알림 신청은 문의와 같은 이메일(INQUIRY_EMAIL_TO)로 전달됩니다.
