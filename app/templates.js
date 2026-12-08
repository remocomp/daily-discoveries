// Demonstration templates. Each returns an SVG string drawn in physical left/right
// coordinates. The container is always dir="ltr", so Hebrew never mirrors a picture.
// New cards may only use templates listed in TEMPLATES (the build validates this).

const C = {
  ink: '#1D1B2F', paper: '#FFFFFF', paperEdge: '#D9CFC0', skin: '#F2C29B', skinShade: '#D99E73',
  hair: '#5B3A24', shirt: '#4C6EF5', table: '#EBD9BA', bookA: '#3F7DD8', bookB: '#F2A93B',
  coin: '#F5C542', coinEdge: '#B8860B', sky: '#BFE3FF', good: '#1FAA59', bad: '#E5484D', glow: '#FFC93C'
};

const svg = (inner, cls = '') =>
  `<svg viewBox="0 0 400 260" class="tpl ${cls}" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

function hand(x, y, s = 1, { rot = 0, mirror = false, lines = true, fill = C.skin } = {}) {
  const m = mirror ? -1 : 1;
  const f = (fx, h) => `<rect x="${fx}" y="${-12 - h}" width="14" height="${h + 6}" rx="7" fill="${fill}" stroke="${C.skinShade}" stroke-width="2"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s * m} ${s})">
    ${f(-32, 38)}${f(-17, 48)}${f(-1, 52)}${f(15, 46)}
    <rect x="24" y="-4" width="15" height="42" rx="7.5" fill="${fill}" stroke="${C.skinShade}" stroke-width="2" transform="rotate(-32 31 36)"/>
    <rect x="-33" y="-16" width="64" height="70" rx="22" fill="${fill}" stroke="${C.skinShade}" stroke-width="2"/>
    ${lines ? `<path d="M-22 6 Q0 14 20 2 M-18 26 Q2 30 16 20" fill="none" stroke="${C.skinShade}" stroke-width="2" stroke-linecap="round"/>` : ''}
  </g>`;
}

function eye(x, y, s = 1, open = true) {
  if (!open) return `<path transform="translate(${x} ${y}) scale(${s})" d="M-14 0 Q0 9 14 0" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="15" ry="10" fill="#fff" stroke="${C.ink}" stroke-width="3"/><circle r="5" fill="${C.ink}"/></g>`;
}

function noEye(x, y, s = 1) {
  return `<g opacity=".55">${eye(x, y, s)}<line x1="${x - 17 * s}" y1="${y + 12 * s}" x2="${x + 17 * s}" y2="${y - 12 * s}" stroke="${C.bad}" stroke-width="${4 * s}" stroke-linecap="round"/></g>`;
}

function plus(x, y, s = 1, w = 6, cls = '') {
  return `<path class="${cls}" d="M${x - 16 * s} ${y} H${x + 16 * s} M${x} ${y - 16 * s} V${y + 16 * s}" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="round" fill="none" pathLength="100"/>`;
}

function backOfHead(cx = 200, cy = 205) {
  return `<path d="M70 262 Q200 196 330 262 Z" fill="${C.shirt}"/>
    <ellipse cx="${cx - 47}" cy="${cy + 4}" rx="9" ry="13" fill="${C.skin}"/>
    <ellipse cx="${cx + 47}" cy="${cy + 4}" rx="9" ry="13" fill="${C.skin}"/>
    <circle cx="${cx}" cy="${cy}" r="46" fill="${C.hair}"/>
    <path d="M${cx - 20} ${cy - 30} Q${cx} ${cy - 40} ${cx + 18} ${cy - 28}" stroke="#7a5236" stroke-width="4" fill="none" stroke-linecap="round"/>`;
}

function bothEyesBadge() {
  return `<g><rect x="14" y="14" width="84" height="40" rx="20" fill="#fff" stroke="${C.paperEdge}" stroke-width="2"/>${eye(40, 34, 0.8)}${eye(72, 34, 0.8)}</g>`;
}

function coin(x, y, cls = '', style = '') {
  return `<g class="${cls}" style="${style}"><rect x="${x - 18}" y="${y}" width="36" height="7" fill="${C.coinEdge}"/><ellipse cx="${x}" cy="${y + 7}" rx="18" ry="6" fill="${C.coinEdge}"/><ellipse cx="${x}" cy="${y}" rx="18" ry="6" fill="${C.coin}" stroke="${C.coinEdge}" stroke-width="1.5"/></g>`;
}

function question(x, y, r = 18) {
  return `<g class="bob"><circle cx="${x}" cy="${y}" r="${r}" fill="${C.glow}"/><text x="${x}" y="${y + r * 0.42}" text-anchor="middle" font-size="${r * 1.3}" font-weight="800" fill="${C.ink}" font-family="system-ui,sans-serif">?</text></g>`;
}

function tick(x, y, r = 16) {
  return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${C.good}"/><path d="M${x - r * 0.45} ${y} l${r * 0.3} ${r * 0.32} l${r * 0.55} ${-r * 0.6}" stroke="#fff" stroke-width="${r * 0.22}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

function cross(x, y, r = 12) {
  return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${C.bad}"/><path d="M${x - r * 0.4} ${y - r * 0.4} L${x + r * 0.4} ${y + r * 0.4} M${x + r * 0.4} ${y - r * 0.4} L${x - r * 0.4} ${y + r * 0.4}" stroke="#fff" stroke-width="${r * 0.25}" stroke-linecap="round"/></g>`;
}

