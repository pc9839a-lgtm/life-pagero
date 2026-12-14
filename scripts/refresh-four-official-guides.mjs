import fs from 'node:fs';
import path from 'node:path';

// Publisher source files below are intentionally resolved only AFTER the
// compressed content bundles have been hydrated. Three historical filenames
// are repurposed as newer published 2026 guides. Always guard by actual slug.
// This does not change PageRo SaaS, customer URLs, applications or ad code.
const ROOT=path.resolve('content/posts');
const REVIEW='2026-11-14';
const source=(name,url,checkedAt=REVIEW)=>({name,url,checkedAt});
const plans=[
  {
    file:'car/car-registration-certificate-reissue.json',
    slug:'car-registration-certificate-reissue',
    formerDate:'2026-10-13',
    sources:[
      source('자동차365 자동차등록증 재발급 신청·무료 인터넷 발급 안내','https://www.car365.go.kr/ccpt/cvlcpt/guid/detailGuidance.do?cvlcptCd=14'),
      source('정부24 자동차등록증 재발급·채널별 수수료·신청자격','https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=15000000338'),
      source('자동차365 자동차등록원부 등본/초본 발급은 별도 민원','https://www.car365.go.kr/ccpt/cvlcpt/guid/detailGuidance.do?cvlcptCd=15'),
    ],
    note:'## 2026년 11월 공식 확인: 재발급 수수료는 이용 채널에 따라 다릅니다\n\n[정부24 자동차등록증 재발급](https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=15000000338)은 인터넷 600원·방문 또는 우편 700원을 안내합니다. 반면 [자동차365 온라인 민원안내](https://www.car365.go.kr/ccpt/cvlcpt/guid/detailGuidance.do?cvlcptCd=14)는 **인터넷 발급·열람 무료**라고 안내합니다. 따라서 “온라인은 언제나 600원”이라고 일괄 판단하면 안 됩니다. 신청할 공식 서비스와 수령 방법을 구분하고 최종 발급 화면의 수수료를 확인하세요. [등록원부 발급·열람](https://www.car365.go.kr/ccpt/cvlcpt/guid/detailGuidance.do?cvlcptCd=15)은 등록증 재발급과 별도 서비스입니다. 공식 원문 확인일: 2026-11-14.',
  },
  {
    file:'support/support-application-documents.json',
    slug:'culture-card-2026',
    formerDate:'2026-11-03',
    sources:[
      source('문화누리카드 2026 지원대상·발급·재충전 공식 안내','https://www.mnuri.kr/munhwa/introduceNuri.do'),
      source('문화누리카드 잔액 사용·사용기한·취소 공식 안내','https://www.mnuri.kr/useOfCard/useInfo.do'),
    ],
  },
  {
    file:'support/government-support-search.json',
    slug:'energy-voucher-2026',
    formerDate:'2026-11-03',
    sources:[
      source('에너지바우처 세대별 지원금·지원기간 공식 안내','https://www.energyv.or.kr/info/support_info.do'),
      source('에너지바우처 신청대상·신청기간·신청방법 공식 안내','https://www.energyv.or.kr/info/apl_info.do'),
    ],
  },
  {
    file:'support/support-eligibility-check.json',
    slug:'earned-income-tax-credit-late-2026',
    formerDate:'2026-11-03',
    sources:[
      source('국세청 2025 귀속 근로·자녀장려금 소득·재산 신청요건','https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7783&mi=2449','2026-11-03'),
      source('국세청 2026.11.02 기한 후 신청 12월 1일 마감·95% 지급 공식 보도자료','https://www.nts.go.kr/nts/na/ntt/selectNttInfo.do?bbsId=1028&mi=2201&nttSn=1355806'),
    ],
    note:'## 2026년 11월 2일 국세청 보도자료로 마감일 재확인\n\n국세청은 **2025년 귀속 근로·자녀장려금 기한 후 신청을 2026년 12월 1일까지** 받는다고 공식 안내했습니다. 이 신청은 2026년 귀속 상반기 반기신청과 구별해야 합니다. 기한 후 신청으로 산정된 장려금에는 5% 감액(산정액의 95% 지급)이 적용될 수 있으며 심사 결과에 따라 실제 지급액이 달라집니다. 2027년 적용 예정인 소득요건 개편안을 이번 2025년 귀속분에 소급 적용해서는 안 됩니다. [국세청 공식 보도자료](https://www.nts.go.kr/nts/na/ntt/selectNttInfo.do?bbsId=1028&mi=2201&nttSn=1355806) (2026-11-14 확인).',
  },
  {
    file:'car/car-joint-ownership-change.json',
    slug:'car-joint-ownership-change',
    formerDate:'2026-07-16',
    sources:[
      source('법제처 생활법령 자동차 이전등록 대상·매매·증여·상속 기한','https://www.easylaw.go.kr/CSP/CnpClsMain.laf?ccfNo=1&cciNo=2&cnpClsNo=3&csmSeq=675&popMenu=ov'),
      source('자동차365 자동차 이전등록신청 대상과 공동명의·증여 예외','https://www.car365.go.kr/ccpt/cvlcpt/guid/detailGuidance.do?cvlcptCd=4'),
      source('자동차365 자동차 이전등록 신청서·양도증명서 서식','https://www.car365.go.kr/ccpt/cvlcpt/guid/documentView.do'),
    ],
    note:'## 2026년 11월 공식 확인: 공동명의 이전등록 기한과 서류\n\n[법제처 생활법령 이전등록 안내](https://www.easylaw.go.kr/CSP/CnpClsMain.laf?ccfNo=1&cciNo=2&cnpClsNo=3&csmSeq=675&popMenu=ov)는 일반 매매 15일, 증여 20일, 상속은 **상속개시일이 속한 달의 말일부터 6개월 이내**를 안내합니다. 기존 글의 상속 기산점을 실제 공식 문구에 맞춰 정정했습니다. [자동차365 이전등록 안내](https://www.car365.go.kr/ccpt/cvlcpt/guid/detailGuidance.do?cvlcptCd=4)에서 공동명의·증여 등 신청유형별 인터넷 가능 범위를, [서식 다운로드](https://www.car365.go.kr/ccpt/cvlcpt/guid/documentView.do)에서 이전등록신청서·자동차양도증명서를 확인할 수 있습니다. 지분 이전 방식, 취득세와 부가비용은 해당 등록관청에 최종 확인해야 합니다. (2026-11-14 확인)',
  },
];
const feeOriginal='정부24 민원 안내에서 자동차등록증 재교부 수수료는 방문·우편 신청 700원, 인터넷 신청 600원으로 안내되는 민원입니다.';
const feeUpdated='정부24 안내는 인터넷 신청 600원·방문 또는 우편 700원을 표시하지만, 자동차365 안내는 인터넷 발급·열람을 무료로 표시합니다. 어느 공식 채널에서 신청하는지 먼저 확인해야 합니다.';
const scenarioOriginal='인터넷 신청 수수료는 600원이고, 방문 신청 또는 방문 수령(후불)은 700원입니다.';
const scenarioUpdated='정부24 인터넷 신청 600원, 방문 또는 방문 수령(후불) 700원으로 안내됩니다. 자동차365의 인터넷 발급·열람은 무료로 안내되므로 신청 채널의 차이를 확인하세요.';
const keyOriginal='정부24 민원 안내 기준 수수료는 방문·우편 700원, 인터넷 600원이며 결제 직전 공식 화면의 금액을 확인해야 합니다.';
const keyUpdated='정부24는 인터넷 600원·방문 700원, 자동차365는 인터넷 발급·열람 무료로 안내하므로 채널별 실제 수수료를 확인하세요.';
function replaceFee(txt){
  return String(txt||'').replaceAll(feeOriginal,feeUpdated).replaceAll(scenarioOriginal,scenarioUpdated);
}
function replaceDeadline(txt){
  return String(txt||'').replace(/2026년\s*11월\s*30일/g,'2026년 12월 1일')
    .replace(/11월\s*30일까지/g,'12월 1일까지')
    .replace(/11\.30\.\s*까지/g,'12.1.까지');
}

