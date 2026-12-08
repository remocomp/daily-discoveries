import {
  DAILY_NEW, lisbonDate, newProfile, migrate, resetFeedback, ensureDaily, waitingToday, newLeftToday,
  canStart, markStarted, markCompleted, markSkipped, rate, toggleSave, moreLikeThis, isNew,
  setCatalogue, schemaCompatible, cardState
} from './logic.js';
import { renderTemplate } from './templates.js';
import { mountAll } from './interactive.js';

const SUPPORTED_SCHEMA = 1;
const LS_PROFILE = 'dd.profile.v1';
const LS_BUNDLE = 'dd.lastGoodBundle';
const LANGS = ['he', 'pt', 'en'];
const LANG_LABEL = { he: 'עברית', pt: 'Português', en: 'English' };
const VOICE_LANG = { he: ['he', 'iw'], pt: ['pt-PT', 'pt'], en: ['en-GB', 'en'] };
const MATERIAL_ICON = {
  paper: '📄', marker: '🖊️', books: '📚', coins: '🪙', tube: '🧻', tape: '🩹', glass: '🥛', water: '💧', plate: '🍽️',
  salt: '🧂', soap: '🧴', pencil: '✏️', scissors: '✂️', dice: '🎲', chair: '🪑', door: '🚪', cream: '🥛', jar: '🍯',
  egg: '🥚', spoon: '🥄', milk: '🥛', colors: '🎨', stick: '🥢', fruit: '🍎', ball: '⚽', shoes: '👟', bread: '🍞',
  lemon: '🍋', lamp: '💡', mirror: '🪞', grass: '🌱', bottle: '🍾', friend: '🧑‍🤝‍🧑'
};
const TOPIC_ICON = {
  'human-body': '🫀', world: '🌍', space: '🚀', football: '⚽', origami: '📄', gymnastics: '🤸',
  mathematics: '🔢', judo: '🥋', cooking: '🧁', magic: '🎩', surprise: '🎁'
};

const ICON = {
  speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path class="wave" d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  house: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v10h4.5v-5.5h3V20H18V10" fill="currentColor"/></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor"/><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor"/><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor"/></svg>',
  globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  next: '<svg class="dirflip" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg class="dirflip" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M3 4v5h5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>',
  bulb: '💡'
};

let bundle = null;
let cards = [];
let profile = null;
let view = { name: 'loading' };
let sayReg = {};
let pendingUpdate = null;
let resetArmed = false;

const $app = document.getElementById('app');

// ---------- storage ----------

function load(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function store(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage full or blocked */ } }
function save() { store(LS_PROFILE, profile); }

// ---------- text and audio ----------

const R = () => profile.settings.read;
const H = () => profile.settings.listen;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nik = (s) => (R() === 'he' && bundle.nikud && bundle.nikud[s]) || s;
function t(key, vars) {
  const s = nik(bundle.ui[key]?.[R()] ?? bundle.ui[key]?.en ?? key);
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : s;
}
const L = (obj) => nik(obj?.[R()] ?? obj?.en ?? '');
const byId = (id) => cards.find((c) => c.id === id);

// Register something sayable and return a speaker button for it.
function spk(parts, { big = false, label = '' } = {}) {
  const k = 's' + Object.keys(sayReg).length;
  sayReg[k] = parts;
  return `<button class="spk${big ? ' big' : ''}" data-act="say" data-k="${k}" aria-label="${esc(label || 'Listen')}">${ICON.speaker}</button>`;
}
const uiPart = (key) => ({ text: bundle.ui[key], audio: bundle.uiAudio?.[key] });
const cardPart = (card, field, text) => ({ text, audio: card.audio?.[field] });

const player = new Audio();
player.preload = 'auto';
let queue = [];
let activeBtn = null;
let sessionId = 0;

function stopAudio() {
  sessionId++;
  queue = [];
  player.onended = null;
  player.onerror = null;
  try { player.pause(); } catch { /* ignore */ }
  try { speechSynthesis.cancel(); } catch { /* ignore */ }
  clearTimeout(loadTimer);
  if (activeBtn) { activeBtn.classList.remove('playing', 'loading'); activeBtn.innerHTML = ICON.speaker; }
  activeBtn = null;
}