// ---------- Vanishing dot ----------

function bsPaper(dotCls = '') {
  return `<rect x="110" y="30" width="200" height="100" rx="6" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="2"/>
    ${plus(150, 80, 0.9, 6)}
    <circle class="${dotCls}" cx="270" cy="80" r="15" fill="${C.ink}"/>`;
}

function bsScene({ move = false, vanish = false } = {}) {
  const sight = `<line x1="214" y1="166" x2="152" y2="92" stroke="${C.glow}" stroke-width="4" stroke-dasharray="7 7" class="${move ? 'sight-move' : ''}"/>`;
  return `
    <path d="M290 262 L250 120" stroke="${C.skin}" stroke-width="24" stroke-linecap="round"/>
    <g class="${move ? 'paper-move' : ''}">
      ${bsPaper(vanish ? 'dot-vanish' : '')}
      <circle cx="250" cy="128" r="13" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2"/>
    </g>
    ${backOfHead()}
    <path d="M112 262 L158 196" stroke="${C.skin}" stroke-width="22" stroke-linecap="round"/>
    ${hand(172, 176, 0.5, { rot: 38, lines: false })}
    ${eye(132, 150, 0.75, false)}
    ${sight}
    ${eye(218, 160, 0.75)}
    ${move ? `<g class="arrows"><path d="M352 46 V150" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/><path d="M342 58 L352 44 L362 58 M342 138 L352 152 L362 138" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}`;
}

const T = {};

T['bs-hero'] = () => svg(`
  <g transform="rotate(-4 200 130)">
    <rect x="40" y="40" width="320" height="180" rx="10" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="3"/>
    ${plus(115, 130, 1.4, 9)}
    <circle class="dot-tease" cx="285" cy="130" r="26" fill="${C.ink}"/>
  </g>
  ${question(330, 50, 22)}`);

T['bs-draw'] = () => svg(`
  <rect x="30" y="30" width="340" height="190" rx="10" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="3"/>
  <g class="later"><g opacity=".5">${hand(196, 150, 1.45, { lines: false })}</g></g>
  ${plus(88, 125, 1.4, 9, 'draw')}
  <circle class="pop" cx="312" cy="125" r="24" fill="${C.ink}"/>`, 'loop-draw');

T['bs-hold'] = () => svg(bsScene());
T['bs-move'] = () => svg(bsScene({ move: true }));
T['bs-result'] = () => svg(bsScene({ move: true, vanish: true }));

T['bs-look'] = () => svg(`
  <rect x="30" y="40" width="340" height="190" rx="10" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="3"/>
  <circle class="ring" cx="110" cy="135" r="40" fill="none" stroke="${C.glow}" stroke-width="7"/>
  ${plus(110, 135, 1.4, 9)}
  <circle cx="290" cy="135" r="26" fill="${C.ink}"/>
  ${eye(110, 22, 1.1)}
  <path d="M110 38 V82" stroke="${C.glow}" stroke-width="5" stroke-linecap="round"/>
  <path d="M100 72 L110 86 L120 72" stroke="${C.glow}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  ${noEye(290, 22, 1)}`);

// ---------- Paper bridge ----------

function books(solid = true) {
  const o = solid ? 1 : 0.35;
  return `<g opacity="${o}">
    <rect x="12" y="40" width="58" height="180" rx="6" fill="${C.bookA}"/><rect x="18" y="46" width="46" height="168" rx="3" fill="none" stroke="#ffffff66" stroke-width="2"/>
    <rect x="330" y="40" width="58" height="180" rx="6" fill="${C.bookB}"/><rect x="336" y="46" width="46" height="168" rx="3" fill="none" stroke="#ffffff66" stroke-width="2"/>
  </g>`;
}

function sideBooks() {
  return `<rect x="0" y="210" width="400" height="50" fill="${C.table}"/>
    <rect x="30" y="140" width="110" height="70" rx="5" fill="${C.bookA}"/><path d="M36 152 H134 M36 164 H134 M36 176 H134" stroke="#ffffff55" stroke-width="2"/>
    <rect x="260" y="140" width="110" height="70" rx="5" fill="${C.bookB}"/><path d="M266 152 H364 M266 164 H364 M266 176 H364" stroke="#ffffff55" stroke-width="2"/>`;
}

