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
 ['태양의 심장','외곽을 모두 캐면 중심핵이 열립니다. 오버드라이브를 모아 두세요.']
];
let s={z:1,money:60,gems:3,lv:[1,1,1,0],gear:[1,0,0,0,0,0],slots:[0],taken:[0,0,0,0],stats:[0,0,0,0],charge:100,boost:0,sound:true,paused:false,blocks:[],total:0,time:Date.now(),seed:1729,warp:0};
try{let old=JSON.parse(localStorage.getItem(KEY));if(old&&old.z>=1&&Array.isArray(old.blocks))Object.assign(s,old)}catch{}
const cost=i=>Math.floor([35,45,50,135][i]*[1.23,1.3,1.38,1.32][i]**(s.lv[i]-(i===3?0:1)));
const biome=()=>(s.z-1)%5;
const eff=i=>s.slots.includes(i)?(gear[i][3]+(s.gear[i]-1)*gear[i][4])/100:0;
const damage=()=>5*1.175**(s.lv[0]-1)*1.045**(s.z-1);
const rate=()=>3.55*(1+0.12*(s.lv[1]-1));
const value=()=>5*1.145**(s.z-1)*1.095**(s.lv[2]-1)*(1+eff(1));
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
  let m=hp()*({armor:1.55,core:22,gold:1.35,gem:1.6,bomb:.75,shield:2}[k]||1);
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
const locked=b=>b.k==='core'&&s.blocks.length>1;
function pick(x,y){
 let b=s.blocks.find(b=>Math.hypot(x-b.x,y-b.y)<1);
 if(!b)return;
 if(locked(b)){notify('주변 광석을 모두 캐면 핵이 열립니다');return}
 focus=target=b;ping(480,.06);
}
function scatter(b,color,n,force=1){
 for(let i=0;i<n;i++){
 let a=Math.random()*TAU,r=(1+Math.random()*5)*force;
 sparks.push({x:b.x,y:b.y,u:Math.cos(a)*r,v:Math.sin(a)*r,t:.2+Math.random()*.42,c:color,r:.04+Math.random()*.15})}
}
function pop(b,t,c){texts.push({x:b.x,y:b.y-.55,t,c,life:.88})}
function blast(b,amount,type){
 if(!b||b.h<=0||locked(b))return;
 let k=b.k;
 if(b.ice){b.ice=false;scatter(b,'#9bfcff',10);if(!eff(2)&&type!=='boom')return}
 if(k!=='shield'&&s.blocks.some(v=>v.k==='shield'))amount*=.35;
 if(k==='armor')amount*=.5;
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
  s.warp-=dt;if(s.warp<=0){s.z++;generate();notify('구역 '+s.z+' · '+areas[biome()][0]+'  |  '+['폭발석 연쇄','얼음층 출현','장갑석 출현','초록 송신석 우선','중심핵 포착'][biome()],3200);save()}return;
 }
 if(s.boost>0)s.boost=Math.max(0,s.boost-dt);
 else s.charge=Math.min(100,s.charge+dt*2.7*(1+eff(3)));
 if(!target||target.h<=0){
  let best=Infinity;
  for(let b of s.blocks){
   if(locked(b))continue;
   let score=len(b,ship)-.28*Math.hypot(b.x,b.y);
   if(score<best){best=score;target=b}
  }
 }
 if(!target||target.h<=0)return;
 let a=Math.atan2(target.y,target.x),r=Math.hypot(target.x,target.y);
 if(!r)a=clock*.3;
 a+=Math.sin(clock*1.4)*.21;
 let orbit=Math.min(s.radius+1.9,r+4.8);
 let dx=orbit*Math.cos(a)-ship.x,dy=orbit*Math.sin(a)-ship.y,f=Math.min(dt*5,dt*22/Math.max(.1,Math.hypot(dx,dy)));
 ship.x+=dx*f;ship.y+=dy*f;if(typeof unit==="number"&&unit>0){let limit=w/(2*unit)-2.15;ship.x=clamp(ship.x,-limit,limit);ship.y=clamp(ship.y,-room/(2*unit)+1.55,room/(2*unit)-1.55)}ship.a=Math.atan2(target.y-ship.y,target.x-ship.x);
 cooldown-=dt;droneCd-=dt;combo=0;
 if(cooldown<=0){
  cooldown=1/(rate()*(s.boost?2.1:1));
  let amount=damage()*(s.boost?1.7:1)*(focus?1.4:1);
  let b=target,near=eff(0)?s.blocks.filter(n=>n!==b&&len(b,n)<2.1).slice(0,3):[];
  beams.push({x:ship.x,y:ship.y,b,t:.13,c:s.boost?'#ff952e':'#31eaff'});
  scatter(b,'#ffef9d',5);blast(b,amount,'hit');
  for(let n of near){beams.push({x:b.x,y:b.y,b:n,t:.12,c:'#ac7cff'});blast(n,amount*eff(0),'arc')}
  ping(s.boost?610:400,.068,'triangle',.022)
 }
 if(s.lv[3]&&droneCd<=0&&s.blocks.length){
  droneCd=.88;let b=s.blocks.find(n=>n.k==='shield')||s.blocks.find(n=>n.k==='bomb')||s.blocks.find(n=>!locked(n));
  if(b){beams.push({...drone(),b,t:.17,c:'#a4ff6d'});blast(b,dronePower(),'drone')}
 }
 if(combo)ping(combo>1?975:755,.1,'sine',.04);
 if(combo>2)notify(combo+'개 동시 파괴!  +'+(combo*2)+'% 충전'),s.charge=Math.min(100,s.charge+combo*2);
 if(!s.blocks.length){s.warp=2.2;s.stats[3]++;s.gems+=3;notify('구역 돌파!  ◆ +3',2100);ping(1150,.4);save()}
}
function drone(){return{x:(s.radius+1.4)*Math.cos(clock*.82),y:(s.radius+1.4)*Math.sin(clock*.82)}}
