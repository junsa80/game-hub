const $=q=>document.querySelector(q),svg=id=>'<svg><use href="#'+id+'"/></svg>',set=(q,v)=>{let o=$(q);if(o.textContent!==String(v))o.textContent=v};
let audio,toastTimer,tab='',last=performance.now(),menu=$('#panel'),detail=$('article');
const eventTimers={},pending={};
function clearEvent(kind){
 delete pending[kind];clearTimeout(eventTimers[kind]);$('#'+kind).hidden=true
}
function eventToast(kind,body){
 lastHud=-Infinity;
 if(menu.open){pending[kind]=body;return}
 const el=$('#'+kind);clearTimeout(eventTimers[kind]);
 el.textContent=body;el.hidden=false;
 eventTimers[kind]=setTimeout(()=>clearEvent(kind),kind==='unlock'?3700:3000)
}
menu.addEventListener('close',()=>{
 for(let kind in pending){
  const body=pending[kind];delete pending[kind];
  if(kind!=='swap'||s.autoGun)eventToast(kind,body)
 }
 resize()
});
function eventLog(){
 const div=document.createElement('div');div.className='journal';
 for(let item of s.journal){
  const row=document.createElement('div');
  row.textContent=item.z+'구역 · '+item.body;row.className=item.kind==='unlock'?'found':'';
  div.append(row)
 }
 return div.outerHTML
}
function commandPanel(){
 const f=faction(),done=training(),i=house();
 let h='<section class="sectorArt campaign" style="--tone:'+f.color+'"><i></i><img src="ship.svg" alt=""><small>구역 '+s.z+' · '+f.name+'</small><strong>'+f.zone+'</strong><span>'+f.ore+' · '+f.event+'</span></section>';
 h+='<p>표식 광석은 자동으로 깨져도 효과가 발동합니다. 깨지기 전에 직접 해독하세요. 추가 보상은 '+f.extra+'입니다. 해독 3회마다 휘장 +1 ('+s.salvaged%3+'/3).</p>';
 h+='<div class="parts"><b>휘장 '+s.badges+'개</b><small>일반 구역 +1 · 보스 +3</small></div>';
 h+='<h3>구역 난이도 · 현재 '+contracts[s.danger]+'</h3>';
 h+=s.z>=10?options('nextDanger',contracts)+'<p>다음 구역부터 '+contracts[s.nextDanger]+' 적용 · 광석과 보스 내구도 ×'+[1,3,8][s.nextDanger]+' · 돌파 휘장 ×'+(s.nextDanger+1)+' · 보스 코어 +'+(2*s.nextDanger)+'</p>':'<p>10구역부터 심층·극한 난이도를 선택해 휘장과 코어를 더 받을 수 있습니다.</p>';
 h+='<h3>영구 연구 · 합계 Lv.'+done+'</h3>';
 h+=houses.map((v,k)=>{
  const lv=s.command[k],need=tuition(k);
  return '<div class="row">'+svg(v.icon)+'<div>'+v.skill+' <b>Lv.'+lv+'</b><small>'+v.effect+'<br>+'+lv*v.step+'% → +'+(lv+1)*v.step+'%</small></div><button class="cost '+(need<=s.badges?'on':'poor')+'" data-train="'+k+'">휘장 '+need+'</button></div>'
 }).join('');
 h+='<p role="status" id="training">합계 Lv.3에 지원선, Lv.6에 보조 유물 슬롯이 열립니다.</p>';
 h+='<div class="switch"><button data-tab="fleet">함대 '+(done>=3?'편성':'Lv.3')+'</button><button data-tab="relics">유물 '+(done>=6?'장착':'Lv.6')+'</button><button data-route="3">휘장 탐사</button></div>';
 h+='<button class="cost" data-tab="saga">세력 의뢰와 특별 원정</button><h3>세력 항로</h3><p>구역마다 아래 순서로 관할 세력이 바뀝니다. 각 세력에서 구역 5개를 돌파할 때마다 부품 5개와 코어 1개를 받습니다.</p>';
 for(let k=0;k<3;k++){
  const n=(i+k)%3,v=houses[n];
  h+='<section class="routeLine" style="--tone:'+v.color+'"><b>'+(k?'구역 '+(s.z+k):'현재')+' · '+v.name+'</b><small>'+v.zone+' · '+v.event+'<br>돌파 '+s.rep[n]+'회 · 다음 보상까지 '+(5-s.rep[n]%5)+'회</small></section>'
 }
 return h
}
function supportPanel(relic){
 const n=relic?6:3,key=relic?'aux':'wing',primary=relic?'relic':'escort',title=relic?'보조 유물':'지원선';
 if(training()<n)return '<button class="cost link" data-tab="command">'+title+' 해금 · 세력 연구 '+training()+' / '+n+'</button>';
 let items=relic?destinations:fleet;
 return '<h3>'+title+'</h3><p>'+(relic?'다른 유물 한 개를 추가로 장착할 수 있습니다.':'다른 동행선 한 대의 효과를 50% 더합니다.')+'</p><div class="switch sub">'+items.map((r,i)=>{
  if(s[primary]===i||relic&&!relicLevel(i))return '';
  return '<button data-support="'+i+'" class="'+(s[key]===i?'selected':'')+'" aria-pressed="'+(s[key]===i)+'">'+(relic?r.relic:r.name+' +'+fleetPower(i)/2+'%')+'</button>'
 }).join('')+'<button data-support="-1" class="'+(s[key]<0?'selected':'')+'">'+(relic&&s.scans.filter(Boolean).length<2?'추가 유물 필요':'해제')+'</button></div>'
}
function preferences(){
 return '<h3>효과음 크기</h3>'+options('volume',['무음','작게','보통','크게'])+'<h3>화면 설정</h3><div class="switch">'+['calm','eco'].map((k,i)=>'<button data-toggle="'+k+'" class="'+(s[k]?'selected':'')+'" aria-pressed="'+s[k]+'">'+['동작 줄이기','저전력 모드'][i]+' '+(s[k]?'켬':'끔')+'</button>').join('')+'</div><p>동작 줄이기는 흔들림·섬광·파편을 끕니다. 저전력 모드는 그래픽을 초당 30프레임으로 제한합니다.</p><p>R 원정 · F 특수 행동 · 1~4 강화 · Space 오버드라이브 · P 일시정지</p>'
}
const baseStat=i=>[damage(),rate()/(mode()===3?2.4:1),value(),dronePower()][i];
const statText=(i,n=baseStat(i))=>i===1?n.toFixed(2):n>=1000?fmt(n):+n.toFixed(n<100?1:0);
function statPair(i){
 const a=baseStat(i);
 const b=[a*drillStep(s.lv[0]),a+.426/(mode()===3?2.4:1),a*1.095,damage()*pathPower(0)*doctrine(0)*(s.lv[3]+1)*.92*(1+eff(5))][i];
 return statText(i,a)+' → '+statText(i,b)+(i===1?'/초':'')
}

