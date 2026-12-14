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

## 3. 문의 알림 (이메일 + 카카오톡)

문의가 들어오면 응답 직후 백그라운드로 알림을 보낸다. 설정한 채널만 동작한다.
알림이 실패해도 문의 내용은 Vercel → 프로젝트 → **Logs**에서 `[inquiry]`로 검색하면 남아 있다.
발송 결과도 Logs에 `[notify:email] sent` / `[notify:kakao] FAILED` 처럼 남는다.

### 3-1. 이메일 – Resend (무료: 하루 100통)

1. https://resend.com 가입 → **API Keys** → Create API Key (권한: Sending access)
2. Vercel 환경변수
   - `RESEND_API_KEY` = 발급한 키 (`re_`로 시작)
   - `INQUIRY_EMAIL_TO` = 받을 주소 (여러 명은 쉼표로)
3. **도메인 인증 전**에는 보내는 주소가 `onboarding@resend.dev`이고, **Resend 가입 이메일로만** 받을 수 있다.
   다른 주소로 받거나 스팸함을 피하려면: Resend → Domains → 내 도메인 추가 → 안내된 DNS 레코드 등록 →
   `INQUIRY_EMAIL_FROM` = `Korea Auto Export <inquiry@내도메인.com>`
4. 받은 메일에서 **답장**하면 고객에게 바로 간다 (Reply-To = 고객 이메일).

### 3-2. 카카오톡 – 알림톡 (솔라피 경유, 건당 약 10원 안팎)

알림톡은 카카오 정책상 **카카오톡 채널 + 검수 받은 템플릿**이 있어야 보낼 수 있다 (검수 보통 1~3영업일).

1. **카카오톡 채널** 만들기: https://center-pf.kakao.com → 새 채널 → **비즈니스 채널 인증**(사업자등록증)
2. **솔라피** 가입: https://solapi.com → 충전(선불)
   - **발신번호 등록** (회사 전화/휴대폰, 본인인증) → `SOLAPI_SENDER`
   - **카카오 채널 연동**: 카카오 알림톡 → 채널 연동 → 검색용 아이디(@채널) 입력 → 발급된 `pfId` → `KAKAO_PF_ID`
   - **API Key 발급**: 개발/연동 → API Key → `SOLAPI_API_KEY`, `SOLAPI_API_SECRET`
3. **템플릿 등록 → 검수 요청** (솔라피 → 알림톡 템플릿). 아래 문구를 그대로 쓰면 코드와 변수가 맞는다:

   ```
   [Korea Auto Export] 새 문의 접수

   고객: #{name} (#{country})
   차량: #{vehicle}
   제목: #{subject}
   연락처: #{contact}

   관리자 이메일에서 상세 내용을 확인하세요.
   ```
   - 카테고리: 기타 / 알림 성격(정보성) 
   - 승인되면 템플릿 ID → `KAKAO_TEMPLATE_ID`
4. `KAKAO_NOTIFY_TO` = 알림 받을 휴대폰 번호 (여러 명은 쉼표로, 예: `010-1234-5678,010-9876-5432`)
5. 알림톡이 실패하면(카카오톡 미사용 번호 등) 같은 내용이 **문자(SMS/LMS)로 자동 대체 발송**된다.

### 3-3. 기타 웹훅 (선택)

`INQUIRY_WEBHOOK_URL`에 Make·Zapier·n8n·Slack 웹훅 주소를 넣으면 JSON으로도 전달된다.

환경변수를 넣은 뒤 **Redeploy**를 해야 적용된다.

## 4. 도메인 연결

Vercel → 프로젝트 → Settings → **Domains** → 도메인 입력 → 안내대로 DNS(A/CNAME) 설정.
`www`와 루트 도메인 중 하나를 대표로 정하고 나머지는 Vercel에서 **Redirect**로 지정한다 (seobuk.org의 www 중복 문제 예방).
연결 후 `NEXT_PUBLIC_SITE_URL`을 대표 주소로 바꾸고 Redeploy.

## 5. 배포 후 확인

- `/robots.txt`, `/sitemap.xml` 이 대표 도메인 주소로 나오는지
- 차량 상세 페이지에서 문의 폼 → 웹훅으로 도착하는지
- Google Search Console에 도메인 등록 → 사이트맵 제출
