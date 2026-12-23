// data/*.json 수정 후 `node build.mjs` 실행 → index.html 갱신
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const products = JSON.parse(read('./data/products.json'));
const { faqs, business } = JSON.parse(read('./data/faqs.json'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const won = n => n.toLocaleString('ko-KR') + '원';
const validUrl = u => {
  if (/^https:\/\/cowayshare\.onelink\.me\/0RpM\/[\w-]+/.test(u || '')) return true;
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && x.hostname === 'm.coway.com' && x.pathname === '/product/detail' &&
      /^\d+$/.test(x.searchParams.get('prdno') || '') &&
      x.searchParams.get('userId') === '20505870' && x.searchParams.get('cw_namecard_id') === 'mnwwgmwe';
  } catch { return false; }
};
const link = u => validUrl(u)
  ? `<a class="btn btn-sm" href="${esc(u)}" target="_blank" rel="sponsored noopener">공식 신청</a>`
  : '<span class="pending">링크 준비 중</span>';

const svg = (body, cls = '') => `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const CAT_ICONS = {
  '정수기': '<path d="M12 3.5c3.2 4 5.5 6.8 5.5 10a5.5 5.5 0 0 1-11 0c0-3.2 2.3-6 5.5-10Z"/><path d="M9.2 14.6a2.8 2.8 0 0 0 2.8 2.4"/>',
  '공기청정기': '<path d="M4 8h9a3 3 0 1 0-3-3"/><path d="M4 12h13a3 3 0 1 1-3 3"/><path d="M4 16h6a2.5 2.5 0 1 1-2.5 2.5"/>',
  '비데': '<path d="M12 3.5c2.8 3.5 4.8 6 4.8 8.9a4.8 4.8 0 0 1-9.6 0c0-2.9 2-5.4 4.8-8.9Z"/><path d="M5 19.5h14"/>',
  '매트리스': '<path d="M3.5 18.5v-8"/><path d="M3.5 14.5h17v4"/><path d="M20.5 18.5v-3.5"/><rect x="5.5" y="9.5" width="5" height="5" rx="1.6"/><path d="M10.5 14.5V12h7a3 3 0 0 1 3 2.5"/>',
  '안마의자': '<path d="M7 4.5h7a2.5 2.5 0 0 1 2.5 2.5v6H7V4.5Z"/><path d="M7 13h10l2.5 4H9a2 2 0 0 1-2-2v-2Z"/><path d="M5 20h14"/><path d="M8 20v-2"/><path d="M16 20v-2"/>',
  '주방가전': '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.7"/><circle cx="15.5" cy="10" r="1.7"/><circle cx="12" cy="15" r="1.7"/>'
};
const catIcon = c => svg(CAT_ICONS[c] || CAT_ICONS['정수기']);

const feeCell = (p, m) => {
  const v = p.monthly_fee[m];
  const total = (p.total_fee && p.total_fee[m]) || (v ? v * m : null);
  if (!v && !total) return '<td class="fee-cell fee-empty" aria-label="미공개">—</td>';
  return `<td class="fee-cell">${v ? `<strong class="fee-monthly">월 ${won(v)}</strong>` : ''}${total ? `<span class="fee-total">총 ${won(total)}</span>` : ''}</td>`;
};
const hasFee = p => [36, 60, 72, 84].some(m => p.monthly_fee[m] || (p.total_fee && p.total_fee[m]));
const feeCells = p => hasFee(p)
  ? [36, 60, 72, 84].map(m => feeCell(p, m)).join('')
  : `<td class="fee-cell fee-none" colspan="4">${validUrl(p.partner_url)
      ? `<a class="fee-link" href="${esc(p.partner_url)}" target="_blank" rel="sponsored noopener">요금 상세 확인</a>`
      : '<span class="pending">요금 상세 확인</span>'}</td>`;

const table = () => `<div class="table-card">
  <div class="scroll-hint">${svg('<path d="M4 12h16"/><path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/>', 'hint-ico')}표를 좌우로 밀어 3·5·6·7년 약정을 모두 확인하세요</div>
  <div class="scroll" tabindex="0" role="region" aria-label="핵심 모델 비교표 스크롤 영역">
    <table>
      <thead><tr><th scope="col">품목</th><th scope="col">모델</th><th scope="col">관리방식</th><th scope="col">3년</th><th scope="col">5년</th><th scope="col">6년</th><th scope="col">7년</th><th scope="col">신청</th></tr></thead>
      <tbody>${products.map(p => `<tr>
        <td><span class="cat-tag">${esc(p.category)}</span></td>
        <th scope="row"><span class="model-name">${esc(p.name)}</span>${p.promo_note && !hasFee(p) ? `<small class="model-note">${esc(p.promo_note)}</small>` : ''}</th>
        <td><div class="badge-row">${p.care_types.map(c => `<span class="badge badge-care">${esc(c)}</span>`).join('')}</div></td>
        ${feeCells(p)}
        <td class="apply-cell">${link(p.partner_url)}</td>
      </tr>`).join('')}</tbody>
    </table>
  </div>
  <p class="table-note">— 는 공개된 약정 요금이 없는 항목입니다. ‘요금 상세 확인’을 누르면 공식 상세 페이지에서 옵션별 최신 요금을 볼 수 있습니다.</p>
</div>`;

const scenCell = (category, target) => {
  const names = products.filter(p => p.category === category && p.targets.includes(target));
  return names.length
    ? names.map(p => `<span class="model-chip">${esc(p.name)}</span>`).join('')
    : '<span class="pending">상담 확인</span>';
};
const scen = () => `<div class="scen-grid">${[...new Set(products.map(p => p.category))].map(c => `<article class="scen-card">
  <div class="scen-head"><span class="scen-icon">${catIcon(c)}</span><h3>${esc(c)}</h3></div>
  <dl class="scen-list">
    ${[['1-2인', '1~2인'], ['가족', '가족'], ['매장', '매장']].map(([target, label]) => `<div class="scen-row"><dt>${label}</dt><dd>${scenCell(c, target)}</dd></div>`).join('')}
  </dl>
</article>`).join('\n')}</div>`;

const qaCards = list => `<div class="qa-grid">${list.map(x => `<article class="qa-card"><h3>${esc(x.q)}</h3><p>${esc(x.a)}</p></article>`).join('\n')}</div>`;
const faqList = list => `<div class="faq-list">${list.map(x => `<article class="faq-item"><div class="faq-q" aria-hidden="true">Q</div><div class="faq-body"><h3>${esc(x.q)}</h3><p>${esc(x.a)}</p></div></article>`).join('\n')}</div>`;

const blocks = {
  TABLE: table(),
  SCEN: scen(),
  BIZ: qaCards(business),
  FAQ: faqList(faqs),
  DATE: products.map(p => p.updated_at).sort().at(-1),
  DATA: `<script type="application/json" id="data">${json(products)}</script>`,
  LD: `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) })}</script>`
};
const pages = ['./index.html', './guide/index.html'].map(f => [f, Object.entries(blocks).reduce((h, [k, v]) =>
  h.replace(new RegExp(`<!--${k}-->[\\s\\S]*?<!--/${k}-->`), () => `<!--${k}-->${v}<!--/${k}-->`), read(f))]);
const banned = ['지원금', '렌탈지원금', '현금지급', '사은품', '페이백', '캐시백'];
const all = pages.map(p => p[1]).join('') + read('./app.js') + read('./style.css');
const hit = banned.filter(w => all.includes(w));
if (hit.length) { console.error('금지 키워드 발견:', hit); process.exit(1); }
if (all.includes('확인 필요')) { console.error('미확정 표기(확인 필요)가 렌더링 결과에 남아 있습니다'); process.exit(1); }
const ICONS = ['water', 'ice-water', 'air', 'bidet', 'mattress', 'massage', 'induction'];
const missingIcons = ICONS.filter(n => !existsSync(new URL(`./assets/icons/${n}.png`, import.meta.url)));
if (missingIcons.length) { console.error('품목 일러스트 누락:', missingIcons); process.exit(1); }
pages.forEach(([f, h]) => writeFileSync(new URL(f, import.meta.url), h));
console.log(`완료: 모델 ${products.length}개, FAQ ${faqs.length}개`);
