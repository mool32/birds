import { analyse, render } from './spectro.js';

/* ── звук ────────────────────────────────────────────────────── */
let AC = null;
const cache = new Map();
const ac = () => (AC ||= new (window.AudioContext || window.webkitAudioContext)());
async function load(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url)
      .then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })
      .then(b => ac().decodeAudioData(b)));
  }
  return cache.get(url);
}
let playing = null;                       // единовременно звучит одно
function stopAll() {
  if (!playing) return;
  const p = playing; playing = null;
  p.stop(); p.finish();
}

const esc = s => String(s ?? '').replace(/[&<>"]/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ── тема ────────────────────────────────────────────────────────
   Карточки помнят себя; при смене темы видимые перерисовываются
   сразу, остальные — когда доедут до экрана. */
const cards = new Set();
function syncMeta() {
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
}
export function setTheme(t, save) {
  document.documentElement.dataset.theme = t;
  if (save) try { localStorage.setItem('theme', t); } catch (e) {}
  syncMeta();
  for (const c of cards) c.themed();
}
export function themeToggle(btn) {
  const saved = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };
  const label = () => btn.setAttribute('aria-label',
    document.documentElement.dataset.theme === 'light' ? 'Тёмная тема' : 'Светлая тема');
  btn.onclick = () => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light', true);
    label();
  };
  const mq = matchMedia('(prefers-color-scheme: light)');
  const follow = e => { if (!saved()) { setTheme(e.matches ? 'light' : 'dark', false); label(); } };
  if (mq.addEventListener) mq.addEventListener('change', follow); else mq.addListener?.(follow);
  syncMeta(); label();
}

/* ── подпись: кто записал, откуда, лицензия — ссылками ─────────── */
const LIC = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-NC-SA 4.0': 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  'CC BY NC': 'https://creativecommons.org/licenses/by-nc/4.0/',
  'CC BY-NC': 'https://creativecommons.org/licenses/by-nc/4.0/',
  'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
};
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${esc(text)}</a>`;
function credit(by) {
  return String(by || '').split(' · ').map(t => {
    let m;
    if ((m = t.match(/^XC(\d+)$/))) return ext(`https://xeno-canto.org/${m[1]}`, t);
    if ((m = t.match(/^iNaturalist (\d+)$/))) return ext(`https://www.inaturalist.org/observations/${m[1]}`, t);
    if (LIC[t]) return ext(LIC[t], t);
    return esc(t);
  }).join(' · ');
}
/* «Turdus merula · чёрный дрозд» → «чёрный дрозд  Turdus merula» */
function nameOf(sp) {
  const m = String(sp || '').match(/^([A-Z][a-z]+ [a-z]+) · (.+)$/);
  return m ? `${esc(m[2])}<i>${esc(m[1])}</i>` : esc(sp);
}

/* ── карточка сигнала ────────────────────────────────────────────
   Спектрограмма — сама кнопка: нажали — звучит, нажали ещё — тишина.
   Под ней подпись, «×3» и ссылки на запись.
   opts: compact, tall, eager, hint, masked (подпись скрыта до reveal()) */
