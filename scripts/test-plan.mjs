import { plan, localNow } from './notify.mjs';
import assert from 'node:assert/strict';
// Sunday 2026-12-27 18:05 Israel = 16:05Z
const t = Date.UTC(2026, 11, 27, 16, 5);
assert.deepEqual(localNow(t, 'Asia/Jerusalem'), { date: '2026-12-27', minutes: 18 * 60 + 5, dow: 0 });
const base = { settings: { r: { on: true, tokens: ['x'], time: '18:00', tz: 'Asia/Jerusalem' }, y: { on: true, tokens: ['y'], time: '19:00' } },
  routines: { r: { days: { 0: 'homeA', 2: 'walk' } }, y: { days: { 0: 'homeA' } } }, profiles: { r: { name: 'Romi K' }, y: { name: 'Yamin F' } }, logs: [], cheers: [] };
// first run: initialises, still sends the due reminder for r, not yet for y (19:00)
let o = plan(base, t);
assert.equal(o.messages.length, 1); assert.equal(o.messages[0].uid, 'r'); assert.match(o.messages[0].title, /משקולות בבית א׳/);
const state = { r: { ...o.state.r }, y: { ...o.state.y } };
// same minute again: nothing (already sent today)
assert.equal(plan({ ...base, state }, t + 60e3).messages.length, 0);
// y trained already → no reminder at 19:05
const logs = [{ id: 'L1', who: 'y', date: '2026-12-27', title: 'הליכה', minutes: 30, createdAt: t + 10 * 60e3 }];
o = plan({ ...base, state, logs }, t + 60 * 60e3);
assert.deepEqual(o.messages.map(m => m.uid + ':' + m.tag), ['r:log-L1']);
assert.match(o.messages[0].title, /Yamin|יאמין|אימון חדש של Yamin/);
Object.assign(state.r, o.state.r); Object.assign(state.y, o.state.y || {});
// together log written for both: nobody gets "partner" notification
const logs2 = [...logs, { id: 'L2', who: 'r', with: ['y'], date: '2026-12-27', createdAt: t + 70 * 60e3 }, { id: 'L3', who: 'y', with: ['r'], date: '2026-12-27', createdAt: t + 70 * 60e3 }];
o = plan({ ...base, state, logs: logs2 }, t + 75 * 60e3);
assert.equal(o.messages.length, 0);
// high-five to r
o = plan({ ...base, state, logs: logs2, cheers: [{ id: 'y_L2', from: 'y', to: 'r', at: t + 80 * 60e3 }] }, t + 85 * 60e3);
assert.deepEqual(o.messages.map(m => m.uid + ':' + m.tag), ['r:cheer-y_L2']);
// 4 hours late: dropped
const fresh = { r: { init: 1, logsAt: t, cheersAt: t } };
assert.equal(plan({ ...base, state: fresh }, t + 4 * 3600e3).messages.length, 0);
// rest day (Monday): nothing
assert.equal(plan({ ...base, state: fresh, logs: [{ id: 'z', who: 'r', date: '2026-12-27', createdAt: 1 }] }, t + 24 * 3600e3).messages.length, 0); // rest day after a trained day: nothing
// turned off / workout toggle off
assert.equal(plan({ ...base, settings: { r: { ...base.settings.r, workout: false } }, state: fresh }, t).messages.length, 0);
console.log('all plan tests passed');

