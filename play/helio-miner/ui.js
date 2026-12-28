const $=q=>document.querySelector(q),svg=id=>'<svg><use href="#'+id+'"/></svg>',set=(q,v)=>{let o=$(q);if(o.textContent!==String(v))o.textContent=v};
let audio,toastTimer,tab='',last=performance.now(),menu=$('#panel'),detail=$('article');
function notify(t,d=1750){clearTimeout(toastTimer);set('#note',t);$('#note').style.opacity=1;toastTimer=setTimeout(()=>$('#note').style.opacity=0,d)}
function wake(){try{audio??=new AudioContext();if(s.sound&&audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
function ping(freq,d=.13,type='sine',v=.044){
 if(!audio||!s.sound||document.hidden||audio.state!=='running')return;
 let o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime;
 o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.41,t+d);
 a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a);a.connect(audio.destination);o.start();o.stop(t+d)
}
document.addEventListener('pointerdown',wake,{passive:true});
$('footer').innerHTML=upgrades.map((u,i)=>'<button data-up="'+i+'"><span>'+svg(icons[i])+'<b>'+u+'<small></small></b></span><div class="buy">'+svg('coin')+'<span></span></div></button>').join('');
const buttons=[...document.querySelectorAll('footer button')];
function hud(){
 set('#money',fmt(s.money));set('#gems',fmt(s.gems));set('#sec','SECTOR '+String(s.z).padStart(2,'0'));set('#zone',areas[biome()][0]);
 let pct=Math.floor((1-s.blocks.length/s.total)*100);
 set('#pct',pct+'%');$('#prog').style.width=pct+'%';
 set('#auto',focus?'집중 채굴':'자동 채굴');$('#auto').classList.toggle('manual',!!focus);
 set('#hint',focus?'피해 +40% · 눌러서 해제':['광석을 눌러 집중 채굴','얼음층 · 열 관통탄 추천','장갑석 · 열 관통탄 추천','초록 송신석부터 파괴','외곽을 캐면 중심핵 개방'][biome()]);
 let wait=s.boost>0||s.charge<100;
 $('#boost').style.setProperty('--charge',(s.boost?s.boost/7*100:s.charge)+'%');$('#boost').classList.toggle('wait',wait);
 set('#cool',s.boost?Math.ceil(s.boost)+'초':wait?Math.floor(s.charge)+'%':'');
 $('#boost').setAttribute('aria-label','오버드라이브 '+(wait?$('#cool').textContent:'사용 가능'));
 for(let i=0;i<4;i++){let b=buttons[i];b.classList.toggle('poor',s.money<cost(i));set('[data-up="'+i+'"] small',s.lv[i]?'Lv.'+s.lv[i]:'해금');set('[data-up="'+i+'"] .buy span',fmt(cost(i)))}
 $('[data-tab=log]').classList.toggle('ready',missions.some((m,i)=>s.stats[i]>=goal(i)));
 $('[data-tab=gear]').classList.toggle('ready',s.gems>=5);
}
function soundIcon(){$('#audio').innerHTML=svg(s.sound?'sound':'mute');$('#audio').setAttribute('aria-label',s.sound?'효과음 끄기':'효과음 켜기')}
function upgrade(i){
 if(s.money<cost(i)){notify(fmt(cost(i)-s.money)+' 크레딧 더 필요');return}
 s.money-=cost(i);s.lv[i]++;s.stats[1]++;notify(upgrades[i]+' Lv.'+s.lv[i]+' · '+['한 발당 피해 '+fmt(damage()),'초당 '+rate().toFixed(1)+'회','기본 수익 '+fmt(value()),'드론 피해 '+fmt(dronePower())][i]);ping(940);hud();save()
}
function boost(){
 if(s.boost>0)return;
 if(s.charge<100){notify('파란 결정으로 충전을 앞당기세요');return}
 s.charge=0;s.boost=7;s.stats[2]++;ping(1080,.33,'triangle');notify('7초간 공격 속도 ×2.1 · 피해 ×1.7');save();hud()
}
function show(t){
 tab=t;if(!menu.open)menu.showModal();
 set('h2',({gear:'채굴 장비',log:'임무',map:'항성 지도',pause:'일시정지',help:'채굴 안내'})[tab]);
 let h='';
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
 if(tab==='map'){
  h='<p>5개 구역마다 새로운 항성계에 진입합니다. 구역을 돌파할 때마다 드릴 기본 피해가 4.5% 증가합니다.</p>';
  h+=areas.map(([n,d],i)=>'<div class="row">'+svg(['map','speed','power','bolt','coin'][i])+'<div>'+(s.z-biome()+i)+' · '+n+(i===biome()?' <b>채굴 중</b>':i<biome()?' ✓':'')+'<small>'+d+'</small></div></div>').join('')
 }
 if(tab==='pause')h='<p>구역 '+s.z+' · 남은 광석 '+s.blocks.length+'개</p><div class="row">'+svg('power')+'<div>드릴 피해 '+fmt(damage())+' · 초당 '+rate().toFixed(1)+'회<small>지원 드론 피해 '+fmt(dronePower())+' · 기본 수익 '+fmt(value())+'</small></div></div><p>'+(canSave?'이 브라우저에 자동 저장됩니다. 자리를 비우면 드론이 최대 8시간 동안 예상 기본 수입의 35%를 모읍니다.':'이 브라우저에서는 저장할 수 없습니다.')+'</p><button class="cost" data-tab="help">채굴 방법</button><button class="cost on" data-go>계속하기</button>';
 if(tab==='help')h='<p>가까운 광석을 자동으로 캡니다. 광석을 누르거나 드래그하면 그 광석에 주는 피해가 40% 증가합니다. 깨지면 자동으로 돌아갑니다.</p><p><b>빨간 화약석</b>은 인접한 광석을 폭파합니다. 금광은 6배의 크레딧을, 보라색 광석은 장비용 결정을 줍니다.</p><p><b>하늘색 결정</b>은 오버드라이브 게이지를 8% 채웁니다. 번개 버튼이나 스페이스바를 누르면 7초간 공격이 빨라지고 피해가 증가합니다.</p><p>하단 버튼으로 강화하세요. 드론은 송신석과 화약석을 우선 노립니다. 임무를 달성하면 결정을 받아 장비를 모을 수 있습니다.</p><button class="cost on" data-go>계속하기</button>';
 detail.innerHTML=h;
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;
 let d=b.dataset;
 if(d.up!=null){upgrade(+d.up);return}
 if(b.id==='boost'){boost();return}
 if(b.id==='auto'){if(focus){target=focus=null;notify('자동 채굴로 전환')}else notify('광석을 누르면 해당 광석에 피해 +40%');return}
 if(b.id==='audio'){s.sound=!s.sound;soundIcon();wake()}
 if(b.id==='pause')show('pause');
 if(d.tab)show(d.tab);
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
window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Space'&&!menu.open){e.preventDefault();wake();boost()}if(e.code==='KeyP')menu.open?menu.close():show('pause')});
function aim(e){pick((e.clientX-cx)/unit,(e.clientY-cy)/unit);hud()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);aim(e)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))aim(e)};
function hide(){save();audio?.suspend().catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();else{offline();last=performance.now();if(audio)wake()}});
window.addEventListener('pagehide',hide);window.addEventListener('pageshow',e=>{if(e.persisted){offline();last=performance.now()}});
addEventListener('resize',resize);
let lastHud=0;
function frame(t){
 let delta=clamp((t-last)/1000,0,.15);last=t;
 if(!document.hidden&&!menu.open){while(delta>0){let d=Math.min(delta,.025);tick(d);delta-=d}draw();if(t-lastHud>90){hud();lastHud=t}}
 requestAnimationFrame(frame)
}
offline();hud();soundIcon();resize();requestAnimationFrame(frame);
setInterval(()=>{if(!document.hidden)save()},4000)
