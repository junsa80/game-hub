const canvas=document.getElementById('field'),sprite=new Image();let g=canvas.getContext('2d');sprite.src='ship.svg';
let w,h,cx,cy,unit,room,dpr,wide;
const cos=Math.cos,sin=Math.sin;
function resize(){
 dpr=Math.min(s.eco?1:1.8,devicePixelRatio||1);w=canvas.clientWidth;h=canvas.clientHeight;
 canvas.width=w*dpr;canvas.height=h*dpr;
 let top=document.querySelector(w<=760&&(h>w||h>570)&&s.z!==1?'nav':'#stage').getBoundingClientRect().bottom;
 const lesson=document.querySelector('#academy');
 if(lesson&&!lesson.hidden&&w<=760&&h>w)top=Math.max(top,lesson.getBoundingClientRect().bottom);
 let bottom=document.querySelector(h<=570&&w>h?'footer':'#info').getBoundingClientRect().top;
 room=Math.max(50,Math.min(bottom-top-6,w*(w<=760?.96:.74)));cx=w/2;cy=(top+bottom)/2;
}
function poly(pts,c,line='',n=.04){
 g.beginPath();for(let [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill();if(line){g.strokeStyle=line;g.lineWidth=n;g.stroke()}
}
function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function ring(x,y,r,c,n=.04){g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle=c;g.lineWidth=n;g.stroke()}
function light(x,y,r,c,t=.6){let f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c);f.addColorStop(1,c+'00');g.save();g.globalAlpha*=t;circle(x,y,r,f);g.restore()}
const hex=(r=1,x=0,y=0)=>Array.from({length:6},(_,i)=>[x+r*sin(i*TAU/6),y-r*cos(i*TAU/6)]);
const colors={gold:['#643309','#cf7111','#ffe34f','#fff8b6'],iceblue:['#0b467c','#068cca','#32fcff','#dcffff'],bomb:['#732036','#d32433','#ff6635','#ffecae'],gem:['#4b238a','#9234da','#f899ff','#ffe6ff'],shield:['#126047','#09b176','#5aff8c','#dcffcf'],core:['#923214','#ed7906','#ffdb44','#fff7a4'],frost:['#225984','#4690ce','#9deaff','#f6ffff'],armor:['#2a2a3c','#616275','#b2b1be','#ffddb1']};
function shard(x,y,r,a,c){
 g.save();g.translate(x,y);g.rotate(a);g.scale(r,r);
 poly([[0,-1],[.5,-.4],[.44,.6],[0,1],[-.46,.65],[-.52,-.4]],c[1],c[0],.07);
 poly([[0,-1],[.5,-.4],[-.1,-.16],[-.52,-.4]],c[3]);
 poly([[-.1,-.16],[.5,-.4],[.44,.6],[0,1]],c[2]);
 poly([[0,-1],[-.1,-.16],[.5,-.4]],c[2]);poly([[-.52,-.4],[-.1,-.16],[0,1]],c[3]+'8e');g.restore()
}
const shape=hex(.99),rim=hex(.83);
function stone(b,base=false){
 g.save();g.translate(b.x,b.y);
 const k=b.k,v=b.v,c=colors[k],hue=[215,195,254,182,14][biome()]+v*8,lum=34+v*15-b.y*.9;
 const rock=l=>'hsl('+hue+',38%,'+(lum+l)+'%)';
 poly(hex(.997,0,.1),'#0a1430','#050c20',.055);
 poly(shape,c?c[0]:rock(-20),'#060f27',.052);
 for(let i=0;i<6;i++){
  let j=(i+1)%6;poly([shape[i],shape[j],rim[j],rim[i]],c?c[[2,1,0,0,1,2][i]]:rock([17,-4,-16,-11,5,24][i]))
 }
 poly(rim,c?c[1]:rock(0));
 if(k==='rock'){
  let a=[v*.65-.36,v*.48-.25],p=[-.46,-.24-v*.24],q=[.44,.45-v*.43];
  poly([rim[5],rim[0],rim[1],q,a,p],rock(9));
  poly([rim[5],p,a,rim[4]],rock(3));
  poly([rim[4],a,q,rim[3]],rock(-4));poly([rim[3],q,rim[1],rim[2]],rock(-9));
  poly([rim[5],p,rim[0]],rock(16));
  if(v<.65){circle(.24,-.24,.103,rock(-6));circle(.25,-.27,.087,rock(-10));circle(.43,-.14,.043,rock(-13))}
  else poly([rim[4],[-.18,.18],[-.21,.04],[.06,-.1],[-.13,.09],[-.09,.22]],rock(-17))
 }else{
  poly(hex(.72),c[0]);poly(hex(.61),c[1]+'88');
  if(['gold','gem','iceblue'].includes(k)){
   shard(-.32,.08,.42,-.57,c);shard(.35,.15,.38,.68,c);shard(.03,-.08,.64,.15,c);
  }else if(k==='bomb'){
   circle(0,0,.58,'#ff4322');circle(0,0,.44,'#c31926');
   poly(Array.from({length:12},(_,i)=>{let r=i%2?.24:.56;return[sin(i*TAU/12)*r,cos(i*TAU/12)*r]}),'#ffed97');circle(0,0,.19,'white')
  }else if(k==='core'){circle(0,0,.53,c[2]);ring(0,0,.36,'white',.09);circle(0,0,.15,'#fff')}
  else if(b.ice){poly(hex(.6),c[2]);for(let i=0;i<3;i++){g.rotate(TAU/6);poly([[-.05,-.56],[.05,-.56],[.05,.56],[-.05,.56]],'white')}}
  else if(k==='frost')poly(hex(.52),c[1]);
  else poly([[0,-.55],[.46,-.37],[.39,.24],[0,.58],[-.39,.24],[-.46,-.37]],c[2],c[3],.06),poly([[0,-.36],[.3,-.24],[.24,.17],[0,.36]],c[1]);
 }
 if(!base&&b.h<b.m){
  poly([[-.58,-.64],[-.16,-.29],[-.29,-.03],[.22,.19],[-.11,-.08],[.02,-.3]],'#0a1439c9');
  if(b.h<.52*b.m)poly([[.67,.41],[.26,.24],[.08,.49],[-.05,.36],[.09,.64],[.29,.34]],'#050f2ebd')
 }
 if(!base&&!s.calm&&b.flash>clock){g.globalAlpha=.5;poly(shape,'#fff');g.globalAlpha=1}
 g.restore()
}
function draw(){
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 unit=room/(2*(s.radius+2.25));
 g.save();g.translate(cx+(s.calm?0:shake*(Math.random()-.5)*24),cy+(s.calm?0:shake*(Math.random()-.5)*24));g.scale(unit,unit);
 const R=s.radius;
 for(let i=0;i<(s.eco?18:65);i++){let x=sin(i*334)*w/2/unit,y=cos(i*114.25)*h/2/unit;
 g.globalAlpha=s.calm||s.eco?.55:.4+.36*sin(i+clock*2);circle(x,y,.025+i%4*.009,'#dffbff')}g.globalAlpha=1;
 light(0,0,R*1.6,faction().color,.15);
 g.save();g.rotate(s.calm?0:clock*.034);g.setLineDash([.15,.42]);ring(0,0,R+1.05,faction().color+'99',.045);g.setLineDash([]);ring(0,0,R+1.33,'#70b3ff40',.028);
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);poly([[0,-R-1],[.14,-R-1.42],[-.14,-R-1.42]],'#93daffab')}
 g.restore();
 drawFieldArt(R);orbitShield();if(guardian()){for(let b of s.blocks)bossStone(b)}else drawCrust();
 g.globalCompositeOperation='lighter';
 if(!s.eco&&!s.calm)for(let b of s.blocks)if(colors[b.k]&&b.k!=='armor'&&b.k!=='frost'){
  let t=.5+.5*sin(clock*2.9+b.v*28);light(b.x,b.y,1.48,colors[b.k][2],.1+.19*t);
  if(t>.85){let x=b.x+.34,y=b.y-.36,r=(t-.85)*2;poly([[x-r,y],[x-.04,y-.04],[x,y-r],[x+.04,y-.04],[x+r,y],[x+.04,y+.04],[x,y+r],[x-.04,y+.04]],'#fff')}
 }
 for(let p of beams){
  let x=p.b.x,y=p.b.y;g.globalAlpha=Math.min(1,p.t*12);
  for(let [c,n] of [[p.c+'48',.42],[p.c,.17],['#fff',.075]]){
   g.beginPath();g.moveTo(p.x,p.y);
   if(p.gun===1)for(let k=1;k<7;k++){
    let j=sin(Math.floor(clock*26)+k*13.8)*.21;
    g.lineTo(p.x+(x-p.x)*k/7+j,p.y+(y-p.y)*k/7-j)
   }
   g.lineTo(x,y);g.lineWidth=n*(p.gun===2?1.85:p.gun===3?1.4:1);g.strokeStyle=c;g.stroke()
  }light(x,y,.84,p.c,1)
 }
 g.globalAlpha=1;
 if(!s.calm)for(let p of waves){ring(p.x,p.y,(p.size||3.8)*(1-p.t/.43),p.c||'#ffac51',p.t*.66);light(p.x,p.y,p.size||4,p.c||'#ff5a09',p.t*2)}
 for(let p of sparks){g.globalAlpha=Math.min(1,p.t*5);g.fillStyle=p.c;g.fillRect(p.x,p.y,p.r,p.r*1.2)}
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(target&&target.h>0){
  let b=target;g.save();g.translate(b.x,b.y);g.rotate(s.calm?0:clock*1.3);
  for(let i=0;i<4;i++){g.rotate(TAU/4);g.strokeStyle=focus?'#fff469':'#fff';g.lineWidth=.09;g.beginPath();g.arc(0,0,b.active?2.5:b.k==='node'?1.45:1.1,0,.82);g.stroke()}g.restore();
  let y=b.y+(b.active?2.52:b.k==='node'?1.45:.94),bw=b.active?4:2;
  g.fillStyle='#06102b';g.fillRect(b.x-bw/2,y,bw,.25);g.fillStyle='#83ffe4';g.fillRect(b.x-bw/2+.04,y+.04,(bw-.08)*b.h/b.m,.16)
 }
 drawHazard();markSeal();drawBeacon();drawSuggestedTarget();
 if(available('fleet'))companion();
 if(s.lv[3]){
  let {x,y}=drone();g.save();g.translate(x,y);g.rotate(clock*.82);light(0,0,1.3,'#87ffe7',.5);
  poly(hex(.62),'#d0e6ff','#152542',.1);circle(0,0,.4,'#1c3559');circle(0,0,.25,'#4affdb');for(let i of [-1,1]){g.fillStyle='#ffb020';g.fillRect(-.32,i*.63-.12,.64,.26)}g.restore()
 }
 g.save();g.translate(ship.x,ship.y);g.rotate(ship.a);let size=clamp(74/unit,3.65,4.6);g.scale(size/4,size/4);
 for(let i of [-.65,0,.65]){let l=(s.boost?2.45:1.13)*(.86+.2*cos(clock*47+i));light(-2,i,1.1,'#12dfff',.72);poly([[-1.78,i-.19],[-2-l,i],[-1.78,i+.19]],'#21d3ff');poly([[-1.78,i-.13],[-2-l*.62,i],[-1.78,i+.13]],'#f5ffff')}
 if(s.relic>=0){
  for(let i of [-1,1]){
   const tone=destinations[i===1&&s.aux>=0?s.aux:s.relic].color;
   const y=i*(1.3+.06*cos(clock*2.7));
   light(-.4,y,.69,tone,.83);poly(hex(.19,-.4,y),tone,'white',.032)
  }
 }
 if(sprite.complete&&sprite.naturalWidth)g.drawImage(sprite,-2,-1.333,4,2.666);
 if(available('atlas')){
 const starTone=houses[A.path].color;
 poly([[-1.03,-.15],[-.5,-.16],[.1,0],[-.5,.16],[-1.03,.15]],starTone,'#081536',.053);
 for(let i=0;i<resonance();i++)poly(hex(.093,-.96+.28*i,0),'white');
 }
 const gun=mode(),tint=weapons[gun].tint;
 if(gun>0){
  for(let side of [-1,1]){
   g.save();g.scale(1,side);
   poly([[.11,.48],[.66,.48],[1.56,.75],[1.37,1.03],[.12,.91]],'#354268','#081838',.065);
   poly([[.23,.6],[.51,.59],[1.48,.78],[1.32,.89],[.17,.77]],tint);
   if(gun===1){circle(1.33,.82,.16,'white');light(1.33,.82,.6,tint,.86)}
   if(gun===3)poly([[.85,.56],[1.56,.56],[1.56,1],[.85,1]],'#162542',tint,.09);
   g.restore()
  }
  light(1.84,0,.57,tint,.72)
 }
 g.restore();
 for(let p of texts){g.globalAlpha=Math.min(1,p.life*3);g.fillStyle=p.c;g.font='900 '+Math.max(.82,14/unit)+'px Arial';g.textAlign='center';g.lineWidth=3/unit;g.strokeStyle='#101232';g.strokeText(p.t,p.x,p.y);g.fillText(p.t,p.x,p.y)}
 g.restore()
}
function bossStone(b){
 g.save();g.translate(b.x,b.y);
 const node=b.k==='node',gold=weak(b),closed=locked(b);
 const c=gold?'#ffcd42':node?['#67faff','#ff729a','#ad93ff'][bossType()]:closed?['#ae85ff','#5df4ff','#ff6396'][bossType()]:'#ff7935';
 const r=node?1.06:2.08;
 g.scale(r,r);light(0,0,gold?2.45:1.75,c,gold?.8:.47);
 g.rotate(clock*(node?.75:-.4));circle(0,0,.98,'#080e28');ring(0,0,1.02,c,.035);
 for(let i=0;i<6;i++){
  g.rotate(TAU/6);
  poly([[-.44,-.86],[-.34,-1.03],[.34,-1.03],[.44,-.86],[.23,-.63],[-.23,-.63]],i%2?'#47517a':'#727fa4','#121d42',.055);
  poly([[-.29,-.94],[.29,-.94],[.19,-.84],[-.19,-.84]],c);
  if(gold&&!b.tagged)poly([[0,-1.24],[.14,-1.56],[-.14,-1.56]],'#ffffa6')
 }
 g.rotate(-clock*2);poly(hex(.65),'#101f46',c,.065);
 poly(hex(.47),c,'white',.032);poly(hex(.30),'#fff7dd');light(0,0,1.1,c,.65);
 if(b.tagged){circle(0,0,.4,'#0e5e5f');poly([[-.3,0],[-.12,.22],[.31,-.17],[.24,-.24],[-.1,.04],[-.23,-.09]],'#aaffde')}
 if(!s.calm&&b.flash>clock)ring(0,0,.68,'#fff',.14);
 if(b.plates>0){
  for(let i=0;i<b.plates;i++){
   const a=TAU*i/4;
   g.beginPath();g.arc(0,0,1.25,a+.1,a+1.44);
   g.lineWidth=.115;g.strokeStyle=gold?'#ffee7a':'#83dfff';g.stroke()
  }
 }
 if(closed){g.setLineDash([.26,.09]);ring(0,0,1.18,'#d0a6ff',.065)}
 g.restore()
}
function orbitShield(){
 let core=guardian();if(!core)return;
 g.save();g.rotate(clock*.24);
 for(let r of (core.count===4?[3.7,6.5]:core.count===5?[4.65+1.25*sin(s.orbitTime*.88)]:[4.65])){g.setLineDash([.5,.25]);ring(0,0,r,'#889ae57a',.046)}
 g.restore();
 for(let b of s.blocks)if(b.k==='node'){
  g.beginPath();g.moveTo(0,0);g.lineTo(b.x,b.y);g.lineWidth=.09;g.strokeStyle=weak(b)?'#ffcd46':'#888bdf';g.stroke()
 }
}
function companion(){
 const id=squad(),lv=s.ranks[id],color=fleet[id].color;
 let a=-clock*.30-.6,r=s.radius+1.15;
 let x=cos(a)*r,y=sin(a)*r;
 if(id===1&&target&&guardian()&&target.h>0&&cooldown>.02&&Math.cos(clock*7)>.45){
  g.beginPath();g.moveTo(x,y);g.lineTo(target.x,target.y);
  g.lineWidth=.065;g.strokeStyle='#ff9069aa';g.stroke()
 }
 if(deputy()>=0){
  const tone=fleet[deputy()].color;
  g.save();g.translate(cos(a-.31)*r,sin(a-.31)*r);g.rotate(a-Math.PI/2);
  light(-.64,0,1.3,tone,.6);
  poly([[-.23,0],[-.67,-.51],[.73,0],[-.67,.51]],'#ccdeff','#192852',.08);
  poly([[-.44,-.15],[.25,0],[-.44,.15],[-1.32,0]],tone);
  circle(0,0,.14,'white');g.restore()
 }
 g.save();g.translate(x,y);g.rotate(a-Math.PI/2);
 g.scale(1+Math.min(lv,10)*.016,1+Math.min(lv,10)*.016);
 light(-.7,0,1.3,color,.58);
 poly([[-.5,-.23],[-1.42-.17*cos(clock*29),0],[-.5,.23]],color);
 poly([[-.54,-.09],[-1.2,0],[-.54,.09]],'#fff');
 for(let sign of [1,-1]){
  g.save();g.scale(1,sign);
  const pts=id===0?[[-.53,.1],[-.79,.49],[-.36,.71],[.47,.38],[.55,.14]]:id===1?[[-.77,.25],[-.76,.49],[.99,.53],[.85,.29]]:[[-.74,.19],[-.55,.82],[.1,.69],[.63,.18]];
  poly(pts,color,'#081638',.08);
  poly([[-.48,.29],[-.41,.48],[.2,.35]],'#ffffffbc');
  if(lv>=2)poly([[-.64,.52],[-.82,.88],[.22,.6]],'#f6f7ff','#334375',.05);
  g.restore()
 }
 poly([[-.72,-.29],[.2,-.37],[1,.0],[.2,.37],[-.72,.29]],'#e4edff','#101c43',.09);
 poly([[-.4,-.23],[.25,-.25],[.5,0],[.25,.25],[-.4,.23]],'#122a54');
 circle(.12,0,.175,color);circle(.16,-.05,.075,'white');
 if(lv>=4){ring(0,0,1.02,color+'bb',.035);for(let i=0;i<3;i++){let p=clock*2+i*TAU/3;circle(cos(p),sin(p),.092,color)}}
 g.restore()
}

