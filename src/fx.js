// ---------- little touches: crunch and purr sounds, buzzes, fish-and-paw confetti ----------
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function noiseBuf(sec){const n=Math.floor(audio.sampleRate*sec),b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return b}
// three quick crunchy bites
function crunch(){if(!ST.sound)return;ensureAudio();if(!audio)return;try{
  for(let k=0;k<3;k++){const t0=audio.currentTime+k*.11;const src=audio.createBufferSource();src.buffer=noiseBuf(.07);
    const bp=audio.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800+Math.random()*900;bp.Q.value=1.4;
    const g=audio.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.35,t0+.006);g.gain.exponentialRampToValueAtTime(.0001,t0+.065);
    src.connect(bp);bp.connect(g);g.connect(audio.destination);src.start(t0);src.stop(t0+.08)}}catch(e){}}
// a soft purr: low rumble pulsing ~24 times a second
function purr(){if(!ST.sound)return;ensureAudio();if(!audio)return;try{
  const t0=audio.currentTime,dur=1.1;const src=audio.createBufferSource();src.buffer=noiseBuf(dur);
  const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;
  const amp=audio.createGain();amp.gain.value=0;const lfo=audio.createOscillator();lfo.frequency.value=24;const depth=audio.createGain();depth.gain.value=.5;lfo.connect(depth);depth.connect(amp.gain);
  const env=audio.createGain();env.gain.setValueAtTime(.0001,t0);env.gain.exponentialRampToValueAtTime(.9,t0+.15);env.gain.setValueAtTime(.9,t0+dur-.3);env.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  src.connect(lp);lp.connect(amp);amp.connect(env);env.connect(audio.destination);src.start(t0);lfo.start(t0);src.stop(t0+dur);lfo.stop(t0+dur)}catch(e){}}
// confetti made of fish, paws and a few hearts
confetti=function(){
  if(reduceMotion)return;const c=document.createElement('canvas');c.className='confetti';document.body.appendChild(c);
  const dpr=devicePixelRatio||1;c.width=innerWidth*dpr;c.height=innerHeight*dpr;const x=c.getContext('2d');x.scale(dpr,dpr);
  const cs=getComputedStyle(document.documentElement);const cols=['--glow','--accent','--good','--c1','--c2'].map(v=>cs.getPropertyValue(v).trim()).filter(Boolean);
  const kinds=['fish','paw','paw','fish','heart','dot'];
  const P=Array.from({length:70},()=>({x:innerWidth/2+(Math.random()-.5)*90,y:innerHeight*.35,vx:(Math.random()-.5)*9,vy:-Math.random()*10-4,r:Math.random()*6.28,vr:(Math.random()-.5)*.2,s:7+Math.random()*6,k:kinds[Math.floor(Math.random()*kinds.length)],c:cols[Math.floor(Math.random()*cols.length)]}));
  const draw=p=>{x.fillStyle=p.c;x.beginPath();const s=p.s;
    if(p.k==='fish'){x.ellipse(0,0,s,s*.55,0,0,7);x.moveTo(s*.8,0);x.lineTo(s*1.6,-s*.6);x.lineTo(s*1.6,s*.6);x.closePath()}
    else if(p.k==='paw'){x.ellipse(0,s*.35,s*.6,s*.48,0,0,7);for(const [a,b] of [[-.62,-.2],[-.22,-.62],[.22,-.62],[.62,-.2]]){x.moveTo(a*s+s*.22,b*s);x.ellipse(a*s,b*s,s*.22,s*.28,0,0,7)}}
    else if(p.k==='heart'){x.moveTo(0,s*.5);x.bezierCurveTo(-s,-.1*s,-s*.5,-s*.9,0,-s*.35);x.bezierCurveTo(s*.5,-s*.9,s,-.1*s,0,s*.5)}
    else x.arc(0,0,s*.35,0,7);
    x.fill()};
  const t0=performance.now();const loop=now=>{const t=now-t0;x.clearRect(0,0,innerWidth,innerHeight);for(const p of P){p.vy+=.26;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.globalAlpha=Math.max(0,1-t/2400);draw(p);x.restore()}if(t<2400)requestAnimationFrame(loop);else c.remove()};requestAnimationFrame(loop);
};
// smooth switch between the two tabs where the browser supports it
function switchTab(t){const go=()=>{ST.tab=t;render();scrollTo(0,0)};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.vt=t==='progress'?'fwd':'back';document.startViewTransition(go)}else go()}

