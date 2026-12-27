const $=id=>document.getElementById(id);
const LS='gamehub.v1', st={fav:[],recent:{}};
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
function write(key,value){try{localStorage.setItem(key,value)}catch{}}
try{Object.assign(st,JSON.parse(read(LS)||'{}'))}catch{}
if(!Array.isArray(st.fav))st.fav=[];
if(!st.recent || typeof st.recent!=='object')st.recent={};
const save=()=>write(LS,JSON.stringify(st));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ago(t){const m=Math.max(0,(Date.now()-t)/60000);return m<1?'방금':m<60?Math.floor(m)+'분 전':m<1440?Math.floor(m/60)+'시간 전':Math.floor(m/1440)+'일 전'}
let games=[],tab='all',mode='',rows=read('gamehub.layout')==='rows';
const titles={all:'전체',instant:'바로 플레이',fav:'즐겨찾기',recent:'최근 실행',deck:'덱빌딩'};
const modes={'':'모두','run':'원정형','duel':'대전형','board':'보드형'};
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/댁/g,'덱').replace(/deck[ -]?building/g,'덱빌딩').replace(/[\s·:._-]+/g,'');
const gameVersion=g=>g.id==='arcana-defense'&&g.version?' v'+String(g.version).replace(/^v/i,''):'';
const name=g=>g.shortTitle||g.title;
const hasFav=g=>st.fav.includes(g.id);
const time=g=>Number(st.recent[g.id])||0;
function searchText(g){
 return norm([g.id,g.title,g.shortTitle,g.pitch,g.desc,g.tagline,...g.genre,...(g.groups||[]),
 g.deckMode && '덱빌딩 카드 deck '+g.deckMode,
 g.deckMode==='원정형'?'로그라이크 런중구성':g.deckMode==='대전형'?'사전구성 카드대전 수집형':g.deckMode==='보드형'?'사전구성 영토':'',
 g.groups?.includes('로그라이트')?'로그라이크':''].filter(Boolean).join(' '));
}
function sync(){
 const url=new URL(location.href);
 for(const [k,v] of Object.entries({tab:tab==='all'?'':tab,mode,genre:$('genre').value,access:$('access').value,order:$('order').value,q:$('q').value.trim()})){
  if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);
 }
 history.replaceState(null,'',url);
}
function restore(){
 const p=new URLSearchParams(location.search);
 tab=Object.hasOwn(titles,p.get('tab'))?p.get('tab'):'all';
 mode=tab==='deck'&&Object.hasOwn(modes,p.get('mode'))?p.get('mode'):'';
 for(const id of ['genre','access','order','q'])$(id).value=p.get(id)||'';
}
function reset(next='all'){
 tab=next;mode='';
 for(const id of ['genre','access','q','order'])$(id).value='';
 sync();render();
}
function card(g){
 const id=esc(g.id),f=hasFav(g),title=esc(name(g));
 const attrs=g.url?'href="'+esc(g.url)+'" data-p="'+id+'"':'';
 const tag=g.url?'a':'div';
 const kind=g.deckMode?(g.deckMode==='원정형'?'원정형 덱빌딩':g.deckMode==='대전형'?'대전형 TCG':'보드형 덱빌딩'):g.genre.slice(0,2).join(' · ');
 const access=!g.url?'대화 전용':g.playAccess==='restricted'?'계정 필요':g.cloudSave==='supported'?'기기 + 계정 저장':/로컬|브라우저 저장/.test(g.save||'')?'기기 저장':'저장 미확인';
 return `<article class="card">
 <${tag} class="main" ${attrs} aria-label="${title}${g.url?' 실행':''}">
 <div class="thumb" style="--color:${esc(g.color||'#342853')}"><span aria-hidden="true">${esc(g.icon||'🎮')}</span>
 ${g.thumb?`<img src="${esc(g.thumb)}" alt="" loading="lazy" decoding="async">${g.coverType==='illustration'?'<span class="cover-label">표지 일러스트</span>':''}`:''}</div>
 <div class="copy"><span class="kind">${esc(kind)}${g.genre.includes("시험판")&&!kind.includes("시험판")?" · 시험판":""}</span><h3>${title}${esc(gameVersion(g))}</h3>
 <p class="pitch">${esc(g.pitch||g.tagline||g.desc)}</p></div></${tag}>
 <button class="star" data-f="${id}" aria-label="${title} 즐겨찾기" aria-pressed="${f}">${f?'★':'☆'}</button>
 <div class="bottom"><button data-info="${id}" aria-label="${title} 상세">상세</button>
 <small>${[access,time(g)?ago(time(g)):''].filter(Boolean).join(' · ')}</small>
 ${g.url?`<a class="go" ${attrs} aria-label="${title} 플레이">플레이</a>`:''}</div></article>`;
}
function render(){
 const genre=$('genre').value, access=$('access').value,order=$('order').value,query=norm($('q').value);
 const list=games.filter(g=>{
  if(tab==='instant'&&g.playAccess!=='anonymous'||tab==='fav'&&!hasFav(g)||tab==='recent'&&!time(g)||tab==='deck'&&(!g.deckMode||mode&&g.deckMode!==modes[mode]))return false;
  if(genre){
   const match=genre==='덱빌딩'?!!g.deckMode:genre==='카드'?!!g.deckMode||g.genre.includes('카드'):
     (g.groups||[]).includes(genre)||g.genre.includes(genre);
   if(!match)return false;
  }
  if(access && !(access==='link'?g.url:access==='cloud'?g.cloudSave==='supported':g.playAccess===access))return false;
  return !query||searchText(g).includes(query);
 });
 const priority=g=>({'원정형':3,'대전형':2,'보드형':1}[g.deckMode]||0);
 if(order!=='original')list.sort((a,b)=>{
  if(order==='title')return name(a).localeCompare(name(b),'ko');
  if(order==='recent'||tab==='recent')return time(b)-time(a);
  if(tab==='deck'||query.includes('덱')||genre==='덱빌딩'||genre==='카드·보드'){
   const diff=priority(b)-priority(a);
   if(diff)return diff;
  }
  return Number(!!b.url)-Number(!!a.url)||Number(hasFav(b))-Number(hasFav(a))||time(b)-time(a)||
   Number(!!b.thumb)-Number(!!a.thumb);
 });
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab);
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
 $('modes').hidden=tab!=='deck';
 for(const id of ['genre','access','order'])$(id).classList.toggle('active',!!$(id).value);
 $('reset').hidden=!(genre||access||query||mode||order||tab!=='all');
 $('layout').textContent=rows?'표지 보기':'목록 보기';
 $('layout').setAttribute('aria-label',$('layout').textContent);
 $('grid').classList.toggle('rows',rows);
 $('status').textContent=(mode?modes[mode]:titles[tab])+' '+list.length+'개';
 const empty=genre||query||access?'조건에 맞는 게임이 없어요.':tab==='fav'?'게임의 별을 누르면 여기에 모여요.':tab==='recent'?'여기서 실행한 게임이 최근 순으로 표시돼요.':'조건에 맞는 게임이 없어요.';
 $('grid').innerHTML=list.length?list.map(card).join(''):'<div class="empty"><p>'+empty+'</p><button data-tab="all">전체 보기</button></div>';
}
function show(g){
 $('dialog-title').textContent=g?g.title+gameVersion(g):'저장 안내';
 $('info').innerHTML=g?`
 <p class="kind">${esc([g.deckMode,...g.genre].filter(Boolean).join(' · '))}</p>
 ${g.tagline?`<b>${esc(g.tagline)}</b>`:''}
 <p>${esc(g.desc)}</p>
 ${/터치|모바일/.test((g.controls||'')+g.title)?'<p class="kind">모바일 조작 지원</p>':''}
 ${g.steps?.length?`<details open><summary>처음 플레이하나요?</summary><ol>${g.steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol><p><b>조작</b> ${esc(g.controls)}</p>${g.tip?'<p><b>팁</b> '+esc(g.tip)+'</p>':''}</details>`:''}
 ${g.chapters?`<details open><summary>사건 바로가기</summary><ol>${g.chapters.map(([t,u])=>`<li><a class="chapter-link" href="${esc(u)}" data-p="${esc(g.id)}">${esc(t)}</a></li>`).join('')}</ol></details>`:''}
 <p class="save-note">${g.playAccess==='restricted'?'허용된 ChatGPT 계정이 필요해요. ':g.playAccess==='anonymous'?'로그인 없이 플레이할 수 있어요. ':''}
 ${esc(g.note)} ${g.cloudSave==='supported'?'기기 저장 · ChatGPT 계정 저장 지원':g.cloudSave==='none'?'계정 저장 미지원':g.cloudSave==='planned'?'계정 저장 추가 예정':''}</p>
 ${g.src?`<details><summary>개발 정보</summary><dl class="meta"><dt>원본 저장소</dt><dd>${esc(g.src)}</dd><dt>반영 커밋</dt><dd>${esc(g.commit)} · ${esc(g.commitKind)}</dd><dt>저장 상세</dt><dd>${esc(g.save)}</dd></dl></details>`:''}`:
 `<p>즐겨찾기와 최근 실행 기록은 이 브라우저에 남아요. 브라우저 데이터를 지우면 기기에 저장된 기록도 사라질 수 있어요.</p>
 <p>실행 링크가 있는 게임은 로그인 없이 열 수 있어요. <a style="color:#95e5f5" href="playtest.html">플레이 테스트 목록 →</a></p>
 <p>목록 중 ${games.filter(g=>g.cloudSave==='supported').length}개는 ChatGPT 계정 저장을 지원해요. 기기를 바꾸기 전에 게임에서 저장 완료를 확인하세요.</p>`;
 $('action').innerHTML=g?.url?`<a class="play" href="${esc(g.url)}" data-p="${esc(g.id)}">바로 플레이</a>`:'';
 $('detail').showModal();$('detail').scrollTop=0;
}
$('close').onclick=()=>$('detail').close();
$('guide').onclick=()=>show();
$('reset').onclick=()=>reset();
$('layout').onclick=()=>{rows=!rows;write('gamehub.layout',rows?'rows':'covers');render()};
$('grid').addEventListener('error',e=>{
 if(e.target.tagName==='IMG'){e.target.nextElementSibling?.remove();e.target.remove()}
},true);
document.addEventListener('click',e=>{
 const t=e.target.closest('button,a');if(!t)return;
 const d=t.dataset;
 if(d.tab)reset(d.tab);
 else if(d.mode!==undefined){mode=d.mode;sync();render()}
 else if(d.info)show(games.find(g=>g.id===d.info));
 else if(d.f){
  const i=st.fav.indexOf(d.f);i<0?st.fav.push(d.f):st.fav.splice(i,1);
  save();
  if(tab==='fav')render();
  else{t.setAttribute('aria-pressed',i<0);t.textContent=i<0?'★':'☆'}
 }else if(d.p){st.recent[d.p]=Date.now();save()}
});
for(const id of ['genre','order','access','q'])$(id).addEventListener(id==='q'?'input':'change',()=>{sync();render()});
$('modes').innerHTML=Object.entries(modes).map(([v,t])=>`<button data-mode="${v}">${t}</button>`).join('');
async function loadCatalog(){
 try{
  const res=await fetch('games.json?v=1.7.6');
  if(!res.ok)throw Error();
  games=await res.json();
  const groups=[...new Set(games.flatMap(g=>g.groups||[]))].sort((a,b)=>a.localeCompare(b,'ko'));
  const all=[...new Set(games.flatMap(g=>g.genre))].filter(x=>!groups.includes(x));
  for(const [label,items] of [['장르별',groups],['세부 장르',all]]){
   const opt=document.createElement('optgroup');opt.label=label;
   for(const g of items)opt.append(new Option(g,g));
   $('genre').append(opt);
  }
  restore();render();
 }catch{
  $('status').textContent='목록을 불러오지 못했어요.';
  $('grid').innerHTML='<div class="empty"><button id="retry">다시 시도</button></div>';
  $('retry').onclick=()=>location.reload();
 }
}
loadCatalog();
addEventListener('pageshow',e=>{if(e.persisted){$('detail').close();restore();render()}});
let hubTouched=false;
let musicOn=read('gamehub.snd')!=='off', bgmEl;
function hubBgm(){
 const b=document.getElementById('snd'); if(b) b.textContent=musicOn?'소리 켬':'소리 끔';
 try{
  if(!bgmEl){bgmEl=new Audio('sfx/bgm.mp3');bgmEl.loop=true;bgmEl.volume=.28;}
  if(!musicOn||document.hidden){bgmEl.pause();return;}
  if(!bgmEl.paused)return;
  const p=bgmEl.play(); if(p&&p.catch)p.catch(()=>{});
 }catch(e){}
}
document.getElementById('snd').addEventListener('click',()=>{musicOn=!musicOn;write('gamehub.snd',musicOn?'on':'off');hubBgm();});
addEventListener('pointerdown',()=>{hubTouched=true;hubBgm();},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)bgmEl?.pause();else if(hubTouched&&musicOn)hubBgm();});
addEventListener('pagehide',()=>bgmEl?.pause());
addEventListener('pageshow',()=>{if(hubTouched&&musicOn)hubBgm();});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');