function pickVoice(lang) {
  let voices = [];
  try { voices = speechSynthesis.getVoices(); } catch { return null; }
  for (const pref of VOICE_LANG[lang]) {
    const v = voices.find((x) => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(pref.toLowerCase()));
    if (v) return v;
  }
  return null;
}

let loadTimer = null;
let startedAt = 0;

function btnState(state) {
  if (!activeBtn) return;
  activeBtn.classList.toggle('loading', state === 'loading');
  activeBtn.classList.toggle('playing', state === 'playing');
}

function playNext(sid) {
  if (sid !== sessionId) return;
  clearTimeout(loadTimer);
  const part = queue.shift();
  if (!part) { stopAudio(); return; }
  const lang = H();
  const src = part.audio?.[lang];
  const text = part.text?.[lang] || '';
  let done = false;
  const fallback = () => {
    if (sid !== sessionId || done) return;
    done = true;
    clearTimeout(loadTimer);
    const voice = pickVoice(lang);
    if (!voice || !text) {
      if (activeBtn) { activeBtn.classList.add('nope'); setTimeout(() => activeBtn && activeBtn.classList.remove('nope'), 600); }
      playNext(sid);
      return;
    }
    btnState('playing');
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.9;
    u.onend = () => playNext(sid);
    u.onerror = () => playNext(sid);
    speechSynthesis.speak(u);
  };
  if (!src) { fallback(); return; }

  // Second chance: load the file ourselves and play it from memory.
  let retried = false;
  const retry = () => {
    if (sid !== sessionId || done) return;
    clearTimeout(loadTimer);
    if (retried) { fallback(); return; }
    retried = true;
    fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('http')))).then((blob) => {
      if (sid !== sessionId || done) return;
      player.src = URL.createObjectURL(blob);
      loadTimer = setTimeout(fallback, 6000);
      player.play().catch((e) => { if (!e || e.name !== 'AbortError') fallback(); });
    }).catch(fallback);
  };
  btnState('loading');
  player.onplaying = () => { if (sid === sessionId) { clearTimeout(loadTimer); btnState('playing'); } };
  player.onended = () => { if (sid === sessionId && !done) { done = true; playNext(sid); } };
  player.onerror = retry;
  player.src = src;
  player.volume = 1;
  loadTimer = setTimeout(retry, 4000);
  player.play().catch((e) => { if (!e || e.name !== 'AbortError') retry(); });
}

function say(btn, parts) {
  if (btn === activeBtn) {
    // Children tap twice: ignore taps while loading or just after starting, otherwise stop.
    if (btn.classList.contains('loading') || Date.now() - startedAt < 800) return;
    stopAudio();
    return;
  }
  stopAudio();
  activeBtn = btn;
  startedAt = Date.now();
  btn.innerHTML = ICON.stop;
  queue = Array.isArray(parts) ? [...parts] : [parts];
  playNext(sessionId);
}

// ---------- views ----------

function viz(spec, { cls = '', controls = true } = {}) {
  if (!spec) return '';
  if (spec.t.startsWith('i-')) {
    return `<div class="viz inter" dir="ltr" data-i="${esc(spec.t)}" data-p="${esc(JSON.stringify(spec.params || {}))}"></div>`;
  }
  if (spec.t === 'screen-dot') {
    return `<div class="viz screen-dot" dir="ltr"><span class="sd-plus">+</span><span class="sd-dot"></span></div>`;
  }
  const svg = renderTemplate(spec) || '';
  return `<div class="viz ${cls}" dir="ltr">${svg}${controls ? `<div class="viz-ctl">
      <button data-act="vizReplay" aria-label="replay">${ICON.replay}</button>
      <button data-act="vizPause" aria-label="pause">${ICON.pause}</button></div>` : ''}</div>`;
}

function newDots() {
  const left = newLeftToday(profile);
  let s = '';
  for (let i = 0; i < DAILY_NEW; i++) s += `<i class="${i < left ? 'on' : ''}"></i>`;
  return `<div class="dots" title="${esc(t('leftToday', { n: left }))}">${s}</div>`;
}

