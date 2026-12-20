const RAW_CFG=window.PIXELBYTE_CONFIG||{}, QS=new URLSearchParams(location.search);
const FALLBACK_QUIPS=[
  ['Just keeping quiet company.','content'],
  ['Remember to unclench your jaw.','happy'],
  ['Take a slow breath whenever you are ready.','content'],
  ['My pixels are feeling very cosy today.','heart']
];
// what he says while the break nag is on: amber = bored, red = furious (editable in config.js phrases.moods)
const FALLBACK_MOODS={"bored": {"nag": ["You have worked {min} minutes. I am so bored. Stand up and stretch. Tap me when done.", "Still going? Riveting. Please take a break. Tap me when you are back.", "I have counted all my pixels. Twice. Break time. Tap me.", "Sigh. Water, stretch, window. Then tap me."], "remarks": ["Sigh. Still here. Still watching.", "I have counted my pixels again.", "Is it break time yet? Asking for me.", "So much typing. So little happening.", "Wake me when you stand up.", "Nothing to see here. Fascinating.", "My eyelids want a break too.", "Bored. Bored. Bored. Bored."], "thanks": ["About time! Thank you for the break.", "Finally, some excitement. Thank you!", "Oh, you came back. That perked me up."]}, "furious": {"nag": ["Okay, that is enough! Take a break right now. Tap me when you have stretched.", "I asked nicely! Stand up now. Then tap me.", "Seriously? Break. Now. Tap me when you are done.", "Do I have to beg? Go stretch! Then tap me!"], "remarks": ["I am not happy about this.", "Ignoring me is a bad idea.", "Stand. Up. Now.", "I am getting really cross.", "Your eyes need a break! Go!", "Hmph. Very annoyed over here.", "Do not make me say it again.", "Break. Now. I mean it."], "thanks": ["Finally! Thank you. Do not make me ask twice.", "Hmph. Thank you. That is better.", "About time. I forgive you."]}};
const CFG={
  breakReminder:{everyMin:45,redAfter:2,repeatEveryMs:300000,...(RAW_CFG.breakReminder||{})},
  themes:{
    white:{color:'#ffffff',rgb:'255,255,255',humSec:9},
    amber:{color:'#ffb000',rgb:'255,176,0',humSec:6},
    red:{color:'#ff4d4d',rgb:'255,77,77',humSec:4},
    ...(RAW_CFG.themes||{})
  },
  timing:{boredomStageMin:15,idleActMinMs:25000,idleActMaxMs:55000,typeMs:38,typePunctMs:160,quipEveryMs:420000,...(RAW_CFG.timing||{})},
  night:{startHour:23,endHour:6,...(RAW_CFG.night||{})},
  weather:{unit:'auto',lat:'',lon:'',refreshMs:1800000,hotC:30,coldC:8,staleMs:5400000,...(RAW_CFG.weather||{})},
  focus:{workMin:25,restMin:5,longRestMin:15,longEvery:4,...(RAW_CFG.focus||{})},
  phrases:{
    quips:(RAW_CFG.phrases&&Array.isArray(RAW_CFG.phrases.quips)&&RAW_CFG.phrases.quips.length)?RAW_CFG.phrases.quips:FALLBACK_QUIPS,
    moods:(()=>{const r=(RAW_CFG.phrases&&RAW_CFG.phrases.moods)||{},o={};for(const k of ['bored','furious']){const m=r[k]||{};o[k]={};for(const s of ['nag','remarks','thanks'])o[k][s]=(Array.isArray(m[s])&&m[s].length)?m[s]:FALLBACK_MOODS[k][s]}return o})()
  }
};

const $=id=>document.getElementById(id), sq=$('sq'), msg=$('msg'), msgT=$('msgt'), cv=$('face'), ctx=cv.getContext('2d'), clk=$('clock'), tmWrap=$('timer-wrap'), tm=$('timer'), hgCv=$('hg'), hgCtx=hgCv.getContext('2d'), chgCv=$('chg'), chgCtx=chgCv.getContext('2d');
const BREAK_MIN=parseFloat(QS.get('break'))||CFG.breakReminder.everyMin;

// Auto-hide UI chrome after 5 seconds of inactivity; ignore sub-10px desktop cursor jitter
let uiTimer=null, lastUiX=-999, lastUiY=-999;
function revealUI(){
  document.body.classList.remove('ui-hidden');
  clearTimeout(uiTimer);
  uiTimer=setTimeout(()=>document.body.classList.add('ui-hidden'),5000);
}
addEventListener('pointerdown',e=>{lastUiX=e.clientX;lastUiY=e.clientY;revealUI()},{passive:true});
addEventListener('pointermove',e=>{
  if(Math.hypot(e.clientX-lastUiX,e.clientY-lastUiY)>=10){
    lastUiX=e.clientX;lastUiY=e.clientY;revealUI();
  }
},{passive:true});
addEventListener('touchstart',revealUI,{passive:true});
addEventListener('keydown',revealUI);
revealUI();

// localStorage short-term memory with debounced writes
// storage keys used to be called hermes-*: carry them over once so his bond and memories are kept
for(const k of ['mem','wx','loc']){try{const o=localStorage.getItem('hermes-'+k);if(o!==null){if(localStorage.getItem('pixelbyte-'+k)===null)localStorage.setItem('pixelbyte-'+k,o);localStorage.removeItem('hermes-'+k)}}catch(e){}}
const MEM_KEY='pixelbyte-mem';
const todayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
let mem={lastSeen:0,todayDate:todayKey(),focusToday:0,totalFocus:0,totalPats:0,totalBops:0,totalPokes:0,totalSwipes:0};
let saveTimer=null;
function loadMem(){
  try{
    const raw=JSON.parse(localStorage.getItem(MEM_KEY));
    if(raw&&typeof raw==='object')mem={...mem,...raw};
  }catch(e){}
  const tk=todayKey();
  if(mem.todayDate!==tk){mem.todayDate=tk;mem.focusToday=0;}
}
function flushMem(){
  clearTimeout(saveTimer);
  saveTimer=null;
  try{
    const tk=todayKey();
    if(mem.todayDate!==tk){mem.todayDate=tk;mem.focusToday=0;}
    mem.lastSeen=Date.now();
    localStorage.setItem(MEM_KEY,JSON.stringify(mem));
  }catch(e){}
}
function saveMem(){
  if(saveTimer)return;
  saveTimer=setTimeout(flushMem,1000);
}
loadMem();
const prevSeen=mem.lastSeen;
flushMem();
setInterval(flushMem,60000);
addEventListener('pagehide',flushMem);