function bookToBookArrow(y) {
  return `<g class="later"><path d="M86 ${y} H314" stroke="${C.good}" stroke-width="4" stroke-linecap="round"/>
    <path d="M98 ${y - 10} L84 ${y} L98 ${y + 10} M302 ${y - 10} L316 ${y} L302 ${y + 10}" stroke="${C.good}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

T['bridge-hero'] = () => svg(`${sideBooks()}
  <rect x="30" y="134" width="340" height="6" rx="2" fill="${C.paper}" stroke="${C.paperEdge}"/>
  ${coin(200, 70, 'bob')}${coin(200, 88, 'bob')}${coin(200, 106, 'bob')}
  ${question(250, 60, 20)}`);

T['bridge-flat'] = () => svg(`${sideBooks()}
  <rect x="30" y="134" width="340" height="6" rx="2" fill="${C.paper}" stroke="${C.paperEdge}"/>
  ${coin(200, 70, 'bob')}
  <path d="M200 94 V118 M192 110 L200 120 L208 110" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  ${question(245, 64, 18)}`);

T['bridge-fold1'] = () => svg(`${books(false)}
  <rect x="50" y="55" width="300" height="150" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="2"/>
  <line x1="50" y1="175" x2="350" y2="175" stroke="${C.ink}" stroke-width="3" stroke-dasharray="9 7"/>
  <g class="flip-strip"><rect x="50" y="175" width="300" height="30" fill="#F1EADF" stroke="${C.paperEdge}" stroke-width="2"/></g>
  ${bookToBookArrow(120)}
  <text x="372" y="198" text-anchor="middle" font-size="26" font-family="system-ui,sans-serif">✌️</text>`);

T['bridge-dir'] = () => svg(`${books(true)}
  <rect x="58" y="72" width="284" height="116" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="2"/>
  ${[86, 101, 116, 131, 146, 161, 176].map((y, i) => `<line x1="58" y1="${y}" x2="342" y2="${y}" stroke="${C.ink}" stroke-width="${i % 2 ? 2 : 3}" ${i % 2 ? 'stroke-dasharray="6 5"' : ''}/>`).join('')}
  ${tick(200, 40, 20)}
  <g transform="translate(300 200)">
    <rect x="0" y="0" width="92" height="56" rx="8" fill="#fff" stroke="${C.paperEdge}" stroke-width="2"/>
    <rect x="6" y="10" width="12" height="38" fill="${C.bookA}"/><rect x="74" y="10" width="12" height="38" fill="${C.bookB}"/>
    <rect x="14" y="16" width="64" height="26" fill="${C.paper}" stroke="${C.paperEdge}"/>
    ${[24, 34, 44, 54, 64].map((x) => `<line x1="${x}" y1="16" x2="${x}" y2="42" stroke="${C.ink}" stroke-width="1.5"/>`).join('')}
    ${cross(84, 6, 11)}
  </g>`);

T['bridge-fan'] = () => svg(`${books(false)}
  <rect x="50" y="22" width="300" height="140" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="2"/>
  ${[42, 62, 82, 102, 122, 142].map((y, i) => `<line class="appear" style="animation-delay:${i * 0.45}s" x1="50" y1="${y}" x2="350" y2="${y}" stroke="${C.ink}" stroke-width="${i % 2 ? 2 : 3}" ${i % 2 ? 'stroke-dasharray="6 5"' : ''}/>`).join('')}
  <g transform="translate(0 0)">
    <polyline fill="none" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round" points="80,215 110,215 140,215 170,215 200,215 230,215 260,215 290,215 320,215">
      <animate attributeName="points" dur="4s" repeatCount="indefinite"
        values="80,215 110,215 140,215 170,215 200,215 230,215 260,215 290,215 320,215;
                132,230 149,198 166,230 183,198 200,230 217,198 234,230 251,198 268,230;
                132,230 149,198 166,230 183,198 200,230 217,198 234,230 251,198 268,230;
                80,215 110,215 140,215 170,215 200,215 230,215 260,215 290,215 320,215"
        keyTimes="0;0.5;0.85;1"/>
    </polyline>
    ${eye(40, 214, 0.8)}<path d="M60 214 H72" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
  </g>`);

T['bridge-place'] = () => svg(`${books(true)}
  <rect x="56" y="96" width="288" height="70" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="2"/>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="56" y="${96 + i * 10}" width="288" height="10" fill="${i % 2 ? '#EFE7DA' : '#FFFFFF'}"/>`).join('')}
  <rect x="56" y="96" width="288" height="70" fill="none" stroke="${C.paperEdge}" stroke-width="2"/>
  ${bookToBookArrow(80)}
  ${[0, 1, 2, 3].map((i) => coin(200 + (i % 2) * 4, 126 - i * 7, 'drop', `animation-delay:${0.6 + i * 0.7}s`)).join('')}
  ${question(270, 205, 20)}`);

