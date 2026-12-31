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
 ['태양의 심장','금빛 위성에 피해 3배. 서로 다른 금빛 위성 2개를 직접 누르면 코어를 하나 더 얻습니다.']
];
let s={danger:0,nextDanger:0,volume:2,calm:typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches,eco:false,command:[0,0,0],badges:0,wing:-1,aux:-1,autoEscort:false,autoLoot:false,reserve:0,salvaged:0,rep:[0,0,0],flight:null,trips:0,scans:[0,0,0],relic:-1,lensHits:0,goldCount:0,pulseLeft:4,journal:[],fitted:0,escort:0,ranks:[0,0,0],parts:3,work:0,marks:0,gun:0,autoGun:false,autoBoost:false,smartBuy:0,priority:0,pace:1,lab:[0,0,0],cores:0,orbitTime:0,z:1,money:60,gems:3,lv:[1,1,1,0],gear:[1,0,0,0,0,0],slots:[0],taken:[0,0,0,0],stats:[0,0,0,0],charge:100,boost:0,sound:true,paused:false,blocks:[],total:0,time:Date.now(),seed:1729,warp:0};
let returning=false;
try{let old=JSON.parse(localStorage.getItem(KEY));if(old&&old.z>=1&&Array.isArray(old.blocks)){returning=true;Object.assign(s,old);if(old.cores==null)s.cores=Math.floor(s.stats[3]/5)*2}}catch{}
if(!returning){
 s.academy={auto:false,taps:0,target:-1,practice:[]};
 s.dive=newDive();s.money=14;s.gems=0;s.parts=0;
}
if(!s.triad){
 const cleared=Math.max(0,s.z-1+(s.warp>0?1:0));
 s.badges=cleared+2*Math.floor(cleared/5);
 s.rep=s.rep.map((_,i)=>Math.floor((cleared+2-i)/3));
 s.triad=1;s.scans[3]=0
}



// A save created before the academy keeps the original game rules.
// The descent is turn-based. Only a committed action advances a vein or enemy.
function newDive(guest=false){
 return {guest,active:true,top:0,stage:0,depth:0,col:1,heat:0,bank:0,haul:0,samples:0,
  drill:2,vent:0,rig:'sink',ally:'med',study:'echo',mode:'mine',focus:-1,
  failed:0,hits:0,cuts:0,skill:false,spent:false,path:[],log:'세라  /  신호가 끊겼어요. 첫 광맥을 골라 드릴을 꽂으세요.'}
}
const itinerary=[
 // name, objective, quota, rows, reward
 ['표류 지대','',0,'igc gic cig igh icg gci','정비대 · 드릴 강화'],
 ['누출된 연료','g',2,'igc gih cic igi cig gic','장비 · 방열판과 선광기'],
 ['얼음 협곡','c',3,'gci ihc cig hci ghg icg','조난선 위치'],
 ['구조 신호','p',2,'ipc cgh gpi hcp igc phg','융해 랜스'],
 ['철갑 순찰대','h',2,'ihc hpg cih hci ghi icg','동료 · 루멘과 미다스'],
 ['무너진 갱도','p',3,'cpi pgh icp hpc gch pig','과부하 코일'],
 ['폭발 지층','r',3,'grc rph icr hri cgh irp','방위선 진입'],
 ['관문 포대','h',3,'ghc chr rih hcg chp rhi','핵 분석실'],
 ['심층 관측소','p',3,'rpc hpr cgh phi hcp rpg','연구 · 공진과 복원'],
 ['태양풍 전선','g',3,'rgc ghp hcr cpg ghr rgc','심층 좌표'],
 ['거울 단층','h',3,'chr rhp gri phc hrg chp','수호기 진입'],
 ['태양의 심장','p',3,'prc hpg cgh phc rgp cph','궤도 복귀 · 탐사정']
];
const deposit={
 i:['철광',6,12,3,'#b6caff'],g:['금맥',9,26,9,'#ffce60'],c:['빙정',5,-34,1,'#70f4ff'],
 h:['장갑',12,19,6,'#a698eb'],p:['신호',8,17,4,'#f8a4ff'],r:['화약',5,32,7,'#ff8b70']
};
let D=s.dive;
const job=()=>itinerary[D.stage];
const vein=depth=>job()[3].split(' ')[depth];
const orePay=k=>deposit[k][3]+(D.top>=2&&D.rig==='mint'?2:0)+(D.top>=5&&D.ally==='ore'&&k==='g'?5:0);
const hpRock=k=>deposit[k][1]+(D.stage>=8&&k!=='c'?2:0);
const heatCost=k=>deposit[k][2]+(k==='c'?0:(D.stage===9?5:0)-D.vent*3-(D.top>=2&&D.rig==='sink'?4:0));
const isClosed=i=>Math.abs(i-D.col)>1;
const need=()=>Math.max(0,job()[2]-D.samples);
const forgeCost=()=>[0,0,10,42,88,155][D.drill];
const enemy=()=>[4,7,11].indexOf(D.stage);
const enemyNames=['철갑 순찰대','관문 포대','일식의 파수꾼'];
const patterns=[
 ['charge','fire','open','shell','fire','open'],
 ['shell','shell','charge','fire','open','fire','open'],
 ['charge','fire','open','shell','nova','open','fire','shell','open']
];
const intent=()=>patterns[enemy()][D.turn%patterns[enemy()].length];
const moves={charge:['충전',0,'공격 기회 · 다음은 포격'],shell:['장갑',2,'랜스로 장갑 관통'],fire:['포격',6,'방어 시 피해 0 · 반격'],nova:['일식',10,'방어 필수 · 반격 2배'],open:['핵 노출',0,'드릴로 2배 피해']};
function logDive(line){D.log=line}
function descend(i){
 Object.assign(D,{stage:i,depth:0,col:1,focus:-1,heat:0,haul:0,samples:0,
  path:[],mode:'mine',skill:false,used:false,spent:false,battle:false,armed:false});
 logDive(['세라  /  얼음은 열을 빼 주고 금은 비싸게 팔려요.','이온  /  금을 모아 균열의 연료관을 수리해요.','세라  /  얼음 세 개가 있어야 협곡을 건너요.','루멘  /  보라색 신호를 따라와 주세요!','루멘  /  장갑 뒤에 순찰대가 있어요. 랜스를 챙겨요.','미다스  /  갈림길이에요. 다음 줄까지 보고 움직이세요.','이온  /  붉은 돌을 캐면 다음 한 타의 출력이 두 배예요.','루멘  /  포대는 장갑을 두 번 펼쳐요. 관통하세요.','세라  /  보라색 신호로 포대의 핵을 분석해요.','루멘  /  태양풍 때문에 채굴열이 5씩 늘어요.','세라  /  화약과 랜스로 장갑을 부숴요.','이온  /  일식 때 방어하면 반격 위력이 두 배예요.'][i])
}
function dockDive(won,reason=''){
 const first=won&&D.stage===D.top,earned=won?D.haul+5:Math.ceil(D.haul*.6);
 D.bank+=earned;
 if(!won)D.failed++;
 if(first)D.top++;if(D.top>=9&&!D.study)D.study='echo';
 D.mode='dock';D.won=won;D.first=first;D.earned=earned;
 logDive(won?(first?'획득 · '+job()[4]:'재탐사 완료 · 회수한 자재로 정비하세요.'):reason);
}
function beginBattle(){
 const life=[33,55,88][enemy()];
 Object.assign(D,{mode:'fight',battle:true,life,maxLife:life,hull:D.study==="heal"?17:12,turn:0,cells:2,guarded:false,boosted:false,armed:false});
 logDive('적의 다음 행동을 보고 대응하세요. 기체 내구도가 0이 되면 전투를 재시도할 수 있어요.')
}
function duel(act){
 const t=intent(),[name,raw]=moves[t];
 let hit=D.drill,loss=raw;
 if(act==='block'){
  if(D.guarded)return;
  loss=0;hit=t==='nova'?10:t==='fire'?5:0;D.cells=Math.min(3,D.cells+1)
 }else if(act==='laser'){
  if(!D.cells)return;
  D.cells--;hit=t==='shell'?12:5
 }else if(act==='drill'){
  hit=t==='open'?2*D.drill:t==='shell'?1:D.drill;
  D.cells=Math.min(3,D.cells+1)
 }else if(act==='burst'&&D.top>=6&&!D.boosted){
  hit=t==='open'?18:9;D.boosted=true
 }else return;
 if(D.study==='echo'&&t==='open'&&hit)hit+=4;
 D.guarded=act==='block';D.life=Math.max(0,D.life-hit);D.turn++;
 if(!D.life){dockDive(true);return}
 D.hull=Math.max(0,D.hull-loss);
 logDive(name+' · 적 −'+hit+' / 기체 −'+loss+(D.guarded?' · 다음 턴 방어 불가':''));
 if(D.hull===0){D.mode='lost';D.failed++;logDive('기체 파손 · 포격과 일식에 방어, 장갑에 랜스, 핵 노출에 드릴을 써 보세요.')}
}
function pointAt(i){
 if(isClosed(i)||D.focus===i||D.mode!=='mine')return;
 D.focus=i;D.rock=hpRock(vein(D.depth)[i]);D.armed=false;
 logDive(D.hits<4?s.calm?'드릴을 누르세요. 세 번째마다 피해 +2.':'드릴을 누르세요. 금빛 구간에 맞추면 피해 +2.':deposit[vein(D.depth)[i]][0]+' · 자재 +'+orePay(vein(D.depth)[i])+' / '+(vein(D.depth)[i]==='h'&&D.top>=4?'랜스로 장갑을 관통하세요.':vein(D.depth)[i]==='r'?'파괴 시 다음 타격 ×2':'표적을 바꾸면 내구가 복구돼요.'))
}
function drive(precise=false,laser=false){
 if(D.mode!=='mine'||D.focus<0)return;
 const k=vein(D.depth)[D.focus],before=D.rock;
 if(laser&&(D.top<4||D.armed))return;
 let power=laser?(k==='h'?10:4):D.drill+(precise?2:0);
 if(D.skill)power*=2;
 D.skill=false;
 if(laser){D.armed=true;D.heat+=7;if(D.heat>=100)return dockDive(false,'랜스 과열 · 다음에는 빙정을 먼저 캐 보세요.')}
 D.rock-=power;D.hits++;
 if(D.rock>0){
  logDive((laser?'융해':precise?'정밀 타격':'채굴')+' −'+power+' · 내구도 '+before+' → '+D.rock);

  return
 }
 const pay=orePay(k);
 D.haul+=pay;D.cuts++;if(k===job()[1])D.samples++;
 D.heat=Math.max(0,D.heat+heatCost(k));D.skill=k==='r';
 D.path.push(D.focus);D.col=D.focus;D.focus=-1;D.depth++;
 logDive(deposit[k][0]+' 확보 · 자재 +'+pay+(D.skill?' · 다음 타격 ×2':'')+'  /  바로 아래나 대각선으로 이동');
 if(D.heat>=100)return dockDive(false,'과열로 철수 · 빙정을 캐거나 방열판을 쓰세요.');
 if(D.depth===6){
  if(need())return dockDive(false,deposit[job()[1]][0]+' '+need()+'개 부족 · 목표 광맥이 이어지는 길을 찾으세요.');
  if(enemy()>=0)return beginBattle();
  dockDive(true)
 }
}
function returnToOrbit(){
 if(!D.guest&&!D.finished){
  if(D.top!==itinerary.length)return;
  s.z=6;s.lv=[D.drill+2,3+D.vent,2+(D.rig==='mint'?1:0),1];
  s.stats=[D.cuts,D.drill-2+D.vent,0,5];s.money+=D.bank+100;s.gems+=15;s.cores+=3;
  s.parts+=6;s.badges+=7;s.rep=[2,2,1];s.escort=D.ally==='med'?2:0;
  s.lab[D.study==='echo'?0:2]++;s.gun=2;generate();enterLesson();
 }
 D.active=false;D.finished=true;save()
}


