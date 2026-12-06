// Tablet interactions. Each one draws into a container and cleans up after itself
// when the container leaves the page. Names start with "i-"; the build checks that a card
// only uses names listed here.

const I = {};
const NS = 'http://www.w3.org/2000/svg';
const alive = (el) => el.isConnected;

function beep() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = 880; g.gain.value = 0.15;
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 0.25);
    setTimeout(() => ac.close(), 600);
  } catch { /* no audio */ }
}

function svgPoint(svg, ev) {
  const pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

// ---------- prediction choices ----------
I['i-choice'] = (el, p, ctx) => {
  el.innerHTML = `<div class="ich">${p.options.map((o, i) => `<button class="opt${p.show && i === p.answer ? ' right' : ''}" data-i="${i}">
      <span class="oe">${o.txt ? `<b>${ctx.esc(o.txt)}</b>` : ctx.esc(o.e || '')}</span><span class="ol">${ctx.esc(ctx.L(o.label))}</span></button>`).join('')}</div>`;
  if (p.show) return;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b) return;
    el.querySelectorAll('.opt').forEach((x) => x.classList.toggle('sel', x === b));
  });
};

// ---------- countdown / stopwatch ----------
I['i-timer'] = (el, p) => {
  const total = Math.max(3, Math.min(600, p.s || 15));
  const up = !!p.up;
  el.innerHTML = `<svg viewBox="0 0 200 200" style="max-height:34dvh"><circle cx="100" cy="100" r="86" fill="#fff" stroke="#EADFCC" stroke-width="14"/>
      <circle class="tring" cx="100" cy="100" r="86" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="540.4" stroke-dashoffset="0"/>
      <text class="num" x="100" y="112" text-anchor="middle" font-size="60" font-weight="900" fill="#1D1B2F" font-family="system-ui,sans-serif">${up ? '0' : total}</text></svg>
    <div class="ibar"><button class="ibtn primary go">▶</button><button class="ibtn reset">↺</button></div>`;
  const ring = el.querySelector('.tring'), num = el.querySelector('.num'), go = el.querySelector('.go');
  let start = 0, timer = null;
  const stop = () => { clearInterval(timer); timer = null; go.textContent = '▶'; };
  const tick = () => {
    if (!alive(el)) return stop();
    const sec = (Date.now() - start) / 1000;
    if (up) {
      num.textContent = sec < 100 ? sec.toFixed(1) : Math.floor(sec);
      ring.setAttribute('stroke-dashoffset', String(540.4 * (1 - (sec % 60) / 60)));
    } else {
      const left = Math.max(0, total - sec);
      num.textContent = Math.ceil(left);
      ring.setAttribute('stroke-dashoffset', String(540.4 * (1 - left / total)));
      if (left <= 0) { stop(); num.textContent = '🎉'; beep(); }
    }
  };
  go.addEventListener('click', () => {
    if (timer) { stop(); if (up) beep(); return; }
    start = Date.now(); go.textContent = up ? '■' : '…'; timer = setInterval(tick, 100); tick();
  });
  el.querySelector('.reset').addEventListener('click', () => { stop(); num.textContent = up ? '0' : total; ring.setAttribute('stroke-dashoffset', '0'); });
};

// ---------- goalkeeper reaction ----------
I['i-reaction'] = (el) => {
  el.innerHTML = `<div class="pad idle">▶</div><div class="ibar"><span class="ibtn best">🏆 –</span></div>`;
  const pad = el.querySelector('.pad'), best = el.querySelector('.best');
  let state = 'idle', t0 = 0, timeout = null, bestMs = null;
  const set = (s, txt) => { state = s; pad.className = 'pad ' + s; pad.textContent = txt; };
  pad.addEventListener('pointerdown', () => {
    if (state === 'idle' || state === 'done') {
      set('wait', '✋');
      timeout = setTimeout(() => { if (!alive(el)) return; set('go', '⚽'); t0 = performance.now(); }, 1500 + Math.random() * 2500);
    } else if (state === 'wait') {
      clearTimeout(timeout); set('done', '😅');
    } else if (state === 'go') {
      const ms = Math.round(performance.now() - t0);
      bestMs = bestMs === null ? ms : Math.min(bestMs, ms);
      set('done', ms + ' ms');
      best.textContent = '🏆 ' + bestMs + ' ms';
    }
  });
};