function topbar({ left = 'home', center = newDots() } = {}) {
  const leftBtn = left === 'home'
    ? `<button class="ic homebtn" data-act="home" aria-label="${esc(t('home'))}">${ICON.house}</button>`
    : left === 'close' ? `<button class="ic" data-act="home" aria-label="${esc(t('close'))}">${ICON.close}</button>` : '<span></span>';
  return `<header class="top">${leftBtn}<div class="mid">${center}</div>
    <button class="ic" data-act="settings" aria-label="${esc(t('settings'))}">${ICON.globe}<span class="lng">${R().toUpperCase()}·${H().toUpperCase()}</span></button></header>`;
}

function hookView(card) {
  const allowed = canStart(profile, card.id);
  const daily = profile.daily.picks.includes(card.id) && isNew(profile, card.id);
  return `<section class="screen hook" style="--accent:${card.accent}">
    ${topbar()}
    <div class="hook-body">
      ${viz(card.hero, { cls: 'hero', controls: false })}
      <div class="hook-text">
        <p class="eyebrow">${esc(daily ? t('todayMystery') : card.topics.map((x) => t('topic.' + x)).join(' · '))}</p>
        <h1>${esc(L(card.title))}</h1>
        <div class="say-row">${spk([cardPart(card, 'title', card.title), cardPart(card, 'hook', card.hook)], { big: true })}<p class="lead">${esc(L(card.hook))}</p></div>
        ${allowed
          ? `<button class="go" data-act="start">${esc(t('letsTry'))} ${ICON.next}</button>`
          : `<div class="say-row note">${spk(uiPart('dailyLimit'))}<p>${esc(t('dailyLimit'))}</p></div>`}
      </div>
    </div></section>`;
}

function materialsView(card) {
  const parts = [uiPart('youNeed'), ...card.materials.map((m, i) => cardPart(card, 'materials.' + i, m.name))];
  return `<section class="screen act" style="--accent:${card.accent}">
    ${topbar({ left: 'close', center: `<span class="crumb">${esc(L(card.title))}</span>` })}
    <div class="mat">
      <div class="say-row">${spk(parts, { big: true })}<h2>${esc(t('youNeed'))}</h2></div>
      <ul class="mat-list">${card.materials.map((m) => `<li><span class="mi">${MATERIAL_ICON[m.icon] || '•'}</span>${esc(L(m.name))}</li>`).join('')}</ul>
      <div class="mat-actions">
        <button class="go" data-act="ready">${esc(t('ready'))} ${ICON.next}</button>
        ${card.alternative ? `<button class="alt" data-act="screenMode">📱 ${esc(t('tryOnScreen'))}</button>` : ''}
        <button class="quiet" data-act="notNow">${esc(t('notNow'))}</button>
      </div>
    </div></section>`;
}

function stepsFor(card) { return view.mode === 'screen' && card.screenSteps ? card.screenSteps : card.steps; }
function stepPrefix() { return view.mode === 'screen' ? 'screenSteps' : 'steps'; }

function progress(card) {
  const n = stepsFor(card).length;
  let s = '';
  for (let i = 0; i < n; i++) s += `<i class="${i < view.step ? 'done' : i === view.step ? 'now' : ''}"></i>`;
  return `<div class="prog">${s}</div>`;
}

function stepView(card) {
  const steps = stepsFor(card);
  const st = steps[view.step];
  const f = `${stepPrefix()}.${view.step}`;
  const showHint = view.hint;
  const visual = showHint && st.hintVisual ? st.hintVisual : st.visual;
  return `<section class="screen act" style="--accent:${card.accent}">
    ${topbar({ left: 'close', center: progress(card) })}
    <div class="act-body">
      ${viz(visual)}
      <div class="act-text">
        <div class="say-row">${spk(cardPart(card, f + '.say', st.say), { big: true })}<p class="instr">${esc(L(st.say))}</p></div>
        ${st.hint ? (showHint
          ? `<div class="hintbox say-row">${spk(cardPart(card, f + '.hint', st.hint))}<p>${esc(L(st.hint))}</p></div>`
          : `<button class="hintbtn" data-act="hint">${ICON.bulb} ${esc(t('hint'))}</button>`) : ''}
      </div>
    </div>
    <nav class="bar">
      <button class="nav-back" data-act="back" aria-label="back">${ICON.back}</button>
      <button class="go" data-act="next" aria-label="next">${ICON.next}</button>
    </nav></section>`;
}