const academy=s.academy;
const unlocks={arms:2,fleet:3,boost:4,voyage:6,relics:6,map:6,pilot:7,pace:7,gear:8,log:8,lab:9,command:9,atlas:12,saga:12,paths:12};
const available=key=>!academy||s.z>=(unlocks[key]||1);
const upgradeOpen=i=>!academy||s.z>=[1,2,3,4][i];
const autoAim=()=>!academy||(available('pilot')&&academy.auto&&(!D||D.guest||!guardian()));
const startingField=[
 ['첫 채굴','교신이 연결됐어요. 세라입니다. 빛나는 광석 하나를 눌러 드릴을 고정해 보세요.','한 번 누르면 그 광석을 끝까지 캡니다. 다음 광석은 직접 골라요.'],
 ['무기 교정','정비사 이온입니다. 얼음을 녹이는 융해 랜스를 보내 드릴게요.','무기고에서 융해 랜스를 장착해 얼음층을 한 번에 관통하세요.'],
 ['함대 집결','정제선 미다스가 합류했습니다. 포격선 베가는 장갑 지대를 항해 중입니다.','함대에서 동행선을 바꿔 보세요. 베가는 위성과 핵에 강합니다.'],
 ['충전 시험','루멘이 증폭기를 연결했습니다. 송신석의 방어막이 탐지됐어요.','송신석을 먼저 겨냥하고 오버드라이브로 화력을 끌어올리세요.'],
 ['첫 파수꾼','세라입니다. 중앙에 수호기 반응이 감지됐어요. 금빛 표시가 뜨면 직접 노리세요.','위성이 금빛일 때 누르면 방벽을 즉시 깨뜨립니다.'],
 ['탐사 허가','탐사정이 준비됐습니다. 채굴을 이어가는 동안 다른 성계에서 유물을 찾을 수 있어요.','탐사에서 목적지를 골라 파견하세요. 귀환을 기다리지 않고 다음 구역으로 갈 수 있어요.'],
 ['자동 채굴','지금까지 다룬 광석은 항법 장치도 인식할 수 있습니다. 언제든 직접 조종할 수 있어요.','자동화에서 표적 선택과 구매 정책을 각각 켜거나 끌 수 있습니다.'],
 ['장비와 임무','채굴 기록을 제출하면 결정으로 새 장비를 모을 수 있습니다.','임무 보상을 받고 장비를 장착해 보세요.'],
 ['영구 연구','회수한 중심핵과 휘장을 연구에 쓸 수 있습니다.','무기고의 코어 연구와 세력 연구에서 성장 방향을 고르세요.'],
 ['심층 진입','수호기가 새로운 패턴을 사용합니다. 방어 신호와 표식을 보세요.','특수 행동이나 F 키로 보스 패턴을 차단할 수 있습니다.'],
 ['외곽 접근','다른 세력에서 교신을 보내고 있습니다. 조만간 특별 항로가 열립니다.','구역을 돌파해 특별 원정을 개방하세요.'],
 ['특별 항로','세 세력의 특별 항로가 열렸습니다.','특별 원정에서 첫 항로를 고르고 세력 의뢰를 시작하세요.']
];
const visibleLesson=()=>academy&&startingField[s.z-1];
const nextTarget=()=>s.blocks.find(b=>weak(b)&&!b.tagged)||s.blocks.find(b=>b.k==='shield')||s.blocks.find(b=>!locked(b));
function chooseRock(b){
 if(!b||!s.blocks.includes(b))return false;
 if(interrupt(b)){if(!b.active){strike(b);focus=target=b}return true}
 if(locked(b)){notify(b.active?'수호 위성을 모두 파괴하세요':'주변 광석을 모두 캐면 핵이 열립니다');return false}
 if(academy&&target!==b){
  academy.taps++;academy.target=s.blocks.indexOf(b);
 }
 claimSeal(b);decode(b);strike(b);counter(b);
 focus=target=b;ping(480,.06);
 return true
}
function firstBoard(){
 const layouts=[
  ['rock','rock','rock','rock','rock','rock','rock','gold','rock','rock','rock','rock','rock','gold'],
  ['frost','frost','rock','frost','frost','iceblue','rock','frost','gold','rock','frost','rock','frost','gem'],
  ['armor','armor','rock','gold','armor','rock','gold','bomb','armor','rock','armor','rock','armor','gem','rock'],
  ['shield','iceblue','rock','bomb','shield','rock','gold','rock','iceblue','bomb','rock','gem','rock','gold','rock','rock'],
  ['core','rock','gold','rock','bomb','iceblue','rock','gem','rock','rock','rock','gold','bomb','rock','iceblue'],
  ['rock','frost','armor','gold','rock','bomb','rock','iceblue','armor','frost','gem','rock','frost','rock','bomb','gold','armor','rock']
 ];
 const positions=[[0,0],[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1],[-2,-2],[-1,-2],[0,-2],[1,-2],[-2,2],[-1,2],[0,2],[-2,0],[2,0]];
 const power=[70,122,138,160,182,213][s.z-1];
 s.blocks=layouts[s.z-1].map((k,i)=>{
  const [col,row]=positions[i];
  const m=power*({bomb:.62,shield:.54,gold:1.1,armor:.63,gem:.88}[k]||1);
  return {x:(col+row*.5)*Math.sqrt(3),y:row*1.5,k,m,h:m,v:rng(),ice:k==='frost'}
 })
}
function enterLesson(){
 if(!academy)return;
 academy.target=-1;
 if(s.z===2)s.money+=12;
 if(s.z===3)s.parts=Math.max(s.parts,3);
 if(s.z===4)s.charge=100;
 const l=visibleLesson();
 if(l){
  s.journal.unshift({kind:'unlock',body:l[0]+' · '+l[2],z:s.z});
  s.journal.length=Math.min(12,s.journal.length)
 }
}

