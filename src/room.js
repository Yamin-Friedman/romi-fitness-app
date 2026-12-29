// ---------- the living room: time of day, weather, and things the cats earn ----------
// Things that appear as the cats eat treats (count = treats eaten, saved as routines/{id}.fed)
const ROOM=[
 {n:2,id:'yarn',t:'כדור צמר'},
 {n:5,id:'cushion',t:'כרית לספה'},
 {n:9,id:'picture',t:'תמונה של דג'},
 {n:14,id:'bed',t:'מיטה לחתולים'},
 {n:20,id:'post',t:'עמוד גירוד'},
 {n:28,id:'lights',t:'שרשרת אורות'},
 {n:38,id:'vines',t:'עציץ מטפס'},
 {n:50,id:'mouse',t:'עכבר צעצוע'}
];
function fedOf(P){return +(ST.routines[P]&&ST.routines[P].fed)||0}
function roomItems(P){const f=fedOf(P);const set=new Set(ROOM.filter(r=>f>=r.n).map(r=>r.id));for(const id of questRewardsWon())set.add(id);return set}
function nextRoomItem(P){const f=fedOf(P);const r=ROOM.find(x=>f<x.n);return r?{t:r.t,left:r.n-f}:null}

function timeOfDay(){const h=new Date().getHours();return h>=6&&h<11?'morning':h>=11&&h<17?'day':h>=17&&h<21?'evening':'night'}
function rainyToday(){const d=today();const m=+d.slice(5,7);if(!(m>=11||m<=3))return false;return parseInt(hashId('rain'+d),36)%3===0}
const SKY={morning:['#FFD9A8','#BFE3F5'],day:['#9ED4F2','#CBEBFA'],evening:['#F59A6B','#7E6BB5'],night:['#16234A','#2C3E73']};