export function signalCard(s, opts = {}) {
  const marks = s.marks || [];
  const groups = s.groups || [];

  const el = document.createElement('figure');
  el.className = 'sig' + (opts.compact ? ' compact' : '') + (opts.masked ? ' masked' : '');
  el.innerHTML = `
    <div class="sig-body">
      <canvas class="spectro${opts.tall ? ' tall' : ''}" tabindex="0" role="button"
        aria-label="Послушать"></canvas>
      <div class="marks"></div>
    </div>
    <figcaption class="sig-cap">
      <div class="sig-line">
        <span class="sig-name"></span>
        <span class="sig-ctl">${groups.map(g =>
          `<button class="pick" data-g="${g.id}"${g.gloss ? ` title="${esc(g.gloss)}"` : ''}>${esc(g.label)}</button>`
        ).join('')}<button class="slow" aria-pressed="false"
          title="Втрое медленнее. Высота тоже падает втрое, зато слышно каждую ноту">×3</button></span>
      </div>
      ${opts.hint ? '<div class="sig-hint">нажмите на картинку, чтобы послушать</div>' : ''}
      <div class="sig-gloss"></div>
      <div class="sig-by"></div>
    </figcaption>`;

  const cv    = el.querySelector('canvas');
  const layer = el.querySelector('.marks');
  const slow  = el.querySelector('.slow');
  let draw = null, spec = null, src = null, raf = 0, dur = 0;

  function caption() {
    el.querySelector('.sig-name').innerHTML = nameOf(s.sp || s.species);
    const g = el.querySelector('.sig-gloss'), b = el.querySelector('.sig-by');
    g.textContent = s.gloss || ''; g.hidden = !s.gloss;
    b.innerHTML = credit(s.by);    b.hidden = !s.by;
  }
  if (!opts.masked) caption();
  el.reveal = () => { el.classList.remove('masked'); caption(); };

  function repaint() {
    if (!spec) return;
    const d = render(cv, spec, s.plo || 0.82);
    if (d) { draw = d; draw(0); }
  }

  /* Разметка живёт в тех же координатах, что и картинка:
     по горизонтали — время, по вертикали — частота от fmin до fmax. */
  function placeMarks() {
    if (!dur || !marks.length) return;
    const span = s.fmax - s.fmin;
    layer.innerHTML = marks.map((m, i) => {
      const l = m.t0 / dur * 100, w = (m.t1 - m.t0) / dur * 100;
      const t = (1 - (m.f1 - s.fmin) / span) * 100;
      const h = (m.f1 - m.f0) / span * 100;
      return `<span class="mk" data-i="${i}" data-g="${m.g || ''}"
        style="left:${l}%;width:${w}%;top:${Math.max(0,t)}%;height:${h}%"
        >${m.l ? `<u>${m.l}</u>` : ''}</span>`;
    }).join('');
    layer.querySelectorAll('.mk').forEach(node => {
      node.onclick = e => {
        e.stopPropagation();
        const m = marks[+node.dataset.i];
        play([{ t0: m.t0, t1: m.t1 }]);
      };
    });
  }

  /* Ленивая загрузка: на странице десятки карточек, декодировать всё
     разом при открытии нельзя. Стартуем, когда карточка подходит к
     экрану — или сразу по нажатию. */
  let readyP = null;
  function start() {
    if (readyP) return readyP;
    readyP = (async () => {
      const buf = await load(s.file);
      dur = buf.duration;
      spec = analyse(buf, { nfft:s.nfft, hop:s.hop, fmin:s.fmin, fmax:s.fmax });
      repaint(); placeMarks();
      return buf;
    })().catch(() => {
      el.querySelector('.sig-body').innerHTML =
        `<div class="sig-err">звук не загрузился — ${esc(s.file)}</div>`;
    });
    return readyP;
  }
  const io = new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting)) { start(); io.disconnect(); }
  }, { rootMargin: '700px 0px' });
  io.observe(el);
  if (opts.eager) start();

  /* смена темы: видимую перерисовать сейчас, остальные — позже */
  let visible = false, dirty = false;
  const seen = new IntersectionObserver(es => {
    visible = es[es.length - 1].isIntersecting;
    if (visible && dirty) { dirty = false; repaint(); }
  }, { rootMargin: '300px 0px' });
  seen.observe(el);
  const me = { themed() {
    if (!el.isConnected) { cards.delete(me); seen.disconnect(); return; }
    if (!spec) return;
    if (visible) repaint(); else dirty = true;
  } };
  cards.add(me);

  /* segs = null → весь файл; иначе список кусков, встык, с паузой между ними */
  async function play(segs, tag, rate = 1) {
    const buf = await start(); if (!buf) return;
    stopAll(); finish(); await ac().resume();

    const GAP = 0.22;
    const list = segs || [{ t0: 0, t1: buf.duration }];
    let at = ac().currentTime + 0.05;
    const timeline = [];
    for (const seg of list) {
      const len = seg.t1 - seg.t0;
      const node = ac().createBufferSource();
      node.buffer = buf; node.playbackRate.value = rate;
      node.connect(ac().destination);
      node.start(at, seg.t0, len);              // len — в секундах буфера
      timeline.push({ node, from: at, to: at + len / rate, seg, rate });
      at += len / rate + GAP;
    }
    const last = timeline[timeline.length - 1];
    src = timeline;
    playing = { owner: el, finish, stop() {
      timeline.forEach(t => { try { t.node.stop(); } catch (e) {} });
    } };

    el.classList.add('playing');
    document.documentElement.classList.add('heard');
    if (rate !== 1) { slow.classList.add('on'); slow.setAttribute('aria-pressed', 'true'); }
    if (tag) {
      el.querySelector(`.pick[data-g="${tag}"]`)?.classList.add('on');
      layer.querySelectorAll('.mk').forEach(n => n.classList.toggle('dim', n.dataset.g !== tag));
    }
    layer.classList.toggle('focus', !!tag);

    const tick = () => {
      const now = ac().currentTime;
      if (now >= last.to + 0.05) { if (playing?.owner === el) playing = null; finish(); return; }
      const cur = timeline.find(t => now >= t.from && now < t.to);
      if (cur && draw) draw((cur.seg.t0 + (now - cur.from) * cur.rate) / buf.duration);
      layer.querySelectorAll('.mk').forEach(n => {
        const m = marks[+n.dataset.i];
        n.classList.toggle('on', !!(cur && m.t0 >= cur.seg.t0 - 1e-3 && m.t1 <= cur.seg.t1 + 1e-3));
      });
      raf = requestAnimationFrame(tick);
    };
    tick();
  }

  function finish() {
    cancelAnimationFrame(raf);
    el.classList.remove('playing');
    el.querySelectorAll('.sig-ctl button').forEach(b => b.classList.remove('on'));
    slow.setAttribute('aria-pressed', 'false');
    layer.classList.remove('focus');
    layer.querySelectorAll('.mk').forEach(n => n.classList.remove('on', 'dim'));
    if (draw) draw(0);
    src = null;
  }

  const toggle = () => (src ? stopAll() : play(null));
  cv.onclick = toggle;
  cv.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
  };
  slow.onclick = () => (slow.classList.contains('on') ? stopAll() : play(null, null, 1 / 3));

  el.querySelectorAll('.pick').forEach(b => {
    b.onclick = () => {
      if (b.classList.contains('on')) { stopAll(); return; }
      const id = b.dataset.g;
      const segs = marks.filter(m => m.g === id).map(m => ({ t0:m.t0, t1:m.t1 }));
      if (segs.length) play(segs, id);
    };
  });

  // Подстраховки. В фоновой вкладке у канваса нулевая ширина,
  // а ResizeObserver там молчит — тогда рисуем при показе.
  new ResizeObserver(() => { repaint(); placeMarks(); }).observe(cv);
  document.addEventListener('visibilitychange', repaint);
  addEventListener('pageshow', repaint);
  return el;
}