// The star atlas is additive to the v1/v2 save. Expeditions use wall time,
// independently of regular voyages, game speed, menu state and simulation.
if(!s.atlas)s.atlas={dust:0,path:0,levels:[0,0,0],chapters:[0,0,0],visits:[0,0,0],
 elite:[0,0,0],salvage:[0,0,0],job:null,serial:0,last:null,intercepts:0,deep:0};
const A=s.atlas;
const systems=[
 {name:'유리 해류',far:'오르트 방주',task:'유빙 채취',resource:'parts',reward:'부품',count:2,role:'분광 채굴',ship:2,relic:0,gun:1,
  perk:'드론 피해',step:15,skill:'6발마다 분광탄을 쏘아 최대 3곳을 타격합니다.',
  titles:['침묵한 부표','얼음 속 신호','구조선의 좌표','아홉 번째 겨울','방주의 귀환'],
  story:['길을 잃은 쇄빙선의 부표를 찾아야 합니다.','해류를 따라 끊어진 항로를 복원하세요.','방주의 냉각 장치를 다시 켜세요.','빙벽을 뚫어 구조선을 이끄세요.','유리 연방의 마지막 이주민을 구출하세요.']},
 {name:'앰버 회랑',far:'미다스 금고',task:'금맥 선별',resource:'gems',reward:'결정',count:3,role:'황금 항로',ship:0,relic:1,gun:0,
  perk:'광물·부재 수익',step:9,skill:'금광을 캘 때마다 기본 수익을 추가로 얻습니다.',
  titles:['잃어버린 장부','무역선의 흔적','황금 좌표','비밀 항구','길드의 유산'],
  story:['화물선이 남긴 첫 장부를 수집하세요.','금맥 사이에 숨은 밀수 항로를 찾으세요.','잠든 금고의 좌표를 해독하세요.','길드의 교역 거점을 다시 연결하세요.','금고의 보석을 광부들에게 돌려주세요.']},
 {name:'일식 관문',far:'적색 특이점',task:'잔광 흡수',resource:'cores',reward:'코어',count:1,role:'일식 돌파',ship:1,relic:2,gun:2,
  perk:'위성·핵 피해',step:18,skill:'보스에게 추가 피해를 주고 위성 방벽을 더 빨리 벗깁니다.',
  titles:['그림자 관측','어둠의 파장','잿빛 성벽','빛을 삼키는 자','마지막 새벽'],
  story:['검게 물든 별의 표본을 수거하세요.','기사단의 잃어버린 관측소를 찾으세요.','성벽 너머에서 빛의 파편을 회수하세요.','특이점의 그림자를 가두세요.','기사단의 꺼져 가는 태양을 되살리세요.']}
];
const distances=[{name:'정찰',sec:45,pay:2},{name:'순항',sec:900,pay:9},{name:'장거리',sec:10800,pay:48},{name:'심우주',sec:28800,pay:105}];
const pathCost=i=>3+2*A.levels[i]+Math.floor(A.levels[i]**2/8);
const pathPower=i=>1+systems[i].step*A.levels[i]/100;
function researchStar(i){
 if(!systems[i]||A.dust<pathCost(i))return false;
 A.dust-=pathCost(i);A.levels[i]++;return true
}
function links(i=A.path){
 const p=systems[i];
 return [mode()===p.gun,squad()===p.ship||deputy()===p.ship,hasRelic(p.relic)]
}
const resonance=(i=A.path)=>links(i).filter(Boolean).length;
const goldPremium=()=>2+resonance(1)*3+Math.min(10,A.levels[1]);
function splitBeam(b){
 if(!available('atlas')||A.path!==0||s.warp||!s.blocks.length)return;
 A.shots=(A.shots||0)+1;
 if(A.shots<6)return;
 A.shots=0;
 const n=resonance(0),power=damage()*(.5+.4*n+.08*Math.min(12,A.levels[0]));
 let foes=s.blocks.filter(v=>!locked(v)).sort((a,c)=>len(a,b)-len(c,b)).slice(0,Math.min(3,n+1));
 for(let v of foes){
  beams.push({x:ship.x,y:ship.y,b:v,t:.22,c:'#65ffff',gun:1});
  blast(v,power,'split')
 }
}
function quest(i){
 const n=A.chapters[i],v=systems[i],k=n%5,cycle=Math.floor(n/5);
 const goals=[
  ['특별 원정 귀환',A.visits[i],1+cycle*18],
  ['세력 구역 돌파',s.rep[i],3+cycle*25],
  ['외곽 성계 귀환',A.elite[i],2+cycle*12],
  ['세력 광석 채굴',A.salvage[i],9+cycle*24],
  ['외곽 성계 귀환',A.elite[i],8+cycle*12]
 ];
 const [label,have,need]=goals[k];
 return {n,k,title:v.titles[k],story:v.story[k],cycle,label,have,need,ready:have>=need,dust:4+k*3+cycle*2}
}
function rewardQuest(i,num){
 if(!systems[i])return false;
 const q=quest(i);if(q.n!==num||!q.ready)return false;
 A.chapters[i]++;A.dust+=q.dust;s.badges+=q.k+1;return true
}
const timeLeft=(now=Date.now())=>A.job?Math.max(0,Math.ceil((A.job.end-now)/1000)):0;
const chartStage=(now=Date.now())=>A.job?clamp(Math.floor(3*(now-A.job.start)/(A.job.end-A.job.start)),0,3):-1;
function forecast(i,far,d){
 const x=distances[d],combo=i===A.path?resonance(i):0;
 const sec=Math.ceil(x.sec*(far?1.5:1));
 const dust=Math.floor(x.pay*(far?2:1)*(1+combo*.2+Math.floor(A.chapters[i]/5)*.1));
 return {i,far,d,sec,dust,combo,loot:systems[i].count*Math.ceil(x.pay/2)*(far?2:1)}
}
function chart(i,far,d,now=Date.now()){
 if(A.job||!systems[i]||!distances[d]||(far&&A.chapters[i]<2)||far&&d===3)return false;
 const job=forecast(i,far,d);
 A.job={...job,id:++A.serial,start:now,end:now+job.sec*1000,choices:[-1,-1,-1]};
 return true
}
function steer(id,stage,option,now=Date.now()){
 const j=A.job;
 if(!j||j.id!==id||stage!==chartStage(now)||stage>=3||j.choices[stage]!==-1||![0,1].includes(option))return false;
 j.choices[stage]=option;
 if(option)j.loot+=systems[j.i].count*Math.max(1,Math.floor(distances[j.d].pay/8));
 else j.dust+=Math.max(1,Math.floor(distances[j.d].pay/6));
 return true
}
function dock(id,now=Date.now()){
 const j=A.job;if(!j||id!==j.id||timeLeft(now))return false;
 A.dust+=j.dust;s[systems[j.i].resource]+=j.loot;
 A.visits[j.i]++;if(j.far)A.elite[j.i]++;
 A.last=j;A.job=null;return true
}
// Deep guardians telegraph an optional attack. An untouched cycle can
// slow damage but never heals enemies, steals resources or blocks mining.
const hazards=[
 {name:'태양 거울',cue:'거울 분쇄',info:'표식 위성에 반사막이 생깁니다. 두 거울을 차례로 깨면 모든 방벽이 한 겹 벗겨집니다.'},
 {name:'쌍극 교차',cue:'극성 반전',info:'두 고리가 교차할 때 중심핵을 누르세요. 위성이 충돌하며 남은 내구도가 25% 줄어듭니다.'},
 {name:'중력 포식',cue:'흡수 차단',info:'흡수선이 닿은 위성을 눌러 에너지를 빼앗으세요. 충전량이 가득 차고 위성 방벽이 사라집니다.'}
];
function hazard(){
 const c=s.blocks[0];
 if(!c?.active||!c.pattern||s.blocks.length<2||c.disarmed)return null;
 const k=c.pattern-1,t=s.orbitTime%10;
 if(t>=8)return null;
 const nodes=s.blocks.slice(1),index=(Math.floor(s.orbitTime/10)+(c.step||0))%nodes.length;
 const marked=nodes[index];
 return {c,k,t,marked,ready:k!==1||t>=2,aim:k===1?c:marked,caption:k===1&&t<2?'교차 '+Math.ceil(2-t)+'초':hazards[k].cue+(k===0?' '+(c.step||0)+'/2':'')}
}
function interrupt(b){
 const p=hazard();if(!p||!p.ready||p.aim!==b)return false;
 const {k,c,marked}=p;
 if(k===0&&!c.step){
  c.step=1;marked.plates=0;marked.h*=.7;ping(860,.17);waves.push({...b,t:.43,c:'#59ffe2'});
  notify('첫 거울 파괴 · 다음 표식을 누르세요',1300,true);save();return true
 }
 c.disarmed=true;if(typeof sweep==='function')sweep(2);A.intercepts++;A.dust+=1+s.danger;
 if(k===0)for(const n of s.blocks.slice(1))n.plates=Math.max(0,n.plates-1);
 if(k===1)for(const n of s.blocks.slice(1))n.h*=.75;
 if(k===2){s.charge=100;marked.plates=0;marked.h*=.45}
 waves.push({x:0,y:0,t:.43,c:'#83ffcc',size:8});scatter(marked,'#a8fff5',30);ping(360,.45,'triangle');
 notify(hazards[k].cue+' 성공 · 별가루 +'+(1+s.danger),1800,true);save();return true
}

