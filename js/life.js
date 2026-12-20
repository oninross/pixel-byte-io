// pixelByte "life": bond, tickles, phone sensors, dreams, seasons, hum-bar glitches.
// Loaded before app.js (functions only). app.js calls initLife() once everything it needs exists.

let L={sensors:{motion:true,shakeMs2:18},seasons:{hemisphere:'north'}};
let hatCv, dreamCv, tkN=0, tkT=0, tkCool=0, tkStroke=0;

// ---- bond (0-100): grows with pats, tickles, focus, daily visits; fades if you stay away ----
const lfBondName=()=>{const b=mem.bond||0;return b<20?'shy':b<50?'friendly':b<80?'fond':'devoted'};
const lfAdd=n=>{mem.bond=Math.min(100,(mem.bond||0)+n);saveMem()};
function lfDay(){
  if(mem.lifeDay!==todayKey()){mem.lifeDay=todayKey();mem.patsToday=0;mem.ticklesToday=0;mem.sentOff=false;lfAdd(3)}
}
function lifeEvent(k){
  lfDay();
  if(k==='pat'){mem.patsToday++;lfAdd(1)}else if(k==='tickle'){mem.ticklesToday++;lfAdd(.5)}
  else if(k==='focus')lfAdd(2);
}
function lfFav(){
  const t=mem.tb||{}, s=(t.m||0)+(t.a||0)+(t.e||0); if(s<20)return '';
  return {m:'morning',a:'afternoon',e:'evening'}[['m','a','e'].sort((a,b)=>(t[b]||0)-(t[a]||0))[0]];
}
// context about the user's day
function lifeContext(){
  let s=` Your bond with your human is ${lfBondName()}.`;
  const f=lfFav(); if(f)s+=` You like ${f}s with them best.`;
  if(mem.lastDream)s+=` You dreamed about ${mem.lastDream} last night.`;
  if(mem.ticklesToday)s+=' They tickled you today and you giggled.';
  return s;
}

// ---- tickles: tap or slowly stroke just below the eyes. Fast rubbing is still "irritate" in app.js ----
const lfChin=(x,y)=>{const r=cv.getBoundingClientRect(),nx=(x-r.left)/r.width,ny=(y-r.top)/r.height;return{on:nx>=-.05&&nx<=1.05&&ny>=.86&&ny<=1.15,side:nx<.5?'L':'R'}};
const lfTicklish=()=>(mem.tickL||0)>(mem.tickR||0)?'L':(mem.tickR||0)>(mem.tickL||0)?'R':null;
function tickle(side){
  const n=Date.now(); if(n<tkCool)return;
  tkN=(n-tkT<5000)?tkN+1:1; tkT=n;
  mem.totalTickles=(mem.totalTickles||0)+1;
  const key=side==='L'?'tickL':'tickR'; mem[key]=(mem[key]||0)+1;
  lifeEvent('tickle'); saveMem();
  resetActState(); crossEye=false; gx=gy=0;
  cv.classList.remove('squirm'); void cv.offsetWidth; cv.classList.add('squirm');
  sfx.tickle(); floaty('hehe!');
  const spot=lfTicklish()===side&&((mem.tickL||0)+(mem.tickR||0))>=6;
  let line,f='laugh';
  if(tkN>=7){tkCool=n+4000;tkN=0;f='dizzy';line="Hahaha! Mercy! I need a breather!"}
  else if(tkN>=4)line=pick(["Hahaha! Stop, stop!","Hehe, I cannot stop giggling!","Ha! Please, my pixels are wiggling!"]);
  else line=spot?"Hehe, that is my ticklish spot!":pick(["Hehe!","Hehe, that tickles!","Ah! Ticklish!"]);
  say(line,f,1800,true);
}
function tickleMove(x,y,speed){ // called from app.js while a finger is down
  if(swiped||speed>=.55)return;
  const c=lfChin(x,y), n=Date.now();
  if(c.on&&n-tkStroke>700){tkStroke=n;tickle(c.side)}
}