// Synthesised Web Audio API blips and gentle chimes with automatic node cleanup
const AudioCtx=window.AudioContext||window.webkitAudioContext;
let ac=null, lastBlipAt=0;
function unlockAudio(){
  if(!AudioCtx)return null;
  if(!ac)ac=new AudioCtx();
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  return ac;
}
function tone({f1=560,f2=640,type='sine',dur=0.075,gain=0.032,delay=0,filterHz=0}){
  if(!ac||ac.state!=='running')return;
  const t=ac.currentTime+delay;
  const osc=ac.createOscillator();
  const g=ac.createGain();
  let flt=null;
  osc.type=type;
  osc.frequency.setValueAtTime(Math.max(40,f1),t);
  if(f2&&f2!==f1)osc.frequency.exponentialRampToValueAtTime(Math.max(40,f2),t+dur);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(gain,t+Math.min(0.01,dur*0.25));
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  if(filterHz>0){
    flt=ac.createBiquadFilter();
    flt.type='lowpass';
    flt.frequency.setValueAtTime(filterHz,t);
    osc.connect(flt);
    flt.connect(g);
  }else{
    osc.connect(g);
  }
  g.connect(ac.destination);
  osc.onended=()=>{
    try{osc.disconnect()}catch(e){}
    if(flt){try{flt.disconnect()}catch(e){}}
    try{g.disconnect()}catch(e){}
  };
  osc.start(t);
  osc.stop(t+dur+0.015);
}

const sfx={
  blip(expr,force=false){
    if(!force&&(night()||asleep))return;
    const now=performance.now();
    if(!force&&now-lastBlipAt<130)return;
    lastBlipAt=now;
    if(expr==='wide'||expr==='question')tone({f1:470,f2:760,type:'sine',dur:0.085,gain:0.03});
    else if(expr==='heart'||expr==='laugh')tone({f1:580,f2:780,type:'sine',dur:0.08,gain:0.03});
    else if(expr==='angry'||expr==='dizzy')tone({f1:360,f2:240,type:'triangle',dur:0.085,gain:0.028,filterHz:900});
    else if(expr==='sleepy'||expr==='asleep'||expr==='yawn')tone({f1:330,f2:250,type:'sine',dur:0.11,gain:0.02});
    else tone({f1:540,f2:650,type:'sine',dur:0.068,gain:0.026});
  },
  pat(){
    tone({f1:523.25,f2:523.25,type:'sine',dur:0.16,gain:0.035,delay:0});
    tone({f1:659.25,f2:659.25,type:'sine',dur:0.22,gain:0.032,delay:0.075});
  },
  bop(){
    tone({f1:440,f2:230,type:'sine',dur:0.07,gain:0.04,delay:0});
    tone({f1:240,f2:340,type:'sine',dur:0.065,gain:0.03,delay:0.06});
  },
  poke(){
    tone({f1:690,f2:310,type:'triangle',dur:0.085,gain:0.038,delay:0,filterHz:1400});
    tone({f1:380,f2:460,type:'sine',dur:0.06,gain:0.024,delay:0.07});
  },
  irritate(){
    tone({f1:165,f2:125,type:'sawtooth',dur:0.14,gain:0.028,delay:0,filterHz:520});
    tone({f1:150,f2:110,type:'sawtooth',dur:0.16,gain:0.026,delay:0.11,filterHz:480});
  },
  chime(kind){
    if(kind==='start'){
      tone({f1:440,f2:440,type:'sine',dur:0.14,gain:0.03,delay:0});
      tone({f1:587.33,f2:587.33,type:'sine',dur:0.2,gain:0.03,delay:0.09});
    }else if(kind==='rest'){
      tone({f1:587.33,f2:587.33,type:'sine',dur:0.18,gain:0.028,delay:0});
      tone({f1:440,f2:440,type:'sine',dur:0.26,gain:0.026,delay:0.11});
    }else if(kind==='power'){
      tone({f1:392,f2:392,type:'sine',dur:0.12,gain:0.028,delay:0});
      tone({f1:523.25,f2:523.25,type:'sine',dur:0.12,gain:0.028,delay:0.07});
      tone({f1:659.25,f2:659.25,type:'sine',dur:0.18,gain:0.028,delay:0.14});
    }
  }
};

// colour themes: crisp white normally, amber on the first break reminder, red once ignored RED_AFTER times
const RED_AFTER=CFG.breakReminder.redAfter;
const DEFAULT_HUM=(CFG.themes.white&&CFG.themes.white.humSec)||9;
let col='#ffffff', nags=0, humBase=DEFAULT_HUM;
const THEMES={
  white:['#ffffff','255,255,255',DEFAULT_HUM],   // fallback; themes.white in config.js overrides it
  ...Object.fromEntries(Object.entries(CFG.themes).map(([k,v])=>[k,[v.color,v.rgb,v.humSec]]))
};
function drawChgIcon(){
  const art=[
    '................',
    '.############...',
    '.#....##....#...',
    '.#...###....###.',
    '.#..######..###.',
    '.#....###...#...',
    '.#....##....#...',
    '.############...',
    '................'
  ];
  chgCtx.clearRect(0,0,16,9);
  chgCtx.fillStyle=col;
  for(let y=0;y<9;y++)for(let x=0;x<16;x++)if(art[y][x]==='#')chgCtx.fillRect(x,y,1,1);
}
function drawHgIcon(){
  const art=[
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
    '...#.#...',
    '..#...#..',
    '.#..#..#.',
    '.#######.',
    '#########'
  ];
  hgCtx.clearRect(0,0,9,10);
  hgCtx.fillStyle=col;
  for(let y=0;y<10;y++)for(let x=0;x<9;x++)if(art[y][x]==='#')hgCtx.fillRect(x,y,1,1);
}
function setTheme(n){
  const [c,r,h]=THEMES[n]||THEMES.white, st=document.documentElement.style;
  col=c; humBase=h; st.setProperty('--c',c); st.setProperty('--rgb',r); st.setProperty('--hum',h+'s');
  drawChgIcon();
  drawHgIcon();
}
setTheme('white');

