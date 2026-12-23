# 코웨이 파트너 안내 서브사이트 (`/coway/`)

`coway-partner-site`의 정적 사이트(`index.html`, `style.css`, `app.js`)와
월별 갱신용 원본 데이터(`data/products.json`, `data/faqs.json`),
생성 스크립트(`build.mjs`)를 그대로 보관합니다.
`scripts/publish-subsites.mjs`가 빌드 마지막에 `index.html`, `style.css`,
`app.js`와 `assets/`(품목 일러스트 7종 포함)를 `dist/coway/`로 복사합니다.

## 품목 일러스트

- `assets/icons/`의 7종 PNG(256×256, 투명 배경): `water`, `ice-water`, `air`, `bidet`,
  `mattress`, `massage`, `induction`.
- 홈(`index.html`)의 품목 타일 6개와 추천 카드(`app.js`)가 상대 경로 `assets/icons/...`로
  불러옵니다. 추천 카드는 모델명에 `얼음`이 있으면 `ice-water`, `인덕션`이면 `induction`,
  나머지는 `category` 기준(주방가전은 `induction`)으로 매칭합니다.
- 일러스트 파일이 빠지면 `coway/build.mjs`와 `scripts/publish-subsites.mjs`가 실패합니다.

## 월별 갱신

1. `coway/data/products.json`, `coway/data/faqs.json`를 수정합니다.
   - `partner_url`은 실제 코웨이 파트너스 링크만 넣습니다. 허용 형식은
     `https://cowayshare.onelink.me/0RpM/<단축코드>` 또는
     `https://m.coway.com/product/detail?prdno=<번호>&...&cw_namecard_id=mnwwgmwe&utm_campaign=20505870&...&userId=20505870&...&af_referrer_uid=1797858200809-8577917234752070223&...`
     (파트너 `userId=20505870`, `cw_namecard_id=mnwwgmwe`, `prdno` 일치까지 검증)입니다.
     확인된 링크가 없으면 `null`로 두고 임의의 URL이나 `tcode`를 만들지 마세요.
   - `monthly_fee`(36/60/72/84개월)는 공식몰에 공개된 월 렌탈료만 넣고 모르면 `null`로 둡니다.
     카드에서는 `null`인 약정 행을 숨기고, 비교표에서는 `—`로 표시합니다. 모든 약정이 비어 있으면
     공식 파트너 링크로 연결되는 `요금 상세 확인` 한 줄만 보여 줍니다. `확인 필요` 같은 미확정 문구는
     렌더링하지 않으며 `build.mjs`가 검사합니다.
     `total_fee`는 프로모션 반영 총액 등 공식몰 표기 총액이 `월 렌탈료 × 개월`과 다를 때만 넣는
     선택 필드이며, 3년·5년·6년·7년 외 약정(9년 등)은 `promo_note`에 적습니다.
   - `category`는 문진 6개 품목(`정수기`, `공기청정기`, `비데`, `매트리스`, `안마의자`, `주방가전`) 중 하나로 맞춥니다.
2. 저장소 루트에서 `node coway/build.mjs`를 실행해 `coway/index.html`, `coway/guide/index.html`을 다시
   생성합니다. (금지 키워드가 들어가면 스크립트가 실패합니다.)
3. PR 후 `npm run build` — `publish-subsites.mjs`가 금지 키워드
   (`지원금`, `렌탈지원금`, `현금지급`, `사은품`, `페이백`, `캐시백`)와 보험↔코웨이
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
