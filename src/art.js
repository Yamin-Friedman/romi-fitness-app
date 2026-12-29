// ---------- art: the cats' room, a picture per workout, icons ----------
// extra props the cats can hold or wear (drawn in the cat's own 120-wide space, head at 60,52)
Object.assign(ACCDRAW,{
 lift:`<g transform="translate(96 47) rotate(-8)"><line x1="-13" y1="0" x2="13" y2="0" stroke="${OL}" stroke-width="3"/><rect x="-19" y="-8" width="8" height="16" rx="2.5" fill="var(--prop)" stroke="${OL}" stroke-width="2"/><rect x="11" y="-8" width="8" height="16" rx="2.5" fill="var(--prop)" stroke="${OL}" stroke-width="2"/></g>`,
 towel:`<path d="M36 74 Q60 88 84 74 L85 82 Q60 96 35 82 Z" fill="#FFFFFF" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/><path d="M40 79 Q60 91 80 79" fill="none" stroke="var(--c2)" stroke-width="2.4"/><path d="M42 80 L38 104 L48 104 L50 84 Z" fill="#FFFFFF" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/><path d="M39 98 L48 98" stroke="var(--c2)" stroke-width="2.4"/>`,
 bottle:`<g transform="translate(103 92)"><rect x="-6" y="-2" width="12" height="25" rx="4" fill="#8FD3F4" stroke="${OL}" stroke-width="2"/><rect x="-4" y="-8" width="8" height="7" rx="1.5" fill="var(--c2)" stroke="${OL}" stroke-width="2"/><path d="M-6 8 L6 8" stroke="#fff" stroke-width="2" opacity=".7"/></g>`,
 mat:`<rect x="14" y="114" width="92" height="8" rx="4" fill="var(--c1)" stroke="${OL}" stroke-width="2"/>`
});
// a walking cat, side view, facing the start of the line (left)
function walkCat(who,acc,leash){
  const c=CAT[who],id='wb'+(++catN);const body='<ellipse cx="66" cy="84" rx="32" ry="16"/>';
  let s=catTail(c,'M94 80 C108 74 112 58 106 46',who,'94px 80px');
  const leg=(x,a)=>`<g transform="rotate(${a} ${x} 92)"><path d="M${x} 90 L${x} 112" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M${x} 90 L${x} 112" stroke="${c.base}" stroke-width="6.5" stroke-linecap="round"/></g>`;
  s+=`<g class="legs b">${leg(48,14)}${leg(84,-14)}</g>`;
  s+=`<ellipse cx="66" cy="84" rx="32" ry="16" fill="${c.base}"/><clipPath id="${id}">${body}</clipPath><g clip-path="url(#${id})">`;
  if(who==='mika')s+=`<ellipse cx="80" cy="76" rx="16" ry="11" fill="#F0974A"/><ellipse cx="56" cy="74" rx="10" ry="7" fill="#2D2420"/>`;
  else s+=`<ellipse cx="62" cy="96" rx="24" ry="7" fill="${c.light}"/><g stroke="${c.stripe}" stroke-width="3" fill="none" stroke-linecap="round"><path d="M58 69 Q62 80 58 92"/><path d="M70 69 Q74 80 70 92"/><path d="M82 70 Q86 80 83 90"/></g>`;
  s+=`</g><ellipse cx="66" cy="84" rx="32" ry="16" fill="none" stroke="${OL}" stroke-width="2.5"/>`;
  s+=`<g class="legs f">${leg(42,-12)}${leg(78,12)}</g>`;
  if(leash)s+=`<path d="M30 78 Q12 52 -6 14" fill="none" stroke="var(--on-hero)" stroke-width="2.6" stroke-linecap="round" opacity=".75"/><path d="M26 72 Q34 80 46 74" fill="none" stroke="var(--c2)" stroke-width="5" stroke-linecap="round"/>`;
  s+=`<g transform="translate(36 60) scale(.72) translate(-60 -52)">${catHead(who,'open')}${(acc||[]).map(a=>ACCDRAW[a]||'').join('')}</g>`;
  return `<svg class="cat walker" viewBox="0 6 120 117" aria-hidden="true">${s}</svg>`;
}
// put a cat svg inside another svg at (x,y) sized (w,h), bottom-aligned
function place(svg,x,y,w,h,extra){return `<g class="placed" ${extra||''}>`+svg.replace('<svg class="cat',`<svg x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet" class="cat`)+'</g>'}