function checkView(card) {
  return `<section class="screen act center" style="--accent:${card.accent}">
    ${topbar({ left: 'close', center: progress(card) })}
    <div class="check">
      <div class="say-row">${spk(uiPart('didItWork'), { big: true })}<h2>${esc(t('didItWork'))}</h2></div>
      <div class="two">
        <button class="go yes" data-act="worked">🎉 ${esc(t('yes'))}</button>
        <button class="alt" data-act="notYet">🤔 ${esc(t('notYet'))}</button>
      </div>
      <button class="quiet" data-act="back">${ICON.back}</button>
    </div></section>`;
}

function demoView(card) {
  const steps = stepsFor(card);
  const tryIdx = Math.max(0, steps.findIndex((s) => s.try));
  const st = steps[tryIdx];
  const f = `${stepPrefix()}.${tryIdx}`;
  return `<section class="screen act" style="--accent:${card.accent}">
    ${topbar({ left: 'close', center: progress(card) })}
    <div class="act-body">
      ${viz(view.mode === 'screen' ? card.demo : card.demo)}
      <div class="act-text">
        <div class="say-row">${spk([uiPart('watchHow'), cardPart(card, f + '.hint', st.hint)], { big: true })}<p class="instr">${esc(t('watchHow'))}</p></div>
        <div class="hintbox"><p>${ICON.bulb} ${esc(L(st.hint))}</p></div>
        <div class="two">
          <button class="go" data-act="tryAgain">${ICON.replay} ${esc(t('tryAgain'))}</button>
          <button class="alt" data-act="reveal">${esc(t('showMe'))}</button>
        </div>
      </div>
    </div></section>`;
}

function revealView(card) {
  const labelKey = { illusion: 'labelIllusion', science: 'labelScience', 'stage-trick': 'labelStage' }[card.label];
  return `<section class="screen act" style="--accent:${card.accent}">
    ${topbar({ left: 'close', center: `<span class="crumb">${esc(t('whatHappened'))}</span>` })}
    <div class="act-body">
      ${viz(card.reveal.visual)}
      <div class="act-text">
        ${labelKey ? `<div class="badge say-row">${spk(uiPart(labelKey))}<p>${esc(t(labelKey))}</p></div>` : ''}
        <div class="say-row">${spk(cardPart(card, 'reveal', card.reveal.say), { big: true })}<p class="instr small">${esc(L(card.reveal.say))}</p></div>
        ${card.share ? `<div class="share say-row">${spk(cardPart(card, 'share', card.share))}<div><h3>🎭 ${esc(t('showSomeone'))}</h3><p>${esc(L(card.share))}</p></div></div>` : ''}
      </div>
    </div>
    <nav class="bar"><button class="nav-back" data-act="backFromReveal" aria-label="back">${ICON.back}</button>
      <button class="go" data-act="finish" aria-label="next">${ICON.next}</button></nav></section>`;
}

