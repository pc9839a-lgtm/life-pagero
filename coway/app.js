(() => {
const products = JSON.parse(document.getElementById('data').textContent);
const log = document.getElementById('log'), box = document.getElementById('choices');
const steps = [
  ['target', '어디에서 사용하시나요?', [['1~2인 가구','1-2인'],['가족','가족'],['카페·미용실·사무실','매장']]],
  ['category', '어떤 품목을 찾으세요?', ['정수기','공기청정기','비데','매트리스','안마의자'].map(v => [v,v])],
  ['pref', '가장 중요한 조건은 무엇인가요?', [['방문관리','방문관리'],['자가관리','자가관리'],['월 요금 낮은 순','price'],['상관없음','any']]]
];
let answer = {};
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
const say = (text, cls='') => log.appendChild(el('div', text, 'msg ' + cls));
const won = n => n.toLocaleString('ko-KR') + '원';
const validUrl = u => /^https:\/\/cowayshare\.onelink\.me\/0RpM\/[\w-]+/.test(u || '');
const lowest = p => Math.min(...Object.values(p.monthly_fee).filter(v => v > 0), Infinity);

function ask(i) {
  const [key, question, options] = steps[i];
  say(question);
  box.replaceChildren(...options.map(([label, value]) => {
    const b = el('button', label); b.type = 'button';
    b.onclick = () => {
      answer[key] = value; say(label, 'me'); box.replaceChildren();
      setTimeout(() => i < 2 ? ask(i + 1) : result(), 250);
    };
    return b;
  }));
}

function card(p) {
  const c = el('article', '', 'card');
  c.append(el('h3', p.name), el('div', `${p.care_types.join(' · ')} / ${p.promo_note || '공식 페이지 확인'}`));
  const t = el('table');
  const row = (cells, tag='td') => { const r = t.insertRow(); cells.forEach(v => r.appendChild(el(tag, v))); };
  row(['약정','월 요금','약정 총액'], 'th');
  [36,60,72,84].forEach(m => {
    const fee = p.monthly_fee[m];
    row([`${m/12}년(${m}개월)`, fee ? won(fee) : '공식 페이지 확인', fee ? won(fee*m) : '공식 페이지 확인']);
  });
  c.append(t);
  if (p.pros.length) c.append(el('p', '장점: ' + p.pros.join(', ')));
  if (p.cons.length) c.append(el('p', '체크포인트: ' + p.cons.join(', ')));
  if (validUrl(p.partner_url)) {
    const a = el('a', '공식 상세/신청 바로가기', 'btn');
    a.href = p.partner_url; a.target = '_blank'; a.rel = 'sponsored noopener';
    c.append(a);
  } else c.append(el('p', '신청 링크 준비 중'));
  c.append(el('small', document.getElementById('aff').textContent),
    el('small', `표기 요금은 ${p.updated_at} 공식몰 공개 기준이며, 월별 프로모션·제휴카드 조건에 따라 실제 견적은 달라질 수 있습니다.`));
  return c;
}

function result() {
  const {target, category, pref} = answer;
  let list = products.filter(p => p.category === category);
  const score = p => (p.targets.includes(target) ? 2 : 0) + (p.care_types.includes(pref) ? 3 : 0);
  list.sort((a, b) => (pref === 'price' && (lowest(a) - lowest(b) || 0)) || score(b) - score(a));
  list = list.slice(0, 3);
  say(list.length ? `${category} 추천 모델 ${list.length}개입니다. 조건과 가까운 순서로 보여드려요.` : '등록된 모델이 없습니다.');
  if (pref === 'price' && list.some(p => lowest(p) === Infinity)) say('요금이 확인되지 않은 모델이 있어 월 요금 순서는 정확하지 않을 수 있습니다.');
  list.forEach(p => log.appendChild(card(p)));
  const again = el('button', '처음부터 다시'); again.type = 'button';
  again.onclick = () => { answer = {}; log.replaceChildren(); ask(0); };
  box.replaceChildren(again);
}
ask(0);
})();