T['bridge-result'] = () => svg(`${sideBooks()}
  <rect x="30" y="128" width="340" height="12" rx="2" fill="${C.paper}" stroke="${C.paperEdge}"/>
  <path d="M30 132 H370 M30 136 H370" stroke="${C.paperEdge}" stroke-width="1.5"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => coin(200, 112 - i * 9, 'drop', `animation-delay:${0.3 + i * 0.35}s`)).join('')}
  ${tick(300, 60, 20)}
  <g transform="translate(16 12) scale(.42)">
    <rect x="0" y="0" width="300" height="150" rx="14" fill="#fff" stroke="${C.paperEdge}" stroke-width="4"/>
    <rect x="20" y="70" width="60" height="60" fill="${C.bookA}"/><rect x="220" y="70" width="60" height="60" fill="${C.bookB}"/>
    <path d="M20 68 Q150 120 280 68" stroke="${C.ink}" stroke-width="5" fill="none"/>
    <ellipse cx="150" cy="135" rx="18" ry="6" fill="${C.coin}" stroke="${C.coinEdge}" stroke-width="2"/>
    ${cross(270, 24, 18)}
  </g>`);

// ---------- Hole in your hand ----------

function scene(cx, cy, r) {
  return `<clipPath id="hole${cx}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
    <g clip-path="url(#hole${cx})">
      <rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="${C.sky}"/>
      <ellipse cx="${cx - r * 0.25}" cy="${cy - r * 0.35}" rx="${r * 0.45}" ry="${r * 0.18}" fill="#fff"/>
      <rect x="${cx - r}" y="${cy + r * 0.35}" width="${2 * r}" height="${r}" fill="#8BD17C"/>
      <path d="M${cx - r * 0.1} ${cy - r} V${cy + r} M${cx - r} ${cy + r * 0.05} H${cx + r}" stroke="#ffffff" stroke-width="${r * 0.12}"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.ink}" stroke-width="3"/>`;
}

function tubeScene(withHand) {
  return `${backOfHead()}
    <rect x="212" y="34" width="28" height="136" rx="4" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="2"/>
    <path d="M220 40 V164" stroke="#EDE5D8" stroke-width="3"/>
    <ellipse cx="226" cy="34" rx="14" ry="5" fill="#cfc4b4" stroke="${C.paperEdge}" stroke-width="2"/>
    <path d="M300 262 L238 156" stroke="${C.skin}" stroke-width="22" stroke-linecap="round"/>
    <circle cx="236" cy="152" r="14" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2"/>
    ${withHand ? `<g class="${withHand === 'slide' ? 'hand-slide' : ''}"><path d="M126 262 L184 140" stroke="${C.skin}" stroke-width="22" stroke-linecap="round"/>${hand(186, 100, 0.62)}</g>` : ''}
    ${bothEyesBadge()}`;
}

T['hand-hero'] = () => svg(`
  ${hand(200, 120, 1.55)}
  <circle class="ring" cx="200" cy="145" r="40" fill="none" stroke="${C.glow}" stroke-width="7"/>
  ${scene(200, 145, 30)}
  ${question(320, 60, 22)}`);

T['hand-roll'] = () => svg(`
  <g class="sheet-roll"><rect x="120" y="30" width="160" height="200" rx="4" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="3"/></g>
  <g class="tube-in">
    <rect x="182" y="30" width="36" height="200" rx="5" fill="${C.paper}" stroke="${C.paperEdge}" stroke-width="3"/>
    <path d="M192 36 V224" stroke="#EDE5D8" stroke-width="4"/>
    <ellipse cx="200" cy="30" rx="18" ry="7" fill="#cfc4b4" stroke="${C.paperEdge}" stroke-width="3"/>
  </g>
  ${coin(330, 120)}
  <path d="M300 128 H245" stroke="${C.ink}" stroke-width="3" stroke-dasharray="5 5"/>`);

T['hand-hold'] = () => svg(tubeScene(false));
T['hand-palm'] = () => svg(tubeScene('slide'));

T['hand-result'] = () => svg(`
  ${hand(130, 120, 1.45)}
  <g class="merge">${scene(318, 145, 30)}</g>
  ${eye(130, 236, 0.8)}${eye(318, 236, 0.8)}`);



// ---------- Jumping rubber band: a drawn hand, palm towards the performer ----------
// Left hand, palm facing the viewer: thumb on the right, then index, middle, ring, pinky.
const BAND = '#E53935';
const FING = [ // x, top  (pinky, ring, middle, index)
  [142, 78], [170, 52], [199, 42], [228, 56]];
