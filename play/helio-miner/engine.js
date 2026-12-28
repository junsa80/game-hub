'use strict';
const KEY='helioMiner.1', TAU=Math.PI*2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fmt=n=>{if(n<1000)return String(Math.floor(n));let i=Math.floor(Math.log10(n)/3);return i>6?n.toExponential(2):+(n/1000**i).toFixed(2)+['','K','M','B','T','Qa','Qi'][i]};
const upgrades=['드릴 출력','회전 속도','광물 가치','지원 드론'], icons=['power','speed','profit','drone'];
const gear=[
 ['공명 코일','speed','주변 3곳에 추가 피해',30,8],
 ['금빛 정제기','profit','채굴 수익 증가',50,15],
 ['열 관통탄','power','장갑·얼음·핵 추가 피해',120,40],
 ['방전 회로','bolt','오버드라이브 충전 가속',60,20],
 ['균열 탐지기','map','4배 치명타 확률',12,3],
 ['군집 제어기','drone','드론 공격력 증가',100,30]
];
const areas=[
 ['청람 지대','붉은 화약석을 터뜨려 주변 광석을 한 번에 캐세요.'],
 ['서리 고리','얼음은 첫 타격을 흡수합니다. 폭발로 깨거나 열 관통탄을 장착하세요.'],
 ['철의 무덤','장갑석은 일반 피해를 절반만 받습니다. 열 관통탄이 효과적입니다.'],
 ['이온 성운','초록 송신석이 남아 있으면 다른 광석의 피해가 65% 줄어듭니다.'],
 ['태양의 심장','광석을 비우면 위성 3기가 나타납니다. 금빛 위성은 3배 피해를 받습니다. 핵을 깨면 연구용 코어 2개를 얻습니다.']
];
let s={gun:0,autoGun:false,autoBoost:false,smartBuy:0,priority:0,pace:1,lab:[0,0,0],cores:0,orbitTime:0,z:1,money:60,gems:3,lv:[1,1,1,0],gear:[1,0,0,0,0,0],slots:[0],taken:[0,0,0,0],stats:[0,0,0,0],charge:100,boost:0,sound:true,paused:false,blocks:[],total:0,time:Date.now(),seed:1729,warp:0};
try{let old=JSON.parse(localStorage.getItem(KEY));if(old&&old.z>=1&&Array.isArray(old.blocks)){Object.assign(s,old);if(old.cores==null)s.cores=Math.floor(s.stats[3]/5)*2}}catch{}
const weapons=[
 {name:'펄스 드릴',icon:'power',z:1,tint:'#44eaff',desc:'한 곳에 화력을 집중합니다. 같은 광석을 연속 타격하면 피해가 15%씩 최대 90%까지 증가합니다.'},
 {name:'체인 아크',icon:'arc',z:1,tint:'#ca87ff',desc:'주 대상에 75% 피해를 주고 3곳까지 번집니다. 밀집된 광맥과 얼음층을 빠르게 걷어냅니다.'},
 {name:'융해 광선',icon:'heat',z:2,tint:'#ff8756',desc:'장갑과 얼음층을 무시하고 장갑석·얼음·중심핵에 2배 피해를 줍니다. 일반 광석 피해는 85%입니다.'},
 {name:'중력 포탄',icon:'shell',z:4,tint:'#84ffae',desc:'발사 간격이 2.4배 길지만 직격 시 2.6배, 주변 2칸에 75% 피해를 줍니다. 송신석의 방어막을 무시합니다.'}
];
const studies=[
 ['심부 굴착','power','모든 주무기와 드론 피해',12],
 ['정밀 선별','profit','채굴 크레딧',18],
 ['축전지','bolt','초당 충전량',20]
];
const studyCost=i=>1+Math.floor(s.lab[i]/3);
const bonus=i=>1+s.lab[i]*studies[i][3]/100;
const priorityNames=['가까운 곳','화약석','금광','송신석'];
const targets=['','bomb','gold','shield'];
const guardian=()=>s.blocks.find(b=>b.k==='core'&&b.active);
const weak=b=>b.k==='node'&&b===s.blocks[1+Math.floor(s.orbitTime/2.5)%(s.blocks.length-1)];
const mode=()=>s.autoGun?recommended():s.gun;
function recommended(){
 if(guardian()||s.blocks.length<=4)return 0;
 if(biome()===3&&s.z>=4&&s.blocks.some(b=>b.k==='shield'))return 3;
 if(s.z>=2&&s.blocks.filter(b=>b.k==='armor'||b.ice).length>s.blocks.length*.17)return 2;
 return s.blocks.length>12?1:0;
}
let autoTimer=0,streak=0,previous=null;
function invest(i){
 if(s.money<cost(i))return false;
 s.money-=cost(i);s.lv[i]++;s.stats[1]++;return true
}
function automate(dt){
 if(s.autoBoost&&s.charge>=100&&!s.boost){s.boost=7;s.charge=0;s.stats[2]++;ping(1080,.23,'triangle')}
 autoTimer-=dt;
 if(autoTimer>0||!s.smartBuy)return;
 autoTimer=.7;
 const weights=[[1,1,1,1],[2,1.3,.55,1],[1,.8,2,.75]][s.smartBuy-1];
 const sorted=[0,1,2,3].sort((a,b)=>cost(a)/weights[a]-cost(b)/weights[b]);
 if(invest(sorted[0])&&typeof document!=='undefined'){
  let btn=document.querySelector('[data-up="'+sorted[0]+'"]');
  btn?.animate?.([{filter:'brightness(1.7)'},{filter:'brightness(1)'}],{duration:420})
 }
}
function activateCore(){
 const core=s.blocks[0];core.active=true;s.orbitTime=0;
 for(let n=0;n<3;n++)s.blocks.push({k:'node',n,x:0,y:0,h:hp()*12,m:hp()*12,v:n*.25});
 s.total+=3;s.charge=100;target=focus=null;updateOrbit(0);
 notify('수호 위성 출현 · 금빛 위성을 노리세요',2300);ping(180,.5,'triangle');save()
}
function updateOrbit(dt){
 s.orbitTime+=dt;
 for(let b of s.blocks){
  if(b.k!=='node')continue;
  const a=s.orbitTime*.39+TAU*b.n/3;
  b.x=4.4*Math.cos(a);b.y=4.4*Math.sin(a)
 }
}
function shoot(b){
 const id=mode(),gun=weapons[id],c=s.boost?'#ffbf35':gun.tint;
 cooldown=(id===3?2.4:1)/(rate()*(s.boost?2.1:1));
 const amount=damage()*(s.boost?1.7:1)*(focus?1.4:1);
 const close=s.blocks.filter(n=>n!==b&&!locked(n)&&len(b,n)<3.56);
 const coil=eff(0)?close.filter(n=>len(b,n)<2.1).slice(0,3):[];
 let mult=1;
 if(id===0){streak=previous===b?Math.min(streak+1,6):0;mult+=streak*.15}
 else if(id===1)mult=.75;
 else if(id===2)mult=['armor','frost','core'].includes(b.k)?2:.85;
 else mult=2.6;
 previous=id===0?b:null;
 beams.push({x:ship.x,y:ship.y,b,t:.13,c,gun:id});scatter(b,c,5);blast(b,amount*mult,'hit',id);
 if(id===1){
  let from=b,seen=new Set([b]);
  for(let i=0;i<3;i++){
   let next=null,best=3.55;
   for(let other of s.blocks){
    if(seen.has(other)||locked(other))continue;
    let dist=len(from,other);
    if(dist<best){next=other;best=dist}
   }
   if(!next)break;
   beams.push({x:from.x,y:from.y,b:next,t:.18,c:gun.tint,gun:1});
   blast(next,amount*(.54-i*.09),'chain',id);seen.add(next);from=next
  }
 }else if(id===3){
  waves.push({...b,t:.43,c:gun.tint});shake=Math.max(shake,.075);
  for(let n of close)blast(n,amount*.75,'shell',id)
 }
 for(let n of coil)if(n.h>0){beams.push({x:b.x,y:b.y,b:n,t:.12,c:'#ac7cff'});blast(n,amount*eff(0),'arc')}
 ping([400,720,240,130][id]*(s.boost?1.35:1),id===3?.22:.075,id===2?'sine':'triangle',.023)
}