// ---------- colour afterimage of a flag ----------
const inv = (hex) => '#' + (0xFFFFFF ^ parseInt(hex.slice(1), 16)).toString(16).padStart(6, '0');
function flagSvg(kind, invert) {
  const c = (h) => (invert ? inv(h) : h);
  if (kind === 'il') {
    const blue = '#0038B8';
    const star = (cx, cy, r) => {
      const tri = (rot) => [0, 1, 2].map((k) => { const a = rot + k * 2 * Math.PI / 3; return `${cx + r * Math.sin(a)},${cy - r * Math.cos(a)}`; }).join(' ');
      return `<polygon points="${tri(0)}" fill="none" stroke="${c(blue)}" stroke-width="7"/><polygon points="${tri(Math.PI)}" fill="none" stroke="${c(blue)}" stroke-width="7"/>`;
    };
    return `<rect x="40" y="40" width="320" height="220" fill="${c('#FFFFFF')}"/><rect x="40" y="62" width="320" height="32" fill="${c(blue)}"/><rect x="40" y="206" width="320" height="32" fill="${c(blue)}"/>${star(200, 150, 42)}`;
  }
  return `<rect x="40" y="40" width="128" height="220" fill="${c('#046A38')}"/><rect x="168" y="40" width="192" height="220" fill="${c('#DA291C')}"/>
    <circle cx="168" cy="150" r="46" fill="${c('#FFE900')}"/><rect x="150" y="126" width="36" height="44" rx="10" fill="${c('#FFFFFF')}"/><rect x="157" y="134" width="22" height="28" rx="6" fill="${c('#DA291C')}"/>`;
}
I['i-afterimage'] = (el, p) => {
  let flag = p.flag === 'il' ? 'il' : 'pt';
  let timer = null;
  const draw = (stage, n) => {
    const body = stage === 'white' ? '<rect x="40" y="40" width="320" height="220" fill="#FFFFFF"/>'
      : stage === 'real' ? flagSvg(flag, false) : flagSvg(flag, true);
    el.querySelector('svg').innerHTML = `${body}<circle cx="200" cy="150" r="6" fill="#000"/>${n !== undefined ? `<text x="370" y="30" text-anchor="end" font-size="26" font-weight="900" fill="#1D1B2F" font-family="system-ui,sans-serif">${n}</text>` : ''}`;
  };
  el.innerHTML = `<svg viewBox="30 0 340 270"></svg><div class="ibar">
    <button class="ibtn f-pt sel">🇵🇹</button><button class="ibtn f-il">🇮🇱</button><button class="ibtn primary go">▶</button><button class="ibtn real">👀</button></div>`;
  const stop = () => { clearInterval(timer); timer = null; };
  const pick = (f) => { stop(); flag = f; el.querySelector('.f-pt').classList.toggle('sel', f === 'pt'); el.querySelector('.f-il').classList.toggle('sel', f === 'il'); draw('stare'); };
  el.querySelector('.f-pt').addEventListener('click', () => pick('pt'));
  el.querySelector('.f-il').addEventListener('click', () => pick('il'));
  el.querySelector('.real').addEventListener('click', () => { stop(); draw('real'); });
  el.querySelector('.go').addEventListener('click', () => {
    stop();
    let left = 25;
    draw('stare', left);
    timer = setInterval(() => {
      if (!alive(el)) return stop();
      left--;
      if (left > 0) draw('stare', left);
      else if (left === 0) { draw('white'); beep(); }
      else if (left < -15) stop();
    }, 1000);
  });
  if (p.show) pick(flag), draw('real'); else draw('stare');
};