// Star atlas views share the existing dialog and its keyboard focus.
let region=A.job?.i??A.path,farRoute=A.job?.far||false,distance=A.job?.d??0;
const atlasTabs=['atlas','saga','paths'];
const starNav=()=>'<div class="switch atlasNav">'+atlasTabs.map((k,i)=>'<button data-tab="'+k+'" class="'+(tab===k?'selected':'')+'">'+['특별 원정','세력 의뢰','항법 연구'][i]+'</button>').join('')+'</div>';
const regionName=j=>systems[j.i][j.far?'far':'name'];
const starCost=j=>'별가루 +'+j.dust+' · '+systems[j.i].reward+' +'+j.loot;
function starChoice(i){
 return '<div class="skyTabs">'+houses.map((h,k)=>'<button style="--star:'+h.color+'" data-region="'+k+'" aria-pressed="'+(i===k)+'">'+svg(h.icon)+h.name+(quest(k).ready?' ◆':'')+'</button>').join('')+'</div>'
}
function starArt(j){
 const shape=[
 [[12,67],[33,29],[60,63],[87,27]],
 [[12,49],[39,69],[58,22],[88,48]],
 [[10,70],[33,26],[72,24],[88,66]]
 ][j.i].map(([x,y])=>[x,j.far?96-y:y]);
 const pts=shape.map(([x,y])=>x*4+','+y*1.5).join(' ');
 let h='<div class="starArt" style="--star:'+houses[j.i].color+'"><i></i><svg class="trail" viewBox="0 0 400 150" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.7" stroke-dasharray="5 6" points="'+pts+'"/>';
 h+=shape.map(([x,y],n)=>'<g transform="translate('+x*4+' '+y*1.5+')"><circle r="'+(n===3?12:8)+'" fill="#0a1636" stroke="currentColor" stroke-width="2"/><circle r="3.8" fill="white"/></g>').join('')+'</svg>';
 const stage=chartStage(),point=shape[Math.max(0,stage)];
 return h+'<img src="ship.svg" alt="" style="left:'+point[0]+'%;top:'+point[1]+'%"><strong>'+regionName(j)+'</strong><small>'+(j.far?'외곽':'내곽')+' · '+houses[j.i].name+'</small></div>'
}
function atlasPanel(){
 const j=A.job||forecast(region,farRoute,distance),i=j.i,p=systems[i],stage=chartStage();
 let h=starNav();
 if(!A.job)h+=starChoice(i);
 h+=starArt(j);
 if(!A.job){
  h+='<div class="switch"><button data-far="0" class="'+(!farRoute?'selected':'')+'">'+p.name+'</button><button data-far="1" '+(A.chapters[i]<2?'disabled':'')+' class="'+(farRoute?'selected':'')+'">'+p.far+(A.chapters[i]<2?' · 의뢰 2단계':'')+'</button></div>';
  h+='<div class="switch times">'+distances.map((t,k)=>farRoute&&k===3?'':'<button data-distance="'+k+'" class="'+(distance===k?'selected':'')+'">'+tripTime(forecast(i,farRoute,k).sec)+'</button>').join('')+'</div>';
  h+='<div class="starPayout">'+starCost(j)+'<small>항법 연계 '+j.combo+'/3 · 별가루 +'+j.combo*20+'%'+(j.combo===3?'':' · 항법 연구에서 조합 확인')+'</small></div>';
  h+='<button class="cost on launch" data-chart>원정 출발 · '+tripTime(j.sec)+'</button><p>기존 탐사와 동시에 진행됩니다. 게임을 닫아도 귀환하며, 비행 중 세 번의 선택으로 보상을 더 받을 수 있습니다.</p>';
  if(A.last)h+='<div class="fit"><b>최근 귀환 · '+regionName(A.last)+'</b><small>'+starCost(A.last)+'</small></div>'
 }else{
  h+='<div id="journey" data-stage="'+stage+'"><div class="parts"><b id="starETA">'+(stage<3?tripTime(timeLeft()):'귀환 완료')+'</b><small>'+j.choices.filter(c=>c>=0).length+' / 3 선택 · '+starCost(j)+'</small></div><div class="track"><div id="journeyBar"></div></div>';
  if(stage===3)h+='<button class="cost on launch" data-dock="'+j.id+'">원정 보상 받기</button>';
  else{
   h+='<h3>'+['첫 번째','두 번째','마지막'][stage]+' 경유지 · '+[p.task,'파편 지대','귀환 통로'][stage]+'</h3>';
   if(j.choices[stage]<0)h+='<div class="switch decision"><button data-steer="0" data-stage="'+stage+'" data-job="'+j.id+'">성운 분석<br>별가루 +'+Math.max(1,Math.floor(distances[j.d].pay/6))+'</button><button data-steer="1" data-stage="'+stage+'" data-job="'+j.id+'">'+p.task+'<br>'+p.reward+' +'+p.count*Math.max(1,Math.floor(distances[j.d].pay/8))+'</button></div><p>경유지마다 한 번 선택할 수 있습니다. 선택하지 않으면 기본 보상으로 통과합니다.</p>';
   else h+='<div class="fit" role="status"><b>'+(j.choices[stage]?p.task:'성운 분석')+' 완료</b><small>추가 보상이 반영됐습니다. 다음 지점까지 자동 항해합니다.</small></div>';
   h+='<button class="cost link" data-go>채굴 화면으로</button>'
  }
  h+='</div>'
 }
 return h
}
function storyPanel(){
 const i=region,p=systems[i],q=quest(i);
 let h=starNav()+starChoice(i);
 h+='<div class="starStory" style="--star:'+houses[i].color+'"><small>'+houses[i].name+' · '+(q.cycle+1)+'회차 · '+(q.k+1)+'/5</small><h3>'+q.title+'</h3><p>'+q.story+'</p>';
 h+='<div class="chapters">'+p.titles.map((t,k)=>'<i class="'+(k<q.k?'done':k===q.k?'now':'')+'"></i>').join('')+'</div>';
 h+='<strong>'+q.label+'　'+q.have+' / '+q.need+'</strong><p>별가루 +'+q.dust+' · 휘장 +'+(q.k+1)+(q.n===1?' · 외곽 성계 개방':q.k===4?' · 원정 별가루 +10%':'')+'</p>';
 h+=q.ready?'<button class="cost on launch" data-contract="'+q.n+'" data-house="'+i+'">의뢰 보상 받기</button>':'<button class="cost link" '+([0,2,4].includes(q.k)?'data-tochart':'data-go')+'>'+([0,2,4].includes(q.k)?'특별 원정 보기':'채굴 계속하기')+'</button>';
 h+='</div><p>의뢰는 누적 기록을 사용합니다. 2단계를 마치면 외곽 성계가 열립니다. 5단계 완료 시 같은 세력의 별가루 보상이 영구 증가하고 다음 회차가 시작됩니다.</p>';
 h+=houses.map((v,k)=>'<div class="ledger"><b>'+v.name+'</b><span>의뢰 '+A.chapters[k]+' · 귀환 '+A.visits[k]+' · 외곽 '+A.elite[k]+'</span></div>').join('');
 return h+'<div class="fit"><b>심층 전적</b><small>패턴 차단 '+A.intercepts+'회 · 고난도 보스 격파 '+A.deep+'회</small></div>'
}
function pathPanel(){
 const i=region,p=systems[i],lv=A.levels[i],sync=links(i),active=A.path===i;
 let h=starNav()+starChoice(i)+'<div class="parts"><b>별가루 '+fmt(A.dust)+'</b><small>사용 중 · '+systems[A.path].role+'</small></div>';
 const detailText=['분광탄 '+Math.min(3,1+resonance(i))+'발 · 한 발당 '+Math.round(50+40*resonance(i)+8*Math.min(12,lv))+'%','금광 추가 수익 ×'+goldPremium(),'보스 피해 +'+(15+15*resonance(i))+'% · 방벽 타격 간격 '+(.95-.13*resonance(i)).toFixed(2)+'초'][i];
 h+='<section class="starStory" style="--star:'+houses[i].color+'"><small>선택 효과 · 연계 '+resonance(i)+'/3</small><h3>'+p.role+'</h3><p>'+p.skill+'</p><strong>'+detailText+'</strong>';
 h+='<div class="linkList">'+[weapons[p.gun].name,fleet[p.ship].name,destinations[p.relic].relic].map((t,k)=>'<button data-tab="'+['arms','fleet','relics'][k]+'" class="'+(sync[k]?'linked':'')+'">'+(sync[k]?'✓ ':'')+t+'</button>').join('')+'</div>';
 h+='<button class="cost link '+(active?'on':'')+'" data-path="'+i+'" '+(active?'disabled':'')+'>'+(active?'항법 사용 중':'이 항법으로 변경')+'</button></section>';
 h+='<div class="row"><div>영구 연구 Lv.'+lv+'<small>'+p.perk+' +'+lv*p.step+'% → +'+(lv+1)*p.step+'%</small></div><button class="cost '+(A.dust>=pathCost(i)?'on':'poor')+'" data-starup="'+i+'">별가루 '+pathCost(i)+'</button></div><p id="starNote" role="status">연구 효과는 항법을 바꿔도 유지됩니다. 위 장비를 누르면 장착 메뉴가 열립니다. 출발 시 같은 세력의 연계 하나마다 원정 별가루가 20% 늘어납니다.</p>';
 return h
}
function atlasClick(d){
 if(d.region!=null){region=+d.region;farRoute=false;show(tab)}
 else if(d.far!=null){farRoute=!!+d.far;if(farRoute&&distance===3)distance=2;show(tab)}
 else if(d.distance!=null){distance=+d.distance;show(tab)}
 else if(d.chart!=null&&chart(region,farRoute,distance)){show('atlas');sweep(0);ping(270,.35,'triangle')}
 else if(d.steer!=null){if(steer(+d.job,+d.stage,+d.steer))ping(1290,.23);show('atlas')}
 else if(d.dock!=null&&dock(+d.dock)){
  region=A.last.i;distance=A.last.d;farRoute=A.last.far;
  show('saga');menu.scrollTop=0;detail.querySelector('.atlasNav').insertAdjacentHTML('afterend','<div class="starPayout" role="status">회수 완료 · '+starCost(A.last)+'</div>');sweep(1);ping(1160,.32,'triangle')
 }
 else if(d.contract!=null&&rewardQuest(+d.house,+d.contract)){show('saga');ping(910,.34)}
 else if(d.tochart!=null){farRoute=A.chapters[region]>=2;if(farRoute&&distance===3)distance=2;show('atlas')}
 else if(d.path!=null){A.path=+d.path;show('paths')}
 else if(d.starup!=null){
  if(researchStar(+d.starup)){show('paths');set('#starNote','연구 완료 · '+systems[region].perk+' +'+A.levels[region]*systems[region].step+'%');ping(1010,.2)}
  else set('#starNote','별가루 '+(pathCost(region)-A.dust)+'개가 더 필요합니다.')
 }
}
let previousSky='',lastGate='';
function starHud(){
 const j=A.job,n=timeLeft(),stage=chartStage(),pending=systems.findIndex((_,i)=>quest(i).ready);
 const id=j?j.i:pending>=0?pending:A.path;
 const key=[j?.id,n,id,A.dust,A.path,A.chapters[id],pending,A.visits[id],s.rep[id],A.salvage[id],stage,j?.choices[stage],resonance()].join('/');
 if(key!==previousSky){
  previousSky=key;
  const q=quest(id),live=!!j&&stage<3&&j.choices[stage]===-1;
  $('#atlas').classList.toggle('ready',j?!n||live:pending>=0);
  set('#starLabel',j&&!n?'귀환':'원정');$('#atlas').setAttribute('aria-label',j&&!n?'원정 귀환 · 보상 회수':j?'원정 · '+tripTime(n):'특별 원정');
  set('#starTag',j?'특별 원정 · '+(n?tripTime(n):'도착'):'별가루 '+fmt(A.dust)+' · '+resonance()+'/3 연계');
  set('#starName',j?regionName(j):pending>=0?'의뢰 보상 도착':systems[A.path].role);
  set('#starGoal',j?(n?(live?'경유지 선택 가능':'자동 항해 중'):'보상 회수 가능'):q.title+' · '+q.have+'/'+q.need);
  $('#starProgress').style.width=(j?100*(1-n/j.sec):Math.min(100,100*q.have/q.need))+'%';
  $('#courseHud').dataset.tab=pending>=0&&!j?'saga':'atlas';
  $('#courseHud').dataset.jump=id;
  if(j&&lastGate!==j.id+'-'+stage){if(lastGate)ping(stage===3?1140:680,.24,'triangle');lastGate=j.id+'-'+stage}
 }
 if(menu.open&&tab==='atlas'&&j&&$('#journey')){
  if(+$('#journey').dataset.stage!==stage)show('atlas');
  if(n)set('#starETA',tripTime(n));
  $('#journeyBar').style.width=(100*(1-n/j.sec))+'%'
 }
}