// Triad campaign. Every five sectors still ends in a guardian.
// Old saves retain their board, research, expedition clock, crew and currency.
const houses=[
 {name:'유리 연방',zone:'청록 조선소',icon:'fleet',color:'#68f4ea',hue:193,ore:'조선소',event:'인접 광석 연쇄 절단',extra:'부품 +1',skill:'군집 공학',effect:'드론 피해',step:35},
 {name:'황금 길드',zone:'호박 운하',icon:'profit',color:'#ffcb56',hue:30,ore:'금고',event:'기본 수익의 10배 회수',extra:'결정 +1',skill:'성간 무역',effect:'채굴·부재 수익',step:18},
 {name:'일식 기사단',zone:'흑요 성채',icon:'heat',color:'#ff91bd',hue:302,ore:'축전탑',event:'오버드라이브 충전 +25%',extra:'코어 +1',skill:'태양 창',effect:'주무기·드론 피해',step:12}
];
const contracts=['표준','심층','극한'];
const challenge=()=>[1,3,8][s.danger];
const house=()=>(s.z-1)%3, faction=()=>houses[house()];
const training=()=>s.command.reduce((a,b)=>a+b,0);
const tuition=i=>1+Math.floor(s.command[i]/4);
const doctrine=i=>1+s.command[i]*houses[i].step/100;
function train(i){
 if(!houses[i]||s.badges<tuition(i))return false;
 s.badges-=tuition(i);s.command[i]++;return true
}
function assignSeal(){
 if(!available('command')||s.sealed===s.z||s.warp||guardian())return;
 s.sealed=s.z;
 const pool=s.blocks.filter(b=>b.k==='rock'&&!b.ice);
 if(!pool.length)return;
 const b=pool.reduce((a,b)=>Math.hypot(a.x,a.y+3)<Math.hypot(b.x,b.y+3)?a:b);
 b.seal=true;b.h*=1.35;b.m*=1.35
}
function claimSeal(b){
 if(!b.seal||b.claimed||b.h<=0)return;
 b.claimed=true;s[['parts','gems','cores'][house()]]++;
 s.salvaged++;s.badges+=s.salvaged%3===0?1:0;
 ping(1460,.22,'triangle');waves.push({...b,c:faction().color,t:.43,size:4});
 notify(faction().ore+' 해독 · '+faction().extra+(s.salvaged%3?' · '+s.salvaged%3+'/3':' · 휘장 +1'),1900,true);
 save()
}
function burstSeal(b){
 const id=house();A.salvage[id]++;
 waves.push({...b,c:faction().color,t:.43,size:4});
 if(id===0){for(let other of [...s.blocks])if(len(b,other)<3.6)blast(other,hp()*2.2,'boom')}
 if(id===1)s.money+=Math.ceil(value()*10);
 if(id===2)s.charge=Math.min(100,s.charge+25);
 pop({...b,y:b.y-1},['연쇄 절단','금고 +'+fmt(Math.ceil(value()*10)),'충전 +25%'][id],faction().color);
 ping([580,1030,260][id],.29,'triangle')
}
function clearReward(){
 const medals=(biome()===4?3:1)*(1+s.danger);
 s.badges+=medals;s.rep[house()]++;
 if(s.rep[house()]%5===0){s.parts+=5;s.cores+=1}
 return ' · 휘장 +'+medals+(s.rep[house()]%5===0?' · 공로 부품 +5 / 코어 +1':'')
}
const hasRelic=i=>s.relic===i||(training()>=6&&s.aux===i);
const wing=()=>training()>=3?s.wing:-1;
function swapSlot(key,other,i){
 if(s[other]===i)s[other]=s[key];
 s[key]=i
}
const squad=()=>!available('fleet')?-1:s.autoEscort&&guardian()?1:s.escort;
const deputy=()=>wing()===squad()&&s.escort!==squad()?s.escort:wing();
const speedReserve=()=>[0,.25,.5][s.reserve];
// The exposed core alternates defense and a telegraphed counter window.
// All bosses remain beatable without input. A successful timing strike
// breaks the defense and adds a one-time payout on destruction.
const tactics=[
 ['태양풍','평상시 피해 35% 감소','방어 무시'],
 ['위상 전환','주무기 피해 55% 감소','주무기 피해 3배'],
 ['중력장','드론 피해 80% 감소','드론 피해 5배']
];
const exposed=()=>guardian()&&s.blocks.length===1;
const windowOpen=b=>b&&b.phase!=null&&b.phase%9>=5&&!b.broken;
function counter(b){
 if(!b.active||!exposed()||!windowOpen(b))return;
 b.broken=true;b.h*=.62;s.charge=100;
 waves.push({...b,t:.43,size:9,c:'#63ffed'});scatter(b,'#9bfff2',34);
 notify('역류 성공 · 남은 내구도 −38% · 격파 시 휘장 +2',2500,true);
 ping(165,.45,'triangle');save()
}
function coreFactor(b,type){
 if(!b.active||b.phase==null||b.broken)return 1;
 const open=windowOpen(b);
 if(bossType()===0)return open?1:.65;
 if(bossType()===1&&type==='hit')return open?3:.45;
 if(bossType()===2&&type==='drone')return open?5:.2;
 return 1
}
function nextAction(){
 const p=hazard();
 if(p?.ready)return [p.aim,p.caption];
 const core=guardian();
 if(core){
  if(exposed())return [core,windowOpen(core)?'핵 역류':core.broken?'핵 집중':'역류 '+Math.ceil(5-(core.phase||0)%9)+'초'];
  const b=s.blocks.find(b=>weak(b)&&!b.tagged);
  if(b)return [b,'균열 '+Math.min(s.marks,2)+'/2']
 }
 const b=s.blocks.find(b=>b.seal&&!b.claimed);
 if(b)return [b,faction().ore+' 해독'];
 if(beacon&&s.blocks.includes(beacon))return [beacon,'신호 단축'];
 return academy&&!autoAim()&&!target&&nextTarget()?[nextTarget(),'다음 표적 지정']:[null,'']
}
function assist(){
 const [b]=nextAction();if(b)chooseRock(b)
}