function bhFinger(x, top, bottom = 150) {
  return `<rect x="${x}" y="${top}" width="26" height="${bottom - top}" rx="13" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2.5"/>`;
}
function bhPalm() {
  return `<path d="M262 196 Q300 170 306 128" stroke="${C.skinShade}" stroke-width="30" stroke-linecap="round" fill="none"/>
    <path d="M262 196 Q300 170 306 128" stroke="${C.skin}" stroke-width="25" stroke-linecap="round" fill="none"/>
    <rect x="138" y="122" width="122" height="120" rx="34" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2.5"/>
    <rect x="170" y="236" width="60" height="40" fill="${C.skin}"/>
    <path d="M152 160 Q198 172 246 154 M156 190 Q196 198 236 184" fill="none" stroke="${C.skinShade}" stroke-width="2" stroke-linecap="round"/>`;
}
function bhOpen() { return bhPalm() + FING.map(([x, t]) => bhFinger(x, t)).join(''); }
function bandAround(i, j, y = 124, cls = '') { // loop around the base of fingers i..j
  const x1 = FING[i][0] - 3, x2 = FING[j][0] + 29;
  return `<g class="${cls}"><path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y - 14} ${x2} ${y}" stroke="${BAND}" stroke-width="5" fill="none" stroke-dasharray="6 5" opacity=".7"/>
    <path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + 12} ${x2} ${y}" stroke="${BAND}" stroke-width="7" fill="none" stroke-linecap="round"/></g>`;
}
function badge(n) {
  return `<g transform="translate(36 36)"><circle r="24" fill="${C.ink}"/><text y="9" text-anchor="middle" font-size="26" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${n}</text></g>`;
}
function puller(x, y) { // a finger of the other hand, coming from the lower right
  return `<path d="M${x} ${y} L${x + 92} ${y + 70}" stroke="${C.skinShade}" stroke-width="27" stroke-linecap="round"/>
    <path d="M${x} ${y} L${x + 92} ${y + 70}" stroke="#F7D2B0" stroke-width="22" stroke-linecap="round"/>`;
}
const bandFrames = {
  start: () => `${bhOpen()}${bandAround(2, 3)}`,
  pull: () => `${bhOpen()}
    <path d="M196 124 Q226 110 258 124" stroke="${BAND}" stroke-width="5" fill="none" stroke-dasharray="6 5" opacity=".7"/>
    <path d="M196 124 L226 206 L258 124" stroke="${BAND}" stroke-width="7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    ${puller(232, 206)}`,
  curl: () => `${bhPalm()}
    ${FING.map(([x]) => `<rect x="${x}" y="104" width="26" height="70" rx="13" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2.5"/>
      <ellipse cx="${x + 13}" cy="160" rx="8" ry="9" fill="#F9DCC4" stroke="${C.skinShade}" stroke-width="1.5"/>`).join('')}
    <path d="M196 110 Q226 98 258 110" stroke="${BAND}" stroke-width="5" fill="none" stroke-dasharray="6 5" opacity=".7"/>
    <path d="M196 110 Q132 112 134 168 Q140 190 200 190 Q262 190 264 166 Q264 124 258 110" stroke="${BAND}" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${[155, 183, 212, 241].map((x) => `<text x="${x}" y="230" text-anchor="middle" font-size="22" font-weight="800" fill="${C.good}" font-family="system-ui,sans-serif">✓</text>`).join('')}`,
  back: () => `<g>
    <rect x="128" y="96" width="144" height="120" rx="40" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2.5"/>
    ${[136, 168, 202, 236].map((x) => `<rect x="${x}" y="80" width="30" height="46" rx="15" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2.5"/>`).join('')}
    <rect x="170" y="212" width="60" height="50" fill="${C.skin}"/>
    <path d="M132 150 Q110 140 104 112" stroke="${C.skinShade}" stroke-width="30" stroke-linecap="round" fill="none"/>
    <path d="M132 150 Q110 140 104 112" stroke="${C.skin}" stroke-width="25" stroke-linecap="round" fill="none"/>
    <path d="M132 108 Q166 98 200 108" stroke="${BAND}" stroke-width="7" fill="none" stroke-linecap="round"/>
    </g>
    <g transform="translate(330 70)"><ellipse rx="34" ry="22" fill="#fff" stroke="${C.ink}" stroke-width="4"/><circle cx="-8" r="11" fill="${C.ink}"/></g>
    <path d="M296 84 L236 100" stroke="${C.ink}" stroke-width="3" stroke-dasharray="6 6"/>`,
  jump: () => `${bhOpen()}${bandAround(0, 1, 128)}
    <path d="M244 96 Q200 40 160 96" stroke="${C.good}" stroke-width="5" fill="none" stroke-dasharray="8 7" stroke-linecap="round"/>
    <path d="M150 84 L158 100 L172 88" stroke="${C.good}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="320" y="80" font-size="44" text-anchor="middle">✨</text>`
};
T['band-start'] = () => svg(bandFrames.start());
T['band-pull'] = () => svg(bandFrames.pull());
T['band-curl'] = () => svg(bandFrames.curl());
T['band-back'] = () => svg(bandFrames.back());
T['band-jump'] = () => svg(bandFrames.jump());
// The whole trick as a looping mini movie: five frames, 2.4 s each.
T['band-movie'] = () => svg(['start', 'pull', 'curl', 'back', 'jump']
  .map((k, i) => `<g class="movie-f" style="animation-delay:${i * 2.4}s">${bandFrames[k]()}${badge(i + 1)}</g>`).join(''), 'movie');