function campaignHud(){
 const f=faction();$('#sec').dataset.number='S'+s.z;
 if($('#flag').dataset.house!==String(house())){
  $('#flag').dataset.house=house();$('#crest').innerHTML=svg(f.icon);
  document.body.style.setProperty('--tone',f.color);set('#owner',f.name);
 }
 set('#medals',(s.danger?contracts[s.danger]+' ':'')+'휘장 '+fmt(s.badges));
 $('#flag').setAttribute('aria-label',f.name+' · 세력 연구 · 휘장 '+s.badges+'개');
 const [b,title]=nextAction(),button=$('#action');
 button.hidden=!b;set('#action',title);
 button.classList.toggle('counter',!!b&&windowOpen(b));
 if(exposed()){
  const core=guardian(),t=tactics[bossType()];
  set('#hint',core.broken?'역류 성공 · 휘장 +2':windowOpen(core)?t[2]+' · 핵 터치':t[0]+' · '+t[1])
 }
 document.body.classList.toggle('calm',s.calm);document.body.classList.toggle('eco',s.eco)
}

function fleetPanel(){
 const trip=s.lastTrip;
 let h='<div class="parts"><b>보유 부품 '+s.parts+'개</b><small>5분마다 +1 · 구역 돌파 시 +1</small></div>';
 h+='<p>동행선 한 대를 골라 무료로 교체할 수 있습니다. 지원선 슬롯을 열면 두 함선이 함께 출격합니다. 자동 강화는 부품을 쓰지 않습니다.</p>';
 h+=supportPanel(false);
 h+=fleet.map((f,i)=>{
  const current=s.escort===i;
  return '<section class="escort '+(current?'chosen':'')+'" style="--ship:'+f.color+'"><div class="row">'+svg(f.icon)+'<div>'+f.name+' <small>'+f.role+' Lv.'+(s.ranks[i]+1)+'</small></div><button class="cost '+(current?'on':'')+'" data-escort="'+i+'" '+(current?'disabled':'')+'>'+(current?'동행 중':'출격')+'</button></div><div class="row"><div>'+f.stat+'<small>+'+fleetPower(i)+'% → +'+(fleetPower(i)+f.step)+'%</small></div><button data-rank="'+i+'" class="cost '+(s.parts<partCost(i)?'poor':'')+'">강화 · 부품 '+partCost(i)+'</button></div></section>'
 }).join('');
 h+='<p id="fleetMsg" role="status">부재 중에도 최대 8시간 동안 크레딧과 부품을 모읍니다. 보스와 구역은 돌아온 뒤 이어서 진행합니다.</p>';
 if(trip)h+='<div class="parts">지난 부재 '+(trip.seconds<60?trip.seconds+'초':Math.floor(trip.seconds/60)+'분')+'<small>크레딧 +'+fmt(trip.coins)+' · 부품 +'+trip.parts+'</small></div>';
 return h+'<button class="cost" data-tab="voyage">탐사정 파견 및 보상</button>'
}

