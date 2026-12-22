// data/*.json 수정 후 `node build.mjs` 실행 → index.html 갱신
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const products = JSON.parse(read('./data/products.json'));
const { faqs, business } = JSON.parse(read('./data/faqs.json'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const won = n => n.toLocaleString('ko-KR') + '원';
const link = u => /^https:\/\/cowayshare\.onelink\.me\/0RpM\/[\w-]+/.test(u || '')
  ? `<a href="${esc(u)}" target="_blank" rel="sponsored noopener">공식 상세/신청 바로가기</a>` : '링크 준비 중';
const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const qa = list => list.map(x => `<article><h3>${esc(x.q)}</h3><p>${esc(x.a)}</p></article>`).join('\n');
const fee = (p, m) => p.monthly_fee[m] ? `월 ${won(p.monthly_fee[m])}<br>총 ${won(p.monthly_fee[m] * m)}` : '공식 페이지 확인';

const blocks = {
  TABLE: table(['품목','모델','관리방식','3년','5년','6년','7년','신청'], products.map(p =>
    `<tr><td>${esc(p.category)}</td><th scope="row">${esc(p.name)}</th><td>${esc(p.care_types.join(', '))}</td>${[36,60,72,84].map(m => `<td>${fee(p, m)}</td>`).join('')}<td>${link(p.partner_url)}</td></tr>`)),
  SCEN: table(['품목','1~2인','가족','매장'], [...new Set(products.map(p => p.category))].map(c =>
    `<tr><th scope="row">${esc(c)}</th>${['1-2인','가족','매장'].map(t => `<td>${products.filter(p => p.category === c && p.targets.includes(t)).map(p => esc(p.name)).join('<br>') || '상담 확인'}</td>`).join('')}</tr>`)),
  BIZ: qa(business),
  FAQ: qa(faqs),
  DATE: products.map(p => p.updated_at).sort().at(-1),
  DATA: `<script type="application/json" id="data">${json(products)}</script>`,
  LD: `<script type="application/ld+json">${json({'@context':'https://schema.org','@type':'FAQPage',mainEntity: faqs.map(x => ({'@type':'Question',name:x.q,acceptedAnswer:{'@type':'Answer',text:x.a}}))})}</script>`
};
let html = read('./index.html');
for (const [k, v] of Object.entries(blocks))
  html = html.replace(new RegExp(`<!--${k}-->[\\s\\S]*?<!--/${k}-->`), () => `<!--${k}-->${v}<!--/${k}-->`);

const banned = [['지원','금'],['현금','지급'],['사은','품'],['페이','백'],['캐시백 ','보장']].map(a => a.join(''));
const all = html + read('./app.js') + read('./style.css');
const hit = banned.filter(w => all.includes(w));
if (hit.length) { console.error('금지 키워드 발견:', hit); process.exit(1); }
writeFileSync(new URL('./index.html', import.meta.url), html);
console.log(`완료: 모델 ${products.length}개, FAQ ${faqs.length}개`);
