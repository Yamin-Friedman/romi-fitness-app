// ---------- shared monthly quest: workout days by both of you together earn something for the cats' room ----------
const QUEST_REWARDS=[{id:'box',t:'קופסת קרטון'},{id:'hammock',t:'ערסל לחלון'},{id:'tank',t:'אקווריום קטן'}];
function monthKey(y,m){return y+'-'+String(m+1).padStart(2,'0')}
function questReward(y,m){return QUEST_REWARDS[(y*12+m)%QUEST_REWARDS.length]}
// goal: about 80% of both weekly goals over the month, counted in workout days per person
function questOf(y,m){
  const all=ids(),key=monthKey(y,m),days=new Date(y,m+1,0).getDate();
  const goal=Math.max(4,Math.round(all.reduce((a,id)=>a+targetOf(id),0)*days/7*.8));
  const per=all.map(id=>({id,n:new Set(logsOf(id).filter(l=>l.date.startsWith(key)).map(l=>l.date)).size}));
  const n=per.reduce((a,x)=>a+x.n,0);
  return {goal,n,per,done:n>=goal,reward:questReward(y,m),days};
}
function questRewardsWon(){
  if(ids().length<2||!ST.logs.length)return [];
  const out=[];const first=ST.logs.reduce((m,l)=>l.date<m?l.date:m,today());
  let d=parseD(first.slice(0,8)+'01');const end=parseD(today());
  while(d<=end){const q=questOf(d.getFullYear(),d.getMonth());if(q.done)out.push(q.reward.id);d=new Date(d.getFullYear(),d.getMonth()+1,1)}
  return out;
}
function questCard(){
  if(ids().length<2)return '';
  const d=parseD(today()),y=d.getFullYear(),m=d.getMonth();const q=questOf(y,m);const left=q.days-d.getDate();
  const cols=['var(--c1)','var(--c2)','var(--accent)'];
  const bar=q.per.map((x,i)=>`<i style="width:${Math.min(100,x.n/q.goal*100)}%;background:${cols[i%3]}" title="${esc(name(x.id))}: ${x.n}"></i>`).join('');
  const legend=q.per.map((x,i)=>`<span><i style="background:${cols[i%3]}"></i>${esc(name(x.id))} ${x.n}</span>`).join('');
  return `<div class="card quest${q.done?' won':''}"><div class="qhead">${q.done?cat('mika','cheer'):questIcon(q.reward.id)}<div style="display:grid;gap:2px;flex:1"><h3>משימה זוגית: ${MONTHS[m]}</h3>
  <div class="muted">${q.done?`הושלמה! ${esc(q.reward.t)} נוספה לחדר של מיקה ואלפי 🎉`:`${q.goal} ימי אימון של שניכם יחד החודש, ומיקה ואלפי מקבלים <b>${esc(q.reward.t)}</b>.`}</div></div></div>
  <div class="qbar" role="img" aria-label="${q.n} מתוך ${q.goal}">${bar}</div>
  <div class="qfoot"><span class="qlegend">${legend}</span><span class="muted">${q.done?`${q.n} מתוך ${q.goal}`:`עוד ${q.goal-q.n} · נשארו ${left} ${left===1?'יום':'ימים'}`}</span></div></div>`;
}
function questIcon(id){
  const g={box:`<rect x="8" y="16" width="32" height="20" fill="#D9A86C" stroke="${OL}" stroke-width="2"/><path d="M8 16 L2 9 L18 9 L24 16 M40 16 L46 9 L30 9 L24 16" fill="#E8BD85" stroke="${OL}" stroke-width="1.8" stroke-linejoin="round"/>`,
   hammock:`<path d="M4 12 Q24 40 44 12" fill="var(--c1)" stroke="${OL}" stroke-width="2"/><path d="M4 12 L2 4 M44 12 L46 4" stroke="${OL}" stroke-width="2"/>`,
   tank:`<rect x="6" y="8" width="36" height="28" rx="4" fill="#9FD8F2" stroke="${OL}" stroke-width="2"/><path d="M14 24 q5 -5 10 0 l5 -3 l0 6 l-5 -3 q-5 5 -10 0z" fill="#F0974A"/>`}[id]||'';
  return `<svg class="qicon" viewBox="0 0 48 44" aria-hidden="true">${g}</svg>`;
}