function finishView(card) {
  const cs = cardState(profile, card.id);
  const more = moreLikeThis(profile, card, cards).filter((c) => !isNew(profile, c.id) || canStart(profile, c.id));
  const r = cs.rating;
  return `<section class="screen act center" style="--accent:${card.accent}">
    ${topbar({ left: 'close' })}
    <div class="finish">
      <div class="say-row">${spk(uiPart('didYouLike'), { big: true })}<h2>${esc(t('didYouLike'))}</h2></div>
      <div class="rate">
        <button class="${r === 'like' ? 'sel' : ''}" data-act="rate" data-v="like"><span>😍</span>${esc(t('loved'))}</button>
        <button class="${r === 'knew' ? 'sel' : ''}" data-act="rate" data-v="knew"><span>💡</span>${esc(t('knewIt'))}</button>
        <button class="${r === 'dislike' ? 'sel' : ''}" data-act="rate" data-v="dislike"><span>👎</span>${esc(t('notForMe'))}</button>
      </div>
      <button class="savebtn ${cs.saved ? 'sel' : ''}" data-act="save">${cs.saved ? '⭐' : '☆'} ${esc(cs.saved ? t('saved') : t('save'))}</button>
      <div class="two">
        ${more.length ? `<button class="go" data-act="open" data-id="${more[0].id}">${esc(t('moreLikeThis'))} ${ICON.next}</button>` : ''}
        <button class="alt" data-act="home">${ICON.house} ${esc(t('home'))}</button>
      </div>
    </div></section>`;
}

const TOPIC_ORDER = ['surprise', 'magic', 'human-body', 'world', 'space', 'football', 'origami', 'gymnastics', 'judo', 'cooking', 'mathematics'];
const TOPIC_COLOR = {
  magic: '#7B4DFF', 'human-body': '#E53935', world: '#1E88E5', space: '#3949AB', football: '#2E7D32',
  origami: '#FF8A65', gymnastics: '#EC407A', judo: '#1565C0', cooking: '#F9A825', mathematics: '#00897B', surprise: '#FF4081'
};

// done, started, new (can start today), locked (new but today's 3 are used)
function status(card) {
  const cs = cardState(profile, card.id);
  if (cs.completed) return 'done';
  if (cs.started) return 'started';
  return canStart(profile, card.id) ? 'new' : 'locked';
}

function tile(card, { big = false } = {}) {
  const cs = cardState(profile, card.id);
  const st = status(card);
  const badge = st === 'done' ? '<span class="tb done">✓</span>'
    : st === 'locked' ? '<span class="tb lock">🔒</span>'
    : st === 'new' ? `<span class="tb new">${esc(t('newTag'))}</span>` : '<span class="tb go">▶</span>';
  return `<button class="tile${big ? ' bigt' : ''} st-${st}" data-act="open" data-id="${card.id}" style="--accent:${card.accent}">
    <div class="thumb" dir="ltr">${renderTemplate(card.hero) || ''}</div>${badge}${cs.saved ? '<span class="tb fav">⭐</span>' : ''}
    <span class="tt">${esc(L(card.title))}</span></button>`;
}

const sortCards = (list) => {
  const rank = { new: 0, started: 1, done: 2, locked: 3 };
  return [...list].sort((a, b) => rank[status(a)] - rank[status(b)]);
};

function topicTiles() {
  return TOPIC_ORDER.map((x) => {
    const list = cards.filter((c) => c.topics.includes(x));
    if (!list.length) return '';
    const done = list.filter((c) => cardState(profile, c.id).completed).length;
    return `<button class="ttile" data-act="topic" data-t="${x}" style="--tc:${TOPIC_COLOR[x]}">
      <span class="ti">${TOPIC_ICON[x]}</span><span class="tn">${esc(t('topic.' + x))}</span><span class="tc">${done}/${list.length}</span></button>`;
  }).join('');
}

function homeView() {
  const today = profile.daily.picks.map(byId).filter(Boolean);
  const saved = cards.filter((c) => cardState(profile, c.id).saved);
  const left = newLeftToday(profile);
  const msgKey = left === 0 ? 'doneToday' : 'noneNew';
  return `<section class="screen home">
    ${topbar({ left: 'none', center: `<span class="brand">✨ ${esc(t('appName'))}</span>` })}
    <div class="home-body">
      <h2 class="sec">${esc(t('today'))} ${newDots()}</h2>
      ${today.length ? `<div class="tiles big">${today.map((c) => tile(c, { big: true })).join('')}</div>` : ''}
      ${!waitingToday(profile).length ? `<div class="say-row note">${spk(uiPart(msgKey), { big: true })}<p>${esc(t(msgKey))}</p></div>` : ''}
      <h2 class="sec">${esc(t('topics'))}</h2>
      <div class="topics">${topicTiles()}</div>
      ${saved.length ? `<h2 class="sec">⭐ ${esc(t('favorites'))}</h2><div class="tiles">${saved.map((c) => tile(c)).join('')}</div>` : ''}
      <button class="allbtn" data-act="all">📚 ${esc(t('allDiscoveries'))} <span>${cards.length}</span></button>
    </div></section>`;
}