// ---------- Generic scene: shapes and emoji placed by validated parameters ----------
// items: [{e, x, y, s, a, d, r}]  shapes: [{k:'rect'|'circle'|'line'|'arrow'|'text'|'path', ...}]
const ANIMS = new Set(['bob', 'pulse', 'spin', 'blink', 'wiggle', 'drop', 'grow', 'slideL', 'slideR', 'slideU', 'slideD', 'flip', 'appear', 'fadeout', 'swing', 'shadow']);
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const col = (v, d) => (typeof v === 'string' && /^(#[0-9a-fA-F]{3,8}|none|white|black|transparent)$/.test(v) ? v : d);
function animAttr(o) {
  if (!o.a || !ANIMS.has(o.a)) return '';
  return ` class="a-${o.a}" style="animation-delay:${num(o.d)}s"`;
}
function shape(o) {
  const w = num(o.w, 4);
  switch (o.k) {
    case 'rect': return `<rect${animAttr(o)} x="${num(o.x)}" y="${num(o.y)}" width="${num(o.w)}" height="${num(o.h)}" rx="${num(o.rx)}" fill="${col(o.f, C.paper)}" stroke="${col(o.s, 'none')}" stroke-width="${num(o.sw, 2)}" opacity="${num(o.o, 1)}"/>`;
    case 'circle': return `<circle${animAttr(o)} cx="${num(o.x)}" cy="${num(o.y)}" r="${num(o.r, 10)}" fill="${col(o.f, C.ink)}" stroke="${col(o.s, 'none')}" stroke-width="${num(o.sw, 2)}" opacity="${num(o.o, 1)}"/>`;
    case 'line': return `<line${animAttr(o)} x1="${num(o.x1)}" y1="${num(o.y1)}" x2="${num(o.x2)}" y2="${num(o.y2)}" stroke="${col(o.s, C.ink)}" stroke-width="${w}" stroke-linecap="round" ${o.dash ? 'stroke-dasharray="8 7"' : ''} opacity="${num(o.o, 1)}"/>`;
    case 'arrow': {
      const x1 = num(o.x1), y1 = num(o.y1), x2 = num(o.x2), y2 = num(o.y2);
      const ang = Math.atan2(y2 - y1, x2 - x1), h = num(o.h, 14);
      const p1 = [x2 - h * Math.cos(ang - 0.5), y2 - h * Math.sin(ang - 0.5)], p2 = [x2 - h * Math.cos(ang + 0.5), y2 - h * Math.sin(ang + 0.5)];
      return `<g${animAttr(o)}><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col(o.s, C.ink)}" stroke-width="${w}" stroke-linecap="round" ${o.dash ? 'stroke-dasharray="8 7"' : ''}/><path d="M${p1} L${x2},${y2} L${p2}" fill="none" stroke="${col(o.s, C.ink)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    }
    case 'text': return `<text${animAttr(o)} x="${num(o.x)}" y="${num(o.y)}" text-anchor="middle" dominant-baseline="central" font-size="${num(o.size, 28)}" font-weight="${o.bold === false ? 500 : 900}" fill="${col(o.f, C.ink)}" font-family="system-ui,sans-serif">${String(o.t || '').replace(/[<>&]/g, '')}</text>`;
    case 'path': return /^[MmLlHhVvQqCcZzAa0-9 ,.\-]+$/.test(o.d || '') ? `<path${animAttr(o)} d="${o.d}" fill="${col(o.f, 'none')}" stroke="${col(o.s, C.ink)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${num(o.o, 1)}"/>` : '';
    default: return '';
  }
}
function emoji(o) {
  const r = num(o.r);
  return `<text${animAttr(o)} x="${num(o.x)}" y="${num(o.y)}" font-size="${num(o.s, 48)}" text-anchor="middle" dominant-baseline="central"${r ? ` transform="rotate(${r} ${num(o.x)} ${num(o.y)})"` : ''}>${String(o.e || '').slice(0, 16)}</text>`;
}
T['scene'] = (p) => svg(`${p.bg ? `<rect x="0" y="0" width="400" height="260" fill="${col(p.bg, 'none')}"/>` : ''}${(p.shapes || []).map(shape).join('')}${(p.items || []).map(emoji).join('')}${(p.over || []).map(shape).join('')}`);

// ---------- Floating finger sausage ----------
function finger(x, y, dir) {
  // a pointing finger seen from above, coming in from the side
  const w = 150;
  const x0 = dir > 0 ? x - w : x;
  return `<g><rect x="${x0}" y="${y - 17}" width="${w}" height="34" rx="17" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2"/>
    <rect x="${dir > 0 ? x - 26 : x + 6}" y="${y - 11}" width="20" height="22" rx="8" fill="#F8DCC4" stroke="${C.skinShade}" stroke-width="1.5"/></g>`;
}
T['sausage'] = (p) => svg(`
  ${p.far ? `<rect x="0" y="0" width="400" height="260" fill="#EEF4FF"/><rect x="150" y="18" width="100" height="40" rx="6" fill="#C9D8F5"/>` : ''}
  ${finger(186, 150, 1)}${finger(214, 150, -1)}
  ${p.sausage ? `<g class="a-blink-slow"><rect x="168" y="133" width="64" height="34" rx="17" fill="${C.skin}" opacity=".75" stroke="${C.skinShade}"/></g>` : ''}
  ${p.far ? `<path d="M175 230 L195 70 M225 230 L205 70" stroke="${C.glow}" stroke-width="4" stroke-dasharray="7 7"/>${eye(175, 236, 0.8)}${eye(225, 236, 0.8)}` : `${eye(175, 236, 0.8)}${eye(225, 236, 0.8)}<path d="M175 222 L196 162 M225 222 L204 162" stroke="${C.glow}" stroke-width="3" stroke-dasharray="6 6"/>`}
  ${p.q ? question(200, 90, 20) : ''}`);

// ---------- Nine times table on fingers ----------
T['nine-hands'] = (p) => {
  const bent = num(p.bent);
  const xs = [44, 74, 104, 134, 164, 236, 266, 296, 326, 356];
  const hs = [62, 82, 92, 84, 56, 56, 84, 92, 82, 62];
  let f = '';
  xs.forEach((x, i) => {
    const n = i + 1, isBent = n === bent;
    const h = isBent ? 18 : hs[i];
    const tint = p.show && bent ? (n < bent ? '#BBD7FF' : n > bent ? '#C8F0C8' : C.skin) : C.skin;
    const thumb = i === 4 || i === 5;
    f += `<rect x="${x - 12}" y="${(thumb ? 150 : 140) - h}" width="24" height="${h + 20}" rx="12" fill="${tint}" stroke="${C.skinShade}" stroke-width="2"/>`;
    f += `<text x="${x}" y="${(thumb ? 150 : 140) - h - 16}" text-anchor="middle" font-size="18" font-weight="800" fill="${isBent ? C.bad : C.ink}" font-family="system-ui,sans-serif">${n}</text>`;
  });
  const palms = `<rect x="26" y="130" width="156" height="100" rx="40" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2"/><rect x="218" y="130" width="156" height="100" rx="40" fill="${C.skin}" stroke="${C.skinShade}" stroke-width="2"/>`;
  const result = p.show && bent ? `<text x="200" y="250" text-anchor="middle" font-size="26" font-weight="900" fill="${C.ink}" font-family="system-ui,sans-serif"><tspan fill="#2F6FD6">${bent - 1}</tspan><tspan fill="#1E9E4A">${10 - bent}</tspan></text>` : '';
  return svg(`${f}${palms}${result}`);
};

// ---------- Paper folding (authored geometry) ----------
// shape: polygon in 0..100 units. folds: [{a:[x,y], b:[x,y], s:1|-1}]; the last fold is animated unless still:true.
const FX = (x) => 90 + x * 2.2, FY = (y) => 18 + y * 2.2;
function clipHalf(poly, a, b, sign) {
  const side = (q) => sign * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const P = poly[i], Q = poly[(i + 1) % poly.length], sp = side(P), sq = side(Q);
    if (sp >= -1e-9) out.push(P);
    if ((sp >= -1e-9) !== (sq >= -1e-9)) { const tt = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * tt, P[1] + (Q[1] - P[1]) * tt]); }
  }
  return out.length >= 3 ? out : null;
}
function reflectPt(q, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const tt = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L;
  return [2 * (a[0] + tt * dx) - q[0], 2 * (a[1] + tt * dy) - q[1]];
}
const ptsAttr = (pts) => pts.map((q) => `${FX(q[0]).toFixed(1)},${FY(q[1]).toFixed(1)}`).join(' ');
const centroid = (pts) => pts.reduce((m, q) => [m[0] + q[0] / pts.length, m[1] + q[1] / pts.length], [0, 0]);
T['fold'] = (p) => {
  const front = '#FFFFFF', back = col(p.color, '#FF8A65');
  let layers = [{ pts: p.shape, face: 0 }];
  const folds = p.folds || [];
  const nAnim = p.still ? 0 : Math.min(folds.length, Math.max(1, num(p.animate, 1)));
  const last = folds.length - nAnim;
  for (let i = 0; i < last; i++) {
    const f = folds[i], stay = [], moved = [];
    layers.forEach((L) => {
      const st = clipHalf(L.pts, f.a, f.b, -f.s), mv = clipHalf(L.pts, f.a, f.b, f.s);
      if (st) stay.push({ pts: st, face: L.face });
      if (mv) moved.unshift({ pts: mv.map((q) => reflectPt(q, f.a, f.b)), face: 1 - L.face });
    });
    layers = stay.concat(moved);
  }
  const poly = (L) => `<polygon points="${ptsAttr(L.pts)}" fill="${L.face ? back : front}" stroke="#B9AD9A" stroke-width="2" stroke-linejoin="round"/>`;
  let body = '';
  if (!nAnim) {
    body = layers.map(poly).join('');
  } else {
    const animFolds = folds.slice(last);
    // what stays put: clip away every moving region
    let stay = layers;
    animFolds.forEach((f) => { stay = stay.map((L) => ({ pts: clipHalf(L.pts, f.a, f.b, -f.s), face: L.face })).filter((L) => L.pts); });
    body = stay.map(poly).join('');
    const flapPoly = (L) => `<polygon points="${ptsAttr(L.pts)}" fill="${L.face ? back : front}" stroke="#B9AD9A" stroke-width="2" stroke-linejoin="round">
      <animate attributeName="fill" dur="4s" repeatCount="indefinite" calcMode="discrete" values="${L.face ? back : front};${L.face ? front : back};${L.face ? back : front}" keyTimes="0;0.325;0.95"/></polygon>`;
    animFolds.forEach((f) => {
      const moving = layers.map((L) => ({ pts: clipHalf(L.pts, f.a, f.b, f.s), face: L.face })).filter((L) => L.pts);
      const ax = FX(f.a[0]), ay = FY(f.a[1]);
      const ang = Math.atan2(FY(f.b[1]) - ay, FX(f.b[0]) - ax) * 180 / Math.PI;
      const anim = `<animateTransform attributeName="transform" type="scale" dur="4s" repeatCount="indefinite" values="1 1;1 1;1 -1;1 -1;1 1" keyTimes="0;0.15;0.5;0.9;1"/>`;
      const mvAll = moving.flatMap((L) => L.pts);
      const from = mvAll.length ? centroid(mvAll) : [50, 50];
      const to = reflectPt(from, f.a, f.b);
      const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      const dx = f.b[0] - f.a[0], dy = f.b[1] - f.a[1], len = Math.hypot(dx, dy) || 1;
      const ctl = [mid[0] + dx / len * 10, mid[1] + dy / len * 10];
      const e1 = [f.a[0] - dx / len * 10, f.a[1] - dy / len * 10], e2 = [f.b[0] + dx / len * 10, f.b[1] + dy / len * 10];
      body += `<g transform="translate(${ax} ${ay}) rotate(${ang})"><g>${anim}<g transform="rotate(${-ang}) translate(${-ax} ${-ay})">${moving.map(flapPoly).join('')}</g></g></g>` +
        `<line x1="${FX(e1[0])}" y1="${FY(e1[1])}" x2="${FX(e2[0])}" y2="${FY(e2[1])}" stroke="${C.ink}" stroke-width="3" stroke-dasharray="9 7"/>` +
        `<path d="M${FX(from[0])},${FY(from[1])} Q${FX(ctl[0])},${FY(ctl[1])} ${FX(to[0])},${FY(to[1])}" fill="none" stroke="${C.good}" stroke-width="4" stroke-linecap="round"/>` +
        `<circle cx="${FX(to[0])}" cy="${FY(to[1])}" r="7" fill="${C.good}"/>`;
    });
  }
  let face = '';
  if (p.face) {
    const [e1, e2, n] = p.face;
    face = `<circle cx="${FX(e1[0])}" cy="${FY(e1[1])}" r="7" fill="${C.ink}"/><circle cx="${FX(e2[0])}" cy="${FY(e2[1])}" r="7" fill="${C.ink}"/>
      <ellipse cx="${FX(n[0])}" cy="${FY(n[1])}" rx="11" ry="8" fill="${C.ink}"/>
      <path d="M${FX(n[0]) - 14},${FY(n[1]) + 14} Q${FX(n[0])},${FY(n[1]) + 24} ${FX(n[0]) + 14},${FY(n[1]) + 14}" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  const extra = (p.items || []).map(emoji).join('');
  return svg(body + face + extra);
};

export const TEMPLATES = Object.keys(T);

export function renderTemplate(spec) {
  const fn = spec && T[spec.t];
  return fn ? fn(spec.params || {}) : null;
}
