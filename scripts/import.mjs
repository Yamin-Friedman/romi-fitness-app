// One-time copy of the data from the Claude artifact version into Firestore.
// IMPORT_DATA (a repo secret, so it never shows in public logs) is JSON:
//   { "people": {"<old artifact id>": "email"}, "logs": [{id, ...}], "routines": {"<old id>": {...}}, "cheers": [{id, ...}] }
// Old ids are mapped to each person's Firebase uid by email; both must have signed in once.
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(), auth = getAuth();
const D = JSON.parse(process.env.IMPORT_DATA);
const map = {};
for (const [old, email] of Object.entries(D.people)) map[old] = (await auth.getUserByEmail(email)).uid;
const m = id => map[id] || id;
const w = db.batch(); let n = 0;
for (const l of D.logs || []) { const { id, ...x } = l; x.who = m(x.who); if (x.with) x.with = x.with.map(m); w.set(db.collection('logs').doc(id), x); n++; }
for (const [old, r] of Object.entries(D.routines || {})) { w.set(db.collection('routines').doc(m(old)), r); n++; }
for (const c of D.cheers || []) { const { id, ...x } = c; x.from = m(x.from); x.to = m(x.to); w.set(db.collection('cheers').doc(x.from + '_' + x.logId), x); n++; }
const people = (await db.doc('meta/people').get()).data()?.ids || [];
w.set(db.doc('meta/people'), { ids: [...new Set([...people, ...Object.values(map)])] }); n++;
await w.commit();
console.log(`imported ${n} documents for ${Object.keys(map).length} people`);
