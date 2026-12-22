# 보험 서브사이트 (`/insurance/`)

`pc9839a-lgtm/boheomplay` (commit `804e36a`, 보험플레이)의 **정적 프런트엔드**를
생활비서(`life-pagero`) 안으로 합친 사본입니다. `scripts/publish-subsites.mjs`가
빌드 마지막에 이 폴더의 정적 파일을 `dist/insurance/`로 복사합니다.

## 포함된 정적 파일

- `index.html` — 보험 질문 게시판 홈
- `about/`, `contact/`, `privacy/`, `terms/`, `insurance-notice/`, `admin/`
- `assets/css/*.css`, `assets/js/*.js`

`boheomplay`의 `functions/`, `content/`, `og-b64/`, `_headers`, `_redirects`,
`robots.txt`, `404.html`은 이 정적 번들에 포함하지 않았습니다(아래 미이식 항목 참고).
루트 `404.html`은 생활비서의 404 페이지가 그대로 사용됩니다.

## 경로·메타 수정 사항

- 모든 루트 상대 경로(`/assets/...`, `/q/...`, `/api/...`, `/privacy/`, `/` 등)를
  `/insurance/...` 아래로 옮겼습니다.
- `pagero.kr/life/` 프록시는 HTML의 루트 상대 속성만 `/life/` 접두어로 바꾸므로,
  JS가 호출하는 API·링크는 각 스크립트의 `BP_BASE`
  (`location.pathname.startsWith('/life/') ? '/life/insurance/' : '/insurance/'`)를
  붙여 계산합니다.
- canonical / `og:url` / Organization JSON-LD URL을
  `https://pagero.kr/life/insurance/...`로 맞췄습니다. `og:image`는 이전
  `boheomplay` OG 이미지 함수를 이식하기 전까지 생활비서 기본
  `https://pagero.kr/life/og-default.svg`를 사용합니다.
- 원래 `functions/_middleware.js`가 모든 페이지에 주입하던
  `compliance.js`·`agent-info.js`를 `index.html`에 정적으로 넣어 동의 체크박스와
  보험정보 이용안내 문구가 그대로 보이도록 했습니다.

## 아직 이식하지 않은 동적 기능 (갭)

`boheomplay`는 Cloudflare Pages Functions + KV에 의존합니다. 이 저장소에는
아직 해당 Functions가 없으므로 아래 요청은 404가 됩니다.

| 원래 경로 | 파일 | 필요한 것 |
|---|---|---|
| `/api/board-posts`, `/api/board-feed` | `functions/api/board-posts.js`, `board-feed.js` + `_board.js`, `_security.js` | KV 바인딩 `BOARD_POSTS` |
| `/api/admin-login`, `admin-check`, `admin-posts`, `admin-answer`, `admin-delete`, `admin-logout` | `functions/api/admin-*.js` + `_admin-auth.js` | 환경변수 `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, KV `BOARD_POSTS` |
| `/q/[slug]` | `functions/q/[slug].js` + `_qa-*.js`, `_extra-qa.js`, `_daily-questions.js`, `_render.js`, `_unified-question.js` | 질문 데이터 모듈 |
| `/board/[slug]`, `/insurance/[slug]`, `/case/[slug]`, `/company/`, `/company/[slug]`, `/product/`, `/product/[slug]` | `functions/board/`, `insurance/`, `case/`, `company/`, `product/` | 각 동적 렌더 함수 |
| `/sitemap.xml` | `functions/sitemap.xml.js` | 동적 sitemap |
| `/og-image` | `functions/og-image.js` + `og-b64/*` | OG 이미지 생성 |
| 전 페이지 보안 헤더·HTML 패치 | `functions/_middleware.js` | CSP·보안 헤더·GA4 주입 |

또한 `index.html`의 질문 등록 폼은 `/insurance/api/board-posts`로 POST하므로,
Functions 이식 전까지는 저장이 실패합니다. `assets/js/config.js`의 Google Apps
Script 백업 URL은 외부 절대 URL이라 그대로 남아 있습니다.

Functions를 이식할 때는 생활비서의 `functions/[[path]].js` 와 충돌하지 않도록
`functions/insurance/...` 경로로 옮기고, 위 표의 `/api/...`, `/q/...` 같은
내부 링크를 `/insurance/...` 기준으로 맞추면 됩니다. 생활비서 Cloudflare Pages
프로젝트에 KV 바인딩과 환경변수도 함께 추가해야 합니다.
