// Firebase stands in for the Claude artifact runtime: the app asks window.claude.use('db'|'user'|'downloads')
// and gets Firestore, the signed-in account, and a plain file download. Sign-in happens before the app starts.
(function(){
'use strict';
const CFG=window.FIREBASE_CONFIG;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gate=document.getElementById('gate');
function show(html){gate.hidden=false;gate.innerHTML=html}
function hide(){gate.hidden=true;gate.innerHTML=''}

if(!CFG||!CFG.apiKey){show('<div class="gcard"><h2>עוד רגע</h2><p class="muted">האפליקציה עדיין לא מחוברת ל-Firebase (חסר config.js).</p></div>');return}

firebase.initializeApp(CFG);
const auth=firebase.auth();
const fs=firebase.firestore();
try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}

// ---------- the runtime the app expects ----------
let me=null;
const profileCache={};
const user={
  id:async()=>me.uid,
  can:async()=>true,
  async profiles(ids){
    const out={};
    await Promise.all(ids.map(async id=>{
      if(!profileCache[id]){try{const s=await fs.collection('profiles').doc(id).get();profileCache[id]=s.exists?s.data():{}}catch(e){profileCache[id]={}}}
      const p=profileCache[id];out[id]={id,name:p.name||'',avatarUrl:p.photo||'',isMe:id===me.uid};
    }));
    return out;
  }
};
const downloads={
  async save({filename,data}){
    const blob=data instanceof Blob?data:new Blob([data],{type:/\.ics$/.test(filename)?'text/calendar':'application/octet-stream'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);return {status:'saved'};
  }
};
window.claude={use:async n=>n==='db'?fs:n==='user'?user:n==='downloads'?downloads:null};

// ---------- push notifications ----------
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let swReg=null;
const swReady=('serviceWorker' in navigator)?navigator.serviceWorker.register('sw.js').then(r=>{swReg=r;return r}).catch(()=>null):Promise.resolve(null);
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;window.__onInstallable&&window.__onInstallable()});
const settingsRef=()=>fs.collection('settings').doc(me.uid);
const DEFAULTS={on:false,time:'18:00',workout:true,partner:true,cheers:true,summary:true};
window.__push={
  // 'ready' | 'ios-install' | 'denied' | 'unsupported'
  state(){
    if(isIOS&&!standalone())return 'ios-install';
    if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window))return 'unsupported';
    if(Notification.permission==='denied')return 'denied';
    return 'ready';
  },
  isIOS,standalone,
  canInstall:()=>!!installEvt,
  async install(){if(!installEvt)return false;installEvt.prompt();const r=await installEvt.userChoice;installEvt=null;return r.outcome==='accepted'},
  async get(){try{const s=await settingsRef().get();return Object.assign({},DEFAULTS,s.exists?s.data():{})}catch(e){return Object.assign({},DEFAULTS)}},
  async save(patch){await settingsRef().set(Object.assign({tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Jerusalem',updatedAt:Date.now()},patch),{merge:true})},
  // Must be called from a tap. Resolves the saved settings, or throws {code}.
  async enable(){
    const perm=await Notification.requestPermission();
    if(perm!=='granted')throw {code:perm==='denied'?'denied':'dismissed'};
    const reg=await swReady;if(!reg)throw {code:'no_sw'};
    const token=await firebase.messaging().getToken({vapidKey:window.VAPID_KEY,serviceWorkerRegistration:reg});
    if(!token)throw {code:'no_token'};
    await this.save({on:true,tokens:firebase.firestore.FieldValue.arrayUnion(token)});
    localStorage.setItem('pushToken',token);
    return this.get();
  },
  async disable(){await this.save({on:false})},
  // Shows a notification straight from this phone, to confirm the permission and the look.
  async test(title,body){const reg=await swReady;if(!reg)return false;await reg.showNotification(title,{body,icon:'icons/icon-192.png',badge:'icons/badge-96.png',image:'notif/weights.png',lang:'he',dir:'rtl',tag:'test'});return true},
  signOut:()=>auth.signOut().then(()=>location.reload())
};
// keep this phone's token fresh (tokens rotate); runs quietly after start
async function refreshToken(){
  try{if(Notification.permission!=='granted')return;const s=await window.__push.get();if(!s.on)return;const reg=await swReady;if(!reg)return;
    const t=await firebase.messaging().getToken({vapidKey:window.VAPID_KEY,serviceWorkerRegistration:reg});
    if(t&&t!==localStorage.getItem('pushToken')){await window.__push.save({tokens:firebase.firestore.FieldValue.arrayUnion(t)});localStorage.setItem('pushToken',t)}}catch(e){}
}

// ---------- sign-in gate ----------
const ERR={'auth/invalid-credential':'האימייל או הסיסמה לא נכונים.','auth/wrong-password':'הסיסמה לא נכונה.','auth/user-not-found':'אין חשבון עם האימייל הזה. אפשר ליצור חשבון.','auth/email-already-in-use':'כבר יש חשבון עם האימייל הזה. אפשר להתחבר.','auth/weak-password':'הסיסמה קצרה מדי (לפחות 6 תווים).','auth/invalid-email':'האימייל לא תקין.','auth/popup-closed-by-user':'החלון נסגר לפני שההתחברות הסתיימה.','auth/network-request-failed':'אין חיבור לאינטרנט כרגע.','auth/too-many-requests':'יותר מדי ניסיונות. כדאי לחכות כמה דקות.'};
const cats='<img src="icons/icon-192.png" alt="" width="88" height="88" style="border-radius:22px">';
function signInScreen(msg,mode){
  mode=mode||'start';
  let body='';
  if(mode==='start')body=`<button class="go" id="g-google">התחברות עם Google</button><button class="btn ghost" id="g-mail">או עם אימייל וסיסמה</button>`;
  else body=`<form id="g-form" class="gform">${mode==='new'?'<label>שם<input name="name" autocomplete="given-name" required></label>':''}<label>אימייל<input name="email" type="email" autocomplete="email" dir="ltr" required></label><label>סיסמה<input name="pw" type="password" autocomplete="${mode==='new'?'new-password':'current-password'}" dir="ltr" minlength="6" required></label><button class="go">${mode==='new'?'יצירת חשבון':'התחברות'}</button></form>
    <button class="btn ghost" id="g-switch">${mode==='new'?'כבר יש לי חשבון':'אין לי חשבון עדיין'}</button>${mode==='old'?'<button class="btn ghost sm" id="g-reset">שכחתי סיסמה</button>':''}<button class="btn ghost sm" id="g-back">חזרה</button>`;
  show(`<div class="gcard">${cats}<h2>האימונים של רומי</h2><p class="muted">מיקה ואלפי מחכים. צריך להתחבר פעם אחת בטלפון הזה.</p>${msg?`<div class="${msg.ok?'okmsg':'err'}">${esc(msg.t)}</div>`:''}${body}</div>`);
  const on=(id,f)=>{const el=document.getElementById(id);if(el)el.onclick=f};
  on('g-google',async()=>{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
    try{await auth.signInWithPopup(p)}catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'){try{await auth.signInWithRedirect(p)}catch(e2){signInScreen({t:ERR[e2.code]||'ההתחברות נכשלה.'})}}else if(e.code!=='auth/cancelled-popup-request')signInScreen({t:ERR[e.code]||'ההתחברות נכשלה, אפשר לנסות שוב.'})}});
  on('g-mail',()=>signInScreen(null,'old'));
  on('g-back',()=>signInScreen());
  on('g-switch',()=>signInScreen(null,mode==='new'?'old':'new'));
  on('g-reset',async()=>{const em=gate.querySelector('[name=email]').value.trim();if(!em)return signInScreen({t:'קודם לכתוב את האימייל.'},'old');try{await auth.sendPasswordResetEmail(em);signInScreen({ok:1,t:'נשלח מייל לאיפוס סיסמה.'},'old')}catch(e){signInScreen({t:ERR[e.code]||'לא הצלחנו לשלוח.'},'old')}});
  const f=document.getElementById('g-form');
  if(f)f.onsubmit=async e=>{e.preventDefault();const d=new FormData(f);const em=String(d.get('email')).trim(),pw=String(d.get('pw'));f.querySelector('button').disabled=true;
    try{if(mode==='new'){const c=await auth.createUserWithEmailAndPassword(em,pw);await c.user.updateProfile({displayName:String(d.get('name')).trim()});await c.user.sendEmailVerification();}else await auth.signInWithEmailAndPassword(em,pw)}
    catch(err){signInScreen({t:ERR[err.code]||'משהו השתבש, אפשר לנסות שוב.'},mode)}};
}
function verifyScreen(u,msg){
  show(`<div class="gcard">${cats}<h2>עוד צעד קטן</h2><p class="muted">שלחנו מייל אימות ל-<b dir="ltr">${esc(u.email)}</b>. ללחוץ על הקישור במייל, ואז לחזור לכאן.</p>${msg?`<div class="${msg.ok?'okmsg':'err'}">${esc(msg.t)}</div>`:''}<button class="go" id="v-done">אישרתי, להמשיך</button><button class="btn ghost" id="v-again">לשלוח שוב</button><button class="btn ghost sm" id="v-out">התנתקות</button></div>`);
  document.getElementById('v-done').onclick=async()=>{await u.reload();if(auth.currentUser.emailVerified){await auth.currentUser.getIdToken(true);begin(auth.currentUser)}else verifyScreen(u,{t:'עדיין לא רואים אישור. אולי המייל בתיקיית הספאם?'})};
  document.getElementById('v-again').onclick=async()=>{try{await u.sendEmailVerification();verifyScreen(u,{ok:1,t:'נשלח שוב.'})}catch(e){verifyScreen(u,{t:ERR[e.code]||'לא הצלחנו לשלוח.'})}};
  document.getElementById('v-out').onclick=()=>auth.signOut();
}
function noAccess(u){
  show(`<div class="gcard">${cats}<h2>אין גישה</h2><p class="muted">החשבון <b dir="ltr">${esc(u.email)}</b> לא ברשימה של האפליקציה. אם זו טעות, צריך להוסיף אותו בהגדרות Firebase.</p><button class="go" id="n-out">להתחבר עם חשבון אחר</button></div>`);
  document.getElementById('n-out').onclick=()=>auth.signOut();
}
let started=false;
async function begin(u){
  me=u;
  // writing my own profile doubles as the access check: the rules refuse anyone not on the list
  try{await fs.collection('profiles').doc(u.uid).set({name:u.displayName||(u.email||'').split('@')[0],photo:u.photoURL||'',updatedAt:Date.now()},{merge:true})}
  catch(e){if(e&&e.code==='permission-denied')return noAccess(u)}
  hide();
  if(!started){started=true;window.__startApp();setTimeout(refreshToken,4000)}
}
auth.getRedirectResult().catch(e=>signInScreen({t:ERR[e.code]||'ההתחברות נכשלה.'}));
auth.onAuthStateChanged(u=>{
  if(!u){if(started)location.reload();else signInScreen();return}
  const pwUser=u.providerData.some(p=>p.providerId==='password');
  if(pwUser&&!u.emailVerified)return verifyScreen(u);
  begin(u);
});
})();