const decemberReview = '2026-12-14';

function reviseReaderGuidance(post) {
  const [first, second, third] = post.series.parts;
  if (post.slug === 'culture-card-2026') {
    const useGuide = 'https://www.mnuri.kr/useOfCard/useInfo.do';
    post.title = '2026 문화누리카드 발급 종료·잔액 사용·결제취소';
    post.description = '2026년 문화누리카드 발급은 11월 30일 종료됐습니다. 기존 카드 잔액을 12월 31일까지 쓰는 방법과 결제취소 후 잔액을 확인하는 순서를 살펴보세요.';
    post.keyPoints[0] = '2026년 신규발급·재충전은 11월 30일 오후 6시 종료됐습니다.';
    post.keyPoints[2] = '이미 충전된 지원금은 12월 31일까지 사용할 수 있습니다. 결제를 취소했다면 실제 잔액 복원 여부를 확인하세요.';
    post.officialCta = {label:'문화누리카드 사용기한·취소 안내',href:useGuide};
    post.sources.push(source('문화누리카드 2026 발급 마감 시각 안내',
      'https://www.mnuri.kr/card/cardMain/cardIssue_step00.do', decemberReview));
    post.faqs[1].answer = '2026년 신규발급·재충전은 11월 30일 오후 6시 마감됐습니다. 12월 31일은 이미 받은 지원금의 사용 마감일입니다.';
    first.title = '신규 발급 종료와 기존 카드 사용 여부';
    first.description = post.description;
    first.keyPoints[1] = post.keyPoints[0];
    first.body = `2026년 문화누리카드 신규발급·재충전은 11월 30일 오후 6시 종료됐습니다. 기존 카드에 충전된 올해 지원금은 12월 31일까지 사용할 수 있습니다. 12월에 확인할 것은 신규발급 방법보다 이미 받은 금액이 카드에 남아 있는지, 이용하려는 곳에서 결제할 수 있는지입니다.

## 연말에 카드가 있는지와 결제 상태부터 확인

| 현재 상태 | 먼저 확인할 것 | 다음 행동 |
| --- | --- | --- |
| 카드가 없고 올해 발급도 받지 않음 | 2026년 발급 마감 | 다음 연도 공식 공고에서 대상과 발급일 확인 |
| 카드가 있고 지원금이 남음 | 카드 유효기간, 지원금 잔액, 공식 가맹점 | 사용기한 안에 결제하고 승인·잔액 확인 |
| 가맹점에서 결제를 취소함 | 취소전표와 지원금 잔액 | 취소 승인과 잔액 복원 시점을 따로 확인 |
| 카드가 분실되거나 결제되지 않음 | 카드 상태와 해당 가맹점의 등록 여부 | 문화누리카드 고객지원센터 또는 카드사에 확인 |

` + first.body.replace(/^[\s\S]*?(?=## )/, '')
    .replace('| 올해 처음 신청 | 수급 자격 → 발급기한 → 발급 방법 |','| 올해 발급하지 않음 | 2026년 발급 마감 → 후속 공고 확인 |');
    second.title = '2026년 발급·수령 절차 기록';
    second.description = '2월 2일~11월 30일 신청기간에 적용됐던 방문·온라인 수령과 재충전 채널을 정리했습니다.';
    second.keyPoints[0] = '이 절의 주민센터·온라인·ARS 경로는 접수기간에 적용됐던 안내입니다.';
    second.body = '## 종료된 2026년 발급기간에 적용된 절차\n\n이 절의 주민센터·온라인·ARS 절차는 접수기간 중 공지된 내용입니다. 지금은 기존 카드의 잔액과 결제 상태를 먼저 확인하세요.\n\n' + second.body;
    third.body = third.body.replace('## 연말 전 체크리스트',`## 결제취소 뒤 복원되지 않은 잔액 확인하기

가령 문화누리카드 지원금으로 3만원을 결제해 취소 문자를 받았다면, 3만원이 그대로 다시 쓸 수 있는 금액인지 공식 잔액조회에서 확인합니다. 취소 문자에 표시된 금액과 올해 지원금 잔액은 반영 시점이 다를 수 있습니다. 가맹점에서 받은 취소전표의 승인번호와 취소일을 기록해 두면 문의할 때 거래를 찾기 쉽습니다.

연말에 취소가 처리돼도 지원금 잔액이 사용기한 안에 복원돼야 다시 쓸 수 있습니다. 연말 취소를 앞두고 있다면 먼저 [문화누리카드 사용안내](${useGuide})에서 취소 거래의 조건을 확인하세요.

## 연말 전 체크리스트`);
  } else if (post.slug === 'earned-income-tax-credit-late-2026') {
    post.title = '2026 근로·자녀장려금 기한 후 신청 종료·심사·지급 확인';
    post.description = '2025년 귀속 근로·자녀장려금 기한 후 접수는 2026년 12월 1일 종료됐습니다. 접수내역·심사·결정금액과 지급일을 확인하는 순서를 안내합니다.';
    post.keyPoints[0] = '2025년 귀속 기한 후 신청은 2026년 12월 1일 종료됐습니다.';
    post.keyPoints[1] = '접수했다면 홈택스에서 귀속연도·신청유형과 심사진행상황을 확인하세요.';
    post.keyPoints[2] = '국세청 11월 2일 보도자료의 지급 예정일은 2027년 1월 15일입니다. 개인별 결과는 결정 통지에서 확인합니다.';
    post.officialCta = {label:'홈택스에서 장려금 심사진행상황 확인',href:'https://www.hometax.go.kr/'};
    post.faqs[0] = {question:'12월 1일이 지난 뒤에도 2025년 귀속분을 신청할 수 있나요?',
      answer:'2026년 12월 1일에 2025년 귀속분 기한 후 신청이 끝났습니다. 홈택스에 표시되는 다른 귀속연도의 정기·반기 신청과 구분하세요.'};
    first.title = '2025년 귀속 접수 종료와 접수 여부 확인';
    first.description = post.description;
    first.keyPoints = [...post.keyPoints];
    first.body = `2025년 연간 소득에 대한 근로·자녀장려금 기한 후 신청은 2026년 12월 1일 종료됐습니다. 이미 접수했다면 홈택스에서 2025년 귀속 신청 내역과 심사·지급 상태를 확인할 차례입니다. 국세청 11월 2일 안내의 지급 예정일은 2027년 1월 15일입니다.

## 홈택스에 보이는 상태에 따라 확인할 것

| 홈택스 상태 | 확인할 항목 | 다음 행동 |
| --- | --- | --- |
| 신청 기록 있음 | 2025년 귀속, 기한 후, 접수번호 | 심사내역, 보완 안내, 환급계좌 확인 |
| 신청 기록 없음 | 로그인 계정과 귀속연도가 올바른지 확인 | 접수증이나 완료 문자가 있으면 자료를 준비해 문의 |
| 예상액과 결정액이 다름 | 감액 전 산정액, 실제 결정액, 결정 사유 | 차이를 계산한 뒤 통지서 기준으로 확인 |
| 2026년 상반기 반기 신청만 보임 | 소득 귀속연도와 신청유형 | 2025년 귀속 기한 후 신청 내역과 구분 |

` + first.body.replace(/^[\s\S]*?(?=## )/, '')
      .replace('| 2025년 귀속 기한 후 신청 | 2025년 연간 소득 | 2026.6.2.~12.1. | 아직 신청기간 |','| 2025년 귀속 기한 후 신청 | 2025년 연간 소득 | 2026.6.2.~12.1. | 종료 |')
      .replaceAll('2026년 11월에 판단할 것','현재 확인할 것')
      .replace('11월에 검색할 때는','신청 기록을 조회할 때는')
      .replace('11월 3일 확인 자료 기준','접수 당시 공고 기준')
      .replace('2025년 연간 소득에 대한 **기한 후 신청** 대상인지 먼저 검토합니다.','당시 2025년 연간 소득에 대한 **기한 후 신청**을 제출했는지 확인합니다.');
    second.title = '지난 신청 경로와 접수 기록 확인';
    second.description = '접수기간에 이용한 홈택스·ARS·모바일 경로를 구분해 현재 접수기록을 찾는 데 사용하세요.';
    second.keyPoints[0] = '홈택스에서 접수일과 신청유형, 2025년 귀속 여부를 확인합니다.';
    second.body = '## 지난 접수 경로와 제출 내역 확인\n\n아래 홈택스·ARS·모바일 방법은 12월 1일까지 적용된 접수 절차입니다. 기한 안에 어느 경로로 접수했는지 기억한 뒤 신청일과 접수번호를 찾아보세요.\n\n' + second.body;
    third.body = third.body.replace(/## 12월 1일 전 마지막 점검[\s\S]*$/,`## 5% 감액만 적용됐을 때의 지급액 예시

가령 심사를 마친 산정액이 60만원이고 기한 후 신청에 따른 5% 감액만 적용됐다면 57만원입니다. 화면에 표시된 최초 예상액이 60만원인 경우에는 같은 계산을 그대로 적용할 수 없을 수 있습니다. 최종 결정에서 가구·소득·재산 자료가 달라졌는지 결정통지서에서 확인하세요.`);
  } else if (post.slug === 'energy-voucher-2026') {
    post.title = '2026 에너지바우처 대상과 첫 신청·자동신청·재신청';
    post.description = '2026년 12월 31일까지 에너지바우처를 신청할 때 수급·세대원 기준, 복지로·행정복지센터 접수, 이사나 세대원 변경 후 재신청 자료를 확인하세요.';
    post.keyPoints[2] = '이사나 세대원 변동이 있다면 최근 고지서와 새 고객번호를 준비해 변경 또는 재신청 여부를 확인하세요.';
    first.body = first.body.replace('11월 에너지바우처: 신청·사용·재신청 구분 (2026년 11월 3일 확인)',
      '에너지바우처 신청기한과 세대별 연간 지원액')
      .replace('11월 기준 새로 신청할 수 있는 기간','새로 신청할 수 있는 기간')
      .replace('11월에 할 일','확인할 내용')
      .replace('이 글의 11월 사례는 실제 신청·수급 이력을 꾸민 것이 아닌 설명용 가정입니다.','위의 사례는 신청 상황을 비교하기 위한 예시입니다.');
    third.title = '신청한 뒤 정보 변경이나 보완 요청을 받았을 때';
    third.description = '이사·세대원 변동·고객번호 오류가 있으면 접수 기록과 최근 고지서를 대조하고 행정복지센터에 확인합니다.';
    third.keyPoints = [
      '접수증을 확인해 접수일과 신청 종류를 구분합니다.',
      '신청 정보와 주민등록 주소, 요금고지서 고객번호를 대조합니다.',
      '이미 승인된 바우처의 잔액과 고지서 차감은 겨울 사용 안내를 확인합니다.',
    ];
    third.body = `에너지바우처 신청을 마쳤다면 신청서 접수와 선정 여부를 구분하세요. 접수 당시와 주소, 세대원, 난방방식이 달라졌거나 보완 요청을 받았다면 주민등록상 거주지 행정복지센터에 현재 정보를 알려야 합니다. 보완할 자료는 해당 가구의 상황과 신청 방식에 따라 달라질 수 있으므로 요청한 서류 이름과 제출일을 먼저 확인하세요.

## 행정복지센터에 연락하기 전에 대조할 항목

| 접수 이후 생긴 일 | 같이 준비할 자료 | 담당 창구에 물을 내용 |
| --- | --- | --- |
| 같은 도시가스 회사를 쓰지만 이사함 | 이전 신청의 주소와 새 주소의 최근 요금고지서 | 새 주소 및 새 고객번호의 변경 반영 여부 |
| 가족 전입·전출로 세대원이 바뀜 | 변경 일자, 신청 당시 가구원 정보, 현재 세대 정보 | 기존 신청의 변경인지 재신청이 필요한지 |
| 다른 사람이 대신 접수함 | 실제 접수일, 접수 확인 기록, 보완 요청 문구 | 접수가 완료됐는지, 추가로 준비할 위임 관련 서류가 있는지 |
| 요금차감을 선택했으나 고객번호를 잘못 입력함 | 신청한 에너지원, 고지서의 공급사와 고객번호 | 원하는 에너지원으로 접수됐는지, 어떤 수정이 필요한지 |

예를 들어 12월에 이사한 사람이 지난달 주소로 자동신청된 사실을 확인했다면, 기존 신청이 있다는 말만 듣고 마치지 말고 새 주소의 고지서를 준비합니다. 도시가스 회사가 같아도 고객번호가 달라질 수 있으니 계약 명의, 공급사, 고객번호, 사용 주소를 한 줄씩 대조하세요. 아파트 관리비에 에너지요금이 포함될 경우에는 최근 관리비 고지서를 가져가 해당 에너지원의 차감에 필요한 정보를 확인합니다.

## 접수기록과 보완 완료를 구분하기

온라인으로 접수했다면 복지로의 신청 내역부터 확인하고, 방문했다면 접수한 행정복지센터에 접수일과 변경 내용을 알려주세요. 보완 서류를 냈다면 언제 어떤 자료를 냈는지 기록해 같은 서류를 반복 준비하는 일을 줄일 수 있습니다. 제출할 때에는 본인 또는 대리인 확인에 필요한 자료만 공식 접수처에 전달합니다. 신청과 변경 서류의 기준은 [에너지바우처 공식 신청안내](https://www.energyv.or.kr/info/apl_info.do)에서 확인할 수 있습니다.

이미 승인됐는데 잔액이나 고지서 차감이 궁금하다면 [겨울 에너지바우처 사용·잔액 안내](/support/heating-energy-support-2026/)에서 이용방식별 확인 순서를 보세요. 신청·변경 내용이 불분명하면 거주지 행정복지센터나 에너지바우처 상담센터 1600-3190에 접수일과 변경 사유를 알려 확인할 수 있습니다.`;
    post.faqs[1] = {question:'기존 신청 뒤 이사하면 무엇을 준비하나요?',
      answer:'새 주소의 최근 요금고지서에서 에너지원·공급사·고객번호를 확인하고, 행정복지센터에 변경이나 재신청이 필요한지 문의하세요.'};
  } else {
    return;
  }
  post.body = post.series.parts.map(part => part.body.trim()).join('\n\n');
  post.updatedAt = post.reviewedAt = decemberReview;
}

for (const plan of plans){
  const file=path.join(ROOT,plan.file);
  const p=JSON.parse(fs.readFileSync(file,'utf8'));
  if(p.slug!==plan.slug || p.noindex || p.updatedAt!==plan.formerDate){
    throw Error('[official-refresh] Hydrated article identity/date drift '+plan.file
      +' expected '+plan.slug+'/'+plan.formerDate+' found '+p.slug+'/'+p.updatedAt);
  }
  const existing=Array.isArray(p.sources)?p.sources:[];
  if(existing.length<2)throw Error('[official-refresh] Missing existing official sources '+plan.slug);
  const oldSlug=p.slug,oldTitle=p.title,oldAction=JSON.stringify(p.officialCta);
  if(plan.slug==='car-registration-certificate-reissue'){
    const text=[p.body,...(p.series?.parts||[]).map(z=>z.body)];
    if(!text.some(z=>String(z).includes(feeOriginal))
      ||!text.some(z=>String(z).includes(scenarioOriginal))
      ||!p.keyPoints?.includes(keyOriginal)){
      throw Error('[official-refresh] Existing car fee assertions drifted; refusing blind change');
    }
    p.body=replaceFee(p.body);
    for(const part of p.series?.parts||[]){
      part.body=replaceFee(part.body);
      part.keyPoints=(part.keyPoints||[]).map(x=>x.replaceAll('공식 민원 안내 기준 수수료는 인터넷 600원, 방문·우편 700원입니다.',keyUpdated));
    }
    p.keyPoints=p.keyPoints.map(x=>x===keyOriginal?keyUpdated:x);
  }
  if(plan.slug==='car-joint-ownership-change'){
    const oldRule='상속은 상속개시일부터 6개월 이내입니다.';
    const newRule='상속은 상속개시일이 속한 달의 말일부터 6개월 이내입니다.';
    if(!String(p.body||'').includes(oldRule))throw Error('[official-refresh] Car inheritance date baseline changed');
    p.body=p.body.replaceAll(oldRule,newRule);
    for(const part of p.series?.parts||[])part.body=String(part.body||'').replaceAll(oldRule,newRule);
  }
  if(plan.slug==='earned-income-tax-credit-late-2026'){
    p.body=replaceDeadline(p.body);
    p.description=replaceDeadline(p.description);
    p.keyPoints=(p.keyPoints||[]).map(replaceDeadline);
    for(const part of p.series?.parts||[]){
      part.body=replaceDeadline(part.body);
      part.description=replaceDeadline(part.description);
      part.keyPoints=(part.keyPoints||[]).map(replaceDeadline);
    }
    p.faqs=(p.faqs||[]).map(x=>({...x,question:replaceDeadline(x.question),answer:replaceDeadline(x.answer)}));
  }
  if(plan.note){
    const title=plan.note.split('\n')[0];
    if(p.body.includes(title))throw Error('[official-refresh] Duplicate note '+plan.slug);
    p.body=p.body.trimEnd()+'\n\n'+plan.note+'\n';
    if(p.series?.parts?.length){
      const first=p.series.parts[0];
      if(String(first.body||'').includes(title))throw Error('[official-refresh] Duplicate series note '+plan.slug);
      first.body=String(first.body||'').trimEnd()+'\n\n'+plan.note+'\n';
    }
  }
  if(plan.slug==='culture-card-2026'){
    if(!existing.some(s=>s.url==='https://www.mnuri.kr/munhwa/cardIssueGuide.do'
      && s.checkedAt==='2026-07-13')) throw Error('[official-refresh] Expected old culture citation changed');
  }
  if(plan.slug==='energy-voucher-2026'){
    if(!existing.some(s=>s.url==='https://www.energyv.or.kr/info/apl_info.do'
      && s.checkedAt==='2026-07-13')) throw Error('[official-refresh] Expected old energy citation changed');
  }
  if(plan.slug==='earned-income-tax-credit-late-2026'){
    if(!existing.some(s=>s.url==='https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=238977&mi=40397'
      && s.checkedAt==='2026-07-13')) throw Error('[official-refresh] Expected old NTS citation changed');
  }
  if(plan.sources.length<2||new Set(plan.sources.map(x=>x.url)).size!==plan.sources.length)
    throw Error('[official-refresh] Insufficient distinct official references '+plan.slug);
  for(const rec of plan.sources){
    const u=new URL(rec.url);
    if(u.protocol!=='https:'||(u.pathname==='/'&&!u.search)
      ||Date.parse(rec.checkedAt)<Date.parse('2026-11-01')){
      throw Error('[official-refresh] Unsupported official citation '+plan.slug+' '+rec.url);
    }
  }
  p.sources=plan.sources;
  p.updatedAt=REVIEW;
  p.reviewedAt=REVIEW;
  if(p.slug!==oldSlug||p.title!==oldTitle||JSON.stringify(p.officialCta)!==oldAction)
    throw Error('[official-refresh] Title, slug or application CTA changed '+plan.slug);
  reviseReaderGuidance(p);
  fs.writeFileSync(file,JSON.stringify(p,null,2)+'\n','utf8');
  console.log('[official-refresh] PASS '+plan.slug+' source_count='+p.sources.length+' revised='+REVIEW);
}
console.log('[official-refresh] PASS five published guides; original CTA/URLs preserved, car fee and inheritance deadline corrected.');
