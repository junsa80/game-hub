const LS='gamehub.v1';let st={fav:[],recent:{}};try{Object.assign(st,JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){}
const save=()=>localStorage.setItem(LS,JSON.stringify(st));
let games=[],filter='전체',q='';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ago(t){const m=(Date.now()-t)/60000;if(m<60)return Math.max(1,m|0)+'분 전';if(m<1440)return (m/60|0)+'시간 전';return (m/1440|0)+'일 전'}
function render(){
 const count=document.getElementById('save-count');if(count)count.textContent=`현재 계정 저장 지원: ${games.filter(g=>g.cloudSave==='supported').length} / ${games.length}개.`;
 const chips=['전체','플레이 가능','★ 즐겨찾기',...new Set(games.flatMap(g=>g.genre))];
 document.getElementById('chips').innerHTML=chips.map(c=>`<button class="chip${c===filter?' on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
 let list=games.filter(g=>{const playable=!!g.url;
  if(filter==='플레이 가능'&&!playable)return false;if(filter==='★ 즐겨찾기'&&!st.fav.includes(g.id))return false;
  if(!['전체','플레이 가능','★ 즐겨찾기'].includes(filter)&&!g.genre.includes(filter))return false;
  return !q||(g.title+g.desc+g.genre.join(' ')).toLowerCase().includes(q)});
 const score=g=>(g.url?4e13:0)+(st.fav.includes(g.id)?2e13:0)+(st.recent[g.id]||0);
 list.sort((a,b)=>score(b)-score(a));
 document.getElementById('grid').innerHTML=list.length?list.map(g=>{const p=!!g.url,f=st.fav.includes(g.id);
  const th=g.thumb?`<img src="${esc(g.thumb)}" alt="${esc(g.title)} ${g.coverType==='illustration'?'표지 일러스트':'대표 이미지'}" loading="lazy" decoding="async">`:`<span aria-hidden="true">${g.icon}</span>`;
  return `<div class="card${p?'':' off'}">${p?`<a class="thumb" href="${esc(g.url)}" data-p="${g.id}" aria-label="${esc(g.title)} 시작" style="--cover-color:${esc(g.color)}">${th}${g.coverType==='illustration'?'<span class="cover-label">표지 일러스트</span>':''}</a>`:`<div class="thumb">${th}</div>`}
  ${st.recent[g.id]?`<div class="last">최근 ${ago(st.recent[g.id])}</div>`:''}
  <button class="star${f?' on':''}" data-f="${g.id}" aria-label="즐겨찾기">${f?'★':'☆'}</button>
  <div class="body"><p class="t">${esc(g.title)}</p>${g.tagline?`<p class="tagline">${esc(g.tagline)}</p>`:''}<p class="d">${esc(g.desc)}</p>
  <div class="tags">${g.genre.map(x=>`<span>${esc(x)}</span>`).join('')}</div>
  ${g.steps?.length?`<details class="howto"><summary>처음 플레이하나요?</summary><ol>${g.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol><p><b>조작</b> ${esc(g.controls)}</p>${g.tip?`<p class="first-tip"><b>첫 도전 팁</b> ${esc(g.tip)}</p>`:''}</details>`:''}
  ${(g.cloudSave || g.src) ? `<p class="save-note">${g.cloudSave==='supported'?'💾 기기 저장 · ☁ ChatGPT 계정 저장 지원':g.cloudSave==='none'?'💾 기기 저장 · 계정 저장 미지원':'💾 기기 저장 · 계정 저장 추가 예정'}</p>` : ''}
  ${g.src?`<details class="dev-info"><summary>개발 정보</summary><dl class="meta"><dt>원본 저장소</dt><dd>${esc(g.src)}</dd><dt>반영 커밋</dt><dd><code>${esc(g.commit)}</code> · ${esc(g.commitKind)}</dd><dt>저장 상세</dt><dd>${esc(g.save)}</dd></dl></details>`:''}
  ${g.playAccess==='restricted'?'<p class="save-note">🔑 허용된 ChatGPT 계정으로 열 수 있어요.</p>':''}
  ${g.chapters?`<details class="howto"><summary>사건 바로가기</summary><ol>${g.chapters.map(([t,u])=>`<li><a class="chapter-link" href="${esc(u)}" data-p="${esc(g.id)}">${esc(t)}</a></li>`).join("")}</ol></details>`:""}
  ${p?`<a class="play" href="${g.url}" data-p="${g.id}">▶ 바로 플레이</a>`:`<span class="badge">${g.note?'🔍 '+g.note:'🔒 비공개 · 링크 없음'}</span>`}</div></div>`}).join(''):'<div class="empty">조건에 맞는 게임이 없어요</div>';
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-c],[data-f],[data-p]');if(!t)return;
 if(t.dataset.c){filter=t.dataset.c;render()}
 else if(t.dataset.f){const i=st.fav.indexOf(t.dataset.f);i<0?st.fav.push(t.dataset.f):st.fav.splice(i,1);save();render()}
 else if(t.dataset.p){st.recent[t.dataset.p]=Date.now();save()}});
document.getElementById('q').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();render()});
fetch('games.json?v=1.5.33').then(r=>r.json()).then(g=>{games=g;render()});
let hubTouched=false;
let musicOn=localStorage.getItem('gamehub.snd')!=='off', bgmEl;
function hubBgm(){
 const b=document.getElementById('snd'); if(b) b.textContent=musicOn?'소리 켬':'소리 끔';
 try{
  if(!bgmEl){bgmEl=new Audio('sfx/bgm.mp3');bgmEl.loop=true;bgmEl.volume=.28;}
  if(!musicOn||document.hidden){bgmEl.pause();return;}
  if(!bgmEl.paused)return;
  const p=bgmEl.play(); if(p&&p.catch)p.catch(()=>{});
 }catch(e){}
}
document.getElementById('snd').addEventListener('click',()=>{musicOn=!musicOn;localStorage.setItem('gamehub.snd',musicOn?'on':'off');hubBgm();});
addEventListener('pointerdown',()=>{hubTouched=true;hubBgm();},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)bgmEl?.pause();else if(hubTouched&&musicOn)hubBgm();});
addEventListener('pagehide',()=>bgmEl?.pause());
addEventListener('pageshow',()=>{if(hubTouched&&musicOn)hubBgm();});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');