const cost=i=>Math.floor([35,45,50,135][i]*[1.23,1.3,1.38,1.32][i]**(s.lv[i]-(i===3?0:1)));
const biome=()=>(s.z-1)%5;
const eff=i=>s.slots.includes(i)?(gear[i][3]+(s.gear[i]-1)*gear[i][4])/100:0;
const damage=()=>5*bonus(0)*1.175**(s.lv[0]-1)*1.045**(s.z-1);
const rate=()=>3.55*(1+0.12*(s.lv[1]-1));
const value=()=>5*bonus(1)*1.145**(s.z-1)*1.095**(s.lv[2]-1)*(1+eff(1));
const hp=()=>25*1.23**Math.min(40,s.z-1)*1.193**Math.max(0,s.z-41)*(1+(s.z-1)*.52)**1.37;
const dronePower=()=>damage()*s.lv[3]*.92*(1+eff(5));
const missions=[['광석 채굴',20],['장비 강화',4],['오버드라이브 가동',1],['구역 돌파',1]];
const goal=i=>missions[i][1]*((s.taken[i]+1)*(i===0?s.taken[i]+2:2)/2);
const reward=i=>[2,2,1,3][i]+Math.floor(s.taken[i]/5);
let ship={x:-5,y:2,a:-.4},focus=null,target=null,cooldown=0,droneCd=0,clock=0,combo=0,sparks=[],texts=[],beams=[],waves=[],shake=0;
function rng(){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function generate(){
 let R=4+Math.min(2,Math.floor((s.z-1)/5)),area=biome();s.blocks=[];
 for(let j=-R;j<=R;j++)for(let i=-R*2;i<=R*2;i++){
  let x=(i+j*.5)*Math.sqrt(3),y=j*1.5,d=Math.hypot(x,y);
  if(d>R*1.74+.45+rng()*.95)continue;
  let p=rng(),k=p<.105?'gold':p<.18?'iceblue':p<.265?'bomb':p<.30?'gem':'rock';
  if(k==='rock'&&area===1&&rng()<.58)k='frost';
  if(k==='rock'&&(area===2||s.z>=8)&&rng()<.46)k='armor';
  if(area===3&&((j===0&&Math.abs(i)===R-1)||(j===-2&&i===1)))k='shield';
  if(!d)k=area===4?'core':'gem';
  let m=hp()*({armor:1.55,core:35,gold:1.35,gem:1.6,bomb:.75,shield:2}[k]||1);
  s.blocks.push({x,y,k,m,h:m,v:rng(),ice:k==='frost'});
 }
 s.total=s.blocks.length;s.radius=Math.max(...s.blocks.map(b=>Math.hypot(b.x,b.y)))+1;
 focus=null;target=null;ship={x:-s.radius-1.6,y:3,a:-.3};s.warp=0;
}
if(!s.total)generate();else for(let b of s.blocks)delete b.flash;
let canSave=true;
function save(){try{s.time=Date.now();localStorage.setItem(KEY,JSON.stringify(s))}catch{canSave=false}}
function offline(){
 if(s.paused)return;
 let seconds=clamp((Date.now()-s.time)/1000,0,8*3600);
 if(seconds<45)return;
 let coins=Math.floor(seconds*.35*value()*Math.min(4,(damage()*rate()+dronePower())/hp()));
 s.money+=coins;s.charge=100;s.boost=0;save();notify('부재 중 드론 수익  +'+fmt(coins)+' 크레딧',4000)
}
const locked=b=>b.k==='core'&&(!b.active||s.blocks.length>1);
function pick(x,y){
 let b=s.blocks.filter(b=>Math.hypot(x-b.x,y-b.y)<(b.k==='node'?1.65:b.active?2.2:1.04)).sort((a,b)=>len(a,{x,y})-len(b,{x,y}))[0];
 if(!b)return;
 if(locked(b)){notify(b.active?'수호 위성을 모두 파괴하세요':'주변 광석을 모두 캐면 핵이 열립니다');return}
 focus=target=b;ping(480,.06);
}
function scatter(b,color,n,force=1){
 for(let i=0;i<n;i++){
 let a=Math.random()*TAU,r=(1+Math.random()*5)*force;
 sparks.push({x:b.x,y:b.y,u:Math.cos(a)*r,v:Math.sin(a)*r,t:.2+Math.random()*.42,c:color,r:.04+Math.random()*.15})}
}
function pop(b,t,c){texts.push({x:b.x,y:b.y-.55,t,c,life:.88})}
function blast(b,amount,type,gun=-1){
 if(!b||b.h<=0||locked(b))return;
 let k=b.k;
 if(b.ice){b.ice=false;scatter(b,'#9bfcff',10);if(gun!==2&&!eff(2)&&type!=='boom')return}
 if(gun!==3&&k!=='shield'&&s.blocks.some(v=>v.k==='shield'))amount*=.35;
 if(k==='armor'&&gun!==2)amount*=.5;
 if(weak(b))amount*=3;
 if(['armor','frost','core'].includes(k))amount*=1+eff(2);
 if(type==='hit'&&Math.random()<eff(4)){amount*=4;pop(b,'치명타!','#ff9e7a')}
 b.h-=amount;b.flash=clock+.085;
 if(b.h>0)return;
 s.blocks.splice(s.blocks.indexOf(b),1);if(b===focus)focus=null;
 let bonus=Math.ceil(value()*(k==='gold'?6:k==='core'?25:1));
 s.money+=bonus;s.stats[0]++;combo++;
 scatter(b,k==='gold'?'#ffcd57':k==='bomb'?'#ff6246':'#87c4ff',12);
 if(k==='gem'){s.gems++;pop(b,'◆ +1','#efb6ff')}
 else if(k==='iceblue'){s.charge=Math.min(100,s.charge+8);pop(b,'⚡ +8%','#84fff9')}
 else if(k==='shield')pop(b,'송신석 파괴','#7affa6');
 else pop(b,'+'+fmt(bonus),'#ffdf67');
 if(k==='node'){s.charge=Math.min(100,s.charge+25);waves.push({...b,t:.43,c:'#43fff1'});ping(930,.18)}
 if(k==='core'){s.cores+=2;scatter(b,'#ffc347',72,2);shake=.3;waves.push({...b,t:.43})}
 if(k==='bomb'){
  shake=.18;waves.push({...b,t:.43});scatter(b,'#ff9947',28,1.8);ping(145,.28,'sawtooth',.055);
  for(let n of [...s.blocks])if(len(n,b)<2.05)blast(n,hp()*1.7,'boom')
 }
}
function tick(dt){
 clock+=dt;shake=Math.max(0,shake-dt);
 const advance=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(f(a[i]))a.splice(i,1)};
 advance(sparks,p=>{p.x+=p.u*dt;p.y+=p.v*dt;p.v+=3*dt;return(p.t-=dt)<0});
 advance(texts,p=>{p.y-=1.4*dt;return(p.life-=dt)<0});
 advance(beams,p=>(p.t-=dt)<0);advance(waves,p=>(p.t-=dt)<0);
 if(s.warp>0){
  s.warp-=dt;if(s.warp<=0){s.z++;generate();let unlocked=weapons.find(w=>w.z===s.z);notify(unlocked?unlocked.name+' 해금! 무기에서 장착하세요':'구역 '+s.z+' · '+areas[biome()][0]+'  |  '+['폭발석 연쇄','얼음층 출현','장갑석 출현','초록 송신석 우선','중심핵 포착'][biome()],3200);save()}return;
 }
 if(s.blocks.length===1&&s.blocks[0].k==='core'&&!s.blocks[0].active)activateCore();
 if(guardian())updateOrbit(dt);
 automate(dt);
 if(s.boost>0)s.boost=Math.max(0,s.boost-dt);
 else s.charge=Math.min(100,s.charge+dt*2.7*bonus(2)*(1+eff(3)));
 if(!target||target.h<=0){
  let best=Infinity;
  for(let b of s.blocks){
   if(locked(b))continue;
   let score=len(b,ship)-.28*Math.hypot(b.x,b.y)-(b.k===targets[s.priority]?100:0);
   if(score<best){best=score;target=b}
  }
 }
 if(!target||target.h<=0)return;
 let a=Math.atan2(target.y,target.x),r=Math.hypot(target.x,target.y);
 if(!r)a=clock*.3;
 a+=Math.sin(clock*1.4)*.21;
 let orbit=Math.min(s.radius+1.9,r+4.8);
 let dx=orbit*Math.cos(a)-ship.x,dy=orbit*Math.sin(a)-ship.y,f=Math.min(dt*5,dt*22/Math.max(.1,Math.hypot(dx,dy)));
 ship.x+=dx*f;ship.y+=dy*f;if(typeof unit==="number"&&unit>0){let limit=w/(2*unit)-2.68;ship.x=clamp(ship.x,-limit,limit);ship.y=clamp(ship.y,-room/(2*unit)+2.05,room/(2*unit)-2.05)}ship.a=Math.atan2(target.y-ship.y,target.x-ship.x);
 cooldown-=dt;droneCd-=dt;combo=0;
 if(cooldown<=0)shoot(target);
 if(s.lv[3]&&droneCd<=0&&s.blocks.length){
  droneCd=.88;let b=s.blocks.find(n=>n.k==='shield')||s.blocks.find(n=>n.k==='bomb')||s.blocks.find(n=>!locked(n));
  if(b){beams.push({...drone(),b,t:.17,c:'#a4ff6d'});blast(b,dronePower(),'drone')}
 }
 if(combo)ping(combo>1?975:755,.1,'sine',.04);
 if(combo>2)notify(combo+'개 동시 파괴!  +'+(combo*2)+'% 충전'),s.charge=Math.min(100,s.charge+combo*2);
 if(!s.blocks.length){s.warp=2.2;s.stats[3]++;s.gems+=3;notify(biome()===4?'중심핵 회수!  코어 +2 · ◆ +3':'구역 돌파!  ◆ +3',2100);ping(1150,.4);save()}
}
function drone(){return{x:(s.radius+1.4)*Math.cos(clock*.82),y:(s.radius+1.4)*Math.sin(clock*.82)}}
