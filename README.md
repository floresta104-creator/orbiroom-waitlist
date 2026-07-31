# 오르비룸(Orbiroom) 랜딩페이지

AI 자기관찰 서비스 오르비룸의 서비스 소개 랜딩페이지입니다.
방문자가 스크롤을 내리기 전에 이미 한 번 체험을 마치도록 설계했습니다.

빌드 단계가 없는 순수 HTML / CSS / JavaScript 프로젝트입니다.
`index.html` 하나를 열면 그대로 동작합니다.

## 주요 기능

- **1막 관측실 체험** — 스탠드 점등 → 관측 자리 살펴보기 → 노트북 열기 →
  한 문장 입력 → 사건·감정·생각·몸의 신호·자기보호 방식 다섯 항목으로 정리 →
  프린터 출력 → 책장 보관
- **2막 설명** — 문제 제기, 정리 방식 데모, 다섯 개 핵심 기능 탭, 감정 궤도
- **3막 앱 세계** — 일곱 개의 문 카드 덱(스크롤에 따라 한 장씩 넘어감),
  프롬프트 커뮤니티, 안전 경계, 요금, FAQ, 이메일 사전 신청
- **이메일 사전 신청** — Supabase `waitlist` 테이블에 실제로 저장
- **WebGL 레이어(three.js)** — 관측실 셰이더. 실패하면 CSS 버전으로 조용히 내려감
- **반응형** — 모바일 가로 스크롤 없음
- **접근성** — `prefers-reduced-motion` 존중, 결과 메시지에 `aria-live`

## 실행 방법

### 로컬 서버로 열기 (권장)

```
열기.bat 실행
```

`http://127.0.0.1:4321/index.html` 이 자동으로 열립니다. node만 있으면 됩니다.

직접 서버를 띄우려면:

```
node serve.js
```

### 파일을 직접 열면 안 되는 이유

`index.html`을 더블클릭해서 `file://`로 열면 브라우저가 같은 폴더의 이미지도
다른 출처로 취급합니다. WebGL이 그 이미지를 텍스처로 거부하기 때문에
관측실 셰이더가 통째로 꺼지고 CSS 폴백만 보입니다.
그 상태에서는 화면 아래에 안내가 뜹니다.

## 이메일 수집 기능

### 동작

1. 방문자가 이메일을 입력하고 수집 동의 체크박스를 체크합니다
2. 형식 검사 → 동의 검사 → 앞뒤 공백 제거 → 소문자 정규화
3. Supabase `waitlist` 테이블에 INSERT
4. 결과 메시지 표시

제출 중에는 버튼이 비활성화되어 중복 클릭이 막힙니다.

### 메시지

| 상황 | 메시지 |
|---|---|
| 성공 | 신청이 완료되었습니다. 소식이 준비되면 알려드릴게요. |
| 중복 | 이미 신청된 이메일입니다. |
| 이메일 형식 오류 | 올바른 이메일 주소를 입력해 주세요. |
| 동의 안 함 | 이메일 수집 및 이용에 동의해 주세요. |
| 일반 오류 | 신청 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요. |
| 설정 누락 | 이메일 신청 기능의 연결 설정을 확인해 주세요. |

중복은 `email` 컬럼의 unique 제약 위반(`23505` / HTTP 409)으로 판별합니다.
데이터베이스 원문 오류는 화면에 노출하지 않고 콘솔에만 최소한으로 남깁니다.

### 개인정보 수집 안내

폼 아래에 수집 항목, 수집 목적, 보관 기간을 표시합니다.
동의 체크박스를 체크하지 않으면 저장되지 않습니다.

- 수집 항목: 이메일 주소
- 수집 목적: 서비스 출시 및 관련 소식 안내
- 보관 기간: 안내 목적을 다하거나, 삭제를 요청할 때까지
- 안내 목적 외에는 사용하지 않고, 다른 곳에 제공하지 않습니다

## Supabase 연결 방식

설정은 `index.html` 상단의 `window.APP_CONFIG`에 있습니다.

```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://yftabwwidjajkapzcfza.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_...",
  SUPABASE_TABLE: "waitlist"
};
```

폼 로직은 `js/waitlist.js`에 있습니다.
`@supabase/supabase-js` v2를 ESM CDN에서 불러와 클라이언트를 만들고,
CDN을 불러오지 못하면 REST 엔드포인트로 직접 INSERT합니다.
어느 경로든 브라우저에서 SELECT는 하지 않습니다.

### supabase-setup.sql 실행 방법

1. Supabase Dashboard → 왼쪽 메뉴 **SQL Editor**
2. **New query**
3. `supabase-setup.sql` 내용을 붙여넣고 **Run**

여러 번 실행해도 되도록 `if not exists`와 `drop policy if exists`를 썼습니다.

### RLS와 INSERT 전용 정책

`waitlist` 테이블은 RLS를 켠 상태입니다.

- `anon`과 `authenticated`에게서 모든 권한을 회수한 뒤 **INSERT만** 부여
- INSERT 정책만 만들고 SELECT / UPDATE / DELETE 정책은 만들지 않음
- RLS가 켜져 있고 정책이 없으면 그 동작은 전부 거부됨

그래서 publishable key가 브라우저에 노출되어도 신청자 목록은 읽히지 않습니다.
이 설정을 건너뛰면 누구나 목록을 가져갈 수 있으니 배포 전에 반드시 실행해야 합니다.

### 수집된 이메일 확인 방법

Supabase Dashboard → **Table Editor** → `waitlist`

- `email`과 `created_at` 컬럼으로 신청 내역 확인
- 행 개수가 신청자 수
- 우측 상단에서 CSV로 내려받아 엑셀에서 열 수 있음

신청 건수는 브라우저에 공개하지 않습니다. 대시보드에서만 확인합니다.

## Vercel Drop 배포 방법

1. [vercel.com](https://vercel.com) 로그인
2. [vercel.com/drop](https://vercel.com/drop) 접속
3. `한희정-미션5.zip` 업로드
4. 배포 계정 선택 → 프로젝트 이름 입력 → **Deploy**
5. 생성된 URL을 시크릿 창에서 열어 확인

ZIP 최상위에 `index.html`이 바로 있어야 합니다. 별도 빌드 설정은 필요 없습니다.

Vercel Drop을 다시 실행하면 새 URL이 생깁니다. 마지막으로 정상 동작한 URL을 제출하세요.

## 파일 구조

```
index.html              페이지 전체 (마크업 · 스타일 · 체험 스크립트)
js/waitlist.js          이메일 사전 신청 (Supabase)
assets/                 이미지 (webp / png)
supabase-setup.sql      테이블 · RLS · 정책
serve.js                로컬 개발 서버 (의존성 없음)
열기.bat                로컬 서버 실행 + 브라우저 열기
README.md
```

## 보안 주의사항

**프런트엔드에 절대 넣지 말아야 하는 값**

- `service_role` key — RLS를 무시합니다. 노출되면 테이블 전체를 읽고 지울 수 있습니다
- secret key
- 데이터베이스 비밀번호
- 개인 access token

이 저장소에 포함된 키는 publishable key 하나뿐이며, 브라우저 공개용입니다.
다만 publishable key만으로도 RLS가 없으면 데이터가 새어 나가므로,
**`supabase-setup.sql`을 실행해 RLS를 켜는 것이 이 기능의 실제 보안선**입니다.

키가 유출됐다고 판단되면 Supabase Dashboard → Settings → API에서 키를 회전하고
`window.APP_CONFIG` 값을 갱신하세요.