// ---------- café wall ----------
I['i-cafewall'] = (el, p) => {
  const rows = 7, tw = 40, th = 30, offs = [0, 14, 28, 14];
  let tiles = '';
  for (let r = 0; r < rows; r++) {
    for (let k = -1; k < 11; k++) {
      const x = 20 + k * tw * 2 + offs[r % 4] * 1.0;
      tiles += `<rect x="${x}" y="${20 + r * (th + 3)}" width="${tw}" height="${th}" fill="#111"/>`;
    }
  }
  let mortar = '';
  for (let r = 0; r <= rows; r++) mortar += `<rect x="0" y="${17 + r * (th + 3)}" width="400" height="3" fill="#8C8C8C"/>`;
  let rulers = '';
  for (let r = 1; r < rows; r++) rulers += `<line x1="0" y1="${18.5 + r * (th + 3)}" x2="400" y2="${18.5 + r * (th + 3)}" stroke="#E5484D" stroke-width="3"/>`;
  el.innerHTML = `<svg viewBox="0 0 400 260"><rect width="400" height="260" fill="#fff"/><g>${tiles}</g>${mortar}<g class="rul" style="display:${p.show ? 'inline' : 'none'}">${rulers}</g></svg>
    <div class="ibar"><button class="ibtn ruler${p.show ? ' sel' : ''}">📏</button></div>`;
  el.querySelector('.ruler').addEventListener('click', (e) => {
    const g = el.querySelector('.rul'), on = g.style.display === 'none';
    g.style.display = on ? 'inline' : 'none'; e.currentTarget.classList.toggle('sel', on);
  });
};