function drawBeacon(){
 refreshBeacon();
 if(!beacon)return;
 g.save();g.translate(beacon.x,beacon.y);
 const k=.5+.5*cos(clock*3.4);
 light(0,0,1.9,'#52ffae',.42+.2*k);
 poly(hex(.85),'#064637ee','#9fffc5',.085);
 ring(0,0,1.02+.32*k,'#7bffc4',.058);
 for(let i=0;i<3;i++){
  g.beginPath();g.arc(0,0,.32+i*.17,-2.36,-.78);
  g.lineWidth=.09;g.strokeStyle='#e2fff7';g.stroke()
 }
 circle(0,0,.135,'#fff');poly([[-.06,.1],[.06,.1],[.21,.56],[-.21,.56]],'#9cffd0');g.restore()
}

// Draw the full rock field once per board or resize. Newly mined hexes
// are cut out of the backing layer; no full redraw on a large chain blast.
const crust=document.createElement('canvas'),paint=crust.getContext('2d');
let layout='',lastBoard=null,remainingTiles=[];
function drawCrust(){
 const scale=unit*dpr,side=Math.ceil((s.radius+1)*scale)*2;
 const key=[side,scale,s.z].join('/');
 if(key!==layout||lastBoard!==s.blocks){
  crust.width=crust.height=side;
  paint.setTransform(scale,0,0,scale,side/2,side/2);
  layout=key;lastBoard=s.blocks;remainingTiles=s.blocks.slice();
  const screen=g;g=paint;
  for(let b of s.blocks)stone(b,true);
  g=screen
 }else if(remainingTiles.length!==s.blocks.length){
  paint.save();paint.globalCompositeOperation='destination-out';
  for(const b of remainingTiles)if(b.h<=0){
   paint.beginPath();
   for(const [x,y] of shape)paint.lineTo(b.x+x*1.09,b.y+.05+y*1.11);
   paint.closePath();paint.fillStyle='#000';paint.fill()
  }
  paint.restore();remainingTiles=s.blocks.slice()
 }
 g.drawImage(crust,-side/2/scale,-side/2/scale,side/scale,side/scale);
 for(const b of s.blocks)if(b.h<b.m||b.flash>clock||b.k==='frost'&&!b.ice)stone(b)
}
function drawFieldArt(R){
 if(s.eco)return;
 const c=faction().color,spin=s.calm?0:clock;
 g.save();
 // Fine alignment ticks and moving asteroid debris on the outer orbit.
 g.rotate(.025*spin);
 for(let i=0;i<60;i++){
  g.rotate(TAU/60);g.fillStyle=i%5?c+'63':c+'ca';
  g.fillRect(-.023,R+1.49,.046,i%5?.09:.26)
 }
 for(let i=0;i<13;i++){
  const a=i*2.397+spin*(i%2?.023:-.02),r=R+1.95+.35*sin(i*21);
  g.save();g.translate(cos(a)*r,sin(a)*r);g.rotate(a*5+.16*spin);
  const k=.055+.035*(i%5);
  g.scale(k,k);poly([[0,-1],[1,-.3],[.7,.65],[-.25,1],[-1,.16],[-.83,-.69]],'#152849',c+'92',.13);
  poly([[-1,.16],[0,-1],[1,-.3],[0,-.15]],c+'89');g.restore()
 }
 g.restore();
 if(s.warp&&!s.calm){
  g.save();g.strokeStyle=c+'ab';g.lineWidth=.055;
  for(let i=0;i<42;i++){const a=i*2.399,r=1+((i*7.71+spin*21)%17);g.beginPath();g.moveTo(cos(a)*r,sin(a)*r);g.lineTo(cos(a)*r*1.4,sin(a)*r*1.4);g.stroke()}
  g.restore()
 }
}
function drawHazard(){
 const p=hazard();if(!p)return;
 const {k,t,marked:b,aim,ready}=p,color=ready?['#ffe98f','#a5faff','#ff9cd7'][k]:'#ff8859';
 g.save();g.strokeStyle=color;g.lineWidth=.075;
 if(k===0){
  g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.y,b.x));g.fillStyle='#ffe781';
  for(let sign of [-1,1]){g.save();g.scale(1,sign);poly([[-1.3,-1.42],[.05,-2.03],[1.3,-1.42],[.05,-1.74]],'#ffe781','#fff7c4',.07);g.restore()}
  g.restore()
 }else if(k===1){
  for(let sign of [-1,1]){
   g.save();g.rotate(sign*(s.calm?.6:t*.19));g.beginPath();g.ellipse(0,0,6.85,2.55,0,0,TAU);
   g.strokeStyle=sign>0?'#f286fa':color;g.lineWidth=.11;g.stroke();g.restore()
  }
 }else{
  for(let i=0;i<7;i++){
   const n=s.calm?i/7:1-((t*.53+i/7)%1);
   circle(n*b.x,n*b.y,.11+.12*n,color);
   if(!s.eco)light(n*b.x,n*b.y,.42,color,.6)
  }
 }
 g.translate(aim.x,aim.y);
 const r=k===1?2.91:1.94;
 g.lineWidth=.18;g.beginPath();g.arc(0,0,r,-Math.PI/2,TAU*(1-t/8)-Math.PI/2);g.stroke();
 if(ready){
  for(let i=0;i<4;i++){g.rotate(TAU/4);poly([[0,-r+.26],[.23,-r-.3],[-.23,-r-.3]],'#fff',color,.05)}
 }
 g.restore()
}
function markSeal(){
 const core=guardian();
 if(core&&exposed()&&!core.broken){
  const open=windowOpen(core),angle=((core.phase||0)%9)/9*TAU;
  g.save();g.lineWidth=.21;ring(0,0,2.88,'#172841',.22);
  g.beginPath();g.arc(0,0,2.88,-Math.PI/2,-Math.PI/2+angle);
  g.strokeStyle=open?'#65ffe3':'#ffb145';g.lineWidth=.2;g.stroke();
  if(open)for(let i=0;i<4;i++){g.rotate(Math.PI/2);poly([[0,-2.77],[-.35,-3.36],[.35,-3.36]],'#9effec')}
  g.restore()
 }
 const b=s.blocks.find(b=>b.seal);
 if(!b)return;
 const tone=faction().color;
 g.save();g.translate(b.x,b.y);
 const k=s.calm?0:(1+sin(clock*3))*.16;
 if(!b.claimed){light(0,0,2.25,tone,.6);ring(0,0,1.22+k,tone,.065)}
 poly(hex(.95),'#081836',tone,.115);
 if(b.claimed)poly([[-.6,0],[-.19,.43],[.55,-.3],[.4,-.45],[-.2,.12],[-.44,-.16]],tone);
 else if(house()===0)poly([[0,-.7],[.55,.47],[0,.18],[-.55,.47]],tone,'white',.05);
 else if(house()===1){poly(hex(.57),tone);poly(hex(.26),'#422215')}
 else poly([[-.1,-.66],[.47,-.66],[.12,-.1],[.48,-.1],[-.44,.69],[-.18,.08],[-.49,.08]],tone);
 g.restore()
}

function drawSuggestedTarget(){
 if(!academy||autoAim()||target||s.warp)return;
 const b=nextTarget();if(!b)return;
 const r=b.active?2.8:b.k==='node'?1.4:1.16;
 const glow=s.calm?.1:(1+sin(clock*4))*.12;
 ring(b.x,b.y,r+glow,'#ffe3a5',.1);
 g.save();g.translate(b.x,b.y-r-.5);
 poly([[-.32,-.25],[.32,-.25],[0,.19]],'#ffe39b','#fff4d1',.05);
 g.restore()
}
