// Sends the app's push notifications. Run every ~10 minutes by .github/workflows/notify.yml.
// Reads the shared Firestore data with a service account (FIREBASE_SERVICE_ACCOUNT, JSON) and
// keeps what it already sent in notifyState/{uid}, which the app itself can't read or write.
//
// Three kinds:  workout day reminder (at the chosen time, skipped if already trained today),
//               partner logged a workout,  someone sent me a high-five.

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
    // 1. workout day reminder
    const wid = data.routines?.[uid]?.days?.[String(L.dow)];
    if (s.workout !== false && wid && st.day !== L.date) {
      const late = L.minutes - hm(s.time);
      if (late >= 0) {
        const trained = (data.logs || []).some(l => l.date === L.date && (l.who === uid || (l.with || []).includes(uid)));
        if (!trained && late <= WINDOW_MIN) {
          const w = LIB[wid] || { name: 'אימון', min: 30, short: 12 };
          const mika = L.dow % 2 === 0;
          messages.push({
            uid, tag: 'workout-' + L.date,
            title: `${mika ? 'מיקה' : 'אלפי'} כבר מחכה: היום ${w.name} 🐾`,
            body: `${w.min} דקות, או גרסה קצרה של ${w.short} דקות אם אין כוח. האימון מוכן באפליקציה.`,
          });
        }
        st.day = L.date; state[uid] = st;
      }
    }
    // 2. partner workouts (not ones done together with me)
    if (prev.init) {
      const fresh = (data.logs || []).filter(l => (l.createdAt || 0) > (prev.logsAt || 0) && l.who !== uid && !(l.with || []).includes(uid));
      const maxAt = Math.max(prev.logsAt || 0, ...(data.logs || []).map(l => l.createdAt || 0));
      if (maxAt !== (prev.logsAt || 0)) { st.logsAt = maxAt; state[uid] = st; }
      if (s.partner !== false) for (const l of fresh.slice(-3)) messages.push({
        uid, tag: 'log-' + l.id,
        title: `אימון חדש של ${first(data.profiles?.[l.who]?.name)} 🎉`,
        body: `${l.title || 'אימון'}${l.minutes ? ` · ${l.minutes} דק׳` : ''}. אפשר לשלוח כיף מהאפליקציה.`,
      });
      // 3. high-fives to me
      const mine = (data.cheers || []).filter(c => c.to === uid && (c.at || 0) > (prev.cheersAt || 0));
      const maxC = Math.max(prev.cheersAt || 0, ...mine.map(c => c.at || 0));
      if (maxC !== (prev.cheersAt || 0)) { st.cheersAt = maxC; state[uid] = st; }
      if (s.cheers !== false) for (const c of mine.slice(-3)) messages.push({
        uid, tag: 'cheer-' + c.id,
        title: `כיף מ${first(data.profiles?.[c.from]?.name)} 🐾`,
        body: 'על האימון שלך. מיקה ואלפי מצטרפים לתשואות.',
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
  const now = Date.now(), since = now - 3 * 864e5;
  const all = async (q) => (await q.get()).docs.map(d => ({ id: d.id, ...d.data() }));
  const byId = arr => Object.fromEntries(arr.map(({ id, ...x }) => [id, x]));
  const [settings, state, routines, logs, cheers, profiles] = await Promise.all([
    all(db.collection('settings')), all(db.collection('notifyState')), all(db.collection('routines')),
    all(db.collection('logs').where('createdAt', '>', since)), all(db.collection('cheers').where('at', '>', since)),
    all(db.collection('profiles')),
  ]);
  const S = byId(settings);
  const out = plan({ settings: S, state: byId(state), routines: byId(routines), logs, cheers, profiles: byId(profiles) }, now);
  let sent = 0; const dead = {};
  for (const m of out.messages) {
    for (const token of S[m.uid].tokens) {
      try {
        await fcm.send({ token, data: { title: m.title, body: m.body, tag: m.tag, url: APP_URL }, webpush: { headers: { Urgency: 'high', TTL: '21600' }, fcmOptions: { link: APP_URL } } });
        sent++;
      } catch (e) {
        const code = e?.errorInfo?.code || e?.code || '';
        if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(code)) (dead[m.uid] ||= []).push(token);
        console.log('send failed', m.uid.slice(0, 6), code);
      }
    }
  }
  const w = db.batch();
  for (const [uid, st] of Object.entries(out.state)) w.set(db.collection('notifyState').doc(uid), st, { merge: true });
  for (const [uid, toks] of Object.entries(dead)) w.update(db.collection('settings').doc(uid), { tokens: FieldValue.arrayRemove(...toks) });
  await w.commit();
  console.log(`people ${settings.length}, messages ${out.messages.length}, sent ${sent}, dropped tokens ${Object.values(dead).flat().length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
