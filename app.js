(() => {
  'use strict';

  const PDF = 'Rampenissens-julehefte-med-flere-rekvisitter.pdf';
  const IDEER = window.IDEER;
  const HILSENER = window.HILSENER;

  const CATS = [
    { id: 'forsok', name: 'Forsøk', sub: 'Barn · 1–50', color: 'var(--c-forsok)' },
    { id: 'strek', name: 'Enkle streker', sub: 'Barn · 51–100', color: 'var(--c-strek)' },
    { id: 'tolv', name: 'Fra 12 år', sub: '101–150', color: 'var(--c-tolv)' },
    { id: 'voksen', name: 'Voksne', sub: 'Grov humor · 151–200', color: 'var(--c-voksen)' },
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
  const TIMES = [
    { v: 0, name: 'Alle' }, { v: 2, name: '≤ 2 min' }, { v: 3, name: '≤ 3 min' },
    { v: 5, name: '≤ 5 min' }, { v: 10, name: '≤ 10 min' },
  ];
  const VIEWS = [
    { id: 'alle', name: 'Alle' }, { id: 'fav', name: '♥ Favoritter' },
    { id: 'ubrukt', name: 'Ikke brukt' }, { id: 'brukt', name: '✓ Brukt' },
  ];

  // ---------- Lagring ----------
  const store = {
    get(k) { try { return new Set(JSON.parse(localStorage.getItem('rampenisse:' + k) || '[]')); } catch { return new Set(); } },
    set(k, s) { try { localStorage.setItem('rampenisse:' + k, JSON.stringify([...s])); } catch {} },
  };
  const favs = store.get('favoritter');
  const used = store.get('brukt');

  // ---------- Tilstand (speiles i URL) ----------
  const state = { q: '', cats: new Set(), tid: 0, nowait: false, view: 'alle', sort: 'n' };
  let shuffleSeed = Math.random();

  function readUrl() {
    const p = new URLSearchParams(location.search);
    state.q = p.get('q') || '';
    state.cats = new Set((p.get('type') || '').split(',').filter(c => CAT[c]));
    state.tid = +p.get('tid') || 0;
    state.nowait = p.get('ventetid') === 'nei';
    state.view = VIEWS.some(v => v.id === p.get('vis')) ? p.get('vis') : 'alle';
    state.sort = ['n', 'tid', 'tilfeldig'].includes(p.get('sort')) ? p.get('sort') : 'n';
  }
  function writeUrl() {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.cats.size) p.set('type', [...state.cats].join(','));
    if (state.tid) p.set('tid', state.tid);
    if (state.nowait) p.set('ventetid', 'nei');
    if (state.view !== 'alle') p.set('vis', state.view);
    if (state.sort !== 'n') p.set('sort', state.sort);
    const s = p.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }

  // ---------- Hjelpere ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s ?? '').toLowerCase();
  const terms = () => norm(state.q).split(/\s+/).filter(Boolean);
  const pad = n => String(n).padStart(3, '0');
  const img = n => `img/${pad(n)}.jpg`;
  const pdfLink = (p, label) => `<a class="btn ghost" href="${PDF}#page=${p}" target="_blank" rel="noopener">🖨 ${esc(label)} (s. ${p})</a>`;

  function highlight(text) {
    const t = terms();
    let out = esc(text);
    if (!t.length) return out;
    const re = new RegExp('(' + t.map(x => esc(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    return out.replace(re, '<mark>$1</mark>');
  }

  // Del "Du trenger" på komma, men ikke inni parenteser
  function splitNeed(s) {
    const parts = []; let depth = 0, cur = '';
    for (const ch of s) {
      if (ch === '(') depth++;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === ',' && !depth) { parts.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts.map(p => p.charAt(0).toUpperCase() + p.slice(1));
  }

  IDEER.forEach(i => {
    i.hay = norm([i.title, i.desc, i.need, i.steps, i.lapp, CAT[i.cat].name].join(' '));
  });

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Kopiert!'); }
    catch { toast('Kunne ikke kopiere'); }
  }
  function printNote(text, sign) {
    let el = $('#printnote');
    if (!el) { el = document.createElement('div'); el.id = 'printnote'; document.body.appendChild(el); }
    el.innerHTML = `${esc(text)}<span class="sign">${esc(sign)}</span>`;
    document.body.classList.add('printing-note');
    const done = () => { document.body.classList.remove('printing-note'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  }

  // ---------- Filtrering ----------
  function filtered() {
    const t = terms();
    let list = IDEER.filter(i => {
      if (state.cats.size && !state.cats.has(i.cat)) return false;
      if (state.tid && i.min > state.tid) return false;
      if (state.nowait && i.wait) return false;
      if (state.view === 'fav' && !favs.has(i.n)) return false;
      if (state.view === 'brukt' && !used.has(i.n)) return false;
      if (state.view === 'ubrukt' && used.has(i.n)) return false;
      for (const w of t) {
        if (/^\d+$/.test(w) && +w === i.n) continue;
        if (!i.hay.includes(w)) return false;
      }
      return true;
    });
    if (state.sort === 'tid') list = list.slice().sort((a, b) => a.min - b.min || a.n - b.n);
    if (state.sort === 'tilfeldig') {
      const h = n => { const x = Math.sin(n * 9301 + shuffleSeed * 49297) * 233280; return x - Math.floor(x); };
      list = list.slice().sort((a, b) => h(a.n) - h(b.n));
    }
    return list;
  }

  // ---------- Kontroller ----------
  function chip(label, pressed, attrs = '', extra = '') {
    return `<button class="chip" aria-pressed="${pressed}" ${attrs}>${extra}${label}</button>`;
  }
  function renderControls() {
    const countIn = c => IDEER.filter(i => i.cat === c).length;
    $('#cats').innerHTML = CATS.map(c =>
      chip(`${esc(c.name)} <span class="num">${esc(c.sub)}</span>`, state.cats.has(c.id), `data-cat="${c.id}" title="${countIn(c.id)} idéer"`,
        `<span class="dot" style="background:${c.color}"></span>`)).join('');
    $('#times').innerHTML = TIMES.map(t => chip(esc(t.name), state.tid === t.v, `data-tid="${t.v}"`)).join('');
    $('#views').innerHTML = VIEWS.map(v => {
      const n = v.id === 'fav' ? favs.size : v.id === 'brukt' ? used.size : null;
      return chip(esc(v.name) + (n !== null ? ` <span class="num">${n}</span>` : ''), state.view === v.id, `data-view="${v.id}"`);
    }).join('');
    $('#nowait').checked = state.nowait;
    $('#sort').value = state.sort;
    if ($('#q').value !== state.q) $('#q').value = state.q;
  }

  let current = [];
  function renderGrid() {
    current = filtered();
    $('#count').textContent = current.length === IDEER.length
      ? `Alle ${IDEER.length} idéer` : `${current.length} av ${IDEER.length} idéer`;
    $('#empty').hidden = current.length > 0;
    $('#grid').innerHTML = current.map(i => `
      <article class="card${used.has(i.n) ? ' used' : ''}" tabindex="0" data-n="${i.n}" aria-label="${i.n}: ${esc(i.title)}">
        <img src="${img(i.n)}" alt="" loading="lazy" width="420" height="420">
        <span class="num-badge">${i.n}</span>
        <div class="icons">
          <button class="icon-btn used" data-act="used" aria-pressed="${used.has(i.n)}" title="Merk som brukt" aria-label="Merk som brukt">✓</button>
          <button class="icon-btn fav" data-act="fav" aria-pressed="${favs.has(i.n)}" title="Favoritt" aria-label="Favoritt">${favs.has(i.n) ? '♥' : '♡'}</button>
        </div>
        <div class="body">
          <h2>${highlight(i.title)}</h2>
          <div class="meta"><span class="badge ${i.cat}">${esc(CAT[i.cat].name)}</span><span>⏱ ${esc(i.tid)}</span></div>
        </div>
      </article>`).join('');
  }
  function update() { writeUrl(); renderControls(); renderGrid(); }

  function toggle(set, key, n) {
    set.has(n) ? set.delete(n) : set.add(n);
    store.set(key, set);
  }

  // ---------- Detaljvisning ----------
  const dlg = $('#detail');
  let openN = null;

  function openIdea(n, push = true) {
    const i = IDEER.find(x => x.n === n);
    if (!i) return;
    openN = n;
    $('#d-img').src = img(n);
    $('#d-img').alt = i.title;
    $('#d-cat').className = 'badge ' + i.cat;
    $('#d-cat').textContent = CAT[i.cat].name;
    $('#d-tid').textContent = '⏱ ' + i.tid;
    $('#d-n').textContent = 'Nr. ' + i.n;
    $('#d-title').textContent = i.title;
    $('#d-desc').textContent = i.desc;
    $('#d-need').innerHTML = splitNeed(i.need).map(x => `<li>${esc(x)}</li>`).join('');
    $('#d-steps-h').textContent = i.cat === 'forsok' ? 'Slik gjør dere' : 'Slik rigger du';
    $('#d-steps').textContent = i.steps;
    $('#d-lapp').innerHTML = i.lapp ? `
      <div class="lapp-h">Nisselapp</div>
      <blockquote>«${esc(i.lapp)}»</blockquote>
      <div class="sign">Hilsen rampenissene</div>
      <div class="lapp-actions">
        <button class="btn ghost" data-lapp="copy">Kopier</button>
        <button class="btn ghost" data-lapp="print">Skriv ut lappen</button>
      </div>` : '';
    $('#d-print').innerHTML = i.print.map(p => pdfLink(p.p, p.t)).join('');
    renderDetailToggles();
    if (!dlg.open) dlg.showModal();
    dlg.querySelector('.d-body').scrollTop = 0;
    if (push) history.replaceState(null, '', location.pathname + location.search + '#' + n);
  }
  function renderDetailToggles() {
    const f = favs.has(openN), u = used.has(openN);
    $('#d-fav').textContent = f ? '♥ Favoritt' : '♡ Legg til favoritt';
    $('#d-fav').classList.toggle('on', f);
    $('#d-used').textContent = u ? '✓ Brukt' : 'Merk som brukt';
    $('#d-used').classList.toggle('on', u);
  }
  function step(dir) {
    const list = current.length ? current : IDEER;
    let idx = list.findIndex(i => i.n === openN);
    idx = idx < 0 ? 0 : (idx + dir + list.length) % list.length;
    openIdea(list[idx].n);
  }
  function randomIdea() {
    const list = current.length ? current : IDEER;
    if (!current.length) toast('Ingen treff – trekker blant alle');
    let pick;
    do { pick = list[Math.floor(Math.random() * list.length)]; } while (list.length > 1 && pick.n === openN);
    openIdea(pick.n);
  }

  dlg.addEventListener('close', () => {
    openN = null;
    history.replaceState(null, '', location.pathname + location.search);
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('.close').addEventListener('click', () => dlg.close());
  $('#d-prev').addEventListener('click', () => step(-1));
  $('#d-next').addEventListener('click', () => step(1));
  $('#d-rand').addEventListener('click', randomIdea);
  $('#d-fav').addEventListener('click', () => { toggle(favs, 'favoritter', openN); renderDetailToggles(); renderControls(); renderGrid(); });
  $('#d-used').addEventListener('click', () => { toggle(used, 'brukt', openN); renderDetailToggles(); renderControls(); renderGrid(); });
  $('#d-lapp').addEventListener('click', e => {
    const a = e.target.closest('[data-lapp]'); if (!a) return;
    const i = IDEER.find(x => x.n === openN);
    if (a.dataset.lapp === 'copy') copy(`${i.lapp}\n\nHilsen rampenissene`);
    else printNote(i.lapp, 'Hilsen rampenissene');
  });
  document.addEventListener('keydown', e => {
    if (!dlg.open) {
      if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); showTab('ideer'); $('#q').focus(); }
      return;
    }
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  // ---------- Hendelser i rutenett/filtre ----------
  $('#grid').addEventListener('click', e => {
    const card = e.target.closest('.card'); if (!card) return;
    const n = +card.dataset.n;
    const act = e.target.closest('[data-act]');
    if (act) {
      e.stopPropagation();
      if (act.dataset.act === 'fav') { toggle(favs, 'favoritter', n); toast(favs.has(n) ? 'Lagt til i favoritter' : 'Fjernet fra favoritter'); }
      else { toggle(used, 'brukt', n); toast(used.has(n) ? 'Merket som brukt' : 'Ikke lenger brukt'); }
      renderControls(); renderGrid();
      return;
    }
    openIdea(n);
  });
  $('#grid').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card')) {
      e.preventDefault(); openIdea(+e.target.dataset.n);
    }
  });
  $('#cats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    const c = b.dataset.cat;
    state.cats.has(c) ? state.cats.delete(c) : state.cats.add(c);
    update();
  });
  $('#times').addEventListener('click', e => {
    const b = e.target.closest('[data-tid]'); if (!b) return;
    state.tid = +b.dataset.tid; update();
  });
  $('#views').addEventListener('click', e => {
    const b = e.target.closest('[data-view]'); if (!b) return;
    state.view = b.dataset.view; update();
  });
  $('#nowait').addEventListener('change', e => { state.nowait = e.target.checked; update(); });
  $('#sort').addEventListener('change', e => { state.sort = e.target.value; shuffleSeed = Math.random(); update(); });
  let qt;
  $('#q').addEventListener('input', e => {
    clearTimeout(qt);
    qt = setTimeout(() => { state.q = e.target.value.trim(); writeUrl(); renderGrid(); }, 120);
  });
  $('#reset').addEventListener('click', () => {
    Object.assign(state, { q: '', cats: new Set(), tid: 0, nowait: false, view: 'alle', sort: 'n' });
    update();
  });
  $('#random').addEventListener('click', randomIdea);

  // ---------- Faner ----------
  function showTab(id) {
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === id));
    document.querySelectorAll('.tab').forEach(s => { s.hidden = s.id !== 'tab-' + id; });
  }
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab);
  });

  // ---------- Hilsener ----------
  const H_GROUPS = [
    { id: 'barn', name: 'Til barn', page: 73, sign: 'Hilsen rampenissene' },
    { id: 'lillebror', name: 'Til lillebror – lett å lese', page: 85, sign: 'Hilsen nissen', big: true },
    { id: 'ungdom', name: 'Til ungdom', page: 74, sign: 'Hilsen rampenissene' },
    { id: 'voksne', name: 'Til voksne', page: 75, sign: 'Hilsen rampenissene' },
  ];
  $('#hilsener').innerHTML = H_GROUPS.map(g => `
    <div class="h-group">
      <h2>${esc(g.name)}</h2>
      <p class="sub">${HILSENER[g.id].length} lapper · <a href="${PDF}#page=${g.page}" target="_blank" rel="noopener">Skriv ut arket (s. ${g.page})</a></p>
      <div class="h-grid">
        ${HILSENER[g.id].map(t => `<button class="note${g.big ? ' big' : ''}" data-sign="${esc(g.sign)}" data-text="${esc(t)}" title="Trykk for å kopiere">${esc(t)}<span class="sign">${esc(g.sign)}</span></button>`).join('')}
      </div>
    </div>`).join('');
  $('#hilsener').addEventListener('click', e => {
    const b = e.target.closest('.note'); if (!b) return;
    copy(`${b.dataset.text}\n\n${b.dataset.sign}`);
  });

  // ---------- Utklipp ----------
  const PAGES = [
    ...Array.from({ length: 9 }, (_, k) => ({ p: 76 + k, t: `Forsøkskort ${k * 6 + 1}–${Math.min(50, k * 6 + 6)}`, s: 'Kort til barna, gjør dem sammen med en voksen' })),
    { p: 73, t: 'Nissehilsener til barn', s: '10 lapper' },
    { p: 74, t: 'Nissehilsener til ungdom', s: '10 lapper' },
    { p: 75, t: 'Nissehilsener til voksne', s: '10 lapper' },
    { p: 85, t: 'Små nisselapper til lillebror', s: 'Lett å lese' },
    ...Array.from({ length: 15 }, (_, k) => {
      const a = 51 + k * 10, b = a + 9;
      const c = a <= 100 ? 'Enkle rampestreker' : a <= 150 ? 'Fra 12 år' : 'Voksne';
      return { p: 86 + k, t: `Nisselapper ${a}–${b}`, s: c };
    }),
    { p: 101, t: 'Skilt og spill til voksenstrekene', s: 'Strek 169, 170, 184, 185, 188, 189' },
    { p: 102, t: 'Rekvisittene fra bildene', s: 'Strek 198, 199' },
    { p: 103, t: 'Skilt til snacks og bad', s: 'Strek 167, 170, 175' },
    { p: 104, t: 'Billett, gave og farevarsel', s: 'Strek 176, 177, 178' },
    { p: 105, t: 'Vindmåler, banning og fare', s: 'Strek 180, 181, 182' },
    { p: 106, t: 'Tøffelløp og sokketeater', s: 'Strek 183, 184' },
    { p: 107, t: 'Datingprofil og parterapi', s: 'Strek 185, 186, 187' },
    { p: 108, t: 'Terning, bingo og papirdyner', s: 'Strek 188, 189, 191' },
    { p: 109, t: 'Konvolutt, garanti og meny', s: 'Strek 192, 193, 195, 197' },
  ].sort((a, b) => a.p - b.p);
  $('#utskrift').innerHTML = PAGES.map(x =>
    `<a href="${PDF}#page=${x.p}" target="_blank" rel="noopener"><strong>${esc(x.t)}</strong><span>${esc(x.s)} · side ${x.p}</span></a>`).join('');

  // ---------- Start ----------
  readUrl();
  update();
  const h = parseInt(location.hash.slice(1), 10);
  if (h >= 1 && h <= 200) openIdea(h, false);
})();