/* ── разбор с вариантами ─────────────────────────────────────── */
export function quiz(el) {
  const answer = el.dataset.answer;
  const rev = el.querySelector('.reveal');
  el.querySelectorAll('button.opt').forEach(b => {
    b.onclick = () => {
      el.querySelectorAll('button.opt').forEach(o => {
        o.disabled = true;
        o.classList.add(o.dataset.v === answer ? 'right' : 'wrong');
      });
      rev.classList.add('show');
    };
  });
}

/* ── угадайка ──────────────────────────────────────────────────
   earQuiz(host, { items | pool, answers, cats, rounds, map })
   items   — свои записи, по раунду на каждую (порядок перемешивается);
   pool    — иначе берём случайные из пула, по кругу по вариантам ответа;
   map     — необязательная функция cat → вариант ответа
             (глава 1: всё, что не песня, — крик).
   Карточка без подписи; после ответа подпись открывается,
   а ниже — признак, по которому это можно было узнать.
   ──────────────────────────────────────────────────────────── */
export function earQuiz(host, { items, pool, answers, cats, rounds = 4, map = c => c }) {
  let order;
  if (items) {
    order = items.map(s => ({ ...s, ans: map(s.cat) }));
  } else {
    const all = pool.filter(s => s.cat).map(s => ({ ...s, ans: map(s.cat) }))
                    .filter(s => answers.includes(s.ans));
    const byAns = Object.fromEntries(answers.map(a => [a, all.filter(s => s.ans === a)]));
    order = [];
    for (let i = 0; i < rounds; i++) {
      const opts = byAns[answers[i % answers.length]]; if (!opts?.length) continue;
      order.push(opts[Math.floor(Math.random() * opts.length)]);
    }
  }
  shuffle(order);
  const many = order.length > 1;
  let i = 0, score = 0, card = null;
  host.insertAdjacentHTML('beforeend', `
    ${many ? `<div class="quiz-head">
      <span class="tag">запись <b data-q="n">1</b> из ${order.length}</span>
      <span class="tag">верно <b data-q="score">0</b></span>
    </div>` : ''}
    <div data-q="card"></div>
    <div class="opts" data-q="opts"></div>
    <div class="reveal" data-q="reveal"></div>`);
  const $ = q => host.querySelector(`[data-q="${q}"]`);
  const cardHost = $('card'), optsHost = $('opts'), reveal = $('reveal');

  function round() {
    const s = order[i];
    if (many) $('n').textContent = i + 1;
    cardHost.innerHTML = '';
    card = signalCard({ ...s, marks: [], groups: [] }, { compact: true, eager: true, masked: true });
    cardHost.appendChild(card);
    reveal.classList.remove('show'); reveal.innerHTML = '';
    optsHost.innerHTML = answers.map(a =>
      `<button class="opt" data-v="${a}">${esc(cats[a].label)}</button>`).join('');
    optsHost.querySelectorAll('button').forEach(b => b.onclick = () => answer(b, s));
  }
  function answer(btn, s) {
    if (btn.dataset.v === s.ans) score++;
    if (many) $('score').textContent = score;
    optsHost.querySelectorAll('button').forEach(o => {
      o.disabled = true;
      if (o.dataset.v === s.ans) o.classList.add('right');
      else if (o === btn)        o.classList.add('wrong');
    });
    card.reveal();
    const last = i === order.length - 1;
    reveal.innerHTML = `
      <p><b>${esc(cap(cats[s.ans].label))}.</b> Признак: ${esc(s.cue || cats[s.ans].cue)}.</p>
      ${many ? `<div class="opts"><button class="opt" data-q="next">${
        last ? `итог ${score} из ${order.length} — ещё раз` : 'дальше'}</button></div>` : ''}`;
    reveal.classList.add('show');
    const next = reveal.querySelector('[data-q="next"]');
    if (next) next.onclick = () => {
      stopAll();
      if (last) { i = 0; score = 0; shuffle(order); $('score').textContent = 0; }
      else i++;
      round();
    };
  }
  if (order.length) round();
}

/* ── какая из двух? ────────────────────────────────────────────
   pickOne(host, { items, answer, label }) — две карточки без подписей,
   под каждой кнопка; после выбора открываются обе подписи. */
export function pickOne(host, { items, answer, label }) {
  host.insertAdjacentHTML('beforeend',
    `<div class="pair" data-q="cards"></div>`);
  const wrap = host.querySelector('[data-q="cards"]');
  const cells = shuffle([...items]).map(s => {
    const cell = document.createElement('div');
    const card = signalCard(s, { masked: true });
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = label;
    cell.append(card, b); wrap.appendChild(cell);
    return { s, card, b };
  });
  cells.forEach(c => c.b.onclick = () => cells.forEach(o => {
    o.b.disabled = true; o.card.reveal();
    if (o.s === answer) o.b.classList.add('right');
    else if (o === c)   o.b.classList.add('wrong');
  }));
}