function topicView() {
  const list = sortCards(cards.filter((c) => c.topics.includes(view.topic)));
  return `<section class="screen home">
    ${topbar({ left: 'home', center: `<span class="brand">${TOPIC_ICON[view.topic] || ''} ${esc(t('topic.' + view.topic))}</span>` })}
    <div class="home-body">
      <div class="tiles big">${list.map((c) => tile(c, { big: true })).join('')}</div>
      <p class="soon">${esc(t('comingSoon'))}</p>
    </div></section>`;
}

function allView() {
  const f = view.filter || null;
  const list = sortCards(cards.filter((c) => !f || c.topics.includes(f)));
  const chip = (x, label, icon) => `<button class="chip${(f || null) === x ? ' sel' : ''}" data-act="filter" data-t="${x || ''}"><span>${icon}</span>${esc(label)}</button>`;
  return `<section class="screen home">
    ${topbar({ left: 'home', center: `<span class="brand">📚 ${esc(t('allDiscoveries'))}</span>` })}
    <div class="home-body">
      <div class="chips scroll">${chip(null, t('everything'), '✨')}${TOPIC_ORDER.filter((x) => cards.some((c) => c.topics.includes(x))).map((x) => chip(x, t('topic.' + x), TOPIC_ICON[x])).join('')}</div>
      <div class="tiles">${list.map((c) => tile(c)).join('')}</div>
    </div></section>`;
}

function settingsView() {
  const row = (kind) => `<div class="langs">${LANGS.map((l) => `<button class="${profile.settings[kind] === l ? 'sel' : ''}" data-act="lang" data-kind="${kind}" data-l="${l}" lang="${l}">${LANG_LABEL[l]}</button>`).join('')}</div>`;
  return `<section class="screen settings">
    <header class="top"><button class="ic" data-act="closeSettings" aria-label="${esc(t('close'))}">${ICON.close}</button><div class="mid"><span class="brand">${esc(t('settings'))}</span></div><span></span></header>
    <div class="set-body">
      <h2>📖 ${esc(t('read'))}</h2>${row('read')}
      <h2>🔊 ${esc(t('listen'))}</h2>${row('listen')}
      <h2>🎂 ${esc(t('age'))}</h2><div class="ages">${[0, 6, 7, 8, 9, 10].map((a) => `<button class="${(profile.settings.age || 0) === a ? 'sel' : ''}" data-act="age" data-a="${a}">${a || '✱'}</button>`).join('')}</div>
      <details class="parents"><summary>${esc(t('forParents'))}</summary>
        <h3>${esc(t('sources'))}</h3>
        <ul class="src">${cards.map((c) => `<li><b>${esc(L(c.title))}</b><br><a href="${esc(c.source.url)}" target="_blank" rel="noopener">${esc(c.source.title)}</a><br><small>${esc(c.source.note)}</small></li>`).join('')}</ul>
        <button class="danger" data-act="reset">${esc(resetArmed ? t('resetConfirm') : t('resetFeedback'))}</button>
        <p class="ver">${esc(t('version'))}: ${esc(bundle.release)}<br>Nikud: Dicta (dicta-il/dictabert-large-char-menaked), CC BY 4.0</p>
      </details>
    </div></section>`;
}

function errorView() {
  return `<section class="screen center"><div class="check"><h2>😕</h2>
    <button class="go" data-act="reload">${ICON.replay}</button></div></section>`;
}

