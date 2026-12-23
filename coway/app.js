(() => {
const products = JSON.parse(document.getElementById('data').textContent);
const app = document.getElementById('app');
const notice = document.getElementById('aff').textContent;
const steps = [
  ['target', '어디서 쓰세요?', [['1~2인 가구', '1-2인'], ['가족', '가족'], ['매장·사무실', '매장']]],
  ['category', '무엇을 찾으세요?', ['정수기', '공기청정기', '비데', '매트리스', '안마의자', '주방가전'].map(v => [v, v])],
  ['pref', '어떤 방식이 좋으세요?', [['방문관리', '방문관리'], ['직접 관리', '자가관리'], ['월 요금 우선', 'price'], ['상관없어요', 'any']]]
];
let answer = {}, run = 0;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const btn = (text, onClick, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = onClick; return b; };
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
const officialLink = (p, text, cls) => {
  if (!validUrl(p.partner_url)) return el('span', cls, text);
  const a = el('a', cls, text);
  a.href = p.partner_url; a.target = '_blank'; a.rel = 'sponsored noopener';
  return a;
};
const iconOf = p => {
  const name = p.name || '';
  if (name.includes('얼음')) return 'ice-water';
  if (name.includes('인덕션')) return 'induction';
  return { '정수기': 'water', '공기청정기': 'air', '비데': 'bidet', '매트리스': 'mattress', '안마의자': 'massage', '주방가전': 'induction' }[p.category] || 'water';
};
const trail = document.getElementById('trail');
const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
const labelOf = i => (steps[i][2].find(o => o[1] === answer[steps[i][0]]) || [''])[0];
const paint = active => trail.replaceChildren(...['사용처', '품목', '관리'].map((name, i) => {
  const li = el('li', i === active || labelOf(i) ? 'on' : '', name); li.append(el('b', '', labelOf(i) || '—')); return li;
}));
const restart = () => { answer = {}; ask(); };

function ask() {
  run++;
  const step = steps.findIndex(s => !answer[s[0]]);
  if (step < 0) return think();
  paint(step);
  const [key, question, options] = steps[step];
  const bar = el('div', 'bar'); bar.append(el('i')); bar.firstChild.style.width = `${(step + 1) / 3 * 100}%`;
  const list = el('div', 'opts');
  options.forEach(([label, value]) => list.append(btn(label, () => { answer[key] = value; ask(); })));
  app.replaceChildren(bar, el('h2', '', question), list);
  if (step) app.append(btn('이전', () => { delete answer[steps[step - 1][0]]; ask(); }, 'text'));
}

function think() {
  const id = ++run;
  paint(-1);
  const text = el('p', '', '조건을 확인하고 있어요');
  const box = el('div', 'think'); box.append(el('span', 'orb'), text);
  app.replaceChildren(box);
  if (!quick) ['모델을 비교하고 있어요', '약정 총액을 계산하고 있어요'].forEach((m, i) => setTimeout(() => { text.textContent = m; }, 600 * (i + 1)));
  setTimeout(() => { if (id === run) show(0); }, quick ? 0 : 1800);
}

function matches() {
  const lowest = p => Math.min(...Object.values(p.monthly_fee).filter(v => v > 0), 1e12);
  const score = p => (p.targets.includes(answer.target) ? 2 : 0) + (p.care_types.includes(answer.pref) ? 3 : 0);
  return products.filter(p => p.category === answer.category)
    .sort((a, b) => (answer.pref === 'price' ? lowest(a) - lowest(b) : 0) || score(b) - score(a)).slice(0, 3);
}

function show(index) {
  const list = matches(), p = list[index];
  if (!p) return app.replaceChildren(el('p', '', '아직 등록된 모델이 없어요.'), btn('다시 고르기', restart, 'text'));
  const tabs = el('div', 'tabs');
  list.forEach((_, i) => { const b = btn(i ? `대안 ${i}` : '추천', () => show(i)); b.setAttribute('aria-pressed', i === index); tabs.append(b); });
  const card = el('article', 'card');
  const tags = el('div', 'tags');
  const target = steps[0][2].find(o => o[1] === answer.target)[0];
  [p.targets.includes(answer.target) && `${target}에 맞춤`, ...p.care_types].filter(Boolean).forEach(t => tags.append(el('span', '', t)));
  const ico = el('span', 'card-ico');
  const img = document.createElement('img');
  img.src = `assets/icons/${iconOf(p)}.png`; img.alt = ''; img.width = 84; img.height = 84; img.decoding = 'async';
  ico.append(img);
  const head = el('div', 'card-head'); head.append(ico, el('h2', '', p.name));
  card.append(tags, head);
  const terms = [36, 60, 72, 84].filter(m => p.monthly_fee[m] || (p.total_fee && p.total_fee[m]));
  if (terms.length) {
    const grid = el('div', 'terms');
    terms.forEach(m => {
      const fee = p.monthly_fee[m], total = (p.total_fee && p.total_fee[m]) || (fee ? fee * m : null), cell = el('div');
      cell.append(el('span', '', `${m / 12}년 총액`), el('b', '', total ? won(total) : ''), el('span', '', fee ? `월 ${won(fee)}` : `${m}개월`));
      grid.append(cell);
    });
    card.append(grid);
  } else {
    const fallback = el('p', 'empty');
    fallback.append(officialLink(p, '요금 상세 확인', 'fee-link'));
    card.append(fallback);
  }
  if (p.promo_note) card.append(el('small', '', p.promo_note));
  if (validUrl(p.partner_url)) {
    const a = el('a', 'btn', '공식 상세/신청 바로가기');
    a.href = p.partner_url; a.target = '_blank'; a.rel = 'sponsored noopener'; card.append(a);
  } else card.append(el('span', 'btn off', '신청 링크 준비 중'));
  card.append(el('small', '', notice), el('small', '', `표기 요금은 ${p.updated_at} 공식몰 공개 기준이며, 월별 프로모션·제휴카드 조건에 따라 실제 견적은 달라질 수 있습니다.`));
  app.replaceChildren(tabs, card, btn('다시 고르기', restart, 'text'));
}
document.querySelectorAll('[data-category]').forEach(b => b.onclick = () => {
  answer = { category: b.dataset.category };
  ask();
  document.querySelector('.stage').scrollIntoView({ behavior: quick ? 'auto' : 'smooth' });
  app.querySelector('button').focus({ preventScroll: true });
});
ask();
})();
