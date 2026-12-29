// Sends the app's push notifications. Run every ~10 minutes by .github/workflows/notify.yml.
// Reads the shared Firestore data with a service account (FIREBASE_SERVICE_ACCOUNT, JSON) and
// keeps what it already sent in notifyState/{uid}, which the app itself can't read or write.
//
// Kinds:  workout day reminder (at the chosen time, skipped if already trained today);
//         make-up (morning after a missed training day, same week, goal not met yet);
//         close the week (Friday, exactly one workout short);
//         weekly summary (Saturday 20:00);  partner logged a workout;  someone sent me a high-five.

export const LIB = {
  homeA: { name: 'משקולות בבית א׳', min: 30, short: 12 },
  homeB: { name: 'משקולות בבית ב׳', min: 30, short: 12 },
  circuit: { name: 'סבב משקולות מהיר', min: 20, short: 10 },
  walk: { name: 'הליכה מהירה', min: 30, short: 15 },
  walkInt: { name: 'הליכה בשינויי קצב', min: 30, short: 15 },
  longWalk: { name: 'הליכה ארוכה', min: 50, short: 25 },
  gym: { name: 'חדר כושר', min: 40, short: 15 },
  stretch: { name: 'מתיחות וניידות', min: 12, short: 6 },
};
const WINDOW_MIN = 180; // a reminder that would arrive more than 3h late is dropped
const APP_URL = 'https://yamin-friedman.github.io/romi-fitness-app/';

export function localNow(nowMs, tz) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(new Date(nowMs)).map(x => [x.type, x.value]));
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: (+p.hour) * 60 + (+p.minute), dow };
}
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const SUMMARY_AT = 20 * 60; // Saturday 20:00 local
// many ways to say each thing, picked per person and day so it doesn't feel automatic
const MSG = {
  workout: {
    title: [(c, w) => `${c} כבר מחכה: היום ${w} 🐾`, (c, w) => `היום ${w}! מיקה ואלפי כבר במתיחות 🐾`, (c, w) => `${w} על התוכנית של היום 💪`,
      (c, w) => `הגיע הזמן: ${w} 🐾`, (c, w) => `מיקה ואלפי מחזיקים אצבעות: ${w} היום`, (c, w) => `תזכורת חתולית: ${w} 🐟`],
    body: [(w) => `${w.min} דקות, או גרסה קצרה של ${w.short} דקות אם אין כוח. האימון מוכן באפליקציה.`, (w) => `גם הגרסה הקצרה (${w.short} דקות) נחשבת. וחטיף מחכה בקערה.`,
      (w) => `${w.min} דקות, ואחר כך חטיף למיקה ואלפי. הם כבר מסתכלים על הקערה.`, () => 'האימון כבר מוכן, צריך רק ללחוץ "להתחיל".'],
  },
  makeup: {
    title: ['אתמול לא יצא? היום אפשר להשלים 🐾', 'יום חדש, הזדמנות חדשה 🐾', 'מיקה שמרה את האימון של אתמול 🐾', 'השלמה קטנה, והשבוע חוזר למסלול 🐾'],
    body: [(w) => `${w.name} מחכה, או גרסה קצרה של ${w.short} דקות. מיקה ואלפי לא שופטים.`, (w) => `אפשר גם רק ${w.short} דקות. כל תנועה נחשבת.`, (w) => `${w.name} מחכה באפליקציה. גם הליכה קצרה נחשבת.`],
  },
  close: {
    title: ['עוד אימון אחד וסוגרים שבוע מלא 🎉', 'שבוע מלא במרחק אימון אחד 🎉', 'מיקה ואלפי מריחים שבוע מלא 🐾'],
    body: ['גם הליכה קצרה נחשבת. מיקה ואלפי מחזיקים אצבעות.', 'עוד אימון אחד, וזה שבוע מלא. אפשר גם גרסה קצרה.', 'יש זמן עד סוף השבת. אפילו 15 דקות סוגרות את השבוע.'],
  },
  partner: {
    title: [(n) => `אימון חדש של ${n} 🎉`, (n) => `חדשות מ${n} 🎉`, (n) => `עדכון מ${n}: עוד אימון 🐾`],
    body: [(t) => `${t}. אפשר לשלוח כיף מהאפליקציה.`, (t) => `${t}. כיף קטן ממך ישמח מאוד.`, (t) => `${t}. מיקה ואלפי כבר מחאו כפות.`],
  },
  cheer: {
    title: [(n) => `כיף מ${n} 🐾`, (n) => `🐾 כיף חדש מ${n}`, (n) => `יש לך כיף מ${n}!`],
    body: ['על האימון שלך. מיקה ואלפי מצטרפים לתשואות.', 'על האימון שלך. גם החתולים גאים.', 'מיקה ואלפי מוחאים כפות 🐾'],
  },
  summary: { full: ['סיכום השבוע: איזה שבוע! 🐾', 'שבוע מלא! מיקה ואלפי חוגגים 🎉'], plain: ['סיכום השבוע ממיקה ואלפי 🐾', 'השבוע במבט חתולי 🐾'] },
};
export function pick(list, seed) { let h = 5381; for (const ch of String(seed)) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return list[h % list.length]; }
const IMG = wid => /^(homeA|homeB|circuit)$/.test(wid) ? 'weights' : /walk|Walk/.test(wid) ? 'walk' : wid === 'gym' ? 'gym' : 'makeup';
const hm = t => { const [h, m] = String(t || '18:00').split(':').map(Number); return h * 60 + (m || 0); };
const first = n => String(n || '').trim().split(/\s+/)[0] || 'השותף';

