// Pure logic: no DOM. Shared by the app and by the tests (node --test).

export const DAILY_NEW = 3;
export const PROFILE_VERSION = 1;
export const SCORE_LIMIT = 0.6;

// Feedback weights. Small and bounded on purpose: one dislike nudges a topic down, never removes it.
export const WEIGHTS = {
  like: 0.2,
  dislike: -0.15,
  knew: 0,
  save: 0.1,
  replay: 0.02, // replays can mean delight or confusion, so they carry little weight
  skip: 0       // missing materials or stopping is never held against a card
};

export function lisbonDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(d);
}

export function newProfile(seed = Math.floor(Math.random() * 1e9)) {
  return {
    v: PROFILE_VERSION,
    seed,
    settings: { read: 'pt', listen: 'he' },
    // Both children start from the same pool, with a lean towards visual magic.
    prefs: { topics: { magic: 0.25 }, formats: { illusion: 0.25 } },
    cards: {},
    daily: { date: null, picks: [], started: [] }
  };
}

export function migrate(p) {
  if (!p || typeof p !== 'object') return newProfile();
  const base = newProfile(p.seed);
  return {
    ...base,
    ...p,
    v: PROFILE_VERSION,
    settings: { ...base.settings, ...(p.settings || {}) },
    prefs: {
      topics: { ...(p.prefs && p.prefs.topics) || base.prefs.topics },
      formats: { ...(p.prefs && p.prefs.formats) || base.prefs.formats }
    },
    cards: p.cards || {},
    daily: p.daily || base.daily
  };
}

export function resetFeedback(p) {
  const fresh = newProfile(p.seed);
  fresh.settings = { ...p.settings };
  return fresh;
}

const clamp = (x) => Math.max(-SCORE_LIMIT, Math.min(SCORE_LIMIT, x));
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

// Deterministic per device and day, so the same tablet sees the same edition all day,
// and two tablets with identical feedback still differ a little.
export function jitter(seed, date, id) {
  let h = 2166136261 ^ seed;
  const s = date + '|' + id;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
}

export function cardScore(p, card, date) {
  const t = mean(card.topics.map((x) => p.prefs.topics[x] || 0));
  const f = mean(card.formats.map((x) => p.prefs.formats[x] || 0));
  return t + f + (card.priority || 0) * 0.05 + jitter(p.seed, date, card.id) * 0.1;
}

export function cardState(p, id) {
  return p.cards[id] || {};
}

export function isNew(p, id) {
  const c = p.cards[id];
  return !c || !c.started;
}

// Pick up to DAILY_NEW unseen cards, highest score first, spreading topics.
export function suitsAge(p, card) {
  const age = p.settings && p.settings.age;
  return !age || !card.ages || card.ages[0] <= age;
}

export function pickDaily(p, cards, date, focusTopic = null) {
  const pool = cards.filter((c) => isNew(p, c.id) && cardState(p, c.id).rating !== 'dislike' && suitsAge(p, c));
  const scored = pool.map((c) => ({ c, s: cardScore(p, c, date) + (focusTopic && c.topics.includes(focusTopic) ? 1 : 0) }));
  const picks = [];
  const usedTopics = new Set();
  while (scored.length && picks.length < DAILY_NEW) {
    scored.forEach((x) => { x.adj = x.s - (usedTopics.has(x.c.topics[0]) ? 0.5 : 0); });
    scored.sort((a, b) => b.adj - a.adj);
    const best = scored.shift();
    picks.push(best.c.id);
    usedTopics.add(best.c.topics[0]);
  }
  return picks;
}

export function ensureDaily(p, cards, date = lisbonDate()) {
  if (p.daily.date !== date) {
    p.daily = { date, picks: pickDaily(p, cards, date), started: [] };
  } else {
    // Drop picks that no longer exist in the catalogue (e.g. quarantined after an update).
    const ids = new Set(cards.map((c) => c.id));
    p.daily.picks = p.daily.picks.filter((id) => ids.has(id));
  }
  return p.daily;
}

export function newLeftToday(p) {
  return Math.max(0, DAILY_NEW - p.daily.started.length);
}

// Today's new cards that are still waiting.
export function waitingToday(p) {
  return p.daily.picks.filter((id) => isNew(p, id) && !p.daily.started.includes(id)).slice(0, newLeftToday(p));
}

// Can this card be opened now? Replays are always allowed; new cards use the daily allowance.
export function canStart(p, id) {
  if (!isNew(p, id)) return true;
  if (p.daily.started.includes(id)) return true;
  return newLeftToday(p) > 0;
}

export function markStarted(p, id, now = Date.now()) {
  const c = (p.cards[id] = p.cards[id] || {});
  if (!c.started) {
    c.started = now;
    if (!p.daily.started.includes(id)) p.daily.started.push(id);
    // If a new card came from the topic chooser or "More like this", it takes a waiting slot.
    if (!p.daily.picks.includes(id)) {
      const waiting = waitingToday(p).filter((x) => x !== id);
      if (waiting.length) p.daily.picks = p.daily.picks.filter((x) => x !== waiting[waiting.length - 1]);
      p.daily.picks.push(id);
    }
  } else {
    c.replays = (c.replays || 0) + 1;
    nudge(p, cardById(p, id), WEIGHTS.replay);
  }
}

let catalogue = [];
export function setCatalogue(cards) { catalogue = cards; }
function cardById(_p, id) { return catalogue.find((c) => c.id === id); }

function nudge(p, card, w) {
  if (!card || !w) return;
  card.topics.forEach((t) => { p.prefs.topics[t] = clamp((p.prefs.topics[t] || 0) + w); });
  card.formats.forEach((f) => { p.prefs.formats[f] = clamp((p.prefs.formats[f] || 0) + w); });
}

// rating: 'like' | 'dislike' | 'knew' | null (unrated)
export function rate(p, card, rating) {
  const c = (p.cards[card.id] = p.cards[card.id] || {});
  const prev = c.rating || null;
  if (prev === rating) return;
  if (prev && WEIGHTS[prev]) nudge(p, card, -WEIGHTS[prev]);
  c.rating = rating;
  if (rating && WEIGHTS[rating]) nudge(p, card, WEIGHTS[rating]);
}

export function toggleSave(p, card) {
  const c = (p.cards[card.id] = p.cards[card.id] || {});
  c.saved = !c.saved;
  nudge(p, card, c.saved ? WEIGHTS.save : -WEIGHTS.save);
  return c.saved;
}

export function markCompleted(p, id, now = Date.now()) {
  const c = (p.cards[id] = p.cards[id] || {});
  c.completed = c.completed || now;
}

export function markSkipped(p, id) {
  const c = (p.cards[id] = p.cards[id] || {});
  c.skips = (c.skips || 0) + 1; // recorded, but no score change
}

// Related cards first, then cards sharing topics. New ones only count if allowed today.
export function moreLikeThis(p, card, cards) {
  const others = cards.filter((c) => c.id !== card.id && cardState(p, c.id).rating !== 'dislike');
  const related = (card.related || []).map((id) => others.find((c) => c.id === id)).filter(Boolean);
  const sameTopic = others
    .filter((c) => !related.includes(c) && c.topics.some((t) => card.topics.includes(t)))
    .sort((a, b) => cardScore(p, b, p.daily.date || '') - cardScore(p, a, p.daily.date || ''));
  return [...related, ...sameTopic];
}

export function schemaCompatible(bundle, supported) {
  return !!bundle && Number.isInteger(bundle.schema) && Math.floor(bundle.schema) === supported && Array.isArray(bundle.cards);
}