// ---------- Müller-Lyer ----------
I['i-mullerlyer'] = (el, p) => {
  const fin = (x, y, dir, out) => {
    const dx = out ? -dir * 22 : dir * 22;
    return `<path class="fin" d="M${x + dx},${y - 22} L${x},${y} L${x + dx},${y + 22}" stroke="#1D1B2F" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const line = (y, out, color) => `<line x1="100" y1="${y}" x2="300" y2="${y}" stroke="${color}" stroke-width="8" stroke-linecap="round"/>${fin(100, y, -1, out)}${fin(300, y, 1, out)}`;
  el.innerHTML = `<svg viewBox="0 0 400 260"><g class="figs">${line(80, false, '#2F6FD6')}${line(190, true, '#E5484D')}</g>
      <g class="meas" style="display:${p.show ? 'inline' : 'none'}"><line x1="100" y1="40" x2="100" y2="230" stroke="#1FAA59" stroke-width="3" stroke-dasharray="8 6"/><line x1="300" y1="40" x2="300" y2="230" stroke="#1FAA59" stroke-width="3" stroke-dasharray="8 6"/></g></svg>
    <div class="ibar"><button class="ibtn ruler${p.show ? ' sel' : ''}">📏</button></div>`;
  const toggle = (on) => {
    el.querySelector('.meas').style.display = on ? 'inline' : 'none';
    el.querySelectorAll('.fin').forEach((f) => { f.style.opacity = on ? '0.15' : '1'; });
    el.querySelector('.ruler').classList.toggle('sel', on);
  };
  if (p.show) toggle(true);
  el.querySelector('.ruler').addEventListener('click', () => toggle(el.querySelector('.meas').style.display === 'none'));
};

// ---------- thaumatrope ----------
I['i-thaumatrope'] = (el) => {
  const bird = `<g class="bird"><text x="200" y="135" text-anchor="middle" dominant-baseline="central" font-size="86">🐦</text></g>`;
  let bars = '';
  for (let x = 140; x <= 260; x += 24) bars += `<line x1="${x}" y1="70" x2="${x}" y2="200" stroke="#5B3A24" stroke-width="5"/>`;
  const cage = `<g class="cage"><path d="M128 70 Q200 30 272 70" stroke="#5B3A24" stroke-width="6" fill="none"/>${bars}<line x1="128" y1="200" x2="272" y2="200" stroke="#5B3A24" stroke-width="7"/><line x1="128" y1="70" x2="272" y2="70" stroke="#5B3A24" stroke-width="5"/></g>`;
  el.innerHTML = `<svg viewBox="0 0 400 260"><line x1="200" y1="226" x2="200" y2="260" stroke="#C99A1B" stroke-width="10"/><g class="disc"><circle cx="200" cy="130" r="104" fill="#FFFDF5" stroke="#EADFCC" stroke-width="5"/><g class="side">${bird}</g></g></svg>
    <div class="ibar"><button class="ibtn flip">🔄</button><button class="ibtn primary spin">🌀</button></div>`;
  const side = el.querySelector('.side'), disc = el.querySelector('.disc');
  let front = true, spinning = false;
  const show = () => { side.innerHTML = spinning ? cage + bird : (front ? bird : cage); };
  el.querySelector('.flip').addEventListener('click', () => { spinning = false; disc.classList.remove('spin-disc'); front = !front; show(); });
  el.querySelector('.spin').addEventListener('click', (e) => {
    spinning = !spinning; disc.classList.toggle('spin-disc', spinning); e.currentTarget.classList.toggle('sel', spinning); show();
  });
};

// ---------- pizza cuts ----------
I['i-pizza'] = (el, p) => {
  const N = Math.max(1, Math.min(5, p.cuts || 3));
  const maxPieces = (N * (N + 1)) / 2 + 1;
  el.innerHTML = `<canvas width="600" height="600"></canvas><div class="ibar"><span class="ibtn cuts"></span><span class="ibtn count"></span><button class="ibtn reset">↺</button></div>`;
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d');
  const C0 = 300, R = 260;
  let lines = p.solved ? [[[40, 220], [560, 260]], [[160, 40], [330, 560]], [[470, 60], [140, 520]]].slice(0, N) : [];
  let drag = null;
  const palette = ['#FFC75F', '#FF9671', '#F9F871', '#B5E48C', '#9BF6FF', '#FFADAD', '#CDB4DB', '#FDFFB6', '#A0C4FF', '#FFD6A5', '#CAFFBF', '#BDB2FF', '#FFC6FF', '#E4C1F9', '#D0F4DE', '#FCF6BD'];
  const sideOf = (l, x, y) => ((l[1][0] - l[0][0]) * (y - l[0][1]) - (l[1][1] - l[0][1]) * (x - l[0][0])) > 0 ? 1 : 0;
  let base = null, pieces = 1;
  function paint() {
    const img = cx.createImageData(600, 600), d = img.data, counts = new Map(), index = new Map();
    for (let y = 0; y < 600; y++) {
      for (let x = 0; x < 600; x++) {
        const dx = x - C0, dy = y - C0, r2 = dx * dx + dy * dy;
        if (r2 > R * R) continue;
        let key = 0;
        for (let i = 0; i < lines.length; i++) key |= sideOf(lines[i], x, y) << i;
        counts.set(key, (counts.get(key) || 0) + 1);
        if (!index.has(key)) index.set(key, index.size);
        const v = r2 > (R - 22) * (R - 22) ? 0xD9892B : parseInt(palette[index.get(key) % palette.length].slice(1), 16);
        const o = (y * 600 + x) * 4;
        d[o] = v >> 16; d[o + 1] = (v >> 8) & 255; d[o + 2] = v & 255; d[o + 3] = 255;
      }
    }
    cx.putImageData(img, 0, 0);
    cx.strokeStyle = '#FFFFFF'; cx.lineWidth = 10; cx.lineCap = 'round';
    lines.forEach((l) => { cx.beginPath(); cx.moveTo(...l[0]); cx.lineTo(...l[1]); cx.stroke(); });
    base = cx.getImageData(0, 0, 600, 600);
    pieces = [...counts.values()].filter((n) => n > 150).length;
    el.querySelector('.cuts').textContent = '✂️ ' + (N - lines.length);
    el.querySelector('.count').textContent = '🍕 ' + pieces + (pieces === maxPieces ? ' 🏆' : '');
  }
  function draw() {
    if (!base) paint(); else cx.putImageData(base, 0, 0);
    if (drag && drag.b) { cx.strokeStyle = '#1D1B2F'; cx.lineWidth = 10; cx.setLineDash([16, 12]); cx.beginPath(); cx.moveTo(...drag.a); cx.lineTo(...drag.b); cx.stroke(); cx.setLineDash([]); }
  }
  const toCanvas = (ev) => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * 600 / r.width, (ev.clientY - r.top) * 600 / r.height]; };
  const extend = (a, b) => {
    // stretch the swipe into a line that crosses the whole pizza
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const t = (C0 - a[0]) * ux + (C0 - a[1]) * uy;
    const mx = a[0] + ux * t, my = a[1] + uy * t;
    return [[mx - ux * 700, my - uy * 700], [mx + ux * 700, my + uy * 700]];
  };
  if (!p.solved) {
    cv.addEventListener('pointerdown', (e) => { if (lines.length >= N) return; cv.setPointerCapture(e.pointerId); drag = { a: toCanvas(e) }; });
    cv.addEventListener('pointermove', (e) => { if (drag) { drag.b = toCanvas(e); draw(); } });
    cv.addEventListener('pointerup', () => {
      if (drag && drag.b && Math.hypot(drag.b[0] - drag.a[0], drag.b[1] - drag.a[1]) > 60) {
        const l = extend(drag.a, drag.b);
        // a cut must actually pass through the pizza
        const dist = Math.abs((l[1][0] - l[0][0]) * (l[0][1] - C0) - (l[0][0] - C0) * (l[1][1] - l[0][1])) / Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]);
        if (dist < R - 30) lines.push(l);
      }
      drag = null; paint();
    });
    el.querySelector('.reset').addEventListener('click', () => { lines = []; paint(); });
  } else {
    el.querySelector('.reset').style.display = 'none';
  }
  paint();
};

// ---------- goal angle ----------
I['i-goal'] = (el) => {
  el.innerHTML = `<svg viewBox="0 0 400 300">
    <rect width="400" height="300" fill="#3FA34D"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="0" y="${i * 50}" width="400" height="25" fill="#47AE55"/>`).join('')}
    <rect x="110" y="20" width="180" height="70" fill="none" stroke="#fff" stroke-width="3"/><rect x="160" y="20" width="80" height="26" fill="none" stroke="#fff" stroke-width="3"/>
    <line x1="0" y1="20" x2="400" y2="20" stroke="#fff" stroke-width="3"/>
    <polygon class="wedge" fill="#FFD84D" opacity=".6"/>
    <line class="l1" stroke="#FFD84D" stroke-width="3"/><line class="l2" stroke="#FFD84D" stroke-width="3"/>
    <rect x="176" y="8" width="48" height="12" fill="#fff" stroke="#999"/><circle cx="176" cy="20" r="5" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="224" cy="20" r="5" fill="#fff" stroke="#333" stroke-width="2"/>
    <g class="ball" style="cursor:grab"><circle r="24" fill="#ffffff22"/><text text-anchor="middle" dominant-baseline="central" font-size="30">⚽</text></g>
    <text class="deg" x="380" y="280" text-anchor="end" font-size="34" font-weight="900" fill="#fff" font-family="system-ui,sans-serif"></text></svg>`;
  const svg = el.querySelector('svg');
  let pos = { x: 70, y: 210 }, dragging = false;
  const A = [176, 20], B = [224, 20];
  function draw() {
    el.querySelector('.ball').setAttribute('transform', `translate(${pos.x} ${pos.y})`);
    el.querySelector('.wedge').setAttribute('points', `${pos.x},${pos.y} ${A} ${B}`);
    [['.l1', A], ['.l2', B]].forEach(([s, q]) => { const l = el.querySelector(s); l.setAttribute('x1', pos.x); l.setAttribute('y1', pos.y); l.setAttribute('x2', q[0]); l.setAttribute('y2', q[1]); });
    const a1 = Math.atan2(A[1] - pos.y, A[0] - pos.x), a2 = Math.atan2(B[1] - pos.y, B[0] - pos.x);
    let deg = Math.abs(a2 - a1) * 180 / Math.PI; if (deg > 180) deg = 360 - deg;
    el.querySelector('.deg').textContent = Math.round(deg) + '°';
  }
  svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); const q = svgPoint(svg, e); pos = { x: q.x, y: Math.max(40, Math.min(290, q.y)) }; draw(); });
  svg.addEventListener('pointermove', (e) => { if (!dragging) return; const q = svgPoint(svg, e); pos = { x: Math.max(10, Math.min(390, q.x)), y: Math.max(40, Math.min(290, q.y)) }; draw(); });
  svg.addEventListener('pointerup', () => { dragging = false; });
  draw();
};