// The cats' room: Elphie on the couch, Mika in the open drawer (like in the photos).
function scene(P,o,mood){
  const mikaEyes=mood.m==='sitHappy'?'peekHappy':'peek';
  const elphieSleeps=mood.e==='sitSleepy';
  // prizes that don't fit a peeking cat go on the shelf
  const shelf=[];if(o.acc.mika.includes('db'))shelf.push('db');if(o.acc.mika.includes('medal'))shelf.push('medal');if(o.acc.elphie.includes('medal'))shelf.push('medal2');
  const mikaAcc=o.acc.mika.filter(a=>!['db','medal'].includes(a));
  let s=`<rect x="0" y="0" width="340" height="160" fill="var(--sc-wall)"/><rect x="0" y="158" width="340" height="40" fill="var(--sc-floor)"/><rect x="0" y="154" width="340" height="6" fill="var(--sc-base)"/>`;
  // window
  s+=`<g><rect x="146" y="16" width="62" height="58" rx="6" fill="var(--sc-sky)" stroke="var(--sc-wood)" stroke-width="5"/><path d="M177 18 L177 72 M148 45 L206 45" stroke="var(--sc-wood)" stroke-width="3.5"/><circle cx="194" cy="30" r="6" fill="var(--sc-sun)"/><path d="M152 64 Q160 56 168 62 Q174 58 180 63" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/></g>`;
  // shelf with a plant and any trophies
  s+=`<rect x="26" y="48" width="96" height="6" rx="2" fill="var(--sc-wood)"/><path d="M34 54 L38 62 M114 54 L110 62" stroke="var(--sc-wood)" stroke-width="3"/>`;
  s+=`<g transform="translate(40 30)"><path d="M-6 6 L6 6 L4 18 L-4 18 Z" fill="var(--prop)" stroke="${OL}" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 6 Q-10 -4 -8 -10 Q-2 -6 0 6 Q2 -10 8 -12 Q8 -2 0 6" fill="#6FB46F" stroke="${OL}" stroke-width="1.4" stroke-linejoin="round"/></g>`;
  let sx=62;for(const it of shelf){
    if(it==='db')s+=`<g transform="translate(${sx} 42)"><line x1="0" y1="0" x2="14" y2="0" stroke="${OL}" stroke-width="2.5"/><rect x="-3" y="-5" width="6" height="10" rx="2" fill="var(--prop)" stroke="${OL}" stroke-width="1.8"/><rect x="11" y="-5" width="6" height="10" rx="2" fill="var(--prop)" stroke="${OL}" stroke-width="1.8"/></g>`;
    else s+=`<g transform="translate(${sx+6} 36)"><path d="M-5 -8 L0 2 L5 -8" fill="none" stroke="${it==='medal'?'#E0474C':'#4A6FD0'}" stroke-width="3.5"/><circle cx="0" cy="6" r="6" fill="#F6C945" stroke="${OL}" stroke-width="1.8"/></g>`;
    sx+=22}
  // couch
  s+=`<ellipse cx="96" cy="168" rx="92" ry="9" fill="var(--sc-rug)"/>`;
  s+=`<rect x="22" y="92" width="148" height="44" rx="14" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/>`;
  s+=`<rect x="28" y="124" width="136" height="26" rx="8" fill="var(--sc-couch2)" stroke="${OL}" stroke-width="2.5"/><path d="M96 126 L96 148" stroke="${OL}" stroke-width="2" opacity=".5"/>`;
  s+=`<rect x="10" y="108" width="26" height="44" rx="11" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/><rect x="156" y="108" width="26" height="44" rx="11" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/>`;
  s+=`<path d="M22 152 L20 160 M170 152 L172 160" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
  // Elphie on the cushion
  s+=elphieSleeps?place(cat('elphie','sleep','',null),48,82,96,52,'data-who="elphie"'):place(cat('elphie',mood.e,'',null,o.acc.elphie),58,62,74,66,'data-who="elphie"');
  // dresser with the top drawer pulled out, Mika inside
  s+=`<rect x="226" y="64" width="98" height="8" rx="3" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2.2"/>`;
  s+=`<rect x="230" y="72" width="90" height="84" fill="var(--sc-wood)" stroke="${OL}" stroke-width="2.2"/>`;
  s+=`<rect x="238" y="80" width="74" height="26" rx="2" fill="#2A1A12" opacity=".75"/>`;
  s+=`<rect x="238" y="122" width="74" height="26" rx="3" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2"/><circle cx="275" cy="135" r="3" fill="${OL}"/>`;
  s+=`<path d="M238 106 L230 116 M312 106 L320 116" stroke="${OL}" stroke-width="2.2"/><path d="M238 80 L238 106 L230 116 L230 92 Z M312 80 L312 106 L320 116 L320 92 Z" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>`;
  s+=place(cat('mika',mikaEyes,'',null,mikaAcc),236,50,78,70,'data-who="mika"');
  s+=`<rect x="226" y="113" width="98" height="30" rx="3" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2.4"/><circle cx="275" cy="128" r="3.4" fill="${OL}"/>`;
  s+=`<path d="M232 156 L232 162 M318 156 L318 162" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
  // treat bowl
  const left=treatsLeft(P);
  s+=`<g class="bowl${left?' full':''}" transform="translate(${BOWL.x} ${BOWL.y}) scale(1.6)">`;
  for(let k=0;k<Math.min(left,3);k++)s+=`<g class="bfish" style="animation-delay:${-k*.4}s"><g transform="translate(${[-6,5,-1][k]} ${[-9,-10,-14][k]}) rotate(${[-30,25,-80][k]})">${FISH_PATH}</g></g>`;
  s+=`<path d="M-14 -6 L14 -6 L10 4 L-10 4 Z" fill="var(--c2)" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>`;
  if(left>3)s+=`<g transform="translate(15 -12)"><circle r="7" fill="var(--accent)" stroke="${OL}" stroke-width="1.4"/><text y="3.2" text-anchor="middle" style="font:700 8.5px var(--f-body);fill:var(--on-accent)">${left>99?'99':left}</text></g>`;
  s+='</g>';
  return `<svg class="scene" viewBox="0 0 340 180" role="img" aria-label="מיקה במגירה ואלפי על הספה">${s}</svg>`;
}

// A picture for the day's workout, shown in the big card.
function heroArt(kind){
  const two=(a,b)=>`<div class="heroart two">${a}${b}</div>`;
  if(kind==='weights')return `<div class="heroart">${cat('mika','cheer','bounce','מיקה מרימה משקולת',['band','lift'])}</div>`;
  if(kind==='walk')return `<div class="heroart wide">${walkCat('elphie',[],true)}</div>`;
  if(kind==='gym')return two(cat('mika','sitHappy','',null,['towel']),cat('elphie','sit','',null,['band','bottle']));
  if(kind==='stretch')return `<div class="heroart">${cat('elphie','cheer','',null,['mat'])}</div>`;
  if(kind==='done')return two(cat('mika','cheer','bounce'),cat('elphie','cheer','bounce'));
  if(kind==='makeup')return `<div class="heroart">${cat('elphie','sitHappy','bounce')}</div>`;
  if(kind==='rest')return `<div class="heroart wide rest">${restCouch()}</div>`;
  return '';
}
function heroKind(wid){return /^(homeA|homeB|circuit)$/.test(wid)?'weights':/walk|Walk/.test(wid)?'walk':wid==='gym'?'gym':wid==='stretch'?'stretch':'weights'}
function restCouch(){
  let s=`<rect x="6" y="40" width="148" height="34" rx="12" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/><rect x="12" y="66" width="136" height="22" rx="8" fill="var(--sc-couch2)" stroke="${OL}" stroke-width="2.5"/><rect x="0" y="54" width="22" height="38" rx="10" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/><rect x="138" y="54" width="22" height="38" rx="10" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/>`;
  s+=place(cat('elphie','sleep'),18,30,74,48)+place(cat('mika','sleep'),74,32,70,46);
  return `<svg class="cat restscene" viewBox="0 0 160 96" role="img" aria-label="מיקה ואלפי ישנים על הספה">${s}</svg>`;
}

// line icons for the header and tabs
const ICON={
 plan:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10 H20.5 M8 3 V7 M16 3 V7"/><circle cx="8.5" cy="14.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="14.5" r="1.2" fill="currentColor" stroke="none"/>',
 bell:'<path d="M6 16 V11 a6 6 0 0 1 12 0 V16 L19.5 18 H4.5 Z"/><path d="M10 20.5 a2 2 0 0 0 4 0"/>',
 belloff:'<path d="M6 16 V11 a6 6 0 0 1 12 0 V16 L19.5 18 H4.5 Z"/><path d="M10 20.5 a2 2 0 0 0 4 0"/><path d="M4 4 L20 20"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5 a2.6 2.6 0 1 1 3.4 2.5 c-.6 .3 -.9 .8 -.9 1.5 V14.5"/><circle cx="12" cy="17.3" r="1.1" fill="currentColor" stroke="none"/>',
 today:'<path d="M4 11 L12 4 L20 11 V20 H14.5 V14 H9.5 V20 H4 Z"/>',
 progress:'<path d="M4 20 H20"/><rect x="5.5" y="12" width="3.5" height="6" rx="1"/><rect x="10.5" y="8" width="3.5" height="10" rx="1"/><rect x="15.5" y="4" width="3.5" height="14" rx="1"/>'
};
function icon(n){return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`}


