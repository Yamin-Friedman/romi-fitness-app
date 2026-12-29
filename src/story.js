// ---------- the monthly story: full-screen slides with the cats, ending in a picture to share ----------
function storyData(P,y,m){
  const key=monthKey(y,m),L=logsOf(P).filter(l=>l.date.startsWith(key));if(!L.length)return null;
  const s=monthStats(P,y,m);
  const cnt={};for(const l of L){const t=l.workout&&l.workout!=='other'&&LIB[l.workout]?LIB[l.workout].name:l.title||'אימון';cnt[t]=(cnt[t]||0)+1}
  const fav=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
  const dowc=[0,0,0,0,0,0,0];for(const d of new Set(L.map(l=>l.date)))dowc[parseD(d).getDay()]++;
  const bestDow=dowc.indexOf(Math.max(...dowc));
  const days=new Set(L.map(l=>l.date)).size;
  // longest run of weeks that met the goal, inside this month
  const last=iso(new Date(y,m+1,0));let run=0,best=0;for(let ws=weekStart(key+'-01');ws<=weekStart(last);ws=addDays(ws,7)){if(weekDone(P,ws)>=targetOf(P)){run++;best=Math.max(best,run)}else run=0}
  const q=ids().length>1?questOf(y,m):null;
  const partner=ids().find(x=>x!==P);
  return {y,m,P,n:L.length,days,minutes:s.minutes,full:s.full,together:s.together,prs:s.prs,fav,bestDow,best,q,partner,name:name(P)};
}
function favKind(t){return /הליכ/.test(t)?'walk':/כושר/.test(t)?'gym':/מתיחות|יוגה/.test(t)?'stretch':'weights'}
function storySlides(d){
  const M=MONTHS[d.m],S=[];
  S.push({bg:1,h:`<div class="st-art">${cat('mika','peekHappy')}${cat('elphie','peekHappy')}</div><div class="st-k">הסיפור של</div><div class="st-big">${M}</div><div class="st-t">${esc(d.name)}, מיקה ואלפי הכינו לך משהו.</div>`});
  S.push({bg:2,h:`<div class="st-k">החודש היו</div><div class="st-big" data-count="${d.n}">${d.n}</div><div class="st-t">${d.n===1?'אימון':'אימונים'}, ב-${d.days} ימים שונים</div><div class="st-sub"><b data-count="${d.minutes}">${d.minutes}</b> דקות של תנועה${d.minutes>=120?`, בערך ${Math.round(d.minutes/60)} שעות`:''}.</div>`});
  if(d.fav)S.push({bg:3,h:`<div class="st-art one">${heroArt(favKind(d.fav[0]))}</div><div class="st-k">הכי הרבה עשית</div><div class="st-big sm">${esc(d.fav[0])}</div><div class="st-t">${d.fav[1]} ${d.fav[1]===1?'פעם':'פעמים'} החודש</div>`});
  S.push({bg:4,h:`<div class="st-k">היום הכי חזק שלך</div><div class="st-big sm">יום ${DAYS[d.bestDow]}</div><div class="st-t">${d.full?`ו-${d.full} ${d.full===1?'שבוע מלא':'שבועות מלאים'} שבהם היעד הושג.`:'בחודש הבא, אולי גם שבוע מלא?'}</div>${d.best>1?`<div class="st-sub">${d.best} שבועות ברצף!</div>`:''}${d.prs?`<div class="st-sub">★ ${d.prs} ${d.prs===1?'שיא אישי':'שיאים אישיים'}</div>`:''}`});
  if(d.partner&&d.q)S.push({bg:5,h:`<div class="st-art">${cat('mika','sitHappy','',null,['hearts'])}${cat('elphie','sitHappy','',null,['hearts'])}</div><div class="st-k">ביחד עם ${esc(name(d.partner))}</div><div class="st-big" data-count="${d.q.n}">${d.q.n}</div><div class="st-t">ימי אימון של שניכם${d.together?`, ${d.together} מהם ממש ביחד`:''}</div><div class="st-sub">${d.q.done?`המשימה הזוגית הושלמה: ${esc(d.q.reward.t)} לחתולים 🎉`:`המשימה הזוגית: ${d.q.n} מתוך ${d.q.goal}`}</div>`});
  S.push({bg:6,h:`<div class="st-room">${scene(d.P,outfits(d.P),MOOD.great)}</div><div class="st-k">מיקה ואלפי קיבלו</div><div class="st-big" data-count="${d.n}">${d.n}</div><div class="st-t">חטיפים ממך החודש. תודה!</div>`});
  S.push({bg:1,share:true,h:`<div class="st-card">${shareSVG(d,true)}</div><div class="st-actions"><button class="go" data-st="share">לשתף 📤</button><button class="btn ghost" data-st="close">סגירה</button></div>`});
  return S;
}
// a standalone picture (no CSS variables or web fonts) so it can become a PNG
function shareSVG(d,inline){
  const C={'--prop':'#F27BA0','--c1':'#F27BA0','--c2':'#5B7FE0','--accent':'#EE7F3B','--on-accent':'#2A1508','--muted':'#7B6252','--f-body':'Arial, sans-serif'};
  const fix=s=>s.replace(/var\((--[a-z0-9-]+)\)/g,(_,k)=>C[k]||'#888');
  const tiles=[[d.n,'אימונים'],[d.minutes,'דקות'],[d.full,'שבועות מלאים']];
  const F='font-family="Assistant, Arial, sans-serif"';
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350"><defs><linearGradient id="bgS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7995A"/><stop offset="1" stop-color="#F27BA0"/></linearGradient></defs>
  <rect width="1080" height="1350" fill="url(#bgS)"/><rect x="60" y="60" width="960" height="1230" rx="56" fill="#FFF5EA"/>
  <text x="540" y="200" ${F} font-size="54" font-weight="700" fill="#7B6252" text-anchor="middle" direction="rtl">הסיפור של ${MONTHS[d.m]}</text>
  <text x="540" y="300" ${F} font-size="96" font-weight="800" fill="#2B1B12" text-anchor="middle" direction="rtl">${esc(d.name)}</text>`;
  s+=fix(place(cat('mika','cheer'),250,330,280,280)+place(cat('elphie','cheer'),550,330,280,280));
  tiles.forEach(([v,l],i)=>{const x=150+(2-i)*280;s+=`<rect x="${x-10}" y="680" width="240" height="230" rx="36" fill="#FCE6D2"/><text x="${x+110}" y="800" ${F} font-size="104" font-weight="800" fill="#2B1B12" text-anchor="middle">${v}</text><text x="${x+110}" y="870" ${F} font-size="40" fill="#7B6252" text-anchor="middle" direction="rtl">${l}</text>`});
  if(d.fav)s+=`<text x="540" y="1010" ${F} font-size="50" fill="#2B1B12" text-anchor="middle" direction="rtl">הכי הרבה: ${esc(d.fav[0])} (${d.fav[1]})</text>`;
  if(d.q&&d.q.done)s+=`<text x="540" y="1090" ${F} font-size="46" fill="#1F8A55" text-anchor="middle" direction="rtl">משימה זוגית הושלמה 🎉</text>`;
  s+=`<text x="540" y="1210" ${F} font-size="40" fill="#7B6252" text-anchor="middle" direction="rtl">🐾 האימונים של רומי · מיקה ואלפי</text></svg>`;
  return inline?s.replace('<svg ','<svg class="sharesvg" '):s;
}
async function shareStory(d){
  const svg=shareSVG(d,false);const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await img.decode().catch(()=>{});
  const c=document.createElement('canvas');c.width=1080;c.height=1350;c.getContext('2d').drawImage(img,0,0,1080,1350);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)return false;
  const file=new File([blob],`${MONTHS[d.m]}-מיקה-ואלפי.png`,{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'הסיפור של '+MONTHS[d.m]});return true}}catch(e){if(e&&e.name==='AbortError')return true}
  const dl=await window.claude.use('downloads');if(dl){await dl.save({filename:file.name,data:blob});return true}return false;
}
let story=null;
function openStory(P,y,m){
  const d=storyData(P,y,m);if(!d)return;const S=storySlides(d);let i=0,timer=null;
  const el=document.createElement('div');el.className='story';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','הסיפור של '+MONTHS[m]);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show=()=>{clearTimeout(timer);const sl=S[i];
    el.innerHTML=`<div class="st-bars">${S.map((_,k)=>`<i class="${k<i?'done':k===i?'on':''}"><b></b></i>`).join('')}</div><button class="st-x" data-st="close" aria-label="סגירה">✕</button><div class="st-slide bg${sl.bg}">${sl.h}</div>`;
    if(!reduce)for(const n of el.querySelectorAll('[data-count]')){const to=+n.dataset.count,t0=performance.now();const tick=t=>{const f=Math.min(1,(t-t0)/900);n.textContent=Math.round(to*(1-Math.pow(1-f,3)));if(f<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
    if(!sl.share)timer=setTimeout(()=>{if(i<S.length-1){i++;show()}},6000);
    if(sl.share&&!reduce)confetti();
  };
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-st]');
    if(b&&b.dataset.st==='close'){clearTimeout(timer);el.remove();story=null;return}
    if(b&&b.dataset.st==='share'){b.disabled=true;const ok=await shareStory(d);b.disabled=false;b.textContent=ok?'נשמר / שותף ✓':'השיתוף לא עבד';return}
    if(S[i].share)return;
    const r=el.getBoundingClientRect();const back=e.clientX>r.left+r.width*.7; // RTL: the right edge goes back
    if(back){if(i>0)i--}else if(i<S.length-1)i++;show()});
  document.addEventListener('keydown',function k(e){if(!story){document.removeEventListener('keydown',k);return}if(e.key==='Escape'){clearTimeout(timer);el.remove();story=null}});
  document.body.appendChild(el);story=el;show();
}
// which month's story to offer: last month during the first week, otherwise none on the home screen
function storyOffer(P){const d=parseD(today());if(d.getDate()>7)return null;let y=d.getFullYear(),m=d.getMonth()-1;if(m<0){m=11;y--}
  if(!logsOf(P).some(l=>l.date.startsWith(monthKey(y,m))))return null;if(ls('storySeen')===monthKey(y,m))return null;return {y,m}}
function storyCard(P){const o=storyOffer(P);if(!o)return '';
  return `<button class="card storycard" data-act="story" data-y="${o.y}" data-m="${o.m}"><span class="st-mini">${cat('mika','cheer')}</span><span style="display:grid;gap:2px;text-align:start"><b>הסיפור של ${MONTHS[o.m]} מוכן ✨</b><span class="muted">מיקה ואלפי סיכמו לך את החודש. לחיצה לצפייה.</span></span></button>`}
function storyLinks(P){const d=parseD(today());const out=[];let y=d.getFullYear(),m=d.getMonth();
  for(let k=0;k<3;k++){if(logsOf(P).some(l=>l.date.startsWith(monthKey(y,m))))out.push({y,m,cur:k===0});m--;if(m<0){m=11;y--}}
  if(!out.length)return '';
  return `<div class="card"><h3>הסיפורים של מיקה ואלפי</h3><div class="seg">${out.map(o=>`<button data-act="story" data-y="${o.y}" data-m="${o.m}">✨ ${MONTHS[o.m]}${o.cur?' עד עכשיו':''}</button>`).join('')}</div></div>`}

