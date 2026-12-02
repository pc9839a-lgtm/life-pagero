import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

// TS official guidance: normal periodic/comprehensive motor vehicle
// inspections, expiry -90 through +31 days (inclusive). Not a government lookup.
function calculate(expiry, reference) {
  const day = 86400000;
  function parse(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const t = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === value ? t : NaN;
  }
  const e = parse(expiry), r = parse(reference);
  if (!Number.isFinite(e) || !Number.isFinite(r)) return null;
  const start = e - 90 * day, end = e + 31 * day;
  const delay = Math.max(0, (r-end)/day);
  const iso = t => new Date(t).toISOString().slice(0,10);
  const tier = delay === 0 ? '지연 없음' : delay <= 30 ? '4만원'
    : delay >= 115 ? '60만원' : '4만원 + 법정 3일 단위 가산액';
  return {start:iso(start),end:iso(end),delay,remaining:Math.max(0,(end-r)/day),
    status:r<start?'검사 가능기간 전':r>end?'검사 가능기간 경과':'검사 가능기간 이내',tier};
}
assert.deepEqual(calculate('2026-12-31','2026-10-02'),{start:'2026-10-02',end:'2027-01-31',delay:0,remaining:121,status:'검사 가능기간 이내',tier:'지연 없음'});
assert.equal(calculate('2026-12-31','2027-01-31').delay,0);
assert.equal(calculate('2026-12-31','2027-02-01').delay,1);
assert.equal(calculate('2026-12-31','2027-03-02').tier,'4만원');
assert.equal(calculate('2026-12-31','2027-03-03').tier,'4만원 + 법정 3일 단위 가산액');
assert.equal(calculate('2026-12-31','2027-05-26').tier,'60만원');
assert.equal(calculate('2024-02-29','2024-03-31').delay,0);
assert.equal(calculate('2026-02-30','2026-03-01'),null);
function mount(calc) {
  const root = document.getElementById('life-inspection-date-tool');
  if (!root) return;
  const form = root.querySelector('form');
  const expiry = root.querySelector('#inspection-expiry');
  const reference = root.querySelector('#inspection-reference');
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(x=>[x.type,x.value]));
  reference.value = p.year+'-'+p.month+'-'+p.day;
  const render = () => {
    const out = calc(expiry.value,reference.value);
    const result = root.querySelector('#inspection-result');
    if (!out) {result.textContent='유효기간 만료일과 기준일을 정확하게 입력하세요.';return;}
    result.textContent = '검사 가능기간: '+out.start+' ~ '+out.end+' / '+out.status
      +' / '+(out.delay?'지연 '+out.delay+'일':'마감까지 '+out.remaining+'일')
      +' / 기본 과태료 구간: '+out.tier;
  };
  form.addEventListener('submit',event=>{event.preventDefault();render();});
  form.addEventListener('input',render);
}
const block = [
  '<section id="life-inspection-date-tool" class="benefit-compare" aria-labelledby="inspection-tool-title">',
  '<h2 id="inspection-tool-title">내 자동차 검사기간 계산</h2>',
  '<p>검사 안내문이나 자동차등록증에서 검사유효기간 만료일을 확인한 뒤 입력하세요. 일반 정기·종합검사의 시작일, 마감일, 지연일수와 과태료 기준 구간을 계산합니다.</p>',
  '<form><div class="benefit-compare-fields">',
  '<label for="inspection-expiry"><span>검사유효기간 만료일</span><input type="date" id="inspection-expiry" required></label>',
  '<label for="inspection-reference"><span>기준일 (검사 예정일 또는 오늘)</span><input type="date" id="inspection-reference" required></label>',
  '</div><button class="wp-button" type="submit">검사기간 계산</button></form>',
  '<p id="inspection-result" class="benefit-compare-explanation" role="status" aria-live="polite">날짜를 입력하면 계산 결과가 표시됩니다.</p>',
  '<p><strong>계산 기준:</strong> 만료일 전 90일~후 31일(양 끝 포함). 마감 다음 날부터 지연일수를 셉니다. 30일 이내 4만원, 31~114일은 4만원에 법정 가산액, 115일 이상 60만원입니다.</p>',
  '<p>연장·유예, 별도 재검사기한, 감경·체납 가산금은 반영하지 않습니다. 이륜차에는 적용하지 않으며 실제 차량의 검사기간과 과태료는 공식 조회·관할 기관 고지를 우선하세요.</p>',
  '<p>공식 기준 확인: 2026.12.02 · <a href="https://main.kotsa.or.kr/portal/bbs/faq_list.do?cateCode=C01&amp;menuCode=04010000" target="_blank" rel="noopener noreferrer">한국교통안전공단 자동차검사 FAQ</a> · <a href="https://www.cyberts.kr/" target="_blank" rel="noopener noreferrer">사이버검사소</a></p>',
  '<noscript><p>계산 기능은 자바스크립트가 필요합니다. 위 계산 기준과 공식 조회 링크는 그대로 이용할 수 있습니다.</p></noscript>',
  '<style>#life-inspection-date-tool{margin:24px 0;padding:20px;border:1px solid #dbe3ed;border-radius:12px}#life-inspection-date-tool .benefit-compare-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px}#life-inspection-date-tool label{display:grid;gap:6px;font-weight:600}#life-inspection-date-tool input{width:100%;min-width:0;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}#life-inspection-date-tool button{margin-top:12px}#inspection-result{padding:12px;background:#f1f5f9;border-radius:8px;font-weight:600;color:#1e293b}</style>',
  '<script>('+mount.toString()+')('+calculate.toString()+');</script></section>'
].join('');
for(const slug of ['car-inspection-period','car-inspection-late-penalty']){
  const file=path.join('dist','car',slug,'index.html');
  let html=fs.readFileSync(file,'utf8');
  assert(html.includes('<!-- life-body-part-1 -->')&&html.includes('<!-- life-body-part-3 -->'),'Full source guide missing '+slug);
  assert(!html.includes('id="life-inspection-date-tool"'),'Duplicate tool '+slug);
  const anchor='<div class="article-content">';
  assert(html.includes(anchor),'Article body missing '+slug);
  html=html.replace(anchor,anchor+block);
  assert.equal((html.match(/<link rel="canonical"/g)||[]).length,1);
  fs.writeFileSync(file,html,'utf8');
}
console.log('[inspection-tool] PASS eight date fixtures; two existing canonical articles enhanced, no new URL or private data collection.');
