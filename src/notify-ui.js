// ---------- notifications (Firebase Cloud Messaging, sent by the scheduled GitHub job) ----------
ST.push=null; // saved settings for me
async function loadPush(){try{ST.push=await window.__push.get()}catch(e){ST.push=null}await loadBeat();if(ST.view==='home')render()}
// the sender's heartbeat (meta/notifier.lastRun): warn when it has been quiet for hours
async function loadBeat(){try{const s=await ST.db.doc('meta/notifier').get();ST.beat=s.exists?s.data():null}catch(e){ST.beat=null}}
function beatAge(){return ST.beat&&ST.beat.lastRun?(Date.now()-ST.beat.lastRun)/36e5:null}
function beatWarn(){const h=beatAge();return pushOn()&&h!==null&&h>=3}
function beatLine(){const h=beatAge();if(h===null)return '';const m=Math.round(h*60);
  return `<div class="muted beat${h>=3?' bad':''}" style="font-size:14px">${h>=3?'⚠️ שליחת ההתראות לא רצה כבר '+Math.floor(h)+' שעות. כדאי לבדוק את cron-job.org.':'השליחה האחרונה נבדקה לפני '+(m<1?'פחות מדקה':m===1?'דקה':m+' דקות')+'. הכול עובד.'}</div>`}