let chosenLegs=1;
let chosenRoute=s.lastReport?.dest??0,chosenPeriod=s.trips?1:0;
const tripTime=n=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].slice(n>=3600?0:1).map(a=>String(a).padStart(2,'0')).join(':');
function flightHud(){
 const f=s.flight,n=remaining(),button=$('#expedition');
 button.classList.toggle('running',!!f&&n>0);button.classList.toggle('ready',!!f&&!n);
 set('#voyageTitle',!f?'탐사':n?'탐사 중':'회수');
 if(!f||!menu.open||tab!=='voyage'||!$('#eta'))return;
 if(!n){show('voyage');return}
 set('#eta',tripTime(n));$('#course').style.width=(100-100*n/(schedules[f.period].sec*legs(f)))+'%'
}
function routePanel(){
 const f=s.flight,i=f?f.dest:chosenRoute,j=f?f.period:chosenPeriod,r=destinations[i],p=schedules[j],n=remaining(),done=f&&!n;
 const count=f?legs(f):chosenLegs;
 const span=(j?p.name:'1분')+(count>1?' × '+count:''),lv=relicLevel(i);
 let h='<section class="mission" style="--tone:'+r.color+'">';
 if(!f){
  h+='<div class="routes">'+destinations.map((x,k)=>'<button data-route="'+k+'" style="--tone:'+x.color+'" aria-pressed="'+(k===i)+'">'+svg(x.icon)+x.resource+' +'+p.loot[k]*count+'</button>').join('')+'</div>'
 }
 h+='<div class="sectorArt"><i></i><img src="ship.svg" alt=""><small>'+(f?(done?'귀환 완료':'탐사 중 · '+span):j?'탐사 목적지':'첫 탐사 · 1분')+'</small><strong>'+r.name+'</strong><span>'+r.resource+' +'+p.loot[i]*count+'　자료 +'+p.data*count+'</span></div>';
 if(!f){
  if(s.trips)h+='<div class="switch periods">'+schedules.map((x,k)=>k?'<button data-period="'+k+'" aria-pressed="'+(k===j)+'" class="'+(k===j?'selected':'')+'">'+x.name+'</button>':'').join('')+'</div>';
  if(j===1||j===2)h+='<div class="switch periods">'+[1,3,8].map(n=>'<button data-legs="'+n+'" aria-pressed="'+(count===n)+'" class="'+(count===n?'selected':'')+'">'+n+'회'+(n>1?' 연속':'')+'</button>').join('')+'</div><p>총 '+tripTime(p.sec*count)+' · 마지막 귀환 후 한 번에 회수합니다.</p>';
  h+='<p>'+r.flavor+' '+['부품은 동행선 강화에','결정은 장비 획득에','코어는 영구 연구에','휘장은 세력 연구에'][i]+' 씁니다.</p>'
 }else if(!done){
  h+='<div class="parts"><b id="eta">'+tripTime(n)+'</b><small>단축 신호 '+f.signals+' / 3</small></div><div class="track"><div id="course" style="width:'+(100-100*n/(p.sec*count))+'%"></div></div>'
 }
 h+='<div class="fit"><b>'+r.relic+' · '+(!lv?'첫 회수 시 획득':lv===5?'최대 레벨':'자료 '+s.scans[i]+' / '+milestones[lv])+'</b><small>'+relicText(i)+'</small></div>';
 if(!f)h+='<button class="cost on launch" data-launch>'+span+' 탐사 시작</button><p>탐사정은 게임을 닫아도 실제 시간으로 이동합니다. 귀환 후 보상을 받으면 다시 파견할 수 있어요.</p>';
 else if(done)h+='<button class="cost on launch" data-report="'+f.start+'">보상 받기 · '+r.resource+' +'+p.loot[i]*count+'</button>';
 else h+='<button class="cost on launch" data-go>채굴 계속하기</button><p>'+(f.signals<3?'채굴 중 초록 신호를 누르면 한 번에 5%씩, 최대 3번 빨라집니다. ':'신호를 모두 모아 15% 단축했습니다. ')+'2배속과 관계없이 탐사는 게임을 닫아도 계속됩니다.</p>';
 return h+'</section>'
}
function relicPanel(){
 const f=s.lastReport;
 let h='';
 if(f){
  const r=destinations[f.dest],p=schedules[f.period];
  h='<div class="fit" role="status"><b>최근 회수 · '+r.resource+' +'+p.loot[f.dest]*legs(f)+' · 자료 +'+p.data*legs(f)+'</b><small>'+r.relic+(f.improved?' Lv.'+relicLevel(f.dest)+' 달성':' 자료 축적')+(s.relic===f.dest?' · 장착 중':'')+'</small></div>'
 }
 h+='<p>목적지마다 탐사 자료가 쌓여 유물이 자동으로 강화됩니다. 주 유물은 한 개를 선택합니다.</p>';
 h+=supportPanel(true);
 h+=destinations.map((r,i)=>{
  const lv=relicLevel(i),current=s.relic===i;
  return '<div class="artifact" style="--tone:'+r.color+'"><div class="row">'+svg(r.icon)+'<div>'+r.relic+(lv?' Lv.'+lv:'')+'<small>'+r.name+' · '+(lv===5?'최대 레벨':'자료 '+s.scans[i]+' / '+milestones[lv])+'</small></div><button class="cost '+(current?'on':'')+'" '+(!lv?'data-target="'+i+'"':'data-relic="'+i+'"')+(current?' disabled':'')+'>'+(!lv?'탐사':current?'장착 중':'장착')+'</button></div><p>'+relicText(i)+'</p></div>'
 }).join('');
 return h+'<button class="cost on" data-tab="voyage">'+(s.flight?'진행 상황 보기':'다음 탐사 선택')+'</button>'
}