function render() {
  stopAudio();
  sayReg = {};
  document.documentElement.lang = R();
  document.documentElement.dir = R() === 'he' ? 'rtl' : 'ltr';
  const card = view.id ? byId(view.id) : null;
  let html;
  switch (view.name) {
    case 'hook': html = hookView(card); break;
    case 'materials': html = materialsView(card); break;
    case 'step': html = stepView(card); break;
    case 'check': html = checkView(card); break;
    case 'demo': html = demoView(card); break;
    case 'reveal': html = revealView(card); break;
    case 'finish': html = finishView(card); break;
    case 'topic': html = topicView(); break;
    case 'all': html = allView(); break;
    case 'settings': html = settingsView(); break;
    case 'error': html = errorView(); break;
    default: html = homeView();
  }
  $app.innerHTML = html;
  mountAll($app, { L, esc, t });
  $app.scrollTop = 0;
  window.scrollTo(0, 0);
}

const inActivity = () => ['materials', 'step', 'check', 'demo', 'reveal'].includes(view.name);

function go(next) {
  view = next;
  if (!inActivity() && pendingUpdate) { applyUpdate(); return; }
  render();
}

function openCard(id) { go({ name: 'hook', id }); }

function goHome() {
  ensureDaily(profile, cards);
  save();
  go({ name: 'home' });
}

// Download narration for today's cards and favorites in the background, so they work offline.
let prefetchRun = 0;
function prefetchAudio() {
  if (!navigator.onLine) return;
  const run = ++prefetchRun;
  const lang = H();
  const first = new Set(profile.daily.picks);
  const ordered = [...cards.filter((c) => first.has(c.id)), ...cards.filter((c) => !first.has(c.id))];
  const urls = new Set(Object.values(bundle.uiAudio || {}).map((a) => a[lang]).filter(Boolean));
  ordered.forEach((c) => Object.values(c.audio || {}).forEach((a) => a[lang] && urls.add(a[lang])));
  const list = [...urls];
  let i = 0;
  const next = () => { if (run === prefetchRun && i < list.length) fetch(list[i++]).catch(() => {}).finally(next); };
  for (let k = 0; k < 2; k++) next();
}

// ---------- events ----------

$app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  const card = view.id ? byId(view.id) : null;
  switch (act) {
    case 'say': say(b, sayReg[b.dataset.k]); break;
    case 'home': goHome(); break;
    case 'open': openCard(b.dataset.id); break;
    case 'topic': go({ name: 'topic', topic: b.dataset.t }); break;
    case 'all': go({ name: 'all' }); break;
    case 'filter': view.filter = b.dataset.t || null; render(); break;
    case 'settings': view = { name: 'settings', back: view }; resetArmed = false; render(); break;
    case 'closeSettings': { const back = view.back || { name: 'home' }; view = back; render(); break; }
    case 'age': profile.settings.age = Number(b.dataset.a) || null; profile.daily.date = null; ensureDaily(profile, cards); save(); render(); break;
    case 'lang': profile.settings[b.dataset.kind] = b.dataset.l; save(); render(); if (b.dataset.kind === 'listen') prefetchAudio(); break;
    case 'reset':
      if (!resetArmed) { resetArmed = true; render(); break; }
      resetArmed = false; profile = resetFeedback(profile); ensureDaily(profile, cards); save();
      b.textContent = t('resetDone'); setTimeout(() => go({ name: 'home' }), 900); break;
    case 'start':
      if (!canStart(profile, card.id)) { render(); break; }
      markStarted(profile, card.id); save();
      if (card.materials.length) go({ name: 'materials', id: card.id, step: 0, mode: 'paper' });
      else go({ name: 'step', id: card.id, step: 0, mode: 'paper', hint: false });
      break;
    case 'ready': go({ ...view, name: 'step', step: 0, mode: 'paper', hint: false }); break;
    case 'screenMode': go({ ...view, name: 'step', step: 0, mode: 'screen', hint: false }); break;
    case 'notNow': markSkipped(profile, card.id); save(); goHome(); break;
    case 'hint': view.hint = true; render(); break;
    case 'next': {
      const st = stepsFor(card)[view.step];
      if (st.predict) go({ ...view, name: 'reveal', hint: false });
      else if (st.try) go({ ...view, name: 'check', hint: false });
      else go({ ...view, step: view.step + 1, hint: false });
      break;
    }
    case 'back':
      if (view.name === 'check') go({ ...view, name: 'step' });
      else if (view.step > 0) go({ ...view, step: view.step - 1, hint: false });
      else if (card.materials.length) go({ ...view, name: 'materials' });
      else go({ name: 'hook', id: card.id });
      break;
    case 'worked': case 'reveal': go({ ...view, name: 'reveal' }); break;
    case 'notYet': go({ ...view, name: 'demo' }); break;
    case 'tryAgain': go({ ...view, name: 'step', step: stepsFor(card).findIndex((s) => s.try), hint: true }); break;
    case 'backFromReveal': {
      const steps = stepsFor(card);
      const last = steps.length - 1;
      go(steps[last].predict ? { ...view, name: 'step', step: last } : { ...view, name: 'check' });
      break;
    }
    case 'finish': markCompleted(profile, card.id); save(); go({ ...view, name: 'finish' }); break;
    case 'rate': {
      const v = b.dataset.v;
      rate(profile, card, cardState(profile, card.id).rating === v ? null : v); save(); render(); break;
    }
    case 'save': toggleSave(profile, card); save(); render(); break;
    case 'vizReplay': {
      const box = b.closest('.viz');
      const svgEl = box.querySelector('svg');
      if (svgEl) { const clone = svgEl.cloneNode(true); svgEl.replaceWith(clone); }
      box.classList.remove('paused');
      box.querySelector('[data-act="vizPause"]').innerHTML = ICON.pause;
      break;
    }
    case 'vizPause': {
      const box = b.closest('.viz');
      const svgEl = box.querySelector('svg');
      const paused = box.classList.toggle('paused');
      try { paused ? svgEl.pauseAnimations() : svgEl.unpauseAnimations(); } catch { /* ignore */ }
      b.innerHTML = paused ? ICON.play : ICON.pause;
      break;
    }
    case 'reload': location.reload(); break;
  }
});

