import { analyse, render } from './spectro.js';
import { SIGNALS, GRADES, CODAS, PREDATORS, YARD, YARD_CATS } from './data.js';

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
function stopAll() { if (playing) { playing.stop(); playing = null; } }

/* ── карточка сигнала ────────────────────────────────────────── */
export function signalCard(key, opts = {}) {
  const s = typeof key === 'string' ? (SIGNALS[key] || YARD[key]) : key;
  const g = GRADES[s.grade];
  const marks = s.marks || [];
  const groups = s.groups || [];

  const el = document.createElement('div');
  el.className = 'sig' + (opts.compact ? ' compact' : '');
  el.innerHTML = `
    <div class="sig-top">
      <span class="picks">
        <button class="play"><i></i><span>слушать</span></button>
        ${groups.map(gr =>
          `<button class="pick" data-g="${gr.id}">${gr.label}<i>${gr.gloss}</i></button>`
        ).join('')}
        <button class="pick slow" title="Замедлить втрое. Высота тоже упадёт — зато слышно устройство каждой ноты">×3<span class="slow-word"> медленнее</span></button>
      </span>
      <span class="grade" data-g="${s.grade}" title="${g.hint}">
        <span class="dots">${[1,2,3,4].map(i =>
          `<b class="${i <= g.n ? 'f' : ''}">·</b>`).join('')}</span>
        ${s.grade}
      </span>
    </div>
    <div class="sig-body">
      <canvas class="spectro${opts.tall ? ' tall' : ''}"></canvas>
      <div class="marks"></div>
    </div>
    <div class="sig-foot">
      <span>${s.species || s.sp || ''}<br><span style="color:var(--faint)">${s.gloss}</span></span>
      <span style="text-align:right">${s.by}</span>
    </div>`;

  const cv    = el.querySelector('canvas');
  const btn   = el.querySelector('.play');
  const lab   = btn.querySelector('span');
  const layer = el.querySelector('.marks');
  let draw = null, spec = null, src = null, raf = 0, dur = 0;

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
     экрану — или сразу по нажатию «слушать». */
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
        `<div style="padding:34px 16px;font-family:var(--mono);font-size:12px;
          color:var(--dim)">звук не загрузился — ${s.file}</div>`;
    });
    return readyP;
  }
  const io = new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting)) { start(); io.disconnect(); }
  }, { rootMargin: '700px 0px' });
  io.observe(el);
  if (opts.eager) start();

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
    playing = { stop() {
      timeline.forEach(t => { try { t.node.stop(); } catch (e) {} });
    } };

    btn.classList.toggle('on', !segs && rate === 1);
    if (rate !== 1) el.querySelector('.pick.slow').classList.add('on');
    if (tag) el.querySelector(`.pick[data-g="${tag}"]`).classList.add('on');
    lab.textContent = segs ? 'слушать' : 'звучит';
    layer.classList.toggle('focus', !!tag);

    const tick = () => {
      const now = ac().currentTime;
      if (now >= last.to + 0.05) { finish(); return; }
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
    btn.classList.remove('on'); lab.textContent = 'слушать';
    el.querySelectorAll('.pick').forEach(b => b.classList.remove('on'));
    layer.classList.remove('focus');
    layer.querySelectorAll('.mk').forEach(n => n.classList.remove('on', 'dim'));
    if (draw) draw(0);
    playing = null; src = null;
  }

  btn.onclick = () => (src ? (stopAll(), finish()) : play(null));
  cv.onclick  = btn.onclick;
  el.querySelector('.pick.slow').onclick = function () {
    if (this.classList.contains('on')) { stopAll(); finish(); return; }
    play(null, null, 1 / 3);
  };

  el.querySelectorAll('.pick:not(.slow)').forEach(b => {
    b.onclick = () => {
      if (b.classList.contains('on')) { stopAll(); finish(); return; }
      const id = b.dataset.g;
      const segs = marks.filter(m => m.g === id).map(m => ({ t0:m.t0, t1:m.t1 }));
      if (!segs.length) return;
      layer.querySelectorAll('.mk').forEach(n =>
        n.classList.toggle('dim', n.dataset.g !== id));
      play(segs, id);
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

/* ── ритм щелчков кашалота ───────────────────────────────────── */
export function codaTracks(host) {
  const span = 1300;                       // мс на всю дорожку
  host.innerHTML = CODAS.map(c => {
    let t = 0;
    const marks = [0, ...c.ici].map(d => (t += d));
    return `<div class="coda-row">
      <span class="coda-lab">${c.name}</span>
      <span class="coda-track">${marks.map((m, j) =>
        `<b class="${j === 0 ? 'hi' : ''}" style="left:${m / span * 100}%"></b>`
      ).join('')}</span>
      <span class="coda-lab" style="width:152px;text-align:right">${
        c.ici.join(' · ')} мс</span>
    </div>`;
  }).join('');
}

/* ── таблица Темплтона ───────────────────────────────────────── */
export function predatorTable(host) {
  host.innerHTML = `<table>
    <tr><th>хищник</th><th>масса</th><th>нот D</th><th>опасность</th></tr>
    ${PREDATORS.map(p => `<tr>
      <td>${p.sp}<br><span style="color:var(--faint)">${p.lat}</span></td>
      <td class="n">${p.g} г</td>
      <td class="n" style="color:var(--accent)">${p.d}</td>
      <td>${p.risk}</td></tr>`).join('')}
  </table>`;
}

/* ── поле «опись» ────────────────────────────────────────────── */
export function field(host, total = 900, lit = 40) {
  const idx = new Set();
  // равномерно, но не по решётке — иначе читается как узор
  while (idx.size < lit) idx.add(Math.floor(Math.random() * total));
  host.innerHTML = Array.from({length: total}, (_, i) =>
    `<i class="${idx.has(i) ? 'lit' : ''}"></i>`).join('');
}

/* ── тренажёр «Что это было?» ────────────────────────────────
   Шесть раундов, по одному на категорию, порядок случайный.
   Карточка показывается без подписи; после ответа — кто это
   и по какому признаку формы это можно было узнать.
   ──────────────────────────────────────────────────────────── */
export function yardQuiz(host) {
  const pool = Object.entries(YARD).filter(([, s]) => s.cat)
    .map(([k, s]) => ({ ...s, key: k }));
  pool.push({ ...SIGNALS.seet, key: 'seet', cat: 'freeze',
              cue: 'тонко, высоко, чисто — самый трудный для пеленга звук' });
  const cats = Object.keys(YARD_CATS).sort(() => Math.random() - 0.5);
  const rounds = cats.map(c => {
    const opts = pool.filter(s => s.cat === c);
    return opts[Math.floor(Math.random() * opts.length)];
  });
  let i = 0, score = 0;

  host.innerHTML = `
    <div class="quiz-head">
      <span class="tag">раунд <b class="mono" data-q="n">1</b> из ${rounds.length}</span>
      <span class="tag">верно <b class="mono" data-q="score">0</b></span>
    </div>
    <div data-q="card"></div>
    <p class="hint">Послушайте и решите, что это за сигнал. Вид угадывать не нужно —
    только задачу звука.</p>
    <div class="opts" data-q="opts"></div>
    <div class="reveal" data-q="reveal"></div>`;
  const cardHost = host.querySelector('[data-q=card]');
  const optsHost = host.querySelector('[data-q=opts]');
  const reveal   = host.querySelector('[data-q=reveal]');

  function round() {
    const s = rounds[i];
    host.querySelector('[data-q=n]').textContent = i + 1;
    cardHost.innerHTML = '';
    // без подписи, без разметки, без класса — только звук и картинка
    cardHost.appendChild(signalCard(
      { ...s, species: '· · ·', title: '', gloss: '', by: '', marks: [], groups: [] },
      { compact: true }));
    reveal.classList.remove('show'); reveal.innerHTML = '';
    optsHost.innerHTML = Object.entries(YARD_CATS).map(([id, c]) =>
      `<button class="opt" data-v="${id}">${c.label}</button>`).join('');
    optsHost.querySelectorAll('button').forEach(b => b.onclick = () => answer(b, s));
  }

  function answer(btn, s) {
    const ok = btn.dataset.v === s.cat;
    if (ok) score++;
    host.querySelector('[data-q=score]').textContent = score;
    optsHost.querySelectorAll('button').forEach(o => {
      o.disabled = true;
      if (o.dataset.v === s.cat) o.classList.add('right');
      else if (o === btn)        o.classList.add('wrong');
    });
    stopAll();
    const last = i === rounds.length - 1;
    reveal.innerHTML = `
      <p><b>${YARD_CATS[s.cat].label}.</b> ${s.species} — ${s.title}.</p>
      <p class="muted" style="font-size:13.5px">Признак формы: <em>${s.cue || YARD_CATS[s.cat].cue}</em>.</p>
      <div class="opts"><button class="opt" data-q="next">${
        last ? `итог: ${score} из ${rounds.length} — ещё раз` : 'дальше'}</button></div>`;
    reveal.classList.add('show');
    reveal.querySelector('[data-q=next]').onclick = () => {
      if (last) { i = 0; score = 0; rounds.sort(() => Math.random() - 0.5);
                  host.querySelector('[data-q=score]').textContent = 0; }
      else i++;
      round();
    };
  }
  round();
}

/* ── проверка уха ──────────────────────────────────────────────
   earQuiz(host, { pool, answers, rounds, map })
   pool    — сигналы с полем cat;  answers — какие категории предлагать;
   map     — необязательная функция cat → категория ответа
             (глава 1: всё, что не песня, — крик).
   Раунды идут по категориям по кругу, чтобы каждая встретилась.
   ──────────────────────────────────────────────────────────── */
export function earQuiz(host, { pool, answers, cats, rounds = 4, map = c => c }) {
  const items = pool.filter(s => s.cat).map(s => ({ ...s, ans: map(s.cat) }))
                    .filter(s => answers.includes(s.ans));
  const order = [];
  const byAns = Object.fromEntries(answers.map(a => [a, items.filter(s => s.ans === a)]));
  for (let i = 0; i < rounds; i++) {
    const a = answers[i % answers.length];
    const opts = byAns[a]; if (!opts?.length) continue;
    order.push(opts[Math.floor(Math.random() * opts.length)]);
  }
  order.sort(() => Math.random() - 0.5);
  let i = 0, score = 0;
  host.innerHTML = `
    <div class="quiz-head">
      <span class="tag">раунд <b class="mono" data-q="n">1</b> из ${order.length}</span>
      <span class="tag">верно <b class="mono" data-q="score">0</b></span>
    </div>
    <div data-q="card"></div>
    <div class="opts" data-q="opts"></div>
    <div class="reveal" data-q="reveal"></div>`;
  const cardHost = host.querySelector('[data-q=card]');
  const optsHost = host.querySelector('[data-q=opts]');
  const reveal   = host.querySelector('[data-q=reveal]');
  function round() {
    const s = order[i];
    host.querySelector('[data-q=n]').textContent = i + 1;
    cardHost.innerHTML = '';
    cardHost.appendChild(signalCard(
      { ...s, sp: '· · ·', species: '· · ·', title: '', gloss: '', by: '', marks: [], groups: [] },
      { compact: true, eager: true }));
    reveal.classList.remove('show'); reveal.innerHTML = '';
    optsHost.innerHTML = answers.map(a =>
      `<button class="opt" data-v="${a}">${cats[a].label}</button>`).join('');
    optsHost.querySelectorAll('button').forEach(b => b.onclick = () => answer(b, s));
  }
  function answer(btn, s) {
    if (btn.dataset.v === s.ans) score++;
    host.querySelector('[data-q=score]').textContent = score;
    optsHost.querySelectorAll('button').forEach(o => {
      o.disabled = true;
      if (o.dataset.v === s.ans) o.classList.add('right');
      else if (o === btn)        o.classList.add('wrong');
    });
    stopAll();
    const last = i === order.length - 1;
    reveal.innerHTML = `
      <p><b>${cats[s.ans].label}.</b> ${s.sp || s.species} — ${s.title}.</p>
      <p class="muted" style="font-size:13.5px">Признак: <em>${s.cue || cats[s.ans].cue}</em>.</p>
      <div class="opts"><button class="opt" data-q="next">${
        last ? `итог ${score} из ${order.length} — ещё раз` : 'дальше'}</button></div>`;
    reveal.classList.add('show');
    reveal.querySelector('[data-q=next]').onclick = () => {
      if (last) { i = 0; score = 0; order.sort(() => Math.random() - 0.5);
                  host.querySelector('[data-q=score]').textContent = 0; }
      else i++;
      round();
    };
  }
  if (order.length) round();
}