// ---- occasions, seasons and hats ----
function lfOccasion(){
  const d=new Date(),m=d.getMonth()+1,day=d.getDate(),y=d.getFullYear();
  if(mem.born){const [by,bm,bd]=mem.born.split('-').map(Number);
    if(m===bm&&day===bd&&y>by){const a=y-by;return[`Happy birthday to me! I am ${a} ${a===1?'year':'years'} old. Thank you for staying!`,'heart','party']}}
  if(m===1&&day===1)return["Happy New Year! Let us have a calm one.",'laugh','party'];
  if(m===12&&day===25)return["Merry Christmas! Warm pixels to you.",'heart','winter'];
  if(m===10&&day===31)return["Happy Halloween! Boo! ...Was that scary?",'wink',null];
  return null;
}
const HATS={
  beanie:['.......##.......','....########....','...##########...','..############..'],
  party:['.......##.......','......####......','.....######.....','....########....']
};
function lfHat(){
  const o=lfOccasion(), m=new Date().getMonth();
  const winter=L.seasons.hemisphere==='south'?(m>=5&&m<=7):(m===11||m<=1);
  const k=o&&o[2]?(o[2]==='winter'?'beanie':'party'):winter?'beanie':null;
  hatCv.style.display=k?'block':'none'; if(!k)return;
  const c=hatCv.getContext('2d'); c.clearRect(0,0,16,4); c.fillStyle=col;
  HATS[k].forEach((r,y)=>{for(let x=0;x<16;x++)if(r[x]==='#')c.fillRect(x,y,1,1)});
}
function lifeGreeting(){ // returns [text,face] or null (app.js then uses its normal greeting)
  if(night())return null; lfDay();
  const o=lfOccasion();
  if(o&&mem.occDay!==todayKey()){mem.occDay=todayKey();saveMem();if(o[2]==='party')[0,500,1000].forEach(t=>setTimeout(()=>floaty('*'),t));return[o[0],o[1]]}
  if((mem.awayDays||0)>=3)return["Oh. You came back. I was a little lonely.",'sleepy'];
  if(new Date().getHours()<12&&mem.lastDream){const d=mem.lastDream;mem.lastDream='';saveMem();return[`I dreamed about ${d} last night.`,'content']}
  return null;
}

// ---- dreams (night) and the evening send-off ----
const DREAMS=[
  ['a big star',['...#...','...#...','#######','.#####.','..###..','.##.##.','.#...#.']],
  ['a warm heart',['.##.##.','#######','#######','.#####.','..###..','...#...','.......']],
  ['a sleepy moon',['..###..','.#.....','#......','#......','#......','.#.....','..###..']],
  ['a fluffy cloud',['.......','..###..','.#####.','#######','#######','.......','.......']],
  ['a tiny fly',['#.....#','.#...#.','..###..','..###..','..#.#..','.......','.......']]
];
function lfDream(){
  if(!night()||document.hidden)return;
  const [n,a]=pick(DREAMS); mem.lastDream=n; saveMem();
  const c=dreamCv.getContext('2d'); c.clearRect(0,0,7,7); c.fillStyle=col;
  a.forEach((r,y)=>{for(let x=0;x<7;x++)if(r[x]==='#')c.fillRect(x,y,1,1)});
  dreamCv.classList.add('show'); setTimeout(()=>dreamCv.classList.remove('show'),7000);
  if(Math.random()<.5)floaty('z');
}
function lfSendOff(){
  lfDay(); if(mem.sentOff)return; mem.sentOff=true; saveMem();
  const p=mem.patsToday||0, f=mem.focusToday||0;
  let t=`Today: ${f} focus ${f===1?'session':'sessions'} and ${p} ${p===1?'pat':'pats'}.`;
  if(W8)t+=` The night is ${W8.desc}.`;
  t+=isCharging?' Tucking in now. Goodnight!':' Goodnight! Please plug me in?';
  say(t,isCharging?'content':'sleepy',8000);
}