// ---------- updates (service worker) ----------

function applyUpdate() {
  const w = pendingUpdate;
  pendingUpdate = null;
  if (!w) return;
  $app.insertAdjacentHTML('beforeend', `<div class="toast">${esc(t('updateReady'))}</div>`);
  w.postMessage('skipWaiting');
}

function watchWorker(reg) {
  const offer = (w) => {
    if (!w || !navigator.serviceWorker.controller) return;
    pendingUpdate = w;
    if (!inActivity()) applyUpdate(); // an activity in progress finishes on its current version
  };
  if (reg.waiting) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w && w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
  });
}

if ('serviceWorker' in navigator) {
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      watchWorker(reg);
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}

// ---------- boot ----------

async function boot() {
  profile = migrate(load(LS_PROFILE) || newProfile());
  try {
    const res = await fetch('content/bundle.json', { cache: 'no-cache' });
    const b = await res.json();
    if (!schemaCompatible(b, SUPPORTED_SCHEMA)) throw new Error('schema');
    bundle = b;
    store(LS_BUNDLE, b);
  } catch {
    const last = load(LS_BUNDLE);
    if (schemaCompatible(last, SUPPORTED_SCHEMA)) bundle = last;
  }
  if (!bundle) { bundle = { ui: {} }; view = { name: 'error' }; render(); return; }
  cards = bundle.cards;
  setCatalogue(cards);
  ensureDaily(profile, cards, lisbonDate());
  save();
  const waiting = waitingToday(profile);
  view = waiting.length && !profile.daily.started.length ? { name: 'hook', id: waiting[0] } : { name: 'home' };
  render();
  setTimeout(prefetchAudio, 1500);
  try { speechSynthesis.getVoices(); } catch { /* warm up voice list */ }

  // A new day while the app stays open: refresh the edition when returning to it.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') { stopAudio(); return; }
    if (profile.daily.date !== lisbonDate() && !inActivity()) {
      ensureDaily(profile, cards); save(); prefetchAudio();
      const w = waitingToday(profile);
      go(w.length ? { name: 'hook', id: w[0] } : { name: 'home' });
    }
  });
}

boot();