function notify(t,d=1750,important=false){clearTimeout(toastTimer);$('#note').classList.toggle('important',important);set('#note',t);$('#note').style.opacity=1;toastTimer=setTimeout(()=>$('#note').style.opacity=0,d)}
function wake(){try{audio??=new AudioContext();if(s.sound&&audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
// A filtered noise sweep marks launch, recovery and shield collapse.
// Reuse the buffer, then disconnect every transient node when its voice ends.
let noiseClip,lastSweep=-1;
function sweep(kind){
 if(!audio||!s.sound||!s.volume||document.hidden||audio.state!=='running'||s.eco)return;
 const t=audio.currentTime;if(t-lastSweep<.2)return;lastSweep=t;
 if(!noiseClip){
  noiseClip=audio.createBuffer(1,Math.ceil(audio.sampleRate*.72),audio.sampleRate);
  const data=noiseClip.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
 }
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 const [start,end,d]=[[110,2300,.64],[1580,240,.44],[2700,95,.55]][kind];
 src.buffer=noiseClip;filter.type='bandpass';filter.Q.value=1.85;
 filter.frequency.setValueAtTime(start,t);filter.frequency.exponentialRampToValueAtTime(end,t+d);
 gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(.06*s.volume,t+d*.17);gain.gain.exponentialRampToValueAtTime(.0001,t+d);
 src.connect(filter);filter.connect(gain);gain.connect(audio.destination);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()};src.start(t);src.stop(t+d)
}
let lastSound=0;
function ping(freq,d=.13,type='sine',v=.044){
 if(!audio||!s.volume||!s.sound||document.hidden||audio.state!=='running')return;
 if(d<.13){if(audio.currentTime-lastSound<(s.eco?.09:.045))return;lastSound=audio.currentTime}
 let o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime;
 o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.41,t+d);
 a.gain.setValueAtTime(v*[0,.35,.8,1.3][s.volume],t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a);a.connect(audio.destination);o.start();o.stop(t+d)
}
document.addEventListener('pointerdown',wake,{passive:true});
$('footer').innerHTML=upgrades.map((u,i)=>'<button data-up="'+i+'"><span>'+svg(icons[i])+'<b>'+u+'<small></small></b></span><em class="pair"></em><div class="buy">'+svg('coin')+'<span></span></div></button>').join('');
const buttons=[...document.querySelectorAll('footer button')];

const unlockLabel=['','무기고','동행 함대','오버드라이브','첫 파수꾼','탐사정','자동화','장비와 임무','영구 연구','심층 보스','외곽 교신','특별 원정'];
const currentObjective=()=>[
 null,
 ['드릴 출력 Lv.2',s.lv[0]>=2],
 ['융해 랜스 장착',s.gun===2],
 ['베가 출격',s.escort===1],
 ['오버드라이브 발동',s.stats[2]>0],
 ['금빛 위성 균열',s.marks>0],
 ['탐사정 파견',!!s.flight||s.trips>0],
 ['자동 조준 선택',academy?.auto],
 ['장비 획득',s.gear.reduce((a,b)=>a+b,0)>1],
 ['영구 연구 완료',training()+s.lab.reduce((a,b)=>a+b,0)>0],
 ['보스 패턴 차단',A.intercepts>0],
 null,
 ['특별 원정 출발',!!A.job||A.serial>0]
][s.z];
function academyHud(){
 if(!academy)return;
 const body=document.body,l=visibleLesson(),objective=currentObjective(),next=unlockLabel[s.z]||'';
 body.classList.toggle('learning',!!l);
 body.classList.toggle('no-rail',s.z===1);
 body.classList.toggle('manual-field',!autoAim());
 body.dataset.lessons=Math.min(s.z,7);
 const visibleNav=[...document.querySelectorAll('nav [data-tab]')].filter(button=>available(button.dataset.tab));
 for(const button of document.querySelectorAll('nav [data-tab]'))button.hidden=!visibleNav.includes(button);
 body.style.setProperty('--nav-count',visibleNav.length||1);
 $('#flag').hidden=!available('command');
 $('#courseHud').hidden=!available('atlas');
 $('#pace').hidden=!available('pace');
 $('aside').hidden=!available('boost');
 buttons.forEach((button,i)=>button.hidden=!upgradeOpen(i));
 $('#academy').hidden=!l;
 if(l){
  set('#lessonName',l[0]);
  set('#lessonTalk',s.z===1&&s.stats[0]>0?l[2]:l[1]);
  set('#lessonNext',next?'다음 구역 · '+next:'훈련 항로 완료');
  set('#lessonTask',objective?(academy.practice.includes(s.z)?'✓ ':'연습 · ')+objective[0]:'');
  if(objective?.[1]&&!academy.practice.includes(s.z)){
   academy.practice.push(s.z);s.money+=12+s.z*4;
   notify('연습 완료 · '+objective[0]+' · 크레딧 +'+(12+s.z*4),2400,true);save()
  }
 }
 set('#auto',autoAim()?(focus?'집중 채굴':'자동 조준'):(target?'수동 · 채굴 중':'수동 · 표적 선택'));
 if(!autoAim()&&!target)set('#hint',guardian()?'빛나는 위성이나 핵을 선택하세요':'광석을 눌러 표적 지정 · F')
 if(focus&&!autoAim()&&s.z<=3)set('#hint','표적 파괴까지 자동 발사');
 if(document.body.dataset.lastLesson!==String(s.z)){document.body.dataset.lastLesson=s.z;resize()}
}

function hud(){
 flightHud();
 set('#money',fmt(s.money));set('#gems',fmt(s.gems));set('#sec',(guardian()?'S · ':'SECTOR ')+String(s.z).padStart(2,'0'));set('#zone',guardian()?bosses[bossType()][0]:areas[biome()][0]);
 let pct=Math.floor((1-s.blocks.length/s.total)*100);
 let core=guardian();
 if(core)pct=s.blocks.length>1?Math.ceil(100*s.blocks.slice(1).reduce((sum,b)=>sum+b.h/b.m,0)/(core.count||3)):Math.ceil(core.h/core.m*100);set('#pct',core?(s.blocks.length>1?'위성 '+(s.blocks.length-1):'HP '+pct+'%'):pct+'%');$('#prog').style.width=pct+'%';
 set('#auto',focus?'집중 채굴':'자동 채굴');$('#auto').classList.toggle('manual',!!focus);
 set('#hint',focus?'피해 +40% · 눌러서 해제':['광석을 눌러 집중 채굴','얼음층 · 융해 랜스 추천','장갑석 · 융해 랜스 추천','초록 송신석부터 파괴','외곽을 캐면 중심핵 개방'][biome()]);
 const arms=$('[data-tab=arms]'),m=mode();
 if(arms.dataset.current!==String(m)){
  arms.dataset.current=m;$('#gunIcon').innerHTML=svg(weapons[m].icon);set('#gunName','무기');arms.title=weapons[m].name+' · 무기 변경 및 코어 연구'
 }
 arms.classList.toggle('ready',s.cores>=Math.min(...s.lab.map((_,i)=>studyCost(i))));
 $('[data-tab=pilot]').classList.toggle('running',!!(s.smartBuy||s.autoGun||s.autoBoost||s.priority||s.autoLoot||s.autoEscort));
 set('#pace',s.pace+'×');
 if(core)set('#hint',s.marks>=2?'추가 코어 확보':s.blocks.length>1?'금빛 위성 터치 '+s.marks+'/2':'중심핵 집중 공격');
 else if(s.autoGun&&!focus)set('#hint',weapons[m].name+' · 자동');
 const wing=$('[data-tab=fleet]');
 wing.classList.toggle('ready',s.parts>=partCost(s.escort));wing.style.setProperty('--ship',fleet[s.escort].color);
 let wait=s.boost>0||s.charge<100;
 $('#boost').style.setProperty('--charge',(s.boost?s.boost/7*100:s.charge)+'%');$('#boost').classList.toggle('wait',wait);
 set('#cool',s.boost?Math.ceil(s.boost)+'초':wait?Math.floor(s.charge)+'%':'');
 $('#boost').setAttribute('aria-label','오버드라이브 '+(wait?$('#cool').textContent:'사용 가능'));
 for(let i=0;i<4;i++){let b=buttons[i];b.classList.toggle('poor',s.money<cost(i));set('[data-up="'+i+'"] small',s.lv[i]?'Lv.'+s.lv[i]:'해금');set('[data-up="'+i+'"] .buy span',fmt(cost(i)));set('[data-up="'+i+'"] .pair',statPair(i))}
 $('[data-tab=log]').classList.toggle('ready',missions.some((m,i)=>s.stats[i]>=goal(i)));
 $('[data-tab=gear]').classList.toggle('ready',s.gems>=5);
 campaignHud();starHud();academyHud();
 const pattern=hazard();if(pattern)set('#hint',hazards[pattern.k].name+' · '+pattern.caption);
}
function soundIcon(){$('#audio').innerHTML=svg(s.sound?'sound':'mute');$('#audio').setAttribute('aria-label',s.sound?'효과음 끄기':'효과음 켜기')}
function upgrade(i){
 if(!upgradeOpen(i))return;
 if(s.money<cost(i)){notify(fmt(cost(i)-s.money)+' 크레딧 더 필요');return}
 const pair=statPair(i);invest(i);notify(upgrades[i]+' Lv.'+s.lv[i]+' · '+pair);ping(940);hud();save()
}
function boost(){
 if(!available('boost'))return;
 if(s.boost>0)return;
 if(s.charge<100){notify('파란 결정으로 충전을 앞당기세요');return}
 s.charge=0;s.boost=7;s.stats[2]++;ping(1080,.33,'triangle');notify('7초간 공격 속도 ×2.1 · 피해 ×1.7');save();hud()
}
function arsenalPanel(){
 let active=mode(),rec=recommended();
 let html='<div class="switch"><button data-tab="arms" class="selected">주무기</button><button data-tab="lab">코어 연구 · '+s.cores+'</button></div>';
 html+='<div class="fit"><b>'+weapons[active].name+' · '+(s.autoGun?'자동':'직접 장착')+'</b><small>'+plan()[1]+' · '+weapons[rec].name+' 추천</small></div>';
 html+=weapons.map((gun,i)=>{
  let lock=s.z<gun.z,using=active===i;
  return '<div class="row gun '+(using?'equipped':'')+'">'+svg(gun.icon)+'<div>'+gun.name+(rec===i?' <b>추천</b>':'')+'<small>'+gun.desc+'</small></div>'+(lock?'<small>'+gun.z+'구역<br>해금</small>':'<button data-gun="'+i+'" class="cost '+(using?'on':'')+'">'+(using?(s.autoGun?'자동':'사용 중'):'장착')+'</button>')+'</div>'
 }).join('');
 return html+'<button class="cost '+(s.autoGun?'on':'')+'" data-toggle="autoGun">추천 무기 자동 교체 '+(s.autoGun?'켜짐':'꺼짐')+'</button><p>직접 장착하면 자동 교체가 해제됩니다.</p>'+(s.journal.length?'<h3>최근 해금 및 교체</h3>'+eventLog():'')
}
function labPanel(){
 return '<div class="switch"><button data-tab="arms">주무기</button><button data-tab="lab" class="selected">코어 연구 · '+s.cores+'</button></div><p>일반 중심핵을 깨면 코어 2개, 금빛 위성을 누르면 방벽이 즉시 깨집니다. 다른 위성까지 총 2기를 금빛일 때 누르면 코어 1개를 더 얻습니다. 연구 효과는 모든 구역에 영구 적용됩니다.</p>'+studies.map(([name,icon,desc,step],i)=>'<div class="row">'+svg(icon)+'<div>'+name+' Lv.'+s.lab[i]+'<small>'+desc+' +'+s.lab[i]*step+'% → +'+(s.lab[i]+1)*step+'%</small></div><button data-study="'+i+'" class="cost '+(s.cores>=studyCost(i)?'on':'poor')+'">코어 '+studyCost(i)+'</button></div>').join('')+'<p id="result">보유 코어 '+s.cores+'개 · 다음 중심핵은 '+(s.z-biome()+4)+'구역에 있습니다.</p>'
}
function options(key,labels){
 return '<div class="switch">'+labels.map((v,i)=>!v?'':'<button data-key="'+key+'" data-val="'+i+'" class="'+(s[key]===i?'selected':'')+'" aria-pressed="'+(s[key]===i)+'">'+v+'</button>').join('')+'</div>'
}
function automatePanel(){
 const aiming=academy?'<div class="fit"><b>표적 선택</b><small>켜면 다음 광석을 자동으로 고릅니다. 직접 누른 표적에는 피해가 40% 더 들어갑니다.</small><button class="cost link" data-aim>'+ (academy.auto?'자동 조준 끄기':'자동 조준 켜기')+'</button></div>':'';
 const button=(k,title,desc)=>'<div class="row"><div>'+title+'<small>'+desc+'</small></div><button class="cost '+(s[k]?'on':'')+'" data-toggle="'+k+'" aria-pressed="'+s[k]+'">'+(s[k]?'켜짐':'꺼짐')+'</button></div>';
 return aiming+'<h3>자동 강화</h3>'+options('smartBuy',['끔','균형','화력','수익'])+'<p>'+['크레딧은 직접 강화할 때만 사용합니다.','네 가지 강화 중 가장 저렴한 항목을 구매합니다.','드릴 출력과 회전 속도에 더 많은 크레딧을 씁니다.','광물 가치에 더 많은 크레딧을 씁니다.'][s.smartBuy]+' 결정과 코어는 자동으로 쓰지 않습니다.</p><h3>구매 시 남길 현재 잔액</h3>'+options('reserve',['제한 없음','25%','50%'])+'<h3>먼저 캘 광석</h3>'+options('priority',priorityNames)+'<p>선택한 종류가 없으면 가까운 광석을 캡니다. 화면을 누르면 직접 지정한 광석이 우선입니다.</p>'+button('autoBoost','오버드라이브','완전히 충전되면 자동으로 가동합니다.')+button('autoGun','추천 무기 자동 교체','남은 광석과 방어막에 맞춰 교체합니다.')+button('autoLoot','임무 자동 수령','달성한 임무의 결정만 즉시 회수합니다.')+button('autoEscort','보스전 베가 출격','위성이 뜨면 포격선으로 교체하고 격파 후 원래 편성으로 돌아갑니다.')+'<h3>게임 속도</h3>'+options('pace',['','1배','2배'])+'<button class="cost on" data-go>채굴 계속하기</button>'
}
function collect(){
 let total=0;
 for(let i=0;i<4;i++)while(s.stats[i]>=goal(i)){total+=reward(i);s.taken[i]++}
 s.gems+=total;return total
}

function show(t){
 if(!available(t))return;
 const same=tab===t&&menu.open,active=document.activeElement,anchor=same&&active&&detail.contains(active)?[...detail.querySelectorAll('button')].indexOf(active):-1;
 tab=t;if(!menu.open)menu.showModal();
 menu.classList.toggle('atlasModal',atlasTabs.includes(tab));
 set('h2',({atlas:'특별 원정',paths:'항법 연구',saga:'세력 의뢰',command:'세력 연구',voyage:'탐사 관제실',relics:'탐사 유물',fleet:'동행 함대',arms:'무기고',lab:'연구소',pilot:'채굴 자동화',gear:'채굴 장비',log:'임무',map:'항성 지도',pause:'일시정지',help:'채굴 안내'})[tab]);
 let h=tab==='atlas'?atlasPanel():tab==='paths'?pathPanel():tab==='saga'?storyPanel():tab==='command'?commandPanel():tab==='voyage'?routePanel():tab==='relics'?relicPanel():tab==='fleet'?fleetPanel():tab==='arms'?arsenalPanel():tab==='lab'?labPanel():tab==='pilot'?automatePanel():'';
 if(tab==='gear'){
  h='<p>결정 <b>◆ '+fmt(s.gems)+'</b> 보유 · 최대 2개를 장착합니다.<br>같은 장비가 나오면 자동으로 합성되어 강화됩니다.</p>';
  h+=gear.map(([name,ic,desc,a,d],i)=>{
    let chosen=s.slots.includes(i),l=s.gear[i];
    return '<div class="row">'+svg(ic)+'<div>'+name+(l?' <b>Lv.'+l+'</b>':'')+'<small>'+desc+' +'+(a+Math.max(0,l-1)*d)+'%</small></div>'+(l?'<button class="cost '+(chosen?'on':'')+'" data-slot="'+i+'">'+(chosen?'해제':'장착')+'</button>':'<small>미획득</small>')+'</div>'
  }).join('')+'<button class="cost '+(s.gems<5?'poor':'')+'" data-roll>장비 획득 · '+svg('gem')+' 5</button><p id="result">보유하지 않은 장비를 우선 획득합니다.</p>'
 }
 if(tab==='log'){
  h='<p>달성한 임무의 보상을 받으면 다음 목표가 열립니다.</p>'+missions.map(([m],i)=>'<div class="row">'+svg(['power','gear','bolt','map'][i])+'<div>'+m+'<small>'+fmt(s.stats[i])+' / '+fmt(goal(i))+'</small></div><button class="cost '+(s.stats[i]>=goal(i)?'on':'poor')+'" data-take="'+i+'">'+(s.stats[i]>=goal(i)?'받기 ':'')+svg('gem')+' '+reward(i)+'</button></div>').join('')
 }
 if(tab==='log'&&missions.some((_,i)=>s.stats[i]>=goal(i)))h+='<button class="cost on" data-all>완료한 임무 모두 받기</button>';
 if(tab==='map'){
  let index=Math.floor((s.z-1)/5)%3,boss=bosses[index],t=tactics[index];
  h='<div class="fit"><b>'+(s.z-biome()+4)+'구역 · '+boss[0]+'</b><small>'+boss[1]+' '+t[0]+' · '+t[1]+'. 핵 노출 직후부터 9초마다 4초간 '+t[2]+'. 처음 3초 동안 핵은 내구도 20%를 지킵니다. 역류 중 핵을 눌러 남은 내구도를 38% 줄이고 휘장 2개를 더 받으세요.</small></div><p>구역을 돌파할 때마다 드릴 기본 피해가 4.5% 증가합니다.</p>';
  h+='<div class="fit"><b>10구역부터 · '+hazards[index].name+'</b><small>'+hazards[index].info+' F 키나 특수 행동 버튼으로도 차단할 수 있습니다. 직접 차단하면 별가루를 얻습니다.</small></div>';
  h+=areas.map(([n,d],i)=>'<div class="row">'+svg(['map','speed','power','bolt','coin'][i])+'<div>'+(s.z-biome()+i)+' · '+n+(i===biome()?' <b>채굴 중</b>':i<biome()?' ✓':'')+'<small>'+d+'</small></div></div>').join('')
 }
 if(tab==='pause')h='<p>헬리오 마이너 v4.0.0 · 구역 '+s.z+' · 남은 광석 '+s.blocks.length+'개</p><div class="row">'+svg('power')+'<div>기본 피해 '+statText(0)+' · 초당 '+statText(1)+'회<small>지원 드론 피해 '+statText(3)+' · 기본 수익 '+statText(2)+'</small></div></div><p>'+(canSave?'이 브라우저에 자동 저장됩니다. 자리를 비우면 드론이 최대 8시간 동안 예상 기본 수입의 35%와 부품을 모읍니다.':'이 브라우저에서는 저장할 수 없습니다.')+'</p>'+preferences()+'<button class="cost" data-tab="help">채굴 방법</button><button class="cost on" data-go>계속하기</button>';
 if(tab==='help')h='<p><b>특별 원정</b>은 일반 탐사와 함께 진행됩니다. 세력별 의뢰를 달성하면 외곽 성계가 열립니다. 항법 연구에서 선호하는 무기·동행선·유물을 확인하세요.</p><p><b>탐사</b>에서 부품, 결정, 코어, 휘장 중 원하는 보상을 고르세요. 게임을 닫아도 탐사는 진행됩니다. 회수하면 전용 유물을 얻고, 첫 유물은 자동 장착됩니다.</p><p><b>함대</b>에서 채굴 수익, 보스 화력, 충전 속도 중 원하는 효과를 선택하세요. 위성은 손대지 않아도 파괴됩니다. 서로 다른 금빛 위성 2개를 직접 터치하면 중심핵 보상이 늘어납니다.</p><p>가까운 광석을 자동으로 캡니다. 광석을 누르거나 드래그하면 그 광석에 주는 피해가 40% 증가합니다. 깨지면 자동으로 돌아갑니다.</p><p><b>빨간 화약석</b>은 인접한 광석을 폭파합니다. 금광은 6배의 크레딧을, 보라색 광석은 장비용 결정을 줍니다.</p><p><b>하늘색 결정</b>은 오버드라이브 게이지를 8% 채웁니다. 번개 버튼이나 스페이스바를 누르면 7초간 공격이 빨라지고 피해가 증가합니다.</p><p>하단 버튼으로 강화하세요. 드론은 송신석과 화약석을 우선 노립니다. 임무를 달성하면 결정을 받아 장비를 모을 수 있습니다.</p><button class="cost on" data-go>계속하기</button>';
 if(['voyage','relics','map'].includes(tab)){
  h='<div class="switch">'+['voyage','relics','map'].map((k,i)=>'<button data-tab="'+k+'" class="'+(k===tab?'selected':'')+'">'+['파견','유물','항성 지도'][i]+'</button>').join('')+'</div>'+h
 }
 detail.innerHTML=h;
 if(academy)for(const button of detail.querySelectorAll('[data-tab]'))button.hidden=!available(button.dataset.tab);
 if(academy&&!available('pilot'))for(const button of detail.querySelectorAll('[data-toggle=autoGun]'))button.hidden=true;
 if(anchor>=0)detail.querySelectorAll('button')[anchor]?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;
 let d=b.dataset;
 if(academy&&d.aim!=null&&available('pilot')){academy.auto=!academy.auto;target=focus=null;show('pilot');hud();save();return}
 if(d.jump!=null){region=+d.jump;farRoute=false}
 if(b.id==='atlas'&&!A.job){const pending=systems.findIndex((_,i)=>quest(i).ready);if(pending>=0){region=pending;farRoute=false}}
 atlasClick(d);
 if(b.id==='action'){assist();hud();save();return}
 if(d.train!=null){
  const i=+d.train;
  if(train(i)){
   show('command');set('#training',houses[i].skill+' Lv.'+s.command[i]+' 완료'+(training()===3?' · 지원선 해금':training()===6?' · 보조 유물 해금':''));
   ping(1200,.24)
  }else set('#training','휘장 '+(tuition(i)-s.badges)+'개가 더 필요합니다. 구역을 돌파하거나 경계 초소에 탐사정을 보내세요.')
 }
 if(d.support!=null){
  const relic=tab==='relics',i=+d.support;
  if(training()>=(relic?6:3)&&(i===-1||(relic?relicLevel(i)&&s.relic!==i:fleet[i]&&s.escort!==i)))s[relic?'aux':'wing']=i;
  show(tab)
 }
 if(d.legs!=null){chosenLegs=+d.legs;show('voyage')}
 if(d.route!=null){chosenRoute=+d.route;const reset=tab!=='voyage';show('voyage');if(reset)menu.scrollTop=0}
 if(d.period!=null){chosenPeriod=+d.period;if(chosenPeriod===3)chosenLegs=1;show('voyage')}
 if(d.target!=null){chosenRoute=+d.target;show('voyage');menu.scrollTop=0}
 if(d.launch!=null&&dispatch(chosenRoute,chosenPeriod,Date.now(),chosenLegs)){
  menu.close();notify(destinations[chosenRoute].name+' 출발 · 초록 신호를 누르면 시간 단축',3400,true)
 }
 if(d.report!=null&&report(+d.report)){
  chosenLegs=1;chosenPeriod=s.lastReport.period||1;chosenRoute=s.lastReport.dest;
  show('relics');menu.scrollTop=0;ping(1240,.28)
 }
 if(d.relic!=null&&setRelic(+d.relic))show('relics');
 if(d.gun!=null&&s.z>=weapons[+d.gun].z){
  clearEvent('swap');s.gun=+d.gun;s.autoGun=false;previous=null;menu.close();notify(weapons[s.gun].name+' 장착')
 }
 if(d.study!=null){
  let i=+d.study;if(!study(i)){set('#result','연구용 코어가 부족합니다. 5구역마다 중심핵을 파괴하세요.');return}
  show('lab');set('#result',studies[i][0]+' 연구 완료 · Lv.'+s.lab[i])
 }
 if(d.toggle){
  if(d.toggle==='autoGun'&&available('pilot')){toggleGun();if(!s.autoGun)clearEvent('swap')}
  else if(d.toggle!=='autoGun')s[d.toggle]=!s[d.toggle];
  show(tab)
 }
 if(d.escort!=null){swapSlot('escort','wing',+d.escort);show('fleet');set('#fleetMsg',fleet[s.escort].name+' 출격 · '+fleet[s.escort].stat+' +'+fleetPower(s.escort)+'%')}
 if(d.rank!=null){
  let i=+d.rank;
  if(upgradeShip(i)){show('fleet');set('#fleetMsg',fleet[i].name+' Lv.'+(s.ranks[i]+1)+' 강화 완료'+(s.escort===i?'':' · 출격 시 효과 적용'))}
  else set('#fleetMsg','부품 '+(partCost(i)-s.parts)+'개가 더 필요합니다.')
 }
 if(d.key){s[d.key]=+d.val;if(d.key==='volume'){s.sound=!!s.volume;soundIcon();wake()}if(d.key==='priority'&&!focus)target=null;show(tab)}
 if(d.all!=null){let total=collect();show('log');detail.insertAdjacentHTML('beforeend','<p>결정 '+total+'개를 받았습니다.</p>')}
 if(b.id==='pace'&&available('pace')){s.pace=s.pace===1?2:1;notify('게임 속도 '+s.pace+'배')}
 if(d.up!=null){upgrade(+d.up);return}
 if(b.id==='boost'){boost();return}
 if(b.id==='auto'){if(academy&&available('pilot')){show('pilot');return}if(academy){if(!target){assist();hud();save()}return}if(focus){target=focus=null;notify('자동 채굴로 전환')}else notify('광석을 누르면 해당 광석에 피해 +40%');return}
 if(b.id==='audio'){s.sound=!s.sound;if(s.sound&&!s.volume)s.volume=2;soundIcon();wake()}
 if(b.id==='pause')show('pause');
 if(d.tab){show(d.tab);menu.scrollTop=0}
 if(b.id==='close'||d.go!=null)menu.close();
 if(d.take!=null){let i=+d.take;if(s.stats[i]>=goal(i)){s.gems+=reward(i);s.taken[i]++;show(tab)}}
 if(d.slot!=null){
  let i=+d.slot;if(s.slots.includes(i))s.slots=s.slots.filter(q=>q!==i);
  else if(s.slots.length<2)s.slots.push(i);
  else{set('#result','장착 중인 장비를 하나 해제하세요.');return}
  show(tab)
 }
 if(d.roll!=null){
  if(s.gems<5){set('#result','보라색 광석과 임무에서 결정을 얻으세요.');return}
  s.gems-=5;let pool=gear.map((_,i)=>i).filter(i=>!s.gear[i]);if(!pool.length)pool=gear.map((_,i)=>i);
  let i=pool[Math.floor(rng()*pool.length)];s.gear[i]++;
  if(s.slots.length<2&&!s.slots.includes(i))s.slots.push(i);
  show(tab);set('#result',gear[i][0]+' Lv.'+s.gear[i]+(s.gear[i]>1?' 합성 완료!':' 획득!')+(s.slots.includes(i)?' 장착 중':''));ping(1200,.25)
 }
 ping(680,.075);hud();save()
});
menu.addEventListener('click',e=>{if(e.target===menu){let r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()}});
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(!menu.open){
  if(e.code==='KeyR'){wake();show('atlas')}
  if(e.code==='KeyF'){wake();assist();hud();save()}
  if(/^Digit[1-4]$/.test(e.code)){wake();upgrade(+e.code.slice(-1)-1)}
 }
 if(e.code==='Space'&&!menu.open&&!e.target.closest?.('button')){e.preventDefault();wake();boost()}if(e.code==='KeyP')menu.open?menu.close():show('pause')});