/**
 * Pure planning step. data = {settings:{uid:{...}}, state:{uid:{...}}, routines:{uid:{days}}, logs:[...], cheers:[...], profiles:{uid:{name}}}
 * Returns {messages:[{uid,title,body,tag}], state:{uid:{...updated}}}
 */
export function plan(data, nowMs) {
  const messages = [], state = {};
  for (const [uid, s] of Object.entries(data.settings || {})) {
    if (!s || !s.on || !Array.isArray(s.tokens) || !s.tokens.length) continue;
    const prev = data.state?.[uid] || {};
    const st = { ...prev };
    if (!prev.init) { // first run for this person: start counting from now, send nothing old
      Object.assign(st, { init: nowMs, logsAt: nowMs, cheersAt: nowMs });
      state[uid] = st;
    }
    const L = localNow(nowMs, s.tz);
    // 1. training-day reminders: today's workout, or a make-up / close-the-week nudge, all at the chosen time
    const days = data.routines?.[uid]?.days || {};
    const target = Object.keys(days).length || 3;
    const ws = addDays(L.date, -L.dow), we = addDays(ws, 6);
    const mine = (data.logs || []).filter(l => l.who === uid);
    const doneOn = d => mine.some(l => l.date === d) || (data.logs || []).some(l => l.date === d && (l.with || []).includes(uid));
    const done = new Set(mine.filter(l => l.date >= ws && l.date <= we).map(l => l.date)).size;
    const late = L.minutes - hm(s.time);
    if (s.workout !== false && st.day !== L.date && late >= 0) {
      st.day = L.date; state[uid] = st;
      const fresh = late <= WINDOW_MIN && !doneOn(L.date);
      const wid = days[String(L.dow)];
      const yesterday = addDays(L.date, -1), ywid = days[String((L.dow + 6) % 7)];
      if (fresh && wid) {
        const w = LIB[wid] || { name: 'אימון', min: 30, short: 12 };
        const seed = uid + L.date;
        messages.push({ uid, tag: 'workout-' + L.date, image: IMG(wid),
          title: pick(MSG.workout.title, seed)(L.dow % 2 === 0 ? 'מיקה' : 'אלפי', w.name),
          body: pick(MSG.workout.body, seed + 'b')(w) });
      } else if (fresh && L.dow !== 0 && ywid && !doneOn(yesterday) && done < target) {
        const w = LIB[ywid] || { name: 'האימון', short: 12 };
        messages.push({ uid, tag: 'makeup-' + L.date, image: 'makeup',
          title: pick(MSG.makeup.title, uid + L.date), body: pick(MSG.makeup.body, uid + L.date + 'b')(w) });
      } else if (fresh && L.dow === 5 && target - done === 1) {
        messages.push({ uid, tag: 'close-' + L.date, image: 'close',
          title: pick(MSG.close.title, uid + L.date), body: pick(MSG.close.body, uid + L.date + 'b') });
      }
    }
    // weekly summary, Saturday evening
    if (s.summary !== false && L.dow === 6 && st.summary !== ws && L.minutes >= SUMMARY_AT) {
      st.summary = ws; state[uid] = st;
      if (L.minutes - SUMMARY_AT <= WINDOW_MIN) {
        const partner = Object.keys(data.profiles || {}).find(id => id !== uid);
        const pdays = partner ? Object.keys(data.routines?.[partner]?.days || {}).length || 3 : 0;
        const pdone = partner ? new Set((data.logs || []).filter(l => l.who === partner && l.date >= ws && l.date <= we).map(l => l.date)).size : 0;
        const full = done >= target, pfull = partner && pdone >= pdays;
        let body = done ? `השבוע: ${done} מתוך ${target} אימונים${full ? ', שבוע מלא ✓' : ''}.` : 'השבוע לא יצא, ומחר מתחיל שבוע חדש.';
        if (partner) body += ` ${first(data.profiles?.[partner]?.name)}: ${pdone} מתוך ${pdays}.`;
        if (full && pfull) body += ' שבוע זוגי! 🎉';
        messages.push({ uid, tag: 'summary-' + ws, image: 'summary', title: pick(full ? MSG.summary.full : MSG.summary.plain, uid + ws), body });
      }
    }
    // 2. partner workouts (not ones done together with me)
    if (prev.init) {
      const fresh = (data.logs || []).filter(l => (l.createdAt || 0) > (prev.logsAt || 0) && l.who !== uid && !(l.with || []).includes(uid));
      const maxAt = Math.max(prev.logsAt || 0, ...(data.logs || []).map(l => l.createdAt || 0));
      if (maxAt !== (prev.logsAt || 0)) { st.logsAt = maxAt; state[uid] = st; }
      if (s.partner !== false) for (const l of fresh.slice(-3)) messages.push({
        uid, tag: 'log-' + l.id, image: 'partner',
        title: pick(MSG.partner.title, l.id)(first(data.profiles?.[l.who]?.name)),
        body: pick(MSG.partner.body, l.id + 'b')(`${l.title || 'אימון'}${l.minutes ? ` · ${l.minutes} דק׳` : ''}`),
      });
      // 3. high-fives to me
      const mine = (data.cheers || []).filter(c => c.to === uid && (c.at || 0) > (prev.cheersAt || 0));
      const maxC = Math.max(prev.cheersAt || 0, ...mine.map(c => c.at || 0));
      if (maxC !== (prev.cheersAt || 0)) { st.cheersAt = maxC; state[uid] = st; }
      if (s.cheers !== false) for (const c of mine.slice(-3)) messages.push({
        uid, tag: 'cheer-' + c.id, image: 'cheer',
        title: pick(MSG.cheer.title, c.id)(first(data.profiles?.[c.from]?.name)),
        body: pick(MSG.cheer.body, c.id + 'b'),
      });
    }
  }
  return { messages, state };
}