// ---------- the Moon walking around the Earth (a child around a chair) ----------
I['i-orbit'] = (el, p) => {
  const WALLS = ['#E53935', '#1E88E5', '#43A047', '#FDD835']; // top, right, bottom, left
  let view = p.view === 'chair' ? 'chair' : 'top', playing = true, ang = Math.PI / 2, last = performance.now();
  el.innerHTML = `<svg viewBox="0 0 400 300"></svg><div class="ibar">
    <button class="ibtn v-top">⬆️</button><button class="ibtn v-chair">🪑</button><button class="ibtn play">⏸</button></div>`;
  const svg = el.querySelector('svg');
  const wallBehind = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) ? (c > 0 ? 1 : 3) : (s > 0 ? 2 : 0); };
  function kid(x, y, faceAng, scale = 1) {
    // a head seen from above: hair at the back, eyes and nose towards the chair
    const deg = faceAng * 180 / Math.PI;
    return `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${scale})">
      <circle r="22" fill="#F2C29B" stroke="#D99E73" stroke-width="2"/>
      <path d="M 0 -22 A 22 22 0 0 0 0 22 Z" fill="#5B3A24"/>
      <circle cx="16" cy="-8" r="3.5" fill="#1D1B2F"/><circle cx="16" cy="8" r="3.5" fill="#1D1B2F"/><path d="M22 -4 L30 0 L22 4 Z" fill="#E0A97E"/></g>`;
  }
  function frame(now) {
    if (!alive(el)) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (playing) ang += dt * 0.6;
    if (view === 'top') {
      const cx = 200, cy = 150, R = 95, x = cx + R * Math.cos(ang), y = cy + R * Math.sin(ang);
      svg.innerHTML = `<rect x="10" y="10" width="380" height="280" fill="#FFF8EC"/>
        <rect x="10" y="10" width="380" height="12" fill="${WALLS[0]}"/><rect x="378" y="10" width="12" height="280" fill="${WALLS[1]}"/>
        <rect x="10" y="278" width="380" height="12" fill="${WALLS[2]}"/><rect x="10" y="10" width="12" height="280" fill="${WALLS[3]}"/>
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#C9BDA8" stroke-width="3" stroke-dasharray="8 8"/>
        <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="44">🪑</text>
        <line x1="${x}" y1="${y}" x2="${cx}" y2="${cy}" stroke="#FFC93C" stroke-width="3" stroke-dasharray="5 6"/>
        ${kid(x, y, ang + Math.PI)}`;
    } else {
      const w = WALLS[wallBehind(ang)];
      svg.innerHTML = `<rect x="0" y="0" width="400" height="300" fill="${w}"/><rect x="0" y="230" width="400" height="70" fill="#D9C7A8"/>
        <circle cx="200" cy="150" r="78" fill="#F2C29B" stroke="#D99E73" stroke-width="3"/>
        <path d="M122 140 Q130 60 200 62 Q270 60 278 140 Q250 96 200 98 Q150 96 122 140 Z" fill="#5B3A24"/>
        <circle cx="172" cy="150" r="9" fill="#1D1B2F"/><circle cx="228" cy="150" r="9" fill="#1D1B2F"/>
        <path d="M176 188 Q200 206 224 188" stroke="#1D1B2F" stroke-width="5" fill="none" stroke-linecap="round"/>
        <rect x="150" y="226" width="100" height="74" rx="20" fill="#4C6EF5"/>`;
    }
    el.querySelector('.v-top').classList.toggle('sel', view === 'top');
    el.querySelector('.v-chair').classList.toggle('sel', view === 'chair');
    requestAnimationFrame(frame);
  }
  el.querySelector('.v-top').addEventListener('click', () => { view = 'top'; });
  el.querySelector('.v-chair').addEventListener('click', () => { view = 'chair'; });
  el.querySelector('.play').addEventListener('click', (e) => { playing = !playing; e.currentTarget.textContent = playing ? '⏸' : '▶'; });
  requestAnimationFrame(frame);
};