function aim(e){pick((e.clientX-cx)/unit,(e.clientY-cy)/unit);hud()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);aim(e)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))aim(e)};
let hiddenAt=0;
function resume(){if(hiddenAt){hiddenAt=0;offline();last=performance.now();if(audio)wake()}}
function hide(){if(!hiddenAt){save();hiddenAt=Date.now()};audio?.suspend().catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();else resume()});
window.addEventListener('pagehide',hide);window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
addEventListener('resize',resize);
let lastHud=0,lastPaint=-100;
function frame(t){
 const real=clamp((t-last)/1000,0,8*3600);
 let delta=Math.min(real,.15)*s.pace;last=t;
 if(!document.hidden&&(!menu.open||tab==='voyage'||tab==='atlas')){if(available('fleet'))work(real);while(delta>0){let d=Math.min(delta,.025);tick(d);delta-=d }if(t-lastPaint>=(menu.open?105:s.eco?32:15)){draw();lastPaint=t}if(t-lastHud>(s.eco?196:120)){hud();lastHud=t}}
 requestAnimationFrame(frame)
}
setInterval(()=>{if(menu.open&&!document.hidden){flightHud();starHud()}},400);
if(!s.sound)s.volume=0;
offline();hud();soundIcon();resize();requestAnimationFrame(frame);
setInterval(()=>{if(!document.hidden)save()},4000)
