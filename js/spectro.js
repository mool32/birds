/* ── спектрограмма ─────────────────────────────────────────────
   FFT считается здесь, из настоящего звука. Ни один глиф
   на этом сайте не нарисован вручную.
   ──────────────────────────────────────────────────────────── */

/* Итеративное БПФ по основанию 2, на месте. */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i],re[j]]=[re[j],re[i]]; [im[i],im[j]]=[im[j],im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i+k],        ui = im[i+k];
        const vr = re[i+k+len/2]*cr - im[i+k+len/2]*ci;
        const vi = re[i+k+len/2]*ci + im[i+k+len/2]*cr;
        re[i+k] = ur + vr;  im[i+k] = ui + vi;
        re[i+k+len/2] = ur - vr;  im[i+k+len/2] = ui - vi;
        const nr = cr*wr - ci*wi; ci = cr*wi + ci*wr; cr = nr;
      }
    }
  }
}

const hann = n => Float32Array.from({length:n}, (_,i) =>
  0.5 - 0.5*Math.cos(2*Math.PI*i/(n-1)));

/* AudioBuffer → матрица дБ [кадр][бин] */
export function analyse(buf, {nfft=512, hop=128, fmin=0, fmax=10000} = {}) {
  const sr = buf.sampleRate;
  // сведение в моно
  const x = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < x.length; i++) x[i] += d[i] / buf.numberOfChannels;
  }
  const win = hann(nfft);
  const b0 = Math.max(1, Math.floor(fmin / sr * nfft));
  const b1 = Math.min(nfft/2, Math.ceil(fmax / sr * nfft));
  const frames = Math.max(1, Math.floor((x.length - nfft) / hop));
  const out = [];
  const re = new Float32Array(nfft), im = new Float32Array(nfft);
  for (let f = 0; f < frames; f++) {
    const off = f * hop;
    for (let i = 0; i < nfft; i++) { re[i] = x[off+i] * win[i]; im[i] = 0; }
    fft(re, im);
    const col = new Float32Array(b1 - b0);
    for (let k = b0; k < b1; k++)
      col[k-b0] = 10 * Math.log10(re[k]*re[k] + im[k]*im[k] + 1e-12);
    out.push(col);
  }
  return { cols: out, dur: x.length / sr, bins: b1 - b0, fmin, fmax };
}

/* Перцентиль по всей матрице — чтобы контраст не зависел от громкости. */
function pct(cols, ...ps) {
  const all = new Float32Array(cols.length * cols[0].length);
  let i = 0;
  for (const c of cols) for (const v of c) all[i++] = v;
  all.sort();
  return ps.map(p => all[Math.min(all.length-1, Math.floor(p * all.length))]);
}

/* Палитры. Тёмная тема: фон → пепел → кость; светлая: фон → чернила.
   «Тёплая» палитра красит уже прочитанное — свет, прошедший по строке.
   Первая ступень — цвет фона страницы (CSS-переменная --spec-bg),
   поэтому спектрограмма лежит прямо на странице, без рамки. */
const PAL = {
  dark: {
    bg:   [11,18,14],
    cold: [[30,36,30],[92,100,86],[176,184,166],[225,231,217]],
    hot:  [[48,36,14],[150,104,30],[212,164,62],[240,214,150]],
    head: '#D9A93F'
  },
  light: {
    bg:   [238,241,231],
    cold: [[214,220,207],[150,160,145],[70,82,72],[18,26,21]],
    hot:  [[236,214,168],[205,156,66],[150,100,22],[92,58,8]],
    head: '#9A6A12'
  },
};
function cssColor(el) {
  const v = getComputedStyle(el).getPropertyValue('--spec-bg').trim();
  let m = v.match(/^#([0-9a-f]{6})$/i);
  if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  m = v.match(/^#([0-9a-f]{3})$/i);
  if (m) return [...m[1]].map(c => parseInt(c + c, 16));
  m = v.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/);
  return m ? [+m[1], +m[2], +m[3]] : null;
}
export const theme = () =>
  document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
function ramp(stops, t) {
  if (!Number.isFinite(t)) t = 0;          // тишина или нулевой размах
  const s = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1);
  const i = Math.floor(s), f = s - i, a = stops[i], b = stops[i+1];
  return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f];
}

function paint(spec, w, h, stops, lo, hi) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const nc = spec.cols.length, nb = spec.bins;
  for (let px = 0; px < w; px++) {
    const c = spec.cols[Math.min(nc-1, Math.floor(px / w * nc))];
    for (let py = 0; py < h; py++) {
      // линейная ось частот: гармонические стопки нот D остаются
      // равномерными и читаются как штриховка знака
      const k = Math.min(nb-1, Math.round((1 - py / h) * (nb - 1)));
      // гамма поднимает средние тона, фон уходит в чёрный
      const t = Math.pow(Math.max(0, Math.min(1, (c[k] - lo) / (hi - lo))), 0.68);
      const [r,g,b] = ramp(stops, t);
      const o = (py * w + px) * 4;
      img.data[o] = r; img.data[o+1] = g; img.data[o+2] = b; img.data[o+3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/* Рисует спектрограмму в canvas. Возвращает функцию сдвига «прочитанного»
   или null, если у канваса ещё нет размера — тогда вызывающий подождёт. */
export function render(canvas, spec, plo = 0.82) {
  const P = PAL[theme()];
  const bg = cssColor(canvas) || P.bg;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  if (!w || !h) return null;
  canvas.width = w; canvas.height = h;
  let [lo, hi] = pct(spec.cols, plo, 0.997);
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo < 1e-6) { lo = -120; hi = -20; }
  const cold = paint(spec, w, h, [bg, ...P.cold], lo, hi);
  const hot  = paint(spec, w, h, [bg, ...P.hot], lo, hi);
  const ctx = canvas.getContext('2d');
  return function draw(progress = 0) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(cold, 0, 0);
    const x = progress * w;
    if (x > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, x, h); ctx.clip();
      ctx.drawImage(hot, 0, 0);
      ctx.restore();
      ctx.fillStyle = P.head;
      ctx.fillRect(x - dpr, 0, dpr * 1.5, h);
    }
  };
}
