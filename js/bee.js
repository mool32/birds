/* ── танец виляния ─────────────────────────────────────────────
   Единственный сигнал в биологии, который человек декодирует
   почти точно. Угол пробега к вертикали сота = угол к азимуту
   солнца. Длительность виляния = расстояние.
   Проверено гармоническим радаром: Riley et al., Nature 2005.
   ──────────────────────────────────────────────────────────── */

const KM_PER_SEC = 0.95;      // калибровка различается между подвидами
const C = { bone:'#E8E3D9', dim:'#7B766D', faint:'#3A3C3B',
            accent:'#C8552A', bg:'#101314', line:'#1E2223' };

export function mountBee(root) {
  const dance = root.querySelector('[data-bee=dance]');
  const map   = root.querySelector('[data-bee=map]');
  const sBear = root.querySelector('[data-bee=bearing]');
  const sDist = root.querySelector('[data-bee=distance]');
  const oBear = root.querySelector('[data-out=bearing]');
  const oDist = root.querySelector('[data-out=distance]');
  const check = root.querySelector('[data-bee=check]');
  const again = root.querySelector('[data-bee=again]');
  const out   = root.querySelector('[data-bee=out]');

  let theta, secs, sunAz, revealed = false;

  function newDance() {
    theta = Math.round(Math.random() * 350 / 5) * 5;    // угол на соте
    secs  = Math.round((0.6 + Math.random() * 3.2) * 10) / 10;
    sunAz = Math.round(Math.random() * 350 / 10) * 10;  // азимут солнца
    revealed = false;
    out.classList.remove('show');
    check.disabled = false;
    root.querySelector('[data-bee=theta]').textContent = theta + '°';
    root.querySelector('[data-bee=secs]').textContent  = secs.toFixed(1) + ' с';
    root.querySelector('[data-bee=sun]').textContent   = sunAz + '°';
    drawMap();
  }

  const trueBear = () => (sunAz + theta) % 360;
  const trueDist = () => secs * KM_PER_SEC;

  /* ── сот ── */
  let t0 = performance.now();

  function hex(x, cx, cy, r) {                 // одна ячейка сота
    x.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (30 + k * 60) * Math.PI / 180;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      k ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath(); x.stroke();
  }

  function drawBee(x, bx, by, ang, dpr, waggling, u) {
    // вид сверху: пчела ползёт по соту. Крылья разведены в стороны,
    // чтобы не перечёркивать брюшко.
    x.save(); x.translate(bx, by); x.rotate(ang);
    const col = waggling ? C.accent : C.dim;
    x.lineWidth = dpr * 1.25; x.strokeStyle = col;

    // крылья — по одному с каждой стороны, отведены назад
    x.globalAlpha = .55;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.ellipse(-1.6 * u, s * 3.0 * u, 3.2 * u, 1.05 * u, s * 0.30, 0, 7);
      x.stroke();
    }
    x.globalAlpha = 1;

    // брюшко в полоску
    x.beginPath(); x.ellipse(-3.2 * u, 0, 3.3 * u, 2.05 * u, 0, 0, 7); x.stroke();
    for (const d of [-1.35, 0, 1.35]) {
      const dx = -3.2 * u + d * u;
      const k = Math.sqrt(Math.max(0, 1 - (d * u / (3.3 * u)) ** 2)) * 2.05 * u;
      x.beginPath(); x.moveTo(dx, -k); x.lineTo(dx, k); x.stroke();
    }
    // грудь и голова
    x.beginPath(); x.arc(0.3 * u, 0, 1.85 * u, 0, 7); x.stroke();
    x.beginPath(); x.arc(2.9 * u, 0, 1.15 * u, 0, 7); x.stroke();
    // усики
    x.beginPath();
    x.moveTo(3.6 * u, -0.7 * u); x.quadraticCurveTo(5.0 * u, -1.8 * u, 5.4 * u, -2.9 * u);
    x.moveTo(3.6 * u,  0.7 * u); x.quadraticCurveTo(5.0 * u,  1.8 * u, 5.4 * u,  2.9 * u);
    x.stroke();
    x.restore();
  }

  function drawDance() {
    const cv = dance, dpr = Math.min(2, devicePixelRatio || 1);
    const w = cv.clientWidth * dpr, h = cv.clientHeight * dpr;
    if (!w || !h) { requestAnimationFrame(drawDance); return; }
    if (cv.width !== w) { cv.width = w; cv.height = h; }
    const x = cv.getContext('2d'), cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.26;

    x.clearRect(0, 0, w, h);

    // ── соты ──
    const r = Math.min(w, h) * 0.058, dx = r * Math.sqrt(3), dy = r * 1.5;
    x.strokeStyle = '#181B1C'; x.lineWidth = dpr;
    for (let row = -1; row * dy < h + dy; row++) {
      for (let col = -1; col * dx < w + dx; col++) {
        hex(x, col * dx + (row % 2 ? dx / 2 : 0), row * dy, r);
      }
    }

    // ── ось тяжести ──
    x.strokeStyle = C.faint; x.lineWidth = dpr; x.setLineDash([4 * dpr, 5 * dpr]);
    x.beginPath(); x.moveTo(cx, h * 0.10); x.lineTo(cx, h * 0.92); x.stroke();
    x.setLineDash([]);
    x.beginPath();                                   // стрелка «вверх»
    x.moveTo(cx, h * 0.075); x.lineTo(cx - 4 * dpr, h * 0.105);
    x.moveTo(cx, h * 0.075); x.lineTo(cx + 4 * dpr, h * 0.105);
    x.stroke();
    x.fillStyle = C.faint; x.font = `${10.5 * dpr}px 'IBM Plex Mono',monospace`;
    x.textAlign = 'center';
    x.fillText('вверх по соту', cx, h * 0.055);

    const a = (theta - 90) * Math.PI / 180;
    const ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R;

    // ── дуга угла ──
    x.strokeStyle = C.accent; x.globalAlpha = .45; x.lineWidth = dpr;
    x.beginPath(); x.arc(cx, cy, R * 0.40, -Math.PI / 2, a, false); x.stroke();
    x.globalAlpha = 1;
    const am = (-Math.PI / 2 + a) / 2;
    x.fillStyle = C.accent;
    x.fillText(theta + '°', cx + Math.cos(am) * R * 0.56, cy + Math.sin(am) * R * 0.56 + 4 * dpr);

    // ── восьмёрка ──
    x.strokeStyle = C.line; x.lineWidth = dpr * 1.2;
    for (const sgn of [1, -1]) {
      x.beginPath(); x.moveTo(cx, cy);
      const mx = cx + Math.cos(a) * R * 0.5 - Math.sin(a) * R * 0.9 * sgn;
      const my = cy + Math.sin(a) * R * 0.5 + Math.cos(a) * R * 0.9 * sgn;
      x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
    }
    x.strokeStyle = C.bone; x.lineWidth = dpr * 1.7;
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke();

    // ── пчела ──
    const per = secs + 1.6, tt = ((performance.now() - t0) / 1000) % per;
    let bx, by, ang = a, wag = 0, waggling = tt < secs;
    if (waggling) {
      const u = tt / secs; wag = Math.sin(tt * 44) * R * 0.07;
      bx = cx + Math.cos(a) * R * u - Math.sin(a) * wag;
      by = cy + Math.sin(a) * R * u + Math.cos(a) * wag;
      ang = a + Math.cos(tt * 44) * 0.30;
    } else {
      const u = (tt - secs) / 1.6;
      const sgn = (((performance.now() - t0) / 1000 / per) | 0) % 2 ? 1 : -1;
      const mx = cx + Math.cos(a) * R * 0.5 - Math.sin(a) * R * 0.9 * sgn;
      const my = cy + Math.sin(a) * R * 0.5 + Math.cos(a) * R * 0.9 * sgn;
      const v = 1 - u;
      bx = v * v * ex + 2 * v * u * mx + u * u * cx;
      by = v * v * ey + 2 * v * u * my + u * u * cy;
      const tx = 2 * v * (mx - ex) + 2 * u * (cx - mx);
      const ty = 2 * v * (my - ey) + 2 * u * (cy - my);
      ang = Math.atan2(ty, tx);
    }
    drawBee(x, bx, by, ang, dpr, waggling, Math.min(w, h) * 0.0092);

    x.fillStyle = waggling ? C.accent : C.dim;
    x.textAlign = 'left';
    x.fillText(waggling ? 'виляет — это и есть сообщение' : 'возвращается', 11 * dpr, h - 13 * dpr);
    requestAnimationFrame(drawDance);
  }

  /* ── местность ── */
  function drawMap() {
    const cv = map, dpr = Math.min(2, devicePixelRatio || 1);
    const w = cv.clientWidth*dpr, h = cv.clientHeight*dpr;
    if (cv.width !== w) { cv.width = w; cv.height = h; }
    const x = cv.getContext('2d'), cx = w/2, cy = h/2, R = Math.min(w,h)*0.40;
    const MAXKM = 4;
    x.clearRect(0,0,w,h);
    x.font = `${10.5*dpr}px 'IBM Plex Mono',monospace`;

    // кольца расстояний
    x.strokeStyle = C.line; x.lineWidth = dpr;
    for (let k = 1; k <= MAXKM; k++) {
      x.beginPath(); x.arc(cx, cy, R*k/MAXKM, 0, 7); x.stroke();
      x.fillStyle = C.faint; x.textAlign = 'left';
      x.fillText(k + ' км', cx + R*k/MAXKM + 3*dpr, cy - 3*dpr);
    }
    const pt = (bearDeg, km) => {
      const a = (bearDeg - 90) * Math.PI/180, r = R * Math.min(km, MAXKM)/MAXKM;
      return [cx + Math.cos(a)*r, cy + Math.sin(a)*r];
    };
    // солнце
    const [sx, sy] = pt(sunAz, MAXKM*0.93);
    x.strokeStyle = C.faint; x.setLineDash([3*dpr,4*dpr]);
    x.beginPath(); x.moveTo(cx,cy); x.lineTo(sx,sy); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#C9A227';
    x.beginPath(); x.arc(sx, sy, dpr*5, 0, 7); x.fill();
    x.fillStyle = C.dim; x.textAlign = 'center';
    x.fillText('солнце', sx, sy - 11*dpr);

    // догадка
    const [gx, gy] = pt(+sBear.value, +sDist.value);
    x.strokeStyle = C.bone; x.lineWidth = dpr*1.2;
    x.beginPath(); x.arc(gx, gy, dpr*7, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(gx-dpr*10,gy); x.lineTo(gx+dpr*10,gy);
    x.moveTo(gx,gy-dpr*10); x.lineTo(gx,gy+dpr*10); x.stroke();

    if (revealed) {
      const [tx, ty] = pt(trueBear(), trueDist());
      x.fillStyle = C.accent;
      x.beginPath(); x.arc(tx, ty, dpr*5.5, 0, 7); x.fill();
      x.strokeStyle = C.accent; x.globalAlpha = .55; x.setLineDash([3*dpr,3*dpr]);
      x.beginPath(); x.moveTo(gx,gy); x.lineTo(tx,ty); x.stroke();
      x.setLineDash([]); x.globalAlpha = 1;
      x.fillStyle = C.accent; x.textAlign = 'center';
      x.fillText('корм', tx, ty - 11*dpr);
    }
    // улей
    x.fillStyle = C.bone;
    x.beginPath(); x.arc(cx, cy, dpr*3.5, 0, 7); x.fill();
  }

  const sync = () => {
    oBear.textContent = sBear.value + '°';
    oDist.textContent = (+sDist.value).toFixed(1) + ' км';
    drawMap();
  };
  sBear.oninput = sDist.oninput = sync;

  check.onclick = () => {
    revealed = true; check.disabled = true;
    let dB = Math.abs(trueBear() - +sBear.value) % 360;
    if (dB > 180) dB = 360 - dB;
    const dD = Math.abs(trueDist() - +sDist.value);
    out.querySelector('[data-out=err]').innerHTML =
      `Ошибка направления <b>${dB.toFixed(0)}°</b>, расстояния <b>${dD.toFixed(2)} км</b>.<br>
       Верно: азимут <b>${trueBear()}°</b>, дальность <b>${trueDist().toFixed(2)} км</b>
       — это ${sunAz}° на солнце плюс ${theta}° угла на соте,
       и ${secs.toFixed(1)} с × ${KM_PER_SEC} км/с.`;
    out.classList.add('show');
    drawMap();
  };
  again.onclick = newDance;

  new ResizeObserver(drawMap).observe(map);
  newDance(); sync(); drawDance();
}