// ---------- motion aftereffect: stare at a spinning spiral, then look at a still picture ----------
I['i-spiral'] = (el) => {
  const arm = (off) => {
    let d = '';
    for (let a = 0; a < 5.5 * Math.PI; a += 0.12) {
      const r = 3 + a * 7.2;
      d += (d ? 'L' : 'M') + (200 + r * Math.cos(a + off)).toFixed(1) + ',' + (150 + r * Math.sin(a + off)).toFixed(1) + ' ';
    }
    return `<path d="${d}" fill="none" stroke="#1D1B2F" stroke-width="11" stroke-linecap="round"/>`;
  };
  const spiral = `<g class="spiral">${arm(0)}${arm(Math.PI)}</g><circle cx="200" cy="150" r="7" fill="#E5484D"/>`;
  const still = `<rect x="40" y="20" width="320" height="260" rx="20" fill="#EAF6FF"/><text x="200" y="150" text-anchor="middle" dominant-baseline="central" font-size="150">🙂</text>`;
  el.innerHTML = `<svg viewBox="0 0 400 300"></svg><div class="ibar"><button class="ibtn primary go">▶</button><span class="ibtn left">30</span></div>`;
  const svg = el.querySelector('svg'), left = el.querySelector('.left');
  let timer = null;
  const show = (what) => { svg.innerHTML = what === 'still' ? still : spiral; };
  show('spiral');
  el.querySelector('.go').addEventListener('click', () => {
    clearInterval(timer);
    let n = 30;
    show('spiral');
    svg.querySelector('.spiral').classList.add('spinning');
    left.textContent = n;
    timer = setInterval(() => {
      if (!alive(el)) { clearInterval(timer); return; }
      n--;
      if (n > 0) left.textContent = n;
      else if (n === 0) { show('still'); left.textContent = '👀'; beep(); }
      else if (n < -15) { clearInterval(timer); left.textContent = '30'; show('spiral'); }
    }, 1000);
  });
};

export const INTERACTIVES = I;

export function mountAll(root, ctx) {
  root.querySelectorAll('[data-i]').forEach((el) => {
    const fn = I[el.dataset.i];
    if (!fn) return;
    let params = {};
    try { params = JSON.parse(el.dataset.p || '{}'); } catch { /* bad params */ }
    try { fn(el, params, ctx); } catch (e) { el.textContent = '⚠️'; console.error(e); }
  });
}