// ---- make-up, close-the-week, weekly summary ----
{
  const at = (day, h, m = 5) => Date.UTC(2026, 11, day, h - 2, m); // Israel = UTC+2 in winter
  const S = { r: { on: true, tokens: ['x'], time: '18:00', tz: 'Asia/Jerusalem' }, y: { on: true, tokens: ['y'], time: '19:00', tz: 'Asia/Jerusalem' } };
  const R = { r: { days: { 0: 'homeA', 2: 'homeA' } }, y: { days: { 0: 'homeA', 2: 'walk', 4: 'homeB' } } };
  const P = { r: { name: 'Romi' }, y: { name: 'Yamin' } };
  const st0 = { r: { init: 1, logsAt: 9e12, cheersAt: 9e12 }, y: { init: 1, logsAt: 9e12, cheersAt: 9e12 } };
  const run = (now, logs = [], state = st0) => plan({ settings: S, routines: R, profiles: P, logs, state }, now).messages.map(m => m.uid + ':' + m.tag.split('-')[0]);
  // Wed 30 Dec: Romi missed Tue → make-up at 18:05; Yamin missed Tue → make-up at 19:05 only
  assert.deepEqual(run(at(30, 18)), ['r:makeup']);
  assert.deepEqual(run(at(30, 19)), ['r:makeup', 'y:makeup']);
  // trained Tue → no make-up
  assert.deepEqual(run(at(30, 18), [{ id: 'a', who: 'r', date: '2026-12-29', createdAt: 1 }]), []);
  // Sun: missed Sat isn't a training day anyway; Mon after missed Sunday → make-up (same week)
  assert.deepEqual(run(at(28, 18)), ['r:makeup']);
  // goal already met this week → no make-up
  const two = [{ id: 'a', who: 'r', date: '2026-12-27', createdAt: 1 }, { id: 'b', who: 'r', date: '2026-12-28', createdAt: 1 }];
  assert.deepEqual(run(Date.UTC(2026, 11, 30, 16, 5), two), []);
  // Fri 1 Jan 2027: Romi did 1 of 2 → close-the-week; Yamin 0 of 3 → nothing
  const one = [{ id: 'c', who: 'r', date: '2026-12-29', createdAt: 1 }];
  assert.deepEqual(run(Date.UTC(2027, 0, 1, 16, 5), one), ['r:close']);
  // Sat 2 Jan 20:05 → summary for both, once
  const o = plan({ settings: S, routines: R, profiles: P, logs: [...two.map(l => ({ ...l, date: l.date === '2026-12-27' ? '2026-12-29' : '2026-12-31' }))], state: st0 }, Date.UTC(2027, 0, 2, 18, 5));
  assert.deepEqual(o.messages.map(m => m.uid + ':' + m.tag), ['r:summary-2026-12-27', 'y:summary-2026-12-27']);
  assert.match(o.messages[0].body, /2 מתוך 2.*שבוע מלא.*Yamin: 0 מתוך 3/);
  assert.match(o.messages[0].title, /איזה שבוע|חוגגים/);
  assert.equal(o.messages[0].image, 'summary');
  assert.equal(plan({ settings: S, routines: R, profiles: P, logs: [], state: { r: { ...st0.r, ...o.state.r }, y: { ...st0.y, ...o.state.y } } }, Date.UTC(2027, 0, 2, 18, 35)).messages.length, 0);
  // summary toggle off
  assert.equal(plan({ settings: { r: { ...S.r, summary: false } }, routines: R, profiles: P, logs: [], state: st0 }, Date.UTC(2027, 0, 2, 18, 5)).messages.length, 0);
  console.log('make-up / close-week / summary tests passed');
}

// every kind has a picture and the text varies across days
{
  const S = { r: { on: true, tokens: ['x'], time: '18:00', tz: 'Asia/Jerusalem' } }, R = { r: { days: { 0: 'homeA', 1: 'homeA', 2: 'homeA', 3: 'homeA', 4: 'homeA', 5: 'homeA', 6: 'homeA' } } };
  const titles = new Set();
  for (let d = 0; d < 14; d++) { const o = plan({ settings: S, routines: R, profiles: {}, logs: [], state: { r: { init: 1, logsAt: 9e12, cheersAt: 9e12 } } }, Date.UTC(2027, 0, 3 + d, 16, 5));
    for (const m of o.messages.filter(m => m.tag.startsWith('workout'))) { assert.equal(m.image, 'weights'); assert.match(m.title, /משקולות בבית א׳/); titles.add(m.title); } }
  assert.ok(titles.size >= 3, 'titles vary: ' + titles.size);
  console.log('variety + picture tests passed (' + titles.size + ' different titles over 14 days)');
}