async function main() {
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!sa) { console.log('FIREBASE_SERVICE_ACCOUNT is not set; nothing to do.'); return; }
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
  const { getMessaging } = await import('firebase-admin/messaging');
  initializeApp({ credential: cert(JSON.parse(sa)) });
  const db = getFirestore(), fcm = getMessaging();
  const now = Date.now(), since = now - 9 * 864e5; // the whole week, for counting
  const all = async (q) => (await q.get()).docs.map(d => ({ id: d.id, ...d.data() }));
  const byId = arr => Object.fromEntries(arr.map(({ id, ...x }) => [id, x]));
  const [settings, state, routines, logs, cheers, profiles] = await Promise.all([
    all(db.collection('settings')), all(db.collection('notifyState')), all(db.collection('routines')),
    all(db.collection('logs').where('createdAt', '>', since)), all(db.collection('cheers').where('at', '>', since)),
    all(db.collection('profiles')),
  ]);
  const S = byId(settings);
  const out = plan({ settings: S, state: byId(state), routines: byId(routines), logs, cheers, profiles: byId(profiles) }, now);
  let sent = 0, failed = 0; const dead = {};
  for (const m of out.messages) {
    for (const token of S[m.uid].tokens) {
      try {
        await fcm.send({ token, data: { title: m.title, body: m.body, tag: m.tag, url: APP_URL, ...(m.image ? { image: APP_URL + 'notif/' + m.image + '.png' } : {}) }, webpush: { headers: { Urgency: 'high', TTL: '21600' }, fcmOptions: { link: APP_URL } } });
        sent++;
      } catch (e) {
        const code = e?.errorInfo?.code || e?.code || '';
        if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(code)) (dead[m.uid] ||= []).push(token);
        else failed++; // anything but a stale phone token is a real problem
        console.log('send failed', m.uid.slice(0, 6), code);
      }
    }
  }
  const w = db.batch();
  for (const [uid, st] of Object.entries(out.state)) w.set(db.collection('notifyState').doc(uid), st, { merge: true });
  for (const [uid, toks] of Object.entries(dead)) w.update(db.collection('settings').doc(uid), { tokens: FieldValue.arrayRemove(...toks) });
  // heartbeat for the app: when the sender last ran, and whether it worked
  w.set(db.doc('meta/notifier'), { lastRun: now, messages: out.messages.length, sent, failed }, { merge: true });
  await w.commit();
  if (failed) { console.error(`${failed} notification(s) failed to send`); process.exitCode = 1; }
  console.log(`people ${settings.length}, messages ${out.messages.length}, sent ${sent}, dropped tokens ${Object.values(dead).flat().length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