// ---------- feeding: each logged workout leaves a fish in the bowl; tapping the bowl feeds a cat ----------
const BOWL={x:200,y:163};
const FISH_PATH=`<path d="M-8 0 Q-3 -5 3 -3 L8 -6 L7 0 L8 6 L3 3 Q-3 5 -8 0 Z" fill="var(--c2)" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="-4.5" cy="-.6" r=".9" fill="${OL}"/>`;
const FEED_AT={mika:{x:275,y:96},elphie:{x:95,y:104}};
const YUM=['ממממ!','יאמי!','עוד אחד?','תודה!','פררר…'];
function treatsLeft(P){return Math.max(0,logsOf(P).length-(+(ST.routines[P]&&ST.routines[P].fed)||0))}
let feeding=false;
async function feed(btn){
  const P=ST.who||ST.me;if(feeding||P!==ST.me||ST.readOnly||!treatsLeft(P))return;feeding=true;
  const wrap=btn.closest('.sceneWrap');const svg=wrap.querySelector('.scene');
  const who=((+(ST.routines[P]&&ST.routines[P].fed)||0)%2)?'elphie':'mika';const to=FEED_AT[who];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // a fish jumps from the bowl to the cat
  const bowlFish=svg.querySelectorAll('.bowl .bfish');if(bowlFish.length)bowlFish[bowlFish.length-1].remove();
  if(!reduce){
    const f=document.createElementNS('http://www.w3.org/2000/svg','g');f.innerHTML=`<g transform="scale(1.4)">${FISH_PATH}</g>`;svg.appendChild(f);
    const dx=to.x-BOWL.x,dy=to.y-BOWL.y;
    await f.animate([{transform:`translate(${BOWL.x}px,${BOWL.y-8}px) rotate(0deg)`},{transform:`translate(${BOWL.x+dx/2}px,${Math.min(BOWL.y,to.y)-60}px) rotate(${dx>0?200:-200}deg)`,offset:.5},{transform:`translate(${to.x}px,${to.y}px) rotate(${dx>0?380:-380}deg) scale(.4)`}],{duration:650,easing:'ease-in-out'}).finished.catch(()=>{});
    f.remove();
  }
  const c=svg.querySelector(`[data-who="${who}"]`);if(c){c.classList.remove('hop');void c.getBoundingClientRect();c.classList.add('hop')}
  const hit=wrap.querySelector(`.pethit[data-who="${who}"]`);wrap.querySelector('.petbub')?.remove();
  if(hit){const sp=document.createElement('span');sp.className='petbub';sp.textContent=YUM[Math.floor(Math.random()*YUM.length)];sp.style.left=(hit.offsetLeft+hit.offsetWidth/2)+'px';sp.style.top=(hit.offsetTop-6)+'px';wrap.appendChild(sp)}
  // save, then redraw once the little show is over
  const n=(+(ST.routines[P]&&ST.routines[P].fed)||0)+1;
  ST.routines[P]=Object.assign({},ST.routines[P]||{},{fed:n});
  await write(()=>ST.db.collection('routines').doc(P).set({fed:n},{merge:true}));
  setTimeout(()=>{feeding=false;const keep=wrap.querySelector('.petbub');render();const w2=document.querySelector('.sceneWrap');if(keep&&w2){w2.appendChild(keep);setTimeout(()=>keep.remove(),900)}},reduce?300:1000);
}
function treatsLine(P){const left=treatsLeft(P);const mine=P===ST.me&&!ST.readOnly;
  return `<div class="treatsLeft muted">${left?(mine?`${left===1?'חטיף אחד מחכה':left+' חטיפים מחכים'} בקערה. לחיצה על הקערה מאכילה.`:`${left===1?'חטיף אחד':left+' חטיפים'} בקערה.`):'הקערה ריקה. האימון הבא ימלא אותה.'}</div>`}
