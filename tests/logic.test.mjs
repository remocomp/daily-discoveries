import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newProfile, ensureDaily, pickDaily, waitingToday, canStart, markStarted, markSkipped, rate, toggleSave,
  setCatalogue, lisbonDate, migrate, resetFeedback, schemaCompatible, newLeftToday, moreLikeThis
} from '../app/logic.js';

const mk = (id, topics, formats, extra = {}) => ({ id, topics, formats, related: [], ...extra });
const CAT = [
  mk('foot1', ['football'], ['puzzle']),
  mk('foot2', ['football'], ['puzzle']),
  mk('foot3', ['football'], ['hands-on']),
  mk('magic1', ['magic'], ['illusion']),
  mk('magic2', ['magic'], ['trick']),
  mk('space1', ['space'], ['story']),
  mk('space2', ['space'], ['puzzle']),
  mk('body1', ['human-body'], ['illusion']),
  mk('cook1', ['cooking'], ['simulation']),
  mk('world1', ['world'], ['map'])
];
setCatalogue(CAT);

test('Lisbon date is a plain calendar date', () => {
  assert.match(lisbonDate(new Date('2026-12-05T23:30:00Z')), /^2026-12-05$/);
  assert.equal(lisbonDate(new Date('2026-07-01T23:30:00Z')), '2026-07-02'); // summer time, UTC+1
});

test('daily edition has at most 3 new cards and spreads topics', () => {
  const p = newProfile(1);
  ensureDaily(p, CAT, '2026-12-05');
  assert.equal(p.daily.picks.length, 3);
  const topics = p.daily.picks.map((id) => CAT.find((c) => c.id === id).topics[0]);
  assert.equal(new Set(topics).size, 3);
});

test('the daily limit allows 3 new starts, replays stay free', () => {
  const p = newProfile(2);
  ensureDaily(p, CAT, '2026-12-05');
  const ids = ['foot1', 'magic1', 'space1'];
  ids.forEach((id) => { assert.ok(canStart(p, id)); markStarted(p, id); });
  assert.equal(newLeftToday(p), 0);
  assert.equal(canStart(p, 'world1'), false);
  assert.equal(canStart(p, 'foot1'), true); // replay
  ensureDaily(p, CAT, '2026-12-06');
  assert.equal(newLeftToday(p), 3);
  assert.ok(p.daily.picks.every((id) => !ids.includes(id)));
});

test('opposite feedback on two tablets makes recommendations diverge', () => {
  const a = newProfile(7);
  const b = newProfile(7); // same seed, so only feedback differs
  ['foot1', 'magic1'].forEach((id) => { markStarted(a, id); markStarted(b, id); });
  rate(a, CAT[0], 'like'); rate(a, CAT[3], 'dislike');
  rate(b, CAT[0], 'dislike'); rate(b, CAT[3], 'like');
  const pa = pickDaily(a, CAT, '2026-12-07');
  const pb = pickDaily(b, CAT, '2026-12-07');
  assert.ok(pa.includes('foot2') || pa.includes('foot3'));
  assert.ok(pb.includes('magic2'));
  assert.notDeepEqual(pa, pb);
  assert.notEqual(a.cards.foot1.rating, b.cards.foot1.rating);
});

test('one football dislike lowers football a little but does not remove it', () => {
  const p = newProfile(3);
  markStarted(p, 'foot1');
  rate(p, CAT[0], 'dislike');
  assert.ok(p.prefs.topics.football < 0 && p.prefs.topics.football > -0.3);
  const pool = pickDaily(p, CAT.filter((c) => c.topics[0] === 'football'), '2026-12-08');
  assert.ok(pool.length >= 1);
});

test('stopping or missing materials leaves scores unchanged', () => {
  const p = newProfile(4);
  const before = JSON.stringify(p.prefs);
  markStarted(p, 'foot3');
  markSkipped(p, 'foot3');
  assert.equal(JSON.stringify(p.prefs), before);
});

test('scores stay bounded', () => {
  const p = newProfile(5);
  for (let i = 0; i < 50; i++) { toggleSave(p, CAT[1]); }
  for (let i = 0; i < 50; i++) { rate(p, CAT[1], 'like'); rate(p, CAT[1], null); rate(p, CAT[1], 'like'); }
  Object.values(p.prefs.topics).forEach((v) => assert.ok(Math.abs(v) <= 0.6));
});

test('changing a rating replaces the earlier one instead of stacking', () => {
  const p = newProfile(6);
  rate(p, CAT[5], 'like');
  rate(p, CAT[5], 'dislike');
  assert.ok(Math.abs(p.prefs.topics.space - (-0.15)) < 1e-9);
});

test('reset keeps language settings, clears feedback', () => {
  const p = newProfile(8);
  p.settings.read = 'he';
  rate(p, CAT[0], 'like');
  const r = resetFeedback(p);
  assert.equal(r.settings.read, 'he');
  assert.deepEqual(r.cards, {});
});

test('older or damaged profiles are migrated, not lost', () => {
  const m = migrate({ seed: 9, cards: { foot1: { saved: true } } });
  assert.equal(m.cards.foot1.saved, true);
  assert.equal(m.settings.listen, 'he');
  assert.ok(migrate(null).seed >= 0);
});

test('an incompatible bundle is rejected', () => {
  assert.equal(schemaCompatible({ schema: 2, cards: [] }, 1), false);
  assert.equal(schemaCompatible({ schema: 1, cards: [] }, 1), true);
  assert.equal(schemaCompatible(null, 1), false);
});

test('more like this puts related cards first', () => {
  const p = newProfile(10);
  ensureDaily(p, CAT, '2026-12-05');
  const card = { ...CAT[3], related: ['body1'] };
  assert.equal(moreLikeThis(p, card, CAT)[0].id, 'body1');
});

test('age setting keeps older-only cards out of the daily edition', () => {
  const cat = [mk('easy', ['magic'], ['illusion'], { ages: [6, 9] }), mk('hard', ['space'], ['puzzle'], { ages: [9, 9] })];
  const p = newProfile(12);
  p.settings.age = 6;
  assert.deepEqual(pickDaily(p, cat, '2026-12-05'), ['easy']);
  p.settings.age = null;
  assert.equal(pickDaily(p, cat, '2026-12-05').length, 2);
});

test('starting a new card from a topic takes a waiting slot', () => {
  const p = newProfile(11);
  ensureDaily(p, CAT, '2026-12-05');
  const outside = CAT.find((c) => !p.daily.picks.includes(c.id)).id;
  markStarted(p, outside);
  assert.equal(waitingToday(p).length, 2);
});