setInterval(()=>{if(ST.db&&ST.view==='home'&&!sheet)loadBeat().then(()=>{if(beatWarn()&&!document.querySelector('.beatwarn'))render()})},15*60e3);
function pushOn(){return !!(ST.push&&ST.push.on&&window.__push&&window.__push.state()==='ready'&&window.Notification&&Notification.permission==='granted')}
const PTIMES=(()=>{const a=[];for(let h=6;h<=21;h++)for(const m of ['00','30'])a.push(String(h).padStart(2,'0')+':'+m);return a})();
function openNotify(){
  const P=window.__push;let msg=null;let busy=false;
  const body=()=>{
    const st=P.state();let h=`<div class="guide"><div class="art">${cat('mika',pushOn()?'sitHappy':'peek')}</div><h2>התראות</h2>`;
    if(st==='ios-install'){
      h+=`<p class="muted" style="margin:0">באייפון התראות עובדות רק כשפותחים את האפליקציה מהאייקון במסך הבית.</p>
      <ol class="steps"><li>בספארי, ללחוץ על כפתור השיתוף <b>⬆︎</b> בתחתית המסך</li><li>לבחור <b>״הוספה למסך הבית״</b></li><li>לפתוח את האפליקציה מהאייקון החדש, להתחבר, ולחזור לכאן</li></ol>`;
    }else if(st==='unsupported'){
      h+=`<p class="muted" style="margin:0">הדפדפן הזה לא תומך בהתראות. בכרום זה עובד, או שאפשר תזכורת ביומן.</p>`;
    }else if(st==='denied'){
      h+=`<p class="muted" style="margin:0">ההתראות חסומות לאתר הזה בהגדרות של הטלפון או הדפדפן. אחרי שמאפשרים שם, לחזור לכאן ולהפעיל.</p>`;
    }else if(!pushOn()){
      h+=`<p class="muted" style="margin:0">מיקה ואלפי ישלחו התראה בימי האימון, תזכורת להשלים יום שפוספס, סיכום שבועי במוצאי שבת, וגם כשמישהו מכם מסיים אימון או שולח כיף.</p><button class="go" data-pon="1" ${busy?'disabled':''}>${busy?'מפעילים…':'להפעיל התראות'}</button>`;
    }else{
      const s=ST.push;
      h+=`<div class="nset"><label class="lbl">תזכורת בימי אימון, בשעה
        <select data-ptime="1">${PTIMES.map(t=>`<option ${t===s.time?'selected':''}>${t}</option>`).join('')}</select></label>
        <div class="seg" style="justify-content:center">
          <button data-ptog="workout" aria-pressed="${!!s.workout}">ימי אימון והשלמות</button>
          <button data-ptog="partner" aria-pressed="${!!s.partner}">אימון של ${esc(partnerName())}</button>
          <button data-ptog="cheers" aria-pressed="${!!s.cheers}">כיף שקיבלתי</button>
          <button data-ptog="summary" aria-pressed="${s.summary!==false}">סיכום שבועי</button></div>
        ${beatLine()}
        <div class="muted" style="font-size:14px">אם כבר התאמנת באותו יום, לא תגיע תזכורת. אם יום אימון פוספס, למחרת באותה שעה תגיע הצעה להשלים. הסיכום השבועי מגיע בשבת ב-20:00. ההתראות יוצאות כל כמה דקות, אז לפעמים הן מאחרות קצת.</div></div>
        <div style="display:flex;gap:8px;width:100%"><button class="btn" data-ptest="1" style="flex:1">התראת בדיקה</button><button class="btn ghost" data-poff="1">לכבות</button></div>`;
    }
    if(msg)h+=`<div class="${msg.ok?'okmsg':'err'}">${esc(msg.t)}</div>`;
    if(P.canInstall())h+=`<button class="btn" data-pinst="1">להוסיף את האפליקציה למסך הבית</button>`;
    if(st!=='ready'||!pushOn()){if(routineOf(ST.me))h+=`<button class="btn ghost" data-pics="1">במקום זה: תזכורת ביומן</button>`}
    h+=`<button class="btn ghost" data-close="1">סגירה</button><button class="btn ghost sm" data-pout="1" style="opacity:.7">התנתקות מהחשבון</button></div>`;
    return h;
  };
  const redraw=()=>{if(sheet)sheet.querySelector('.sheet').innerHTML=body()};
  openSheet(body(),async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.close)return closeSheet();
    if(b.dataset.pics){closeSheet();return openReminder()}
    if(b.dataset.pout)return P.signOut();
    if(b.dataset.pinst){await P.install();return redraw()}
    if(b.dataset.pon){busy=true;msg=null;redraw();
      try{ST.push=await P.enable();msg={ok:1,t:'מעולה! ההתראות פועלות.'};ls('pushAsk','done');P.test('מיאו! 🐾','ככה ייראו התזכורות ממיקה ואלפי.').catch(()=>{})}
      catch(err){const c=err&&err.code;msg={t:c==='denied'?'ההתראות נחסמו. אפשר לאפשר אותן בהגדרות של הטלפון.':c==='dismissed'?'לא אושר. אפשר לנסות שוב.':'משהו לא עבד בהפעלה. כדאי לנסות שוב בעוד רגע.'}}
      busy=false;redraw();render();return}
    if(b.dataset.ptog){const k=b.dataset.ptog;ST.push[k]=k==='summary'?ST.push[k]===false:!ST.push[k];redraw();try{await P.save({[k]:ST.push[k]})}catch(err){msg={t:'השמירה נכשלה.'};redraw()}return}
    if(b.dataset.ptest){const ok=await P.test('בדיקה ממיקה 🐾','אם רואים את זה, ההתראות עובדות.').catch(()=>false);msg=ok?{ok:1,t:'נשלחה. היא אמורה להופיע עכשיו.'}:{t:'לא הצלחנו להציג התראה.'};return redraw()}
    if(b.dataset.poff){try{await P.disable();ST.push.on=false;msg={ok:1,t:'ההתראות כבויות.'}}catch(err){msg={t:'השמירה נכשלה.'}}redraw();render();return}
  });
  sheet.addEventListener('change',async e=>{const s=e.target.closest('[data-ptime]');if(!s)return;ST.push.time=s.value;try{await P.save({time:s.value})}catch(err){}});
}
function partnerName(){const o=ids().find(x=>x!==ST.me);return o?name(o):'השותף'}

