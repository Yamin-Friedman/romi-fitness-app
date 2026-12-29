// ---------- quick log: one tap for what this person usually does ----------
const QUICK_DEFAULT=[{t:'הליכה',m:30},{t:'הליכה',m:45},{t:'חדר כושר',m:45}];
function quickOpts(P){
  const score={};const recent=addDays(today(),-21);
  for(const l of logsOf(P))if(l.workout==='other'&&l.title){const k=l.title+'|'+(l.minutes||30);score[k]=(score[k]||0)+(l.date>=recent?2:1)}
  const out=Object.entries(score).sort((a,b)=>b[1]-a[1]).map(([k])=>{const i=k.lastIndexOf('|');return {t:k.slice(0,i),m:+k.slice(i+1)}}).slice(0,3);
  for(const d of QUICK_DEFAULT)if(out.length<3&&!out.some(x=>x.t===d.t&&x.m===d.m))out.push(d);
  return out;
}
function quickCard(P){
  const loggedToday=doneOn(P,today()).length>0;
  return `<div class="card quick"><h3>${loggedToday?'עוד משהו היום?':'מה עשית היום?'}</h3><div class="muted">לחיצה אחת רושמת. גם זה נחשב לאימון של היום.</div>
  <div class="qrow">${quickOpts(P).map(o=>`<button class="qchip" data-act="ql" data-t="${esc(o.t)}" data-m="${o.m}">${paw()} ${esc(o.t)} · ${o.m} דק׳</button>`).join('')}<button class="qchip ghost" data-act="other">משהו אחר…</button></div></div>`;
}
async function quickLog(btn){
  const P=ST.who||ST.me;const t=btn.dataset.t,m=+btn.dataset.m;btn.disabled=true;
  const before=achievements(P).filter(a=>a.ok).map(a=>a.id);
  const doc={who:P,date:today(),workout:'other',title:t,minutes:m,feel:0,createdAt:Date.now()};let ref=null;
  if(await write(async()=>{ref=await ST.db.collection('logs').add(doc)})){
    const fresh=achievements(P,logsOf(P).concat([doc])).filter(a=>a.ok&&!before.includes(a.id));
    const sub=`נרשם: ${t} · ${m} דק׳. +1 חטיף לחתולים`;
    if(fresh.length)flash('הישג חדש: '+fresh.map(a=>a.t).join(', '),sub,true);else flash(sub);
    if(ST.flash&&ref)ST.flash.undo=ref.id;render();
  }else btn.disabled=false;
}
async function undoQuick(){const id=ST.flash&&ST.flash.undo;if(!id)return;ST.flash.undo=null;if(await write(()=>ST.db.collection('logs').doc(id).delete())){flash('בוטל, לא נרשם.');render()}}