const weapons=[
 {name:'펄스 드릴',icon:'power',z:1,tint:'#44eaff',desc:'한 곳에 화력을 집중합니다. 같은 광석을 연속 타격하면 피해가 15%씩 최대 90%까지 증가합니다.'},
 {name:'체인 아크',icon:'arc',z:1,tint:'#ca87ff',desc:'주 대상에 75% 피해를 주고 3곳까지 번집니다. 밀집된 광맥과 얼음층을 빠르게 걷어냅니다.'},
 {name:'융해 랜스',icon:'heat',z:2,tint:'#ff8756',desc:'장갑과 얼음층을 무시하고 장갑석·얼음·중심핵에 2배 피해를 줍니다. 일반 광석 피해는 85%입니다.'},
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
const weak=b=>b.k==='node'&&b===s.blocks[1+Math.floor(s.orbitTime/4.5)%(s.blocks.length-1)];
// Exploration uses real time. An expedition is immutable except for up to three
// signal boosts. Its entire payout and the cleared job share one save operation.
const destinations=[
 {name:'유리 고리',resource:'부품',key:'parts',icon:'fleet',color:'#67f4ff',relic:'쌍성 렌즈',flavor:'빙하 속에 잠든 조선소를 수색합니다.'},
 {name:'자수정 성운',resource:'결정',key:'gems',icon:'gem',color:'#e4a0ff',relic:'광맥 나침반',flavor:'금빛 광맥에서 결정을 분리합니다.'},
 {name:'일식 요새',resource:'코어',key:'cores',icon:'shell',color:'#ffc36c',relic:'일식 발생기',flavor:'옛 위성 기지에서 동력원을 회수합니다.'},
 {name:'경계 초소',resource:'휘장',key:'badges',icon:'log',color:'#ff91bd',relic:'삼각 인장',flavor:'세 세력의 교역 항로를 확보합니다.'}
];
const schedules=[
 {name:'첫 탐사',sec:60,loot:[3,5,1,1],data:1},
 {name:'10분',sec:600,loot:[4,8,1,1],data:1},
 {name:'1시간',sec:3600,loot:[20,36,5,4],data:5},
 {name:'8시간',sec:28800,loot:[120,200,30,24],data:30}
];
const milestones=[1,4,12,30,70];
function relicLevel(i){return milestones.filter(n=>s.scans[i]>=n).length}
function relicText(i,lv=Math.max(1,relicLevel(i))){
 return [
  '주무기 7회 발사마다 주변에 보조 광선 2발을 쏩니다. 한 발당 기본 피해의 '+(55+lv*15)+'%.',
  '금광 '+(8-lv)+'개를 캘 때마다 결정 1개를 추가로 얻습니다.',
  '보스전에서 '+(15-lv)+'초마다 전자기파를 방출해 모든 위성의 방벽을 한 겹 벗기고, 노출된 위성과 핵에 기본 피해의 '+(4+lv)+'배를 가합니다.',
  '세력 광석을 자동 또는 직접 파괴하면 부품 '+lv+'개를 얻고 충전량이 '+(lv*5)+'% 늘어납니다.'
 ][i]
}
const legs=f=>f?.legs||1;
function remaining(now=Date.now()){
 if(!s.flight)return 0;
 return clamp(Math.ceil((s.flight.end-now)/1000),0,schedules[s.flight.period].sec*legs(s.flight))
}
function dispatch(dest,period,now=Date.now(),count=1){
 if(![1,3,8].includes(count)||(!period&&count!==1)||schedules[period]?.sec*count>28800)return false;
 if(s.flight||!Number.isInteger(dest)||!Number.isInteger(period)||!destinations[dest]||!schedules[period]||((period===0)!==(s.trips===0)))return false;
 let duration=schedules[period].sec*1000*count;
 s.flight={dest,period,legs:count,start:now,end:now+duration,signals:0,readyAt:now};
 return true
}
function report(id,now=Date.now()){
 const f=s.flight;
 if(!f||id!==f.start||remaining(now))return null;
 const route=destinations[f.dest],plan=schedules[f.period],lv=relicLevel(f.dest);
 s[route.key]+=plan.loot[f.dest]*legs(f);s.scans[f.dest]+=plan.data*legs(f);
 s.trips+=legs(f);s.flight=null;
 if(s.relic===-1)s.relic=f.dest;
 const result={dest:f.dest,period:f.period,legs:legs(f),improved:relicLevel(f.dest)>lv};
 s.lastReport=result;return result
}
function setRelic(i){
 if(!relicLevel(i))return false;
 swapSlot('relic','aux',i);return true
}
let beacon=null;
function refreshBeacon(now=Date.now()){
 const f=s.flight;
 if(!f||f.signals>=3||now<f.readyAt||!remaining(now)||guardian()||s.warp){beacon=null;return}
 if(!beacon||beacon.h<=0||!s.blocks.includes(beacon)){
  const rocks=s.blocks.filter(v=>v.k==='rock'&&!v.seal&&v.h>0&&v!==target);
  beacon=rocks.length?rocks[Math.floor(rocks.length*.55)]:null
 }
}
function decode(b,now=Date.now()){
 const f=s.flight;
 if(!b||beacon!==b||!f||!remaining(now)||f.signals>=3||now<f.readyAt)return false;
 const cut=Math.min(schedules[f.period].sec*legs(f)*50,Math.max(0,f.end-now));
 f.end-=cut;f.signals++;f.readyAt=now+12000;beacon=null;
 scatter(b,'#9bffb5',18);waves.push({...b,t:.43,c:'#74ffbb'});ping(1450,.24);
 notify('탐사 신호 '+f.signals+'/3 · '+Math.ceil(cut/1000)+'초 단축',1650,true);
 save();return true
}
function lensShot(b){
 if(!hasRelic(0)||++s.lensHits<7)return;
 s.lensHits=0;
 const options=s.blocks.filter(n=>!locked(n)).sort((u,v)=>len(u,b)-len(v,b));
 for(let i=0;i<2;i++){
  const n=options[i]?.h>0?options[i]:options.find(v=>v.h>0);
  if(!n||n.h<=0)continue;
  beams.push({x:ship.x+(i?1:-1),y:ship.y,b:n,t:.19,c:'#5ff8ff'});
  blast(n,damage()*(.55+.15*relicLevel(0)),'lens')
 }
}
function pulse(dt){
 if(!hasRelic(2)||!guardian())return;
 s.pulseLeft-=dt;
 if(s.pulseLeft>0)return;
 const lv=relicLevel(2);s.pulseLeft=15-lv;
 waves.push({x:0,y:0,t:.43,c:'#ff9352',size:8});
 for(const b of [...s.blocks]){
  if(b.plates>0){b.plates--;scatter(b,'#ffc36c',9)}
  else blast(b,damage()*(4+lv),'pulse')
 }
 ping(255,.32,'triangle')
}

// Select from the current board only. Keep the last fitted weapon during warp.
function plan(){
 const g=guardian(),n=s.blocks.length;
 if(!n||s.warp)return [s.fitted??s.gun,'구역 이동 중'];
 if(g)return n===1?[2,'중심핵 노출']:[0,'수호 위성 감지'];
 if(s.z>=4&&s.blocks.some(b=>b.k==='shield'))return [3,'송신석 방어막 감지'];
 if(s.z>=2){
  let ice=0,metal=0;
  for(let b of s.blocks){if(b.ice)ice++;if(b.k==='armor')metal++}
  // A lower exit threshold prevents oscillation near the cutoff.
  if((ice+metal)>n*(s.fitted===2?.07:.19))return [2,ice>=metal?'얼음 광석 감지':'장갑석 감지']
 }
 return n>12?[1,'밀집 광맥 감지']:[0,'남은 광석 집중 채굴']
}
const recommended=()=>plan()[0],mode=()=>s.autoGun?s.fitted:s.gun;
function record(kind,body){
 s.journal.unshift({kind,body,z:s.z});s.journal.length=Math.min(12,s.journal.length);
 if(typeof eventToast==='function')eventToast(kind,body)
}
function syncGun(first=false){
 if(!s.autoGun){s.fitted=s.gun;return}
 if(!s.blocks.length||s.warp)return;
 let [next,why]=plan();
 if(next===s.fitted)return;
 s.fitted=next;previous=null;
 if(!first)record('swap',why+' → '+weapons[next].name+(next===3?'으로':'로')+' 자동 교체')
}
function toggleGun(){
 if(s.autoGun){s.gun=mode();s.autoGun=false}
 else{s.autoGun=true;syncGun()}
}
function enterZone(){
 s.z++;s.danger=s.nextDanger;generate();enterLesson();
 const gun=weapons.find(w=>w.z===s.z);
 if(gun&&!academy)record('unlock',gun.name+' 해금');
 syncGun();
 if(!gun&&!academy)notify(s.z+'구역 · '+areas[biome()][0],2000);
 save()
}

// Companion upgrades use only parts, and do not depend on the simulation speed.
const fleet=[
 {name:'미다스',role:'정제선',color:'#ffce55',icon:'profit',base:28,step:5,stat:'채굴 및 부재 수익'},
 {name:'베가',role:'포격선',color:'#ff8f69',icon:'heat',base:45,step:8,stat:'위성·중심핵 피해'},
 {name:'루멘',role:'전력선',color:'#6cfff3',icon:'bolt',base:42,step:7,stat:'오버드라이브 충전 속도'}
];
const partCost=i=>2+2*s.ranks[i];
const fleetPower=i=>fleet[i].base+s.ranks[i]*fleet[i].step;
const fleetBonus=i=>1+fleetPower(i)*(squad()===i?1:deputy()===i?.5:0)/100;
function upgradeShip(i){
 if(s.parts<partCost(i))return false;
 s.parts-=partCost(i);s.ranks[i]++;return true
}
function work(seconds){
 s.work+=seconds;
 const made=Math.floor(s.work/300);
 s.work-=made*300;s.parts+=made;return made
}
function study(i){
 if(s.cores<studyCost(i))return false;
 s.cores-=studyCost(i);s.lab[i]++;return true
}
const bossType=()=>Math.floor(s.z/5-1)%3;
const bosses=[
 ['태양 파수꾼','세 위성이 교대로 빛납니다. 금빛 위성을 눌러 균열을 만드세요.'],
 ['쌍성 방벽','두 궤도가 반대로 회전합니다. 바깥과 안쪽에서 번갈아 빛나는 위성을 노리세요.'],
 ['맥동 성핵','궤도가 넓어졌다 좁아집니다. 위성이 모일 때 중력 포탄으로 함께 공격하세요.']
];
function strike(b){
 if(!weak(b)||b.tagged)return;
 b.tagged=true;b.plates=0;s.marks++;b.h*=.55;
 waves.push({...b,t:.43,c:'#ffd340'});scatter(b,'#ffe97c',22);
 pop(b,'균열!','#fff3ad');ping(1380,.2);
 notify(s.marks===1?'균열 1/2 · 다른 금빛 위성을 노려요':s.marks===2?'균열 2/2 · 추가 코어 확보':'위성 균열 · 남은 내구도 −45%',1600,true)
}
let autoTimer=0,streak=0,previous=null;
function invest(i){
 if(!upgradeOpen(i)||s.money<cost(i))return false;
 s.money-=cost(i);s.lv[i]++;s.stats[1]++;return true
}
function automate(dt){
 if(!available('pilot'))return;
 if(s.autoBoost&&s.charge>=100&&!s.boost){s.boost=7;s.charge=0;s.stats[2]++;ping(1080,.23,'triangle')}
 autoTimer-=dt;
 if(autoTimer>0||!s.smartBuy)return;
 autoTimer=.7;
 const weights=[[1,1,1,1],[2,1.3,.55,1],[1,.8,2,.75]][s.smartBuy-1];
 const sorted=[0,1,2,3].sort((a,b)=>cost(a)/weights[a]-cost(b)/weights[b]);
 if(cost(sorted[0])<=s.money*(1-speedReserve())&&invest(sorted[0])&&!s.calm&&typeof document!=='undefined'){
  let btn=document.querySelector('[data-up="'+sorted[0]+'"]');
  btn?.animate?.([{filter:'brightness(1.7)'},{filter:'brightness(1)'}],{duration:420})
 }
}
function activateCore(){
 const core=s.blocks[0];core.active=true;if(s.z>=10||s.danger)core.pattern=1+bossType();s.orbitTime=0;s.pulseLeft=4;s.marks=0;
 const count=3+bossType();core.count=count;
 const first=academy&&s.z===5;
 core.m=core.h=first?1420:hp()*48*(1+Math.min(4,Math.floor(s.z/15)*.65));
 for(let n=0;n<count;n++)s.blocks.push({k:'node',n,plates:first?2:4,crackAt:0,x:0,y:0,h:first?245:hp()*18,m:first?245:hp()*18,v:n*.25});
 s.total+=count;s.charge=100;target=focus=null;updateOrbit(0);
 notify(bosses[bossType()][0]+' · '+(core.pattern?hazards[core.pattern-1].name+' 출현':'금빛 위성을 눌러 방벽 파괴'),2800,true);ping(180,.5,'triangle');save()
}
function updateOrbit(dt){
 s.orbitTime+=dt;
 if(exposed()){
  const b=s.blocks[0],was=windowOpen(b);
  b.phase=(b.phase??5)+dt;
  if(windowOpen(b)&&!was){ping(1210,.27);waves.push({...b,t:.43,size:5,c:'#61ffda'})}
 }
 const count=guardian().count||3;
 for(let b of s.blocks){
  if(b.k!=='node')continue;
  const pair=count===4,cross=pair&&b.n%2;
  const shift=guardian().pattern===2&&!s.blocks[0].disarmed?1.4*(1-Math.cos(s.orbitTime*TAU/10))*.5:0;
  const r=pair?(cross?3.7+shift:6.5-shift):count===5?4.65+1.25*Math.sin(s.orbitTime*.88):4.65;
  const a=s.orbitTime*(cross?-.30:.21)+TAU*b.n/count;
  b.x=r*Math.cos(a);b.y=r*Math.sin(a)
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
 lensShot(b);splitBeam(b);
 ping([400,720,240,130][id]*(s.boost?1.35:1),id===3?.22:.075,id===2?'sine':'triangle',.023)
}

const cost=i=>Math.floor((academy?[25,39,65,165]:[35,45,50,135])[i]*[1.23,1.3,1.38,1.32][i]**(s.lv[i]-(i===3?0:1)));
const biome=()=>(s.z-1)%5;
const eff=i=>available('gear')&&s.slots.includes(i)?(gear[i][3]+(s.gear[i]-1)*gear[i][4])/100:0;
const drillStep=lv=>academy&&lv<6?1.235:1.175;
const damage=()=>5*doctrine(2)*bonus(0)*drillStep(1)**Math.min(5,s.lv[0]-1)*1.175**Math.max(0,s.lv[0]-6)*1.045**(s.z-1);
const rate=()=>3.55*(1+0.12*(s.lv[1]-1));
const value=()=>5*pathPower(1)*doctrine(1)*fleetBonus(0)*bonus(1)*1.145**(s.z-1)*1.095**(s.lv[2]-1)*(1+eff(1));
const hp=()=>25*challenge()*(1+3.1*Math.min(1,9/s.z)**1.35)*1.23**Math.min(40,s.z-1)*1.207**Math.min(59,Math.max(0,s.z-41))*1.198**Math.max(0,s.z-100)*(1+(s.z-1)*.52)**1.37;
const dronePower=()=>damage()*pathPower(0)*doctrine(0)*s.lv[3]*.92*(1+eff(5));
const missions=[['광석 채굴',20],['장비 강화',4],['오버드라이브 가동',1],['구역 돌파',1]];
const goal=i=>missions[i][1]*((s.taken[i]+1)*(i===0?s.taken[i]+2:2)/2);
const reward=i=>[2,2,1,3][i]+Math.floor(s.taken[i]/5);
let ship={x:-5,y:2,a:-.4},focus=null,target=null,cooldown=0,droneCd=0,clock=0,combo=0,sparks=[],texts=[],beams=[],waves=[],shake=0;
function rng(){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function generate(){
 let R=academy&&s.z<=10?3:4+Math.min(2,Math.floor((s.z-1)/5)),area=biome();s.blocks=[];
 if(academy&&s.z<=6)firstBoard();
 else for(let j=-R;j<=R;j++)for(let i=-R*2;i<=R*2;i++){
  let x=(i+j*.5)*Math.sqrt(3),y=j*1.5,d=Math.hypot(x,y);
  if(d>R*1.74+.45+rng()*.95)continue;
  let p=rng(),k=p<.105?'gold':p<.18?'iceblue':p<.265?'bomb':p<.30?'gem':'rock';
  if(k==='rock'&&area===1&&rng()<.58)k='frost';
  if(k==='rock'&&(area===2||s.z>=8)&&rng()<.46)k='armor';
  if(area===3&&((j===0&&Math.abs(i)===R-1)||(j===-2&&i===1)))k='shield';
  if(!d)k=area===4?'core':'gem';
  const trainingScale=academy&&s.z>6&&s.z<15?.30+(s.z-7)*.0875:1;
  let m=hp()*trainingScale*({armor:1.55,core:35,gold:1.35,gem:1.6,bomb:.75,shield:2}[k]||1);
  s.blocks.push({x,y,k,m,h:m,v:rng(),ice:k==='frost'});
 }
 s.total=s.blocks.length;s.radius=Math.max(...s.blocks.map(b=>Math.hypot(b.x,b.y)))+1;
 focus=null;target=null;ship={x:-s.radius-(academy?.4:1.6),y:3,a:-.3};s.warp=0;assignSeal();
}
if(!s.total)generate();else for(let b of s.blocks)delete b.flash;
assignSeal();syncGun(true);
if(academy?.target>=0&&s.blocks[academy.target])focus=target=s.blocks[academy.target];
let canSave=true;
function save(){
 try{if(academy)academy.target=focus?s.blocks.indexOf(focus):-1;s.time=Date.now();localStorage.setItem(KEY,JSON.stringify(s));canSave=true}
 catch{canSave=false}
}
function offline(){
 if(D?.active||s.paused||!available('voyage'))return;
 let seconds=clamp((Date.now()-s.time)/1000,0,8*3600);
 if(seconds<45){work(seconds);s.time=Date.now();return}
 let parts=work(seconds);
 let coins=Math.floor(seconds*.35*value()*Math.min(4,(damage()*rate()+dronePower())/hp()));
 s.money+=coins;s.charge=100;s.boost=0;
 s.lastTrip={seconds:Math.floor(seconds),coins,parts};
 save();notify('부재 수익 +'+fmt(coins)+' 크레딧'+(parts?' · 부품 +'+parts:''),4500)
}
const locked=b=>b.k==='core'&&(!b.active||s.blocks.length>1);
function pick(x,y){
 let b=s.blocks.filter(b=>Math.hypot(x-b.x,y-b.y)<(b.k==='node'?1.65:b.active?2.2:1.04)).sort((a,b)=>len(a,{x,y})-len(b,{x,y}))[0];
 if(chooseRock(b)&&academy)save();
}
function scatter(b,color,n,force=1){
 if(s.calm)return;
 n=Math.min(n,(s.eco?50:165)-sparks.length);
 for(let i=0;i<n;i++){
 let a=Math.random()*TAU,r=(1+Math.random()*5)*force;
 sparks.push({x:b.x,y:b.y,u:Math.cos(a)*r,v:Math.sin(a)*r,t:.2+Math.random()*.42,c:color,r:.04+Math.random()*.15})}
}
function pop(b,t,c){if(texts.length>=10)texts.shift();texts.push({x:b.x,y:b.y-.55,t,c,life:.88})}
function blast(b,amount,type,gun=-1){
 if(!b||b.h<=0||locked(b))return;
 let k=b.k;
 if(b.ice){b.ice=false;scatter(b,'#9bfcff',10);if(gun!==2&&!eff(2)&&type!=='boom')return}
 if(gun!==3&&k!=='shield'&&s.blocks.some(v=>v.k==='shield'))amount*=.35;
 if(k==='armor'&&gun!==2)amount*=.5;
 if(b.plates>0){
  if(s.orbitTime>=b.crackAt){
   b.plates--;b.crackAt=s.orbitTime+(A.path===2?(.95-.13*resonance(2)):1.1);scatter(b,'#9bfcff',7);
   if(!b.plates)pop(b,'방벽 해제','#9bfcff')
  }
  return
 }
 amount*=coreFactor(b,type);
 if(weak(b))amount*=3;
 if(k==='node'||k==='core'){
  amount*=fleetBonus(1)*pathPower(2)*(A.path===2?1.15+resonance(2)*.15:1);
  const p=hazard();
  if(p&&k==='node'){
   if(p.k===0&&p.marked===b)amount*=.42;
   if(p.k===1&&!p.ready)amount*=.65;
   if(p.k===2&&p.marked===b&&p.t>3)amount*=.36
  }
 }
 if(['armor','frost','core'].includes(k))amount*=1+eff(2);
 if(type==='hit'&&Math.random()<eff(4)){amount*=4;pop(b,'치명타!','#ff9e7a')}
 // Keep a short first input window even when a returning player has a powerful build.
 if(b.active&&!b.broken&&(b.phase??5)<8)amount=Math.min(amount,Math.max(0,b.h-b.m*.2));
 b.h-=amount;b.flash=clock+.085;
 if(b.h>0)return;
 s.blocks.splice(s.blocks.indexOf(b),1);if(b===focus)focus=null;
 let bonus=Math.ceil(value()*(k==='gold'?(academy&&s.z<=6?3:6)+(available('atlas')&&A.path===1?goldPremium():0):k==='core'?25:1));
 s.money+=bonus;s.stats[0]++;combo++;
 if(b.seal){
  burstSeal(b);
  if(hasRelic(3)){s.parts+=relicLevel(3);s.charge=Math.min(100,s.charge+relicLevel(3)*5)}
 }
 scatter(b,k==='gold'?'#ffcd57':k==='bomb'?'#ff6246':'#87c4ff',12);
 if(k==='gold'&&hasRelic(1)&&++s.goldCount>=8-relicLevel(1)){
  s.goldCount=0;s.gems++;pop({...b,y:b.y-.9},'나침반 ◆ +1','#efb6ff')
 }
 if(k==='gem'){s.gems++;pop(b,'◆ +1','#efb6ff')}
 else if(k==='iceblue'){s.charge=Math.min(100,s.charge+8);pop(b,'⚡ +8%','#84fff9')}
 else if(k==='shield')pop(b,'송신석 파괴','#7affa6');
 else pop(b,'+'+fmt(bonus),'#ffdf67');
 if(k==='node'){s.charge=Math.min(100,s.charge+25);waves.push({...b,t:.43,c:'#43fff1'});ping(930,.18)}
 if(k==='core'){if(s.danger){A.deep++;A.dust+=s.danger*2}if(b.broken)s.badges+=2;s.cores+=(s.marks>=2?3:2)+s.danger*2;scatter(b,'#ffc347',72,2);shake=.3;waves.push({...b,t:.43})}
 if(k==='bomb'){
  shake=.18;waves.push({...b,t:.43});scatter(b,'#ff9947',28,1.8);ping(145,.28,'sawtooth',.055);
  for(let n of [...s.blocks])if(len(n,b)<2.05)blast(n,academy&&s.z<=6?b.m*1.9:hp()*1.7,'boom')
 }
}
function tick(dt){
 if(D?.active)return;
 clock+=dt;shake=Math.max(0,shake-dt);
 const advance=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(f(a[i]))a.splice(i,1)};
 advance(sparks,p=>{p.x+=p.u*dt;p.y+=p.v*dt;p.v+=3*dt;return(p.t-=dt)<0});
 advance(texts,p=>{p.y-=1.4*dt;return(p.life-=dt)<0});
 advance(beams,p=>(p.t-=dt)<0);advance(waves,p=>(p.t-=dt)<0);
 if(s.warp>0){
  s.warp-=dt;if(s.warp<=0)enterZone();return;
 }
 if(s.blocks.length===1&&s.blocks[0].k==='core'&&!s.blocks[0].active)activateCore();
 if(guardian())updateOrbit(dt);
 syncGun();
 automate(dt);
 if(s.autoLoot&&typeof collect==='function'&&s.stats.some((v,i)=>v>=goal(i)))collect();
 if(s.boost>0)s.boost=Math.max(0,s.boost-dt);
 else s.charge=Math.min(100,s.charge+dt*2.7*fleetBonus(2)*bonus(2)*(1+eff(3)));
 if(target?.h<=0)target=null;
 if(!target&&autoAim()){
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
 if(cooldown<=0){const carry=cooldown;shoot(target);cooldown+=Math.max(-.024,carry)}
 if(s.lv[3]&&droneCd<=0&&s.blocks.length){
  droneCd=.88;let b=autoAim()?(s.blocks.find(n=>n.k==='shield')||s.blocks.find(n=>n.k==='bomb')||s.blocks.find(n=>!locked(n))):(target?.h>0?target:null);
  if(b){beams.push({...drone(),b,t:.17,c:'#a4ff6d'});blast(b,dronePower(),'drone')}
 }
 pulse(dt);
 if(combo)ping(combo>1?975:755,.1,'sine',.04);
 if(combo>2){
  pop(ship,combo+' 연쇄!','#a1fff7');s.charge=Math.min(100,s.charge+combo*2)
 }
 if(!s.blocks.length){s.warp=2.2;s.stats[3]++;s.gems+=3;s.parts++;
  let result=biome()===4?(s.danger?'별가루 +'+s.danger*2+' · ':'')+'중심핵 돌파 · 코어 +'+(2+(s.marks>=2?1:0)+s.danger*2):'구역 돌파';
  notify(result+' · 결정 +3 · 부품 +1'+clearReward(),Math.floor(2100/s.pace),true);ping(1150,.4);save()}
}
function drone(){return{x:(s.radius+1.4)*Math.cos(clock*.82),y:(s.radius+1.4)*Math.sin(clock*.82)}}
