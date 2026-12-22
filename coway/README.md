# 코웨이 파트너 안내 서브사이트 (`/coway/`)

`coway-partner-site`의 정적 사이트(`index.html`, `style.css`, `app.js`)와
월별 갱신용 원본 데이터(`data/products.json`, `data/faqs.json`),
생성 스크립트(`build.mjs`)를 그대로 보관합니다.
`scripts/publish-subsites.mjs`가 빌드 마지막에 `index.html`, `style.css`,
`app.js`만 `dist/coway/`로 복사합니다.

## 월별 갱신

1. `coway/data/products.json`, `coway/data/faqs.json`를 수정합니다.
   - `partner_url`은 실제 코웨이 파트너스 링크(`https://cowayshare.onelink.me/0RpM/...`)가
     확인되기 전까지 `null`로 둡니다. 임의의 URL을 넣지 마세요.
2. 저장소 루트에서 `node coway/build.mjs`를 실행해 `coway/index.html`을 다시
   생성합니다. (금지 키워드가 들어가면 스크립트가 실패합니다.)
3. PR 후 `npm run build` — `publish-subsites.mjs`가 금지 키워드
   (`지원금`, `렌탈지원금`, `현금지급`, `사은품`, `페이백`)와 보험↔코웨이
   교차 홍보 문구가 없는지 다시 검사합니다.

## 메모

- canonical / `og:url`: `https://pagero.kr/life/coway/`
- 상단에는 생활비서 통합 메뉴(`<nav class="main-nav">`, 10개 항목)를 그대로 두고
  `코웨이` 항목만 `aria-current="page"`로 표시합니다. 메뉴의 모든 `href`는 루트 기준
  경로(`/`, `/today/`, …)라서 `*.pages.dev/coway/`와 `pagero.kr/life/coway/` 프록시
  재작성(`/life/…`)에서 모두 동작합니다.
- 이 페이지는 코웨이 공식 홈페이지가 아니며, 보험 서브사이트(`/insurance/`)와
  아무런 결합 할인·교차 홍보 문구가 없습니다. `scripts/publish-subsites.mjs`는
  통합 메뉴 블록을 제외한 코웨이 자산 전체에서 보험 관련 문구를 금지합니다.
