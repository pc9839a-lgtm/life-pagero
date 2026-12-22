(() => {
  const products = JSON.parse(document.getElementById('data').textContent);
  const log = document.getElementById('log');
  const box = document.getElementById('choices');
  const resetBtn = document.getElementById('reset');
  const stepEls = [...document.querySelectorAll('.steps .step')];
  const affText = document.getElementById('aff').textContent;

  const ICONS = {
    sparkle: '<path d="M11 4c2.6 3.3 4.4 5.5 4.4 8.1a4.4 4.4 0 0 1-8.8 0C6.6 9.5 8.4 7.3 11 4Z"/><path d="M18.5 13.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>',
    home: '<path d="M4 11.5 12 4.5l8 7"/><path d="M6.5 10.5v9h11v-9"/><path d="M10 19.5v-5h4v5"/>',
    family: '<circle cx="9" cy="8.5" r="2.8"/><path d="M3.5 19.5c.4-3.2 2.5-5 5.5-5s5.1 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.2"/><path d="M15.5 14.6c2.6-.2 4.4 1.4 4.9 4.2"/>',
    store: '<path d="M4.5 9.5 6 4.5h12l1.5 5"/><path d="M4.5 9.5a2.4 2.4 0 0 0 4.8 0 2.4 2.4 0 0 0 4.8 0 2.4 2.4 0 0 0 4.8 0"/><path d="M6 12v7.5h12V12"/><path d="M10 19.5v-4.5h4v4.5"/>',
    drop: '<path d="M12 3.5c3.2 4 5.5 6.8 5.5 10a5.5 5.5 0 0 1-11 0c0-3.2 2.3-6 5.5-10Z"/><path d="M9.2 14.6a2.8 2.8 0 0 0 2.8 2.4"/>',
    wind: '<path d="M4 8h9a3 3 0 1 0-3-3"/><path d="M4 12h13a3 3 0 1 1-3 3"/><path d="M4 16h6a2.5 2.5 0 1 1-2.5 2.5"/>',
    bidet: '<path d="M12 3.5c2.8 3.5 4.8 6 4.8 8.9a4.8 4.8 0 0 1-9.6 0c0-2.9 2-5.4 4.8-8.9Z"/><path d="M5 19.5h14"/>',
    bed: '<path d="M3.5 18.5v-8"/><path d="M3.5 14.5h17v4"/><path d="M20.5 18.5v-3.5"/><rect x="5.5" y="9.5" width="5" height="5" rx="1.6"/><path d="M10.5 14.5V12h7a3 3 0 0 1 3 2.5"/>',
    chair: '<path d="M7 4.5h7a2.5 2.5 0 0 1 2.5 2.5v6H7V4.5Z"/><path d="M7 13h10l2.5 4H9a2 2 0 0 1-2-2v-2Z"/><path d="M5 20h14"/><path d="M8 20v-2"/><path d="M16 20v-2"/>',
    visit: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17"/><path d="M8 3.5v3"/><path d="M16 3.5v3"/><path d="m9 15 2 2 4-4"/>',
    wrench: '<path d="M14.5 6.5a3.5 3.5 0 0 0-4.9 4.4L4 16.5V20h3.5l5.6-5.6a3.5 3.5 0 0 0 4.4-4.9l-2.1 2.1-2.1-2.1 2.1-2.1c-.3-.3-.6-.6-.9-.9Z"/>',
    coins: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
    any: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 13v5.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H11"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8h.01"/>'
  };

  const makeSvg = (body, size) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = `<svg viewBox="0 0 24 24" width="${size || 20}" height="${size || 20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    return tpl.content.firstChild;
  };

  const STEPS = [
    {
      key: 'target', label: '사용처', question: '어디에서 사용하시나요?',
      options: [
        { value: '1-2인', label: '1~2인 가구', desc: '설치 면적과 월 부담 중심', icon: 'home' },
        { value: '가족', label: '가족', desc: '사용량과 관리 편의 중심', icon: 'family' },
        { value: '매장', label: '카페·미용실·사무실', desc: '이용 인원과 방문관리 중심', icon: 'store' }
      ]
    },
    {
      key: 'category', label: '품목', question: '어떤 품목을 찾으세요?',
      options: [
        { value: '정수기', label: '정수기', desc: '급수·배수 조건 확인', icon: 'drop' },
        { value: '공기청정기', label: '공기청정기', desc: '사용 면적·필터 주기 확인', icon: 'wind' },
        { value: '비데', label: '비데', desc: '변기 규격·콘센트 위치 확인', icon: 'bidet' },
        { value: '매트리스', label: '매트리스', desc: '침대 프레임·케어 주기 확인', icon: 'bed' },
        { value: '안마의자', label: '안마의자', desc: '반입 동선·설치 면적 확인', icon: 'chair' }
      ]
    },
    {
      key: 'pref', label: '관리방식', question: '가장 중요한 조건은 무엇인가요?',
      options: [
        { value: '방문관리', label: '방문관리', desc: '정기 방문 점검을 맡겨요', icon: 'visit' },
        { value: '자가관리', label: '자가관리', desc: '필터를 직접 교체해요', icon: 'wrench' },
        { value: 'price', label: '월 요금 낮은 순', desc: '확인된 월 요금 기준', icon: 'coins' },
        { value: 'any', label: '상관없음', desc: '조건 점수가 높은 순', icon: 'any' }
      ]
    }
  ];

  let answer = {};
  let timer = null;

  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const won = n => n.toLocaleString('ko-KR') + '원';
  const validUrl = u => /^https:\/\/cowayshare\.onelink\.me\/0RpM\/[\w-]+/.test(u || '');
  const lowest = p => Math.min(...Object.values(p.monthly_fee).filter(v => v > 0), Infinity);

  function setSteps(state) {
    stepEls.forEach((li, i) => {
      li.classList.toggle('is-active', i === state);
      li.classList.toggle('is-done', i < state);
      if (i === state) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
  }

  function botSay(text) {
    const row = el('div', '', 'msg-row bot');
    const av = el('span', '', 'msg-avatar');
    av.setAttribute('aria-hidden', 'true');
    av.appendChild(makeSvg(ICONS.sparkle, 15));
    row.append(av, el('div', text, 'msg'));
    log.appendChild(row);
  }

  function userSay(text) {
    const row = el('div', '', 'msg-row me');
    row.appendChild(el('div', text, 'msg'));
    log.appendChild(row);
  }

  function choicesFor(i) {
    const step = STEPS[i];
    box.replaceChildren(...step.options.map(opt => {
      const b = el('button', '', 'choice');
      b.type = 'button';
      const ic = el('span', '', 'choice-icon');
      ic.setAttribute('aria-hidden', 'true');
      ic.appendChild(makeSvg(ICONS[opt.icon] || ICONS.sparkle, 20));
      const copy = el('span', '', 'choice-copy');
      copy.append(el('strong', opt.label), el('small', opt.desc));
      const arrow = makeSvg(ICONS.chevron, 16);
      arrow.classList.add('choice-arrow');
      b.append(ic, copy, arrow);
      b.addEventListener('click', () => pick(i, opt));
      return b;
    }));
  }

  function ask(i) {
    setSteps(i);
    const step = STEPS[i];
    botSay(step.question);
    choicesFor(i);
  }

  function pick(i, opt) {
    if (timer) return;
    const step = STEPS[i];
    answer[step.key] = opt.value;
    userSay(opt.label);
    [...box.querySelectorAll('button')].forEach(b => { b.disabled = true; });
    box.replaceChildren();
    timer = setTimeout(() => {
      timer = null;
      if (i < STEPS.length - 1) ask(i + 1);
      else result();
    }, 240);
  }

  function listBlock(title, items, cls) {
    const wrap = el('div', '', 'rec-list ' + cls);
    wrap.appendChild(el('h4', title));
    const ul = el('ul');
    items.forEach(t => ul.appendChild(el('li', t)));
    wrap.appendChild(ul);
    return wrap;
  }

  function card(p, idx) {
    const c = el('article', '', 'rec-card');
    const head = el('div', '', 'rec-head');
    const info = el('div', '', 'rec-info');
    const tags = el('div', '', 'rec-tags');
    tags.appendChild(el('span', p.category, 'cat-tag'));
    p.targets.forEach(t => tags.appendChild(el('span', t, 'badge badge-target')));
    p.care_types.forEach(t => tags.appendChild(el('span', t, 'badge badge-care')));
    info.append(tags, el('h3', p.name), el('p', '프로모션: ' + (p.promo_note || '공식 페이지 확인'), 'rec-promo'));
    head.append(info, el('span', '추천 ' + (idx + 1), 'rec-rank'));
    c.appendChild(head);

    const grid = el('div', '', 'term-grid');
    [36, 60, 72, 84].forEach(m => {
      const fee = p.monthly_fee[m];
      const cell = el('div', '', 'term-card' + (fee ? '' : ' is-pending'));
      const year = el('span', '', 'term-year');
      year.append(el('strong', (m / 12) + '년'), el('small', m + '개월'));
      cell.appendChild(year);
      if (fee) {
        cell.append(el('strong', '월 ' + won(fee), 'term-monthly'), el('span', '총 ' + won(fee * m), 'term-total'));
      } else {
        cell.appendChild(el('span', '공식 페이지 확인', 'term-monthly'));
      }
      grid.appendChild(cell);
    });
    c.appendChild(grid);

    if (p.pros.length || p.cons.length) {
      const lists = el('div', '', 'rec-lists');
      if (p.pros.length) lists.appendChild(listBlock('장점', p.pros, 'pros'));
      if (p.cons.length) lists.appendChild(listBlock('체크포인트', p.cons, 'cons'));
      c.appendChild(lists);
    }

    const foot = el('div', '', 'rec-foot');
    if (validUrl(p.partner_url)) {
      const a = el('a', '', 'btn btn-primary');
      a.href = p.partner_url;
      a.target = '_blank';
      a.rel = 'sponsored noopener';
      a.append(document.createTextNode('공식 상세·신청 바로가기 '), makeSvg(ICONS.external, 16));
      foot.appendChild(a);
    } else {
      const span = el('span', '', 'btn btn-disabled');
      span.setAttribute('aria-disabled', 'true');
      span.append(makeSvg(ICONS.info, 16), document.createTextNode('공식 신청 링크 준비 중'));
      foot.appendChild(span);
    }
    const note = el('div', '', 'rec-note');
    note.append(
      el('small', affText),
      el('small', `표기 요금은 ${p.updated_at} 공식몰 공개 기준이며, 월별 프로모션·제휴카드 조건에 따라 실제 견적은 달라질 수 있습니다.`)
    );
    foot.appendChild(note);
    c.appendChild(foot);

    c.style.animationDelay = (idx * 60) + 'ms';
    return c;
  }

  function result() {
    setSteps(STEPS.length);
    const { target, category, pref } = answer;
    let list = products.filter(p => p.category === category);
    const score = p => (p.targets.includes(target) ? 2 : 0) + (p.care_types.includes(pref) ? 3 : 0);
    list.sort((a, b) => {
      if (pref === 'price') {
        const diff = lowest(a) - lowest(b);
        if (Number.isFinite(diff) && diff !== 0) return diff;
      }
      return score(b) - score(a);
    });
    list = list.slice(0, 3);
    botSay(list.length
      ? `${category} 추천 모델 ${list.length}개입니다. 조건과 가까운 순서로 보여드려요.`
      : '등록된 모델이 없습니다.');
    if (pref === 'price' && list.some(p => lowest(p) === Infinity)) {
      botSay('요금이 확인되지 않은 모델이 있어 월 요금 순서는 정확하지 않을 수 있습니다.');
    }
    list.forEach((p, idx) => log.appendChild(card(p, idx)));
  }

  function reset() {
    if (timer) { clearTimeout(timer); timer = null; }
    answer = {};
    log.replaceChildren();
    box.replaceChildren();
    ask(0);
  }

  resetBtn.addEventListener('click', reset);
  ask(0);
})();