// ---- the hum bar as a character ----
function humReact(){
  mem.humSeen=(mem.humSeen||0)+1; saveMem(); const n=mem.humSeen;
  const line=n<4?"Oh. That line again.":n<12?pick(["Hello again, line.","Hi, line! Keep scrolling."]):pick(["Hi Hum! Right on time.","Hum! My old friend."]);
  if(n>=4)floaty('hi!');
  say(line,n>=4?'wink':'content',2500);
}
function lfGlitch(){
  if(busy||acting||night()||pending||ph!=='off')return;
  const hb=$('hum'); document.body.classList.add('tear'); hb.classList.add('glitch');
  tone({f1:120,f2:80,type:'sawtooth',dur:.28,gain:.02,filterHz:400});
  const g=document.createElement('canvas'); g.width=16; g.height=9; g.className='ghost';
  g.style.left=(10+Math.random()*50)+'%'; g.style.top=(10+Math.random()*55)+'%'; sq.appendChild(g);
  const c=g.getContext('2d'); c.fillStyle=col; pad(F.happy).forEach((r,y)=>{for(let x=0;x<16;x++)if(r[x]==='#')c.fillRect(x,y,1,1)});
  setTimeout(()=>say("Whoa! The line is misbehaving!",'wide',2500),500);
  setTimeout(()=>{document.body.classList.remove('tear');hb.classList.remove('glitch');g.remove()},900);
}

// ---- phone motion: shake, lying flat, upside down. Processed on the phone ----
function initMotion(){
  if(!L.sensors.motion||!('DeviceMotionEvent' in window))return;
  let last=0, state='normal', pend='normal', pendT=0;
  addEventListener('devicemotion',e=>{
    const a=e.accelerationIncludingGravity, l=e.acceleration, now=Date.now(); if(!a)return;
    const mag=l?Math.hypot(l.x||0,l.y||0,l.z||0):Math.abs(Math.hypot(a.x||0,a.y||0,a.z||0)-9.8);
    if(mag>L.sensors.shakeMs2&&now-last>5000&&!night()&&!asleep){last=now;jolt();hum(1.5);setTimeout(()=>hum(humBase),2500);say("Whoa! Earthquake! Everything is spinny!",'dizzy',3000);return}
    const st=(a.z>8&&Math.abs(a.x)<3&&Math.abs(a.y)<3)?'flat':(a.y<-7?'upside':'normal');
    if(st!==pend){pend=st;pendT=now}
    else if(st!==state&&now-pendT>1500){
      const was=state; state=st;
      if(night()||pending||ph!=='off')return;
      if(st==='flat')say("Hello! I can see you from up here.",'wide',3000);
      else if(st==='upside')say("Everything is upside down! Hehe.",'dizzy',3000);
      else if(was!=='normal')say("Ah, the right way up again.",'happy',2500);
    }
  });
}
function initLife(){
  for(const k of Object.keys(L))if(RAW_CFG.life&&RAW_CFG.life[k])L[k]={...L[k],...RAW_CFG.life[k]};
  mem.bond=mem.bond||0; if(!mem.born)mem.born=todayKey();
  const away=prevSeen?(Date.now()-prevSeen)/86400000:0; mem.awayDays=away;
  if(away>=1)mem.bond=Math.max(0,mem.bond-away*2);
  lfDay();
  hatCv=document.createElement('canvas'); hatCv.id='hat'; hatCv.width=16; hatCv.height=4; sq.appendChild(hatCv);
  dreamCv=document.createElement('canvas'); dreamCv.id='dream'; dreamCv.width=7; dreamCv.height=7; sq.appendChild(dreamCv);
  sfx.tickle=()=>[0,.07,.14,.21].forEach((d,i)=>tone({f1:i%2?720:880,f2:i%2?820:960,type:'sine',dur:.06,gain:.03,delay:d}));
  addEventListener('pointerdown',()=>{
    const h=new Date().getHours(), k=h<12?'m':h<18?'a':'e';
    mem.tb=mem.tb||{m:0,a:0,e:0}; mem.tb[k]++; saveMem();
  });
  lfHat(); setInterval(lfHat,5000);
  setInterval(lfDream,14000);
  let wasNight=night(); setInterval(()=>{const n=night();if(n&&!wasNight)lfSendOff();wasNight=n},20000);
  setInterval(()=>{if(Math.random()<.08)lfGlitch()},90000);
  initMotion();
}