function scene(P,o,mood){
  const tod=ST.forceTod||timeOfDay(),rain=ST.forceRain!==undefined?ST.forceRain:rainyToday(),night=tod==='night',lit=tod==='evening'||night;
  const items=roomItems(P),has=k=>items.has(k);const gid='sky'+(++catN),glow='gl'+catN;
  const mikaPose=night?'peekSleepy':mood.m==='sitHappy'?'peekHappy':'peek';
  const elphieSleeps=night||mood.e==='sitSleepy';
  const shelf=[];if(o.acc.mika.includes('db'))shelf.push('db');if(o.acc.mika.includes('medal'))shelf.push('medal');if(o.acc.elphie.includes('medal'))shelf.push('medal2');
  const mikaAcc=o.acc.mika.filter(a=>!['db','medal'].includes(a));
  const [s1,s2]=rain?(night?['#1B2538','#2A3550']:['#8FA3B8','#B8C6D4']):SKY[tod];
  let s=`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient><radialGradient id="${glow}"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".75"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient></defs>`;
  s+=`<rect x="0" y="0" width="340" height="160" fill="var(--sc-wall)"/><rect x="0" y="158" width="340" height="40" fill="var(--sc-floor)"/><rect x="0" y="154" width="340" height="6" fill="var(--sc-base)"/>`;
  // light of the hour on the walls (furniture and cats are drawn on top, so they stay readable)
  if(tod==='morning')s+=`<path d="M150 74 L208 74 L250 158 L120 158 Z" fill="#FFE9B8" opacity=".35"/>`;
  if(tod==='evening')s+=`<rect width="340" height="196" fill="#7A3E5C" opacity=".14"/>`;
  if(night)s+=`<rect width="340" height="196" fill="#120A2A" opacity=".38"/>`;
  if(lit)s+=`<circle cx="316" cy="40" r="${night?70:52}" fill="url(#${glow})"/>`;
  if(has('lights'))s+=`<path d="M6 8 Q60 22 114 10 Q170 24 226 10 Q282 22 336 8" fill="none" stroke="${OL}" stroke-width="1.2" opacity=".6"/>`+[20,46,72,98,130,156,190,214,246,272,300,324].map((x,i)=>`<circle class="bulb" style="animation-delay:${-i*.3}s" cx="${x}" cy="${[14,17,18,13,15,19,17,13,15,18,16,12][i]}" r="3" fill="${['#F6C945','#F27BA0','#7FD1C3','#9DB4FF'][i%4]}" ${lit?'':'opacity=".7"'}/>`).join('');
  // window: sky, sun or moon and stars, maybe rain
  s+=`<g><rect x="146" y="16" width="62" height="58" rx="6" fill="url(#${gid})"/>`;
  if(!rain){
    if(night)s+=`<circle cx="194" cy="30" r="6.5" fill="#F4ECC8"/><circle cx="197" cy="28" r="5.5" fill="${s1}"/>`+[[156,26],[166,36],[184,22],[160,52],[200,48],[174,58]].map(([x,y],i)=>`<circle class="star" style="animation-delay:${-i*.7}s" cx="${x}" cy="${y}" r="1.1" fill="#fff"/>`).join('');
    else s+=`<circle cx="${tod==='morning'?160:tod==='evening'?192:184}" cy="${tod==='morning'?60:tod==='evening'?62:30}" r="6.5" fill="${tod==='evening'?'#FFB36B':'#FFD45C'}"/>`;
    if(!night)s+=`<path d="M152 ${tod==='day'?58:44} q6 -7 13 -2 q5 -4 10 1" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`;
  }else{
    s+=`<path d="M150 34 q8 -10 18 -4 q8 -8 18 0 q10 -2 12 6 z" fill="#E6ECF2" opacity=".9"/>`;
    s+=`<g class="rain" stroke="#DDEBF7" stroke-width="1.4" stroke-linecap="round" opacity=".85">`+[[154,44],[164,52],[174,42],[184,54],[194,46],[202,56],[160,62],[190,64]].map(([x,y],i)=>`<path style="animation-delay:${-i*.15}s" d="M${x} ${y} l-2 6"/>`).join('')+'</g>';
  }
  s+=`<rect x="146" y="16" width="62" height="58" rx="6" fill="none" stroke="var(--sc-wood)" stroke-width="5"/><path d="M177 18 L177 72 M148 45 L206 45" stroke="var(--sc-wood)" stroke-width="3.5"/><rect x="140" y="72" width="74" height="5" rx="2" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="1.4"/></g>`;
  if(has('hammock'))s+=`<path d="M148 77 Q177 96 206 77" fill="var(--c1)" stroke="${OL}" stroke-width="1.8"/><path d="M152 80 Q177 94 202 80" fill="none" stroke="#fff" stroke-width="1.4" opacity=".6"/>`;
  // shelf with a plant, trophies, and maybe a fish tank
  s+=`<rect x="26" y="48" width="96" height="6" rx="2" fill="var(--sc-wood)"/><path d="M34 54 L38 62 M114 54 L110 62" stroke="var(--sc-wood)" stroke-width="3"/>`;
  s+=`<g transform="translate(40 30)"><path d="M-6 6 L6 6 L4 18 L-4 18 Z" fill="var(--prop)" stroke="${OL}" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 6 Q-10 -4 -8 -10 Q-2 -6 0 6 Q2 -10 8 -12 Q8 -2 0 6" fill="#6FB46F" stroke="${OL}" stroke-width="1.4" stroke-linejoin="round"/>`;
  if(has('vines'))s+=`<path d="M-5 18 Q-10 30 -6 40 Q-2 48 -8 58" fill="none" stroke="#5A9E5A" stroke-width="2"/><path d="M5 18 Q12 28 8 36" fill="none" stroke="#5A9E5A" stroke-width="2"/>`+[[-9,30],[-5,40],[-8,52],[10,28],[8,35]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="3.2" ry="2" fill="#6FB46F" stroke="${OL}" stroke-width=".8"/>`).join('');
  s+='</g>';
  let sx=62;
  if(has('tank')){s+=`<g transform="translate(${sx-4} 30)"><rect x="0" y="0" width="22" height="18" rx="3" fill="#9FD8F2" stroke="${OL}" stroke-width="1.6" opacity=".9"/><path d="M4 11 q3 -3 6 0 l3 -2 l0 4 l-3 -2 q-3 3 -6 0z" fill="#F0974A"/><path d="M0 4 L22 4" stroke="#fff" stroke-width="1" opacity=".7"/></g>`;sx+=26}
  for(const it of shelf){
    if(it==='db')s+=`<g transform="translate(${sx} 42)"><line x1="0" y1="0" x2="14" y2="0" stroke="${OL}" stroke-width="2.5"/><rect x="-3" y="-5" width="6" height="10" rx="2" fill="var(--prop)" stroke="${OL}" stroke-width="1.8"/><rect x="11" y="-5" width="6" height="10" rx="2" fill="var(--prop)" stroke="${OL}" stroke-width="1.8"/></g>`;
    else s+=`<g transform="translate(${sx+6} 36)"><path d="M-5 -8 L0 2 L5 -8" fill="none" stroke="${it==='medal'?'#E0474C':'#4A6FD0'}" stroke-width="3.5"/><circle cx="0" cy="6" r="6" fill="#F6C945" stroke="${OL}" stroke-width="1.8"/></g>`;
    sx+=22}
  if(has('picture'))s+=`<g transform="translate(232 14)"><rect width="38" height="30" rx="2" fill="#FFF7E8" stroke="var(--sc-wood)" stroke-width="4"/><path d="M8 15 Q15 8 23 11 L30 7 L29 15 L30 23 L23 19 Q15 22 8 15Z" fill="var(--c2)" stroke="${OL}" stroke-width="1.2"/><circle cx="12" cy="14" r="1" fill="${OL}"/></g>`;
  // scratching post between the couch and the dresser
  if(has('post'))s+=`<g><rect x="188" y="104" width="12" height="56" fill="#E5C99A" stroke="${OL}" stroke-width="1.8"/>${[112,120,128,136,144,152].map(y=>`<path d="M188 ${y} L200 ${y-3}" stroke="#B48C5A" stroke-width="1.4"/>`).join('')}<rect x="182" y="98" width="24" height="7" rx="2" fill="var(--c1)" stroke="${OL}" stroke-width="1.8"/><rect x="180" y="158" width="28" height="6" rx="2" fill="var(--c1)" stroke="${OL}" stroke-width="1.8"/><path d="M196 105 Q200 114 196 120" fill="none" stroke="${OL}" stroke-width="1.2"/><circle cx="196" cy="122" r="2.6" fill="#F6C945" stroke="${OL}" stroke-width="1"/></g>`;
  // couch
  s+=`<ellipse cx="96" cy="170" rx="92" ry="10" fill="var(--sc-rug)"/>`;
  s+=`<rect x="22" y="92" width="148" height="44" rx="14" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/>`;
  s+=`<rect x="28" y="124" width="136" height="26" rx="8" fill="var(--sc-couch2)" stroke="${OL}" stroke-width="2.5"/><path d="M96 126 L96 148" stroke="${OL}" stroke-width="2" opacity=".5"/>`;
  s+=`<rect x="10" y="108" width="26" height="44" rx="11" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/><rect x="156" y="108" width="26" height="44" rx="11" fill="var(--sc-couch)" stroke="${OL}" stroke-width="2.5"/>`;
  s+=`<path d="M22 152 L20 160 M170 152 L172 160" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
  if(has('cushion'))s+=`<g transform="translate(46 112) rotate(-14)"><rect x="-14" y="-12" width="28" height="24" rx="8" fill="var(--c1)" stroke="${OL}" stroke-width="2"/><circle r="2" fill="${OL}" opacity=".5"/><path d="M-8 -6 L8 6 M8 -6 L-8 6" stroke="#fff" stroke-width="1.2" opacity=".5"/></g>`;
  s+=elphieSleeps?place(cat('elphie','sleep','',null),48,82,96,52,'data-who="elphie"'):place(cat('elphie',mood.e,'',null,o.acc.elphie),58,62,74,66,'data-who="elphie"');
  // dresser, top drawer pulled out, Mika inside; a lamp on top
  s+=`<g transform="translate(316 44)"><path d="M-9 -12 L9 -12 L13 2 L-13 2 Z" fill="${lit?'#FFE7A3':'#F3E3C8'}" stroke="${OL}" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 2 L0 18 M-7 20 L7 20" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/></g>`;
  s+=`<rect x="226" y="64" width="98" height="8" rx="3" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2.2"/>`;
  s+=`<rect x="230" y="72" width="90" height="84" fill="var(--sc-wood)" stroke="${OL}" stroke-width="2.2"/>`;
  s+=`<rect x="238" y="80" width="74" height="26" rx="2" fill="#2A1A12" opacity=".75"/>`;
  s+=`<rect x="238" y="122" width="74" height="26" rx="3" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2"/><circle cx="275" cy="135" r="3" fill="${OL}"/>`;
  s+=`<path d="M238 106 L230 116 M312 106 L320 116" stroke="${OL}" stroke-width="2.2"/><path d="M238 80 L238 106 L230 116 L230 92 Z M312 80 L312 106 L320 116 L320 92 Z" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>`;
  s+=place(cat('mika',mikaPose,'',null,mikaAcc),236,50,78,70,'data-who="mika"');
  s+=`<rect x="226" y="113" width="98" height="30" rx="3" fill="var(--sc-wood2)" stroke="${OL}" stroke-width="2.4"/><circle cx="275" cy="128" r="3.4" fill="${OL}"/>`;
  s+=`<path d="M232 156 L232 162 M318 156 L318 162" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
  if(night)s+=`<g class="zz" fill="#fff" opacity=".8" style="font:700 11px var(--f-body)"><text x="300" y="58">z</text><text x="307" y="50" style="font-size:8px">z</text></g>`;
  // the floor: bed, box, yarn, mouse
  if(has('bed'))s+=`<g transform="translate(38 182)"><ellipse rx="26" ry="9" fill="var(--c2)" stroke="${OL}" stroke-width="2"/><ellipse cy="-1" rx="19" ry="5.5" fill="#F3EAF7" stroke="${OL}" stroke-width="1.4"/></g>`;
  if(has('box'))s+=`<g transform="translate(118 168)"><rect x="0" y="4" width="40" height="22" fill="#D9A86C" stroke="${OL}" stroke-width="2"/><path d="M0 4 L-8 -4 L10 -4 L18 4 M40 4 L48 -4 L30 -4 L22 4" fill="#E8BD85" stroke="${OL}" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 14 L32 14" stroke="${OL}" stroke-width="1.2" opacity=".4"/></g>`;
  if(has('yarn'))s+=`<g transform="translate(170 184)"><path d="M6 2 Q16 8 26 4" fill="none" stroke="#E0474C" stroke-width="1.3"/><circle r="7" fill="#F27BA0" stroke="${OL}" stroke-width="1.8"/><path d="M-5 -3 Q0 2 5 -4 M-6 2 Q0 6 6 1" fill="none" stroke="${OL}" stroke-width="1" opacity=".55"/></g>`;
  if(has('mouse'))s+=`<g transform="translate(86 188)"><ellipse rx="8" ry="5" fill="#B8B8C8" stroke="${OL}" stroke-width="1.6"/><circle cx="-6" cy="-4" r="2.6" fill="#B8B8C8" stroke="${OL}" stroke-width="1.2"/><path d="M8 1 Q14 4 16 -2" fill="none" stroke="${OL}" stroke-width="1.2"/></g>`;
  // treat bowl
  const left=treatsLeft(P);
  s+=`<g class="bowl${left?' full':''}" transform="translate(${BOWL.x} ${BOWL.y}) scale(1.6)">`;
  for(let k=0;k<Math.min(left,3);k++)s+=`<g class="bfish" style="animation-delay:${-k*.4}s"><g transform="translate(${[-6,5,-1][k]} ${[-9,-10,-14][k]}) rotate(${[-30,25,-80][k]})">${FISH_PATH}</g></g>`;
  s+=`<path d="M-14 -6 L14 -6 L10 4 L-10 4 Z" fill="var(--c2)" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>`;
  if(left>3)s+=`<g transform="translate(15 -12)"><circle r="7" fill="var(--accent)" stroke="${OL}" stroke-width="1.4"/><text y="3.2" text-anchor="middle" style="font:700 8.5px var(--f-body);fill:var(--on-accent)">${left>99?'99':left}</text></g>`;
  s+='</g>';
  const label=night?'לילה בחדר: מיקה ואלפי ישנים':'מיקה במגירה ואלפי על הספה';
  return `<svg class="scene" viewBox="0 0 340 196" role="img" aria-label="${label}">${s}</svg>`;
}

// testing aid: ?tod=night&rain=1 previews a time of day / rain
try{const qs=new URLSearchParams(location.search);if(qs.get('tod'))ST.forceTod=qs.get('tod');if(qs.has('rain'))ST.forceRain=qs.get('rain')==='1'}catch(e){}
try{if(new URLSearchParams(location.search).get('dev')==='art')window.__art={cat,heroArt,walkCat,restCouch,paw}}catch(e){}