// top-left live clock
function updateClock(){
  clk.textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
}
updateClock();
setInterval(updateClock,1000);

// 16x9 pixel faces: eyes only (no mouth), in the style of the pixel-robot emoji sheet. Eyes fill rows 1-7 (columns 2-13) so the face is centred. '' = blank row.
const F={
 happy:['','...###....###...','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','...###....###...'],
 content:['','','...###....###...','..##.##..##.##..','..#...#..#...#..','..#...#..#...#..'],
 wink:['','...###..........','..#####.........','..#####...###...','..#####..##.##..','..#####..#...#..','..#####..#...#..','...###..........'],
 wide:['...###....###...','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','...###....###...'],
 angry:['','','..##........##..','..####....####..','..#####..#####..','..#####..#####..','..#####..#####..','...###....###...'],
 laugh:['','','...###....###...','..#####..#####..','..##.##..##.##..','..##.##..##.##..','..##.##..##.##..'],
 heart:['','...#.#....#.#...','..#####..#####..','..#####..#####..','..#####..#####..','...###....###...','....#......#....'],
 question:['','......####......','.....##..##.....','.........##.....','........##......','.......##.......','','.......##.......'],
 battery:['','.############...','.#..........#...','.#.##.......###.','.#.##.......###.','.#..........#...','.############...'],
 chat:['','..############..','.#............#.','.#...#..#..#..#.','.#............#.','..############..','....##..........','...#............'],
 sleepy:['','','','','..#####..#####..','..#####..#####..','...###....###...'],
 asleep:['','','','..#...#..#...#..','..##.##..##.##..','...###....###...'],
 yawn:['','','..##........##..','...##......##...','....##....##....','...##......##...','..##........##..'],
 sneeze:['','..##........##..','...##......##...','....##....##....','.....##..##.....','....##....##....','...##......##...','..##........##..'],
 whistle:['...###....###...','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','..#####..#####..','...###....###...'],
 dizzy:['','..#...#..#...#..','..##.##..##.##..','...###....###...','....#......#....','...###....###...','..##.##..##.##..','..#...#..#...#..'],
 bored:['','','','..#####..#####..','..#####..#####..','..#####..#####..','...###....###...'],
 furious:['','..#..........#..','..##........##..','..###......###..','..####....####..','..#####..#####..','..#####..#####..','...###....###...']
};
const NAMES=Object.keys(F), BLINK=new Set(['happy','wide','wink','angry','bored']);
const pad=r=>{r=r.slice();while(r.length<9)r.push('');return r.map(s=>s.padEnd(16,'.'))};

let face='happy', prev=pad(F.happy), t0=0, blink=false, gx=0, gy=0, crossEye=false, pokedEye=null, pokeTimer=null, acting=false, flying=false, asleep=false, tracking=false, trackTimer=null, lastTouch=Date.now(), W8=null;
const BORED=parseFloat(QS.get('bored'))||CFG.timing.boredomStageMin;
const EYES=new Set(['happy','content','wide','wink','angry','sleepy','bored','furious','whistle']);
const EY=1; // first row of the big eye block (eyes occupy rows 1-7)
function curRows(){
  let r=pad(F[face]);
  if(blink&&BLINK.has(face))r=r.map((s,i)=>i===4?'..#####..#####..':'.'.repeat(16));
  if(pokedEye){
    const left=pokedEye==='left';
    const w=left?['..##....','...##...','....##..','.....##.','....##..','...##...','..##....']:['....##..','...##...','..##....','.##.....','..##....','...##...','....##..'];
    for(let k=0;k<7;k++)r[EY+k]=left?w[k]+r[EY+k].slice(8):r[EY+k].slice(0,8)+w[k];
  }
  return r;
}
function setFace(n,silent=false){
  if(!F[n])n=n==='peaceful'?'asleep':'content'; // unknown names (e.g. 'peaceful' in the phrase list) must never crash the draw loop
  if(n===face)return;
  prev=curRows();
  face=n;
  t0=performance.now();
  if(!silent)sfx.blip(n);
}

// Electronic EVE-style "blip" transition at 60fps; dirty-checked 10fps when idle; paused when hidden
let lastDraw=0, lastFrameSig='';
function draw(now){
  if(document.hidden){
    requestAnimationFrame(draw);
    return;
  }
  const dt=now-t0;
  const inBlip=dt<105;
  if(!inBlip&&now-lastDraw<95){
    requestAnimationFrame(draw);
    return;
  }
  const oy=(!busy&&!acting&&Math.sin(now/1700)>.35)?1:0;
  const sig=inBlip?'':`${col}|${face}|${blink?1:0}|${gx}|${gy}|${crossEye?1:0}|${pokedEye||''}|${oy}`;
  if(sig&&sig===lastFrameSig){
    lastDraw=now;
    requestAnimationFrame(draw);
    return;
  }
  lastFrameSig=sig;
  lastDraw=now;

  const nb=curRows(), ew=EYES.has(face);
  ctx.clearRect(0,0,16,9); ctx.fillStyle=col;
  for(let y=0;y<9;y++){
    let rowStr=nb[y];
    if(inBlip){
      if(dt<32){ // old face collapses to a line through the middle
        if(y!==4)continue;
        rowStr=Array.from({length:16},(_,x)=>prev.some(p=>p[x]==='#')?'#':'.').join('');
      }else if(dt<56)continue;
      else if(dt<82&&(y<3||y>5))continue; // new face grows out from the middle
    }
    for(let x=0;x<16;x++){
      if(rowStr[x]==='#'){
        const ox=ew?(crossEye?(x<8?1:-1):gx):0;
        ctx.fillRect(x+ox,y+(ew?gy:0)+oy,1,1);
      }
    }
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

// layout: square sized by the shorter screen side, face scaled in whole pixels
function fit(){
  const W=innerWidth, H=innerHeight, s=Math.floor(Math.min(W,H)*.94);
  // The eyes span 12 pixel columns: grow them until they sit 48px from each screen edge. In landscape the height is the limit,
  // so grow them until the face, a 32px gap and two lines of text just fit on screen.
  const fs=Math.min(24,Math.max(16,s/16)), cy=(H-s)/2+s*.46;   // text size, and the screen y of the face centre
  const kb=Math.max(1,Math.min(
    Math.floor((W-96)/12),                          // 48px side margins
    Math.floor(W/16),                               // canvas never wider than the screen
    Math.floor((cy-16)/4.5),                        // top of the face stays on screen
    Math.floor((H-16-cy-32-2*fs*1.25)/4.5)));       // face + 32px gap + two lines of text fit
  sq.style.setProperty('--s',s+'px');
  sq.style.setProperty('--bw',16*kb+'px');
  sq.style.setProperty('--bh',9*kb+'px');
}
addEventListener('resize',fit); fit();

const wait=ms=>new Promise(r=>setTimeout(r,ms)), pick=a=>a[Math.floor(Math.random()*a.length)];
const hum=s=>document.documentElement.style.setProperty('--hum',s+'s');
const night=()=>{const h=new Date().getHours(),{startHour:a,endHour:b}=CFG.night;return h>=a||h<b};
let ph='off'; // focus phase: off | work | rest
const base=()=>ph==='work'?'angry':ph==='rest'?'content':night()?'asleep':pending&&nags>RED_AFTER?'furious':pending&&nags>0?'bored':'happy';

// reactive eye tracking within a close proximity zone around the avatar
function clearTrack(){
  tracking=false;
  clearTimeout(trackTimer);
  if(!flying&&!crossEye){gx=0;gy=0;}
}
function trackPointer(clientX,clientY){
  if(flying||asleep||night()||crossEye)return;
  const r=cv.getBoundingClientRect();
  const cx=r.left+r.width/2, cy=r.top+r.height/2;
  const dx=clientX-cx, dy=clientY-cy;
  const prox=Math.max(220,sq.clientWidth*0.75);
  if(Math.hypot(dx,dy)<=prox){
    tracking=true;
    const deadX=r.width*0.18, deadY=r.height*0.18;
    gx=dx>deadX?1:dx<-deadX?-1:0;
    gy=dy>deadY?1:dy<-deadY?-1:0;
    clearTimeout(trackTimer);
    trackTimer=setTimeout(clearTrack,2400);
  }else if(tracking){
    clearTrack();
  }
}
addEventListener('pointerleave',clearTrack);

// idle life: varied blinks, eye wander, small acts
(async function blinker(){for(;;){await wait(2500+Math.random()*3500);if(document.hidden||pokedEye)continue;const r=Math.random(),n=r<.2?2:1,d=r>.85?420:120;
  for(let i=0;i<n;i++){blink=true;await wait(d);blink=false;if(i<n-1)await wait(140)}}})();
(async function look(){for(;;){await wait(4000+Math.random()*4000);if(document.hidden||flying||tracking||crossEye||pokedEye)continue;
  [gx,gy]=pick([[-1,0],[1,0],[0,-1],[-1,-1],[1,-1]]);await wait(1100);if(!flying&&!tracking&&!crossEye)gx=gy=0}})();
const jolt=()=>{sq.classList.remove('bump');void sq.offsetWidth;sq.classList.add('bump')};
function floaty(t,xPct,yPct){const f=document.createElement('div');f.className='fl';f.textContent=t;
  f.style.left=xPct||`calc(50% + var(--bw)/2 + ${Math.random()*6}%)`;f.style.top=yPct||`calc(46% - var(--bh)/2 + var(--bh)*0.1 + ${Math.random()*10}%)`;
  sq.appendChild(f);setTimeout(()=>f.remove(),2300)}
async function act(seq){
  if(busy||acting||night()||pending)return; acting=true;
  for(const [f,ms,fn] of seq){if(busy)break;setFace(f);fn&&fn();await wait(ms)}
  if(!busy)setFace(base()); acting=false;
}
function flyAct(){
  if(busy||acting||night()||pending)return; acting=flying=true;
  const S=sq.clientWidth, el=document.createElement('div'); el.className='fly'; sq.appendChild(el);
  let x=Math.random()<.5?-.05*S:1.05*S, y=Math.random()*S*.6, wp=[S/2,S/2], t=0, caught=false, last=performance.now();
  const end=last+9000;
  (function step(now){
    const dt=Math.min(.05,(now-last)/1000); last=now;
    if(busy||now>end){el.remove();flying=acting=false;gx=gy=0;if(!busy&&!night())setFace(base());return}
    t-=dt; if(t<=0){t=.5+Math.random()*.6;wp=(now>end-6000&&Math.random()<.5)?[S/2+(Math.random()-.5)*S*.35,S/2+(Math.random()-.5)*S*.3]:[Math.random()*S,Math.random()*S]}
    if(now>end-1500)wp=[x<S/2?-.1*S:1.1*S,y];
    x+=(wp[0]-x)*dt*1.8+Math.sin(now/50)*.6; y+=(wp[1]-y)*dt*1.8+Math.cos(now/45)*.6;
    const dx=x-S/2, dy=y-S*.46;
    gx=dx>S*.12?1:dx<-S*.12?-1:0; gy=dy<-S*.12?-1:dy>S*.12?1:0;
    if(!caught&&Math.hypot(dx,dy)<S*.12){caught=true;setFace('wide');setTimeout(()=>{if(!busy)setFace('angry')},350);setTimeout(()=>{if(!busy)setFace('happy')},1100)}
    el.style.transform=`translate(${x}px,${y}px)`;
    requestAnimationFrame(step);
  })(last);
}
async function humSpot(){
  const hb=$('hum'), fr0=cv.getBoundingClientRect(), r0=hb.getBoundingClientRect();
  if(busy||acting||night()||pending||r0.top+r0.height/2>fr0.top+fr0.height/2)return;
  acting=flying=true; let seen=false; const end=performance.now()+11000;
  try{ while(performance.now()<end&&!busy){
    const r=hb.getBoundingClientRect(), fr=cv.getBoundingClientRect(), by=r.top+r.height/2, fy=fr.top+fr.height/2;
    gy=by<fy-fr.height?-1:by>fy+fr.height*.2?1:0; gx=0;
    if(by>fy+fr.height*1.2){seen=true;break}
    await wait(60)}
  }finally{gx=gy=0;flying=acting=false}
  if(seen&&!busy)humReact();
}
const ACTS={
  wink:()=>act([['wink',900]]),
  yawn:()=>act([['content',500],['yawn',2200],['content',600]]),
  sneeze:()=>act([['wide',600],['sneeze',900,()=>{jolt();floaty('achoo!')}]]),
  whistle:()=>act([['whistle',3200,()=>[0,700,1400].forEach(t=>setTimeout(()=>floaty('la~'),t))]]),
  fly:flyAct, humspot:humSpot,
  rain:rainAct,
  sweat:()=>act([['sleepy',3600,()=>[0,1300].forEach(t=>setTimeout(()=>{const d=document.createElement('div');d.className='sweat';
    d.style.left='calc(50% + var(--bw)/2 - 4%)';d.style.top='calc(46% - var(--bh)/2 + var(--bh)*1/9)';sq.appendChild(d);setTimeout(()=>d.remove(),2300)},t))],['happy',300,()=>floaty('phew')]]),
  shiver:()=>act([['content',3000,()=>{cv.classList.add('shiver');floaty('brrr');setTimeout(()=>cv.classList.remove('shiver'),3000)}]]),
  sigh:()=>act([['sleepy',600],['content',1400,()=>floaty('*sigh*')]]),
  droop:()=>act([['sleepy',4000]]),
  nod:()=>act([['sleepy',1500],['asleep',5000,()=>{asleep=true;[0,1200,2400].forEach(t=>setTimeout(()=>floaty('z'),t))}]]).then(()=>{asleep=false}),
  stretch:()=>act([['content',1800,()=>{cv.classList.add('stretch');setTimeout(()=>cv.classList.remove('stretch'),1800)}]])
};
function idleAct(){
  setTimeout(idleAct,CFG.timing.idleActMinMs+Math.random()*(CFG.timing.idleActMaxMs-CFG.timing.idleActMinMs));
  if(document.hidden||busy||acting||night()||pending||ph!=='off')return;
  const h=new Date().getHours(), yw=h<10?.5:h<13?1:h<15?3:h<18?2.5:3;
  const st=Math.floor((Date.now()-lastTouch)/60000/BORED);
  const W=[['wink',3],['whistle',2],['stretch',2],['sneeze',1],['yawn',yw],['fly',1.5],['humspot',1],['sigh',st>=1?2:0],['droop',st>=2?2:0],['nod',st>=3?3:0],['rain',W8&&W8.rain?2:0],['sweat',W8&&W8.hot?2:0],['shiver',W8&&W8.cold?2:0]];
  let r=Math.random()*W.reduce((a,b)=>a+b[1],0);
  for(const [n,w] of W){if((r-=w)<=0){ACTS[n]();break}}
}
setTimeout(idleAct,20000);

// typewriter: pixelByte stays centred while text appears below him
let tok=0, busy=false;
// speech size: 24px for short lines shrinking to 16px for long ones (never outside 16-24)
function msgSize(t){
  const sv=parseFloat(sq.style.getPropertyValue('--s'))||360;
  const byLen=24-8*Math.min(1,Math.max(0,(t.length-40)/70));
  return Math.round(Math.max(16,Math.min(24,byLen,sv/16)));
}
async function say(text,f='happy',hold=5000,silentFace=false){
  const my=++tok; busy=true; setFace(f,silentFace); msg.style.fontSize=msgSize(text)+'px'; msg.style.opacity=1; msgT.textContent=''; msg.classList.add('on');
  for(const ch of text){
    if(my!==tok)return; msgT.textContent+=ch;
    await wait(/[.,!?]/.test(ch)?CFG.timing.typePunctMs:CFG.timing.typeMs);
  }
  await wait(hold);
  if(my!==tok)return; msg.style.opacity=0; msg.classList.remove('on'); await wait(500);
  if(my!==tok)return; msgT.textContent=''; msg.style.opacity=1; setFace(base()); busy=false;
}

// dim at night
const dimCheck=()=>document.body.classList.toggle('dim',night());
setInterval(dimCheck,30000); dimCheck();

// built-in quips
const Q=CFG.phrases.quips;

// weather (Open-Meteo, no key)
const UNIT=(QS.get('unit')||(CFG.weather.unit==='auto'?(/^en-US/.test(navigator.language)?'f':'c'):CFG.weather.unit)).toLowerCase();
try{W8=JSON.parse(localStorage.getItem('pixelbyte-wx'))}catch(e){}
function getLoc(){return new Promise((res,rej)=>{
  const la=QS.get('lat')||CFG.weather.lat,lo=QS.get('lon')||CFG.weather.lon; if(la&&lo)return res([+la,+lo]);
  try{const c=JSON.parse(localStorage.getItem('pixelbyte-loc'));if(c)return res(c)}catch(e){}
  if(!navigator.geolocation)return rej();
  navigator.geolocation.getCurrentPosition(p=>{const c=[p.coords.latitude,p.coords.longitude];try{localStorage.setItem('pixelbyte-loc',JSON.stringify(c))}catch(e){}res(c)},rej,{timeout:20000})})}
const wxDesc=(k,day)=>k===0?(day?'sunny':'clear'):k<=2?'partly cloudy':k===3?'cloudy':k<=48?'foggy':k<=57?'drizzly':k<=67?'rainy':k<=77||k===85||k===86?'snowy':k<=82?'showery':'stormy';
let wxHinted=false;
async function loadWeather(){
  try{
    const [la,lo]=await getLoc();
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(2)}&longitude=${lo.toFixed(2)}&current=temperature_2m,weather_code,is_day&temperature_unit=${UNIT==='f'?'fahrenheit':'celsius'}`);
    const c=(await r.json()).current, t=Math.round(c.temperature_2m), tc=UNIT==='f'?(t-32)*5/9:t, k=c.weather_code;
    W8={t,desc:wxDesc(k,c.is_day),rain:(k>=51&&k<=67)||(k>=80&&k<=82)||k>=95,snow:(k>=71&&k<=77)||k===85||k===86,hot:tc>=CFG.weather.hotC,cold:tc<=CFG.weather.coldC,at:Date.now()};
    try{localStorage.setItem('pixelbyte-wx',JSON.stringify(W8))}catch(e){}
  }catch(e){
    if(!W8&&!wxHinted){wxHinted=true;setTimeout(()=>{if(!busy)say("I cannot find the weather. Allow my location, or add lat and lon to my address!",'question',7000)},9000)}
  }
}
loadWeather(); setInterval(loadWeather,CFG.weather.refreshMs);
function wxLine(){
  if(!W8)return null;
  let t=`It is ${W8.t} degrees and ${W8.desc}.`;
  t+=W8.rain?" Take an umbrella!":W8.snow?" Bundle up, it is snowing!":W8.hot?" Stay cool and hydrated!":W8.cold?" Wrap up warm!":"";
  if(Date.now()-W8.at>CFG.weather.staleMs)t+=" (as of "+new Date(W8.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+")";
  return [t,W8.rain?'wide':W8.snow?'heart':'happy'];
}
function rainAct(){
  if(busy||acting||night()||pending)return; acting=flying=true; gy=-1;
  for(let i=0;i<28;i++){const d=document.createElement('div');d.className='drop';d.style.left=Math.random()*100+'%';d.style.animationDelay=Math.random()*3+'s';sq.appendChild(d);setTimeout(()=>d.remove(),6500)}
  setTimeout(()=>{gy=0;cv.classList.add('shiver');setTimeout(()=>cv.classList.remove('shiver'),500)},5500);
  setTimeout(()=>{gx=gy=0;flying=acting=false;if(!busy)setFace(base())},6200);
}

let isCharging=false;
let step=0; // rotation: quip, weather, quip, quip
async function quip(){
  if(document.hidden||busy||acting||night()||ph!=='off')return;
  if(pending&&nags>0){ // bored or furious: chatter matches the mood (no cheerful lines or weather)
    const red=nags>RED_AFTER;
    say(pick(CFG.phrases.moods[red?'furious':'bored'].remarks),red?'furious':'bored',5500);
    return;
  }
  const k=step++%4, wl=k===1?wxLine():null, pf=pending?base():null; // while he is bored or furious, remarks keep that face
  if(wl)say(wl[0],pf||wl[1],5500);
  else{
    if(document.hidden||busy||acting||night()||ph!=='off')return;
    const [t,f]=pick(Q);say(t,pf||f,5000)
  }
}
setInterval(quip,CFG.timing.quipEveryMs);

// break reminders
let lastBreak=Date.now(), pending=false, lastNag=0;
setInterval(()=>{
  const now=Date.now();
  if(night()||ph!=='off')return;
  if(!pending&&now-lastBreak>=BREAK_MIN*60000){pending=true;lastNag=0}
  if(pending&&now-lastNag>=CFG.breakReminder.repeatEveryMs){lastNag=now;nags++;const red=nags>RED_AFTER;setTheme(red?'red':'amber');
    const pool=CFG.phrases.moods[red?'furious':'bored'].nag, i=red?nags-RED_AFTER-1:nags-1;
    say(pool[i%pool.length].replace('{min}',Math.round(BREAK_MIN)),red?'furious':'bored',20000)}
},5000);

// tapping him ends the break nag; his thanks match the mood he was in
function ackBreak(){
  const red=nags>RED_AFTER;
  pending=false;nags=0;setTheme('white');lastBreak=Date.now();saveMem();sfx.pat();
  say(pick(CFG.phrases.moods[red?'furious':'bored'].thanks),red?'content':'happy',6000,true);
}

// focus timer: double-tap anywhere except the face to start/stop. Quiet reset when work finishes.
const FOCUS=+QS.get('focus')||CFG.focus.workMin, REST=+QS.get('rest')||CFG.focus.restMin, LONG=CFG.focus.longRestMin;
let phEnd=0, done=0, halfSaid=false, minSaid=false;
function startFocus(){
  ph='work'; phEnd=Date.now()+FOCUS*60000; halfSaid=minSaid=false; pending=false; nags=0; sq.classList.remove('quiet'); setTheme('white'); lastBreak=Date.now();
  tm.textContent=String(FOCUS).padStart(2,'0')+':00';
  tmWrap.classList.add('on');
  saveMem();
  sfx.chime('start');
  say(`Focus mode for ${FOCUS} minutes. I will keep quiet watch.`,'content',3500,true);
}
function stopFocus(){
  ph='off'; tmWrap.classList.remove('on'); sq.classList.remove('quiet');
  saveMem();
  say("Did we chase a new thought? No rush at all.",'question',3200);
}
function endWork(){
  done++;
  mem.focusToday++;
  mem.totalFocus++; lifeEvent('focus');
  saveMem();
  const long=done%CFG.focus.longEvery===0, m=long?LONG:REST;
  ph='rest'; phEnd=Date.now()+m*60000; sq.classList.add('quiet');
  tm.textContent=String(m).padStart(2,'0')+':00';
  tmWrap.classList.add('on');
  sfx.chime('rest');
  const note=long?" You earned a longer pause.":` Session ${mem.focusToday} complete today.`;
  say(`Time to breathe. Take ${m} minutes to rest.${note}`,'sleepy',5500,true);
}
function endRest(){
  ph='off'; lastBreak=Date.now(); tmWrap.classList.remove('on'); sq.classList.remove('quiet');
  saveMem();
  sfx.chime('start');
  say("Rest complete. Double-tap outside my face whenever you wish to focus again.",'content',5000,true);
}
setInterval(()=>{
  if(ph==='off')return;
  const left=Math.max(0,phEnd-Date.now()), m=Math.floor(left/60000), sec=Math.floor(left%60000/1000);
  tm.textContent=String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0'); tmWrap.classList.add('on');
  if(ph==='work'){
    if(!halfSaid&&left<=FOCUS*30000){halfSaid=true;say("Halfway there. Steady and calm.",'content',3000)}
    if(!minSaid&&left<=60000&&FOCUS>3){minSaid=true;say("One minute left. Almost time to breathe.",'content',3000)}
    if(left===0)endWork();
  }else if(left===0)endRest();
},1000);

// Direct interactions:
// 1) Tapping crown/forehead -> warm patting reaction + soft chime
// 2) Tapping left or right eye -> squeezes that specific eye shut + chirp
// 3) Tapping nose bridge -> playful nose bop reaction + boop tone
// 4) Swiping vigorously on his face -> irritated reaction + muted buzz
// 5) Double-tap anywhere except the face -> Pomodoro focus timer toggle
// 6) Long-press -> face preview
let pats=[], bops=[], pokes=[], swipes=[], lp, did=false, idx=0;
let isDown=false, downX=0, downY=0, lastX=0, lastY=0, lastMoveT=0;
let moved=false, swiped=false, faceSwipeDist=0, reversals=0, lastDirX=0, lastDirY=0, maxSpeed=0;

function clearPoke(){
  clearTimeout(pokeTimer);
  pokeTimer=null;
  if(pokedEye){
    prev=curRows();
    pokedEye=null;
    t0=performance.now();
  }
}

function resetActState(){
  acting=false; flying=false;
  clearPoke();
  cv.classList.remove('pat','boop','poke-l','poke-r','shiver','squirm');
  void cv.offsetWidth;
}

function patHead(){
  resetActState();
  const n=Date.now(); pats=pats.filter(t=>n-t<6000); pats.push(n);
  mem.totalPats++; lifeEvent('pat');
  saveMem();
  sfx.pat();
  crossEye=false; gx=0; gy=-1;
  cv.classList.add('pat');
  floaty('*','calc(50% - 14%)','calc(46% - var(--bh)/2 - 4%)');
  floaty('*','calc(50% + 12%)','calc(46% - var(--bh)/2 - 6%)');
  setTimeout(()=>{if(!flying&&!tracking)gy=0},1200);
  const f=pats.length>=3?'heart':'content';
  const milestone=mem.totalPats===10||mem.totalPats%25===0;
  const line=milestone
    ?`That is ${mem.totalPats} pats now. I am keeping count.`
    :pats.length>=3
      ?"Mmm, so warm and soothing. Thank you."
      :pick(["That feels nice.","Gentle pats. My pixels are happy.","Mmm, thank you for the pat.","Hehe, soft and calm."]);
  say(line,f,3000,true);
}

function pokeEye(side){
  resetActState();
  const n=Date.now(); pokes=pokes.filter(t=>n-t<6000); pokes.push(n);
  mem.totalPokes++;
  saveMem();
  sfx.poke();
  crossEye=false; gx=0; gy=0;
  pokedEye=side;
  t0=performance.now();
  cv.classList.add(side==='left'?'poke-l':'poke-r');
  floaty('ow!',side==='left'?'calc(50% - var(--bw)/2 - 6%)':'calc(50% + var(--bw)/2 + 2%)','calc(46% - var(--bh)*0.25)');
  pokeTimer=setTimeout(clearPoke,1800);
  const line=pokes.length>=3
    ?"Hey! Quit poking my visor, my pixels are watering."
    :pick(["Ow! Right in the eye!","Hey! Watch the glass.","Eep! That is my eye.","Ow, easy on the visor!"]);
  say(line,'wide',2800,true);
}

function bopNose(){
  resetActState();
  const n=Date.now(); bops=bops.filter(t=>n-t<5000); bops.push(n);
  mem.totalBops++;
  saveMem();
  sfx.bop();
  crossEye=true; gx=0; gy=0;
  cv.classList.add('boop');
  floaty('boop!','calc(50% + 4%)','calc(46% - 4%)');
  setTimeout(()=>{crossEye=false},520);
  const line=bops.length>=3
    ?"Bop bop bop! My nose pixel is tingling."
    :pick(["Boop! Right on my nose.","Bop. Oh, that tickled!","Hey! You got my nose.","Boop! Caught me off guard."]);
  say(line,'wide',2800,true);
}

function irritate(){
  resetActState();
  crossEye=false; gx=0; gy=0;
  const n=Date.now(); swipes=swipes.filter(t=>n-t<8000); swipes.push(n);
  mem.totalSwipes++;
  saveMem();
  sfx.irritate();
  jolt();
  cv.classList.add('shiver');
  setTimeout(()=>cv.classList.remove('shiver'),900);
  hum(1.5); setTimeout(()=>hum(humBase),2600);
  const f=swipes.length>=3?'dizzy':'angry';
  const line=swipes.length>=3
    ?"Stop scrubbing my face! My pixels are all dizzy!"
    :swipes.length===2
      ?"Hey! Easy on the glass, you are ruffling my scanlines."
      :pick(["Hey! Watch the visor!","Whoa, too fast! Do not rub my face.","Hey! That irritates my pixels.","Easy! I am already clean."]);
  say(line,f,3200,true);
}

function isOnFace(x,y){
  const r=cv.getBoundingClientRect();
  const nx=(x-r.left)/r.width;
  const ny=(y-r.top)/r.height;
  return nx>=-0.12&&nx<=1.12&&ny>=-0.28&&ny<=1.08;
}

function handleFaceTap(x,y){
  if(pending){ackBreak();return}
  if(asleep){asleep=false;jolt();say("Oh! I was just resting my pixels.",'wide',3500);return}
  const r=cv.getBoundingClientRect();
  const nx=(x-r.left)/r.width;
  const ny=(y-r.top)/r.height;
  // Forehead (rows above the eyes): pat
  if(nx>=-0.12&&nx<=1.12&&ny>=-0.28&&ny<0.14){patHead();return}
  // Eyes (left / right) and the gap between them (nose)
  if(ny>=0.14&&ny<0.86){
    if(nx>=-0.05&&nx<0.43){pokeEye('left');return}
    if(nx>0.57&&nx<=1.05){pokeEye('right');return}
    if(nx>=0.43&&nx<=0.57)bopNose();
    return;
  }
  // Just below the eyes: tickle (life.js)
  if(nx>=-0.05&&nx<=1.05&&ny>=0.86&&ny<=1.08)tickle(nx<.5?'L':'R');
}

function isNearFace(x,y){
  const r=cv.getBoundingClientRect();
  const mx=r.width*0.18, my=r.height*0.22;
  return x>=r.left-mx&&x<=r.right+mx&&y>=r.top-my&&y<=r.bottom+my;
}

addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  unlockAudio();
  lastTouch=Date.now();
  isDown=true; did=false; moved=false; swiped=false;
  downX=lastX=e.clientX; downY=lastY=e.clientY; lastMoveT=performance.now();
  faceSwipeDist=0; reversals=0; lastDirX=0; lastDirY=0; maxSpeed=0;
  clearTimeout(lp);
  lp=setTimeout(()=>{
    if(!moved&&!swiped){
      did=true;
      idx=(idx+1)%NAMES.length;
      say(NAMES[idx],NAMES[idx],2500);
    }
  },650);
  wake();
});

addEventListener('pointermove',e=>{
  const now=performance.now();
  if(!swiped)trackPointer(e.clientX,e.clientY);
  if(!isDown)return;
  const dx=e.clientX-lastX, dy=e.clientY-lastY;
  const stepDist=Math.hypot(dx,dy);
  const totalDisp=Math.hypot(e.clientX-downX,e.clientY-downY);
  if(totalDisp>10){
    moved=true;
    clearTimeout(lp);
  }
  if(!swiped&&(isNearFace(e.clientX,e.clientY)||isNearFace(lastX,lastY))){
    const dt=Math.max(1,now-lastMoveT);
    const speed=stepDist/dt;
    if(speed>maxSpeed)maxSpeed=speed;
    faceSwipeDist+=stepDist;
    const dirX=Math.abs(dx)>5?Math.sign(dx):0;
    const dirY=Math.abs(dy)>5?Math.sign(dy):0;
    if((dirX&&lastDirX&&dirX!==lastDirX)||(dirY&&lastDirY&&dirY!==lastDirY))reversals++;
    if(dirX)lastDirX=dirX;
    if(dirY)lastDirY=dirY;
    const fw=cv.getBoundingClientRect().width||160;
    const fastFlick=faceSwipeDist>=fw*0.55&&maxSpeed>=0.65;
    const vigorousRub=reversals>=2&&faceSwipeDist>=fw*0.75&&maxSpeed>=0.45; // slow strokes are tickles, not rubs
    if(fastFlick||vigorousRub){
      swiped=true;
      irritate();
    }
  }
  tickleMove(e.clientX,e.clientY,stepDist/Math.max(1,now-lastMoveT));
  lastX=e.clientX; lastY=e.clientY; lastMoveT=now;
});

let tapT=0, tapTimer;
function endPointer(e){
  if(e.pointerType==='mouse'&&e.button!==0)return;
  unlockAudio();
  isDown=false;
  clearTimeout(lp);
  if(did||swiped||moved)return;
  const tx=downX, ty=downY;
  if(isOnFace(tx,ty)){
    clearTimeout(tapTimer);
    tapT=0;
    handleFaceTap(tx,ty);
    return;
  }
  const n=Date.now();
  if(n-tapT<300){
    clearTimeout(tapTimer);
    tapT=0;
    ph==='work'?stopFocus():startFocus();
    return;
  }
  tapT=n;
  tapTimer=setTimeout(()=>{
    if(pending)ackBreak();
  },300);
}
addEventListener('pointerup',endPointer);
addEventListener('pointercancel',()=>{isDown=false;clearTimeout(lp)});

// stay awake + persistent BatteryManager reference + upper-right blinking battery icon
let wakeSentinel=null, batteryRef=null;
async function wake(){
  if(wakeSentinel&&!wakeSentinel.released)return;
  try{wakeSentinel=await navigator.wakeLock.request('screen')}catch(e){}
}
function syncVisibility(){
  const hidden=!!document.hidden;
  document.body.classList.toggle('paused',hidden);
  if(hidden)flushMem();
  else{lastFrameSig='';wake();}
}
document.addEventListener('visibilitychange',syncVisibility);
syncVisibility();

function syncCharging(charging){
  isCharging=!!charging;
  chgCv.classList.toggle('on',isCharging);
  if(isCharging)drawChgIcon();
}
let fullSaid=false;
// plugged in and at 100%: tell the person once per charge, so the phone is not left sitting full
function checkFull(b){
  if(b.charging&&b.level>=1){
    if(fullSaid||document.hidden||night())return;
    fullSaid=true;
    say(pick(["I am fully charged! You can unplug me now.","100 percent! Full battery, happy pixels. Unplug me whenever you like."]),'heart',7000,true);
  }else if(!b.charging||b.level<.95)fullSaid=false;
}
if(navigator.getBattery){
  navigator.getBattery().then(b=>{
    batteryRef=b;
    syncCharging(b.charging);
    setInterval(()=>checkFull(b),60000);
    b.onchargingchange=()=>{
      syncCharging(b.charging);
      if(!b.charging)fullSaid=false;
      if(b.charging)sfx.chime('power');
      say(b.charging?"Mmm, warm power. Thank you.":"Unplugged. Ready to wander wherever you go.",b.charging?'content':'wide',4000,b.charging);
    };
    b.onlevelchange=()=>{if(!b.charging&&b.level<.2)say("I am getting a little sleepy. Could we plug in soon?",'battery',6000);checkFull(b)};
  }).catch(()=>{});
}

// wake-up greeting using localStorage memory
function bootGreeting(){
  if(night())return["Zzz...",'asleep'];
  const h=new Date().getHours();
  const awayMin=prevSeen?(Date.now()-prevSeen)/60000:0;
  if(prevSeen&&awayMin>=720)return["Welcome back. It has been a quiet while since you were last here.",'content'];
  if(prevSeen&&awayMin>=180)return["Welcome back to the desk. Ready whenever you are.",'happy'];
  if(prevSeen&&awayMin>=15&&mem.focusToday>0){
    const s=mem.focusToday===1?'session':'sessions';
    return[`Welcome back. You have finished ${mem.focusToday} focus ${s} today.`,'content'];
  }
  if(h<12)return["Good morning. pixelByte is awake and keeping watch.",'happy'];
  if(h<18)return["Good afternoon. Hope your day feels calm.",'happy'];
  return["Good evening. Winding down nicely.",'happy'];
}
initLife();
const [greetText,greetFace]=lifeGreeting()||bootGreeting();
say(greetText,greetFace,6000,true);

// installable app: offline shell
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

// custom install button
let deferredPrompt;
const installBtn=$('install');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;installBtn.style.display='block'});
installBtn.addEventListener('pointerdown',e=>{e.stopPropagation();revealUI()});
installBtn.addEventListener('pointerup',e=>e.stopPropagation());
installBtn.addEventListener('click',async()=>{if(!deferredPrompt)return;installBtn.style.display='none';deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;installBtn.style.display='none'});
