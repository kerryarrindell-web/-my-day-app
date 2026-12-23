/* My Day in bloom: replaces how the app looks and moves. Saving, reminders, parsing and backups stay in index.html.
   Uses the same saved data (S / myday-v1) and adds one optional choice: settings.motion ('gentle'). */
(()=>{
const I=BloomIcons;
/* ---------- drawing ---------- */
const PET='M0 4C-20-10-33-44-17-68C-12-76-5-76 0-67C5-76 12-76 17-68C33-44 20-10 0 4Z';
const ring=(n,s,fill,off,i0,vein)=>Array.from({length:n},(_,i)=>{const a=(i-(n-1)/2)*360/n+off;return `<g class="pt" style="--a:${a.toFixed(1)};--c:${(a*.13).toFixed(1)};--s:${s};--i:${i+i0}"><path d="${PET}" fill="${fill}"/>${vein?'<path d="M0-6Q-3-34 0-58M-4-12Q-13-34-10-54M4-12Q13-34 10-54" fill="none" stroke="var(--p3)" stroke-opacity=".28" stroke-width="1.1" stroke-linecap="round"/>':''}</g>`}).join('');
const stam=(n,r,z)=>`<g class="core">${Array.from({length:n},(_,i)=>{const t=i/n*6.283,q=r*(i%2?1:.74);return `<circle cx="${(Math.cos(t)*q).toFixed(1)}" cy="${(Math.sin(t)*q).toFixed(1)}" r="${z}" fill="var(--pollen)"/>`}).join('')}</g>`;
const peony=o=>`<g style="--o:${o}" class="fl">${ring(9,1.28,'var(--p2)',0,0,1)}${ring(8,1.02,'var(--p1)',20,4,1)}${ring(6,.72,'var(--p2)',8,8,0)}${ring(5,.46,'var(--p3)',0,11,0)}${stam(12,17,2.5)}</g>`;
const blossom=(o,sep=true)=>`<g style="--o:${o}" class="fl">${sep?'<g class="sep"><path d="M0 14C-22 8-26-18-16-34C-10-22-6-20 0-38C6-20 10-22 16-34C26-18 22 8 0 14Z" fill="var(--leaf)"/></g>':''}${ring(5,1.12,'var(--p2)',0,0,0)}<g class="core"><circle r="17" fill="var(--p3)"/><circle r="9" fill="var(--pollen)"/></g></g>`;
const svg=(inner,box='-90 -90 180 180')=>`<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
const bud=on=>svg(blossom(on?1:0));
const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={today:'<path d="M12 21v-8"/><path d="M12 13c-5 0-6-4-6-8 2 0 3 .6 4 2 .4-2 1-3 2-4 1 1 1.6 2 2 4 1-1.4 2-2 4-2 0 4-1 8-6 8Z"/><path d="M12 19c2 0 4-1 5-3"/>',lists:'<path d="M5 8h14l-1.4 11.200a1 1 0 0 1-1 .8H7.400a1 1 0 0 1-1-.8Z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',appts:'<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 10h16M8 3v4M16 3v4"/>',me:'<path d="M12 20s-7.500-4.600-7.500-10.200A4.200 4.200 0 0 1 12 7.300a4.200 4.200 0 0 1 7.500 2.500C19.500 15.400 12 20 12 20Z"/>',plus:'<path d="M12 5v14M5 12h14"/>',tick:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',l:'<path d="m14.500 6-6 6 6 6"/>',r:'<path d="m9.500 6 6 6-6 6"/>',x:'<path d="m7 7 10 10M17 7 7 17"/>',mic:'<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',cam:'<path d="M4 8.500A1.500 1.500 0 0 1 5.500 7H8l1.500-2h5L16 7h2.500A1.500 1.500 0 0 1 20 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500Z"/><circle cx="12" cy="13" r="3.500"/>',look:'<circle cx="12" cy="12" r="3"/><path d="M12 9c-2.500-2.500-2-5.500 0-6.500 2 1 2.500 4 0 6.500ZM12 15c-2.500 2.500-2 5.500 0 6.500 2-1 2.500-4 0-6.500ZM9 12c-2.500-2.500-5.500-2-6.500 0 1 2 4 2.500 6.500 0ZM15 12c2.500-2.500 5.500-2 6.500 0-1 2-4 2.500-6.500 0Z"/>'};
/* Decorative emoji are removed from headings and buttons only, never from anything she has written. */
const EMO='[\\p{Extended_Pictographic}\\uFE0F\\u200D✦✧]';
const strip=s=>String(s).replace(new RegExp('\\s*'+EMO+'+','gu'),'').trim();
const tidy=h=>h.replace(new RegExp('(<(?:h2|h3|button|summary|label|a|div class="(?:meta|tip|empty)")(?:\\s[^>]*)?>)\\s*(?:'+EMO+'|[＋➕])+\\s*','gu'),'$1');

/* ---------- drawing the page: only what changed is touched, so flowers and notes can move smoothly ---------- */
const kid=e=>e.nodeType===1?(e.dataset&&(e.dataset.k||e.dataset.sw||e.dataset.md11Note)||e.id||''):'';
const isCap=c=>c.nodeType===1&&c.classList.contains('cap'),past=n=>{while(n&&isCap(n))n=n.nextSibling;return n};
function morph(a,b){
  if(a.nodeType!==1){if(a.data!==b.data)a.data=b.data;return}
  if(a.dataset&&a.dataset.own!==undefined||a.isEqualNode(b))return;
  for(const t of [...b.attributes])if(a.getAttribute(t.name)!==t.value){a.setAttribute(t.name,t.value);
    if(t.name==='value'&&a.value!==t.value)a.value=t.value;if(t.name==='checked')a.checked=true;if(t.name==='selected')a.selected=true}
  for(const t of [...a.attributes])if(!b.hasAttribute(t.name)&&!(t.name==='open'&&a.tagName==='DETAILS')){a.removeAttribute(t.name);if(t.name==='value')a.value='';if(t.name==='checked')a.checked=false}
  if(a.tagName==='TEXTAREA'){if(a.defaultValue!==b.defaultValue){a.defaultValue=b.defaultValue;a.value=b.defaultValue}return}
  const old=new Map();for(const c of a.childNodes){const k=kid(c);if(k)old.set(k,c)}
  let cur=past(a.firstChild);
  for(const n of [...b.childNodes]){const k=kid(n);let m=null;
    if(k){m=old.get(k)||null;if(m&&m.nodeName!==n.nodeName)m=null}
    else{m=cur;while(m&&(kid(m)||m.nodeName!==n.nodeName))m=past(m.nextSibling)}
    if(!m){a.insertBefore(n,cur);continue}
    if(m===cur)cur=past(cur.nextSibling);else a.insertBefore(m,cur);
    morph(m,n)}
  while(cur){const x=past(cur.nextSibling);cur.remove();cur=x}
}
const movers=()=>[...document.querySelectorAll('[data-flip]>*')].filter(kid);
let arrive=null,shown='',launch=reduceMotion?1:0;const places={};
const screenId=()=>tab+(tab==='me'?':'+meSection:tab==='lists'?':'+curList:'');
const ORD=['today','lists','appts','me','notes','more'];
render=function(){
  clearTimeout(renderT);
  document.body.dataset.size=S.settings.size;document.documentElement.style.fontSize=({l:'19px',xl:'22px'})[S.settings.size]||'16px';
  applyBloomTheme();document.body.dataset.section=tab;
  const app=$('#app'),id=screenId(),act=document.activeElement&&document.activeElement.id;
  const html=`<div class="scr" data-k="${id}">${({today:vToday,lists:vLists,appts:vAppts,me:vMeTime,notes:vNotes,more:vMore}[tab]||vToday)()}${syncMsg==='Saved on this phone'?'':`<p class="sync" role="alert">${syncMsg}</p>`}</div>`;
  if(shown===id&&app.firstElementChild){
    const was=reduceMotion?null:new Map(movers().map(e=>[kid(e),e.getBoundingClientRect()]));
    const t=document.createElement('template');t.innerHTML=html;morph(app.firstElementChild,t.content.firstElementChild);
    if(was)movers().forEach(e=>{const o=was.get(kid(e)),n=e.getBoundingClientRect();
      if(o){const x=o.left-n.left,y=o.top-n.top;if(Math.abs(x)+Math.abs(y)>1&&Math.abs(y)<900)e.animate([{transform:`translate3d(${x}px,${y}px,0)`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.22,.8,.24,1)'})}
      else e.animate([{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.3,1.45,.5,1)'})});
  }else{
    const from=ORD.indexOf(tab)>=ORD.indexOf(shown.split(':')[0])?22:-22;app.innerHTML=html;
    const first=!shown;
    shown=id;const on=app.querySelector('.seg2 [aria-pressed=true]');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-60;arrive=()=>enter(app.firstElementChild,from,first)}
  if(act&&document.activeElement===document.body){const e=document.getElementById(act);if(e&&app.contains(e))e.focus({preventScroll:true})}
  document.body.classList.toggle('still',S.settings.motion==='gentle');lastAdd=null;syncMenus();nav();air();BloomSnow.sync();if(tab==='today')stem();if(arrive){const f=arrive;arrive=null;f()}
  const meta=document.querySelector('meta[name=theme-color]');if(meta)meta.content=getComputedStyle(document.body).getPropertyValue('--g').trim();
};
function nav(){const at=tab==='notes'?'today':tab,b=(t,n)=>`<button class="t${at===t?' on':''}" ${at===t?'aria-current="page"':''} onclick="flGo('${t}')" style="--h:${I.hue(t)}"><span class="ni" aria-hidden="true">${I.pic({today:'flower',lists:'basket',appts:'cal',me:'heart'}[t],t==='appts'?I.day():'')}${t==='lists'&&toGet?`<b>${toGet}</b>`:''}</span>${n}</button>`,toGet=((S.lists.find(l=>l.id==='groc')||{items:[]}).items.filter(i=>!i.done).length);
  const h=b('today','Today')+b('lists','Lists')+`<button id="hd-add" onclick="flAdd()" aria-label="Add anything">${ic(IC.plus)}</button>`+b('appts','Calendar')+b('me','Me');
  const n=$('#tabs'),t=document.createElement('nav');t.innerHTML=h;[...t.children].forEach((c,i)=>n.children[i]?morph(n.children[i],c):n.appendChild(c.cloneNode(true)));
  const on=n.querySelector('.t.on');n.style.setProperty('--seen',on?1:0);if(on){n.style.setProperty('--at',on.offsetLeft+'px');n.style.setProperty('--w',on.offsetWidth+'px');n.style.setProperty('--h',I.hue(at))}}
window.flGo=t=>{if(t===tab&&!(t==='me'&&meSection!=='home')){scrollTo({top:0,behavior:reduceMotion?'auto':'smooth'});return}
  places[screenId()]=scrollY;homeOpen=null;meOpen=null;tasksAll=false;if(t==='me')meSection='home';tab=t;render();scrollTo(0,places[screenId()]||0)};

/* ---------- movement ---------- */
const SPR='cubic-bezier(.3,1.45,.5,1)',OUT='cubic-bezier(.22,.8,.24,1)',live=()=>!reduceMotion&&S.settings.motion!=='gentle';
window.flMotion=m=>{S.settings.motion=m;save();render()};
/* Things arrive the way they would in a garden: stems grow, buds pop, notes are stuck on, bands slide over. */
const up=[{opacity:0,transform:'translate3d(0,34px,0)'},{opacity:1,transform:'none'}];
function enter(scr,from,first){if(reduceMotion)return;if(S.settings.motion==='gentle'){scr.animate([{opacity:0,transform:`translate3d(${from}px,0,0)`},{opacity:1,transform:'none'}],{duration:360,easing:OUT});return}
  const go=(e,k,d,ms=620,ease=OUT)=>e&&e.animate(k,{duration:ms,delay:d,easing:ease,fill:'backwards'});
  const all=(q,k,d,step,ms,ease,root=scr)=>[...root.querySelectorAll(q)].slice(0,16).map((e,i)=>go(e,typeof k==='function'?k(i):k,d+i*step,ms,ease));
  if(tab==='today'){const t=first?350:0;all('.hero .w',[{opacity:0,transform:'translate3d(0,.7em,0) rotate(5deg)'},{opacity:1,transform:'none'}],t,110,800,SPR);go(scr.querySelector('.date'),up,t);go(scr.querySelector('.say'),up,t+300);
    const big=scr.querySelector('.big');go(big,[{opacity:0,scale:.3},{opacity:1,scale:1}],0,1100,SPR);
    all('.jobs .chk',[{scale:0},{scale:1}],t+420,130,700,SPR);all('.jobs .txt',[{opacity:0,transform:'translate3d(-22px,0,0)'},{opacity:1,transform:'none'}],t+470,130);
    const p=$('#stem')&&[...$('#stem').querySelectorAll('path')],line=p&&p.find(x=>!x.classList.contains('lf'));if(line){const n=line.getTotalLength();line.animate([{strokeDasharray:n+' '+n,strokeDashoffset:n},{strokeDasharray:n+' '+n,strokeDashoffset:0}],{duration:1500,delay:t,easing:'cubic-bezier(.4,.1,.3,1)',fill:'backwards'});p.filter(x=>x!==line).forEach((x,i)=>go(x,[{opacity:0},{opacity:1}],t+420+i*160,300))}
    flyIn(t+900)}
  else{go(scr.querySelector('.top'),[{opacity:0,transform:`translate3d(${from*2}px,0,0)`},{opacity:1,transform:'none'}],0);all('.mood,.looks button',[{opacity:0,transform:'translate3d(0,30px,0) scale(.6)'},{opacity:1,transform:'none'}],60,65,700,SPR);all('.items .row',[{opacity:0,transform:'translate3d(0,26px,0)'},{opacity:1,transform:'none'}],80,50);all('.items .chk',[{scale:0},{scale:1}],160,50,600,SPR);all('.day',[{opacity:0,scale:.5},{opacity:1,scale:1}],40,16,420,SPR);all('.seg2',[{opacity:0,transform:`translate3d(${from*3}px,0,0)`},{opacity:1,transform:'none'}],40,0)}
  /* below the fold: wait, held at the first frame, until she scrolls there */
  const later=(box,make)=>{if(!box)return;const an=make().flat().filter(Boolean);an.forEach(a=>a.pause());const io=new IntersectionObserver(x=>{if(x.some(y=>y.isIntersecting)){io.disconnect();an.forEach(a=>a.play())}},{rootMargin:'0px 0px -7% 0px'});io.observe(box)};
  const kids=(b,k,s=80)=>[...b.children].filter(e=>!e.matches('svg')).slice(0,14).map((e,i)=>go(e,k,i*s));
  scr.querySelectorAll('.pray').forEach(b=>later(b,()=>kids(b,[{opacity:0,transform:'translate3d(0,30px,0)'},{opacity:1,transform:'none'}],150)));
  scr.querySelectorAll('.board').forEach(b=>later(b,()=>[...b.children].slice(0,8).map((e,i)=>go(e,[{opacity:0,transform:`translate3d(${i%2?40:-40}px,-46px,0) rotate(${i%2?14:-14}deg) scale(1.15)`},{opacity:1,transform:'none'}],i*120,720,SPR))));
  scr.querySelectorAll('.week,.meadow').forEach(b=>later(b,()=>[...b.children].map((e,i)=>[go(e.querySelector('i'),[{transform:'scaleY(0)',transformOrigin:'50% 100%'},{transform:'none',transformOrigin:'50% 100%'}],i*70,700),go(e.querySelector('svg'),[{opacity:0,scale:0,translate:'0 40px'},{opacity:1,scale:1,translate:'0 0'}],120+i*70,900,SPR)])));
  scr.querySelectorAll('.aisles,.needs').forEach(b=>later(b,()=>[...b.children].slice(0,16).map((e,i)=>go(e,[{opacity:0,scale:.6},{opacity:1,scale:1}],i*40,520,SPR))));
  scr.querySelectorAll('.lines').forEach(b=>later(b,()=>kids(b,[{opacity:0,scale:.7},{opacity:1,scale:1}],70).map(a=>a)));
  scr.querySelectorAll('.bg-coming-up,.breathe,.band>h2').forEach(b=>later(b,()=>b.children.length?kids(b,up,90):[go(b,up,0)]))}
/* petals drift past behind the page; fireflies come out for Midnight Plum; Christmas has its snow */
function air(){let a=$('#air');const k=!live()||isXmasTheme()?'':S.settings.dark?'glow':'petal';if((a?a.dataset.k:'')===k)return;if(a)a.remove();if(!k)return;a=document.createElement('div');a.id='air';a.dataset.k=k;a.setAttribute('aria-hidden','true');
  a.innerHTML=Array.from({length:k==='glow'?9:7},(_,i)=>{const x=(i*31+12)%96,s=k==='glow'?12+i%3*5:13+i%3*6;return k==='glow'?`<b class="glow" style="width:${s}px;height:${s}px;--x:${x}vw;--y:${18+(i*23)%74}vh;animation-delay:${-i*1.7}s,${-i*.8}s"></b>`:`<b style="width:${s}px;--x:${x+8}vw;opacity:${.5+i%3*.16};animation-duration:${13+i%4*4}s;animation-delay:${-i*3.1}s">${svg(`<path d="${PET}" fill="var(--p${2+i%2})"/>`,'-36 -80 72 88')}</b>`}).join('');document.body.prepend(a)}
/* the butterfly rests on her flower and visits each job she finishes */
const WING='<svg viewBox="0 0 21 40" aria-hidden="true"><path d="M21 19C16 4 4-1 1 5C-2 12 5 21 21 21Z" fill="var(--pollen)"/><path d="M21 20C10 19 3 25 5 32C7 40 18 36 21 23Z" fill="var(--p1)"/><circle cx="7" cy="9" r="2.6" fill="var(--p3)"/><circle cx="11" cy="29" r="2.200" fill="var(--p3)"/></svg>',FLY=`<u>${WING}</u><s></s><u>${WING}</u>`;
let flying=null;const spot=e=>{const p=$('#plant').getBoundingClientRect(),r=e.getBoundingClientRect();return[r.left-p.left+r.width/2-22,r.top-p.top+r.height/2-20]};
const rest=()=>{const b=$('#big');return[b.offsetLeft+b.offsetWidth*.17-14,b.offsetTop+b.offsetHeight*.2]},T=(x,y,r)=>({transform:`translate3d(${x}px,${y}px,0) rotate(${r}deg)`});
function fly(pts,ms,delay=0){const f=$('#fly');if(!f||!live())return;if(flying)flying.cancel();f.classList.add('go');const last=pts[pts.length-1];f.style.transform=T(...last).transform;const a=flying=f.animate(pts.map(p=>Object.assign(T(...p),{easing:'ease-in-out'})),{duration:ms,delay,fill:'backwards'});a.onfinish=()=>{f.classList.remove('go');if(flying===a)flying=null}}
function flyIn(d){const [x,y]=rest(),w=innerWidth;fly([[-60,250,60],[w*.22,150,35],[w*.5,215,70],[w*.62,70,-10],[x+14,y-26,-20],[x,y,-24]],3000,d)}
function flyTo(b){const f=$('#fly');if(!f)return;const [x,y]=rest(),[a,c]=spot(b),m=(y+c)/2;fly([[x,y,-24],[x-50,m-50,-70],[a+80,c-46,-90],[a+6,c-20,-30],[a+6,c-26,-24],[a+100,c-80,60],[x-34,m-30,40],[x,y,-24]],3100)}
function sparks(x,y,n){if(reduceMotion)return;for(let i=0;i<n;i++){const s=document.createElement('div');s.className='spark';s.innerHTML=svg(`<path d="${PET}" fill="var(--p${2+i%2})"/>`,'-36 -80 72 88');document.body.appendChild(s);const a=i/n*6.283+Math.random()*.5,r=46+Math.random()*44,X=x-7,Y=y-9;s.animate([{transform:`translate3d(${X}px,${Y}px,0) rotate(${a*57+90}deg) scale(.3)`,opacity:1},{transform:`translate3d(${X+Math.cos(a)*r}px,${Y+Math.sin(a)*r}px,0) rotate(${a*57+150}deg) scale(1)`,opacity:1,offset:.45,easing:'ease-in'},{transform:`translate3d(${X+Math.cos(a)*r*1.25}px,${Y+Math.sin(a)*r+70}px,0) rotate(${a*57+290}deg) scale(.7)`,opacity:0}],{duration:1000+Math.random()*400,easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=()=>s.remove()}}
const oldToggle=toggleTask;toggleTask=(id,ds)=>{const t=S.tasks.find(x=>x.id===id);oldToggle(id,ds);if(tab==='today'&&t&&isDone(t,ds)&&live()){const b=document.querySelector(`.jobs [data-pop="${CSS.escape(id)}"]`),g=$('#big');if(b){b.animate([{scale:.6},{scale:1.45,offset:.4},{scale:1}],{duration:750,easing:'ease-out'});if(scrollY<innerHeight*.6)flyTo(b)}if(g)g.animate([{scale:1},{scale:1.13,offset:.35},{scale:.97,offset:.7},{scale:1}],{duration:1000,easing:'ease-in-out'})}};
document.addEventListener('click',e=>{if(e.target.closest('#big')&&live()){const r=$('#big').getBoundingClientRect();$('#big').animate([{rotate:'0deg'},{rotate:'14deg'},{rotate:'-10deg'},{rotate:'5deg'},{rotate:'0deg'}],{duration:1100,easing:'ease-in-out'});petals(9,r.left+r.width/2,r.top+r.height/2)}});
finish=function(id,ticked){clearTimeout(renderT);const b=id&&document.querySelector(`[data-pop="${CSS.escape(id)}"]`);
  if(!b||reduceMotion||tab!=='lists')return render();
  b.querySelector('.fl').style.setProperty('--o',ticked?1:0);b.closest('.row').classList.toggle('done',!!ticked);renderT=setTimeout(render,520)};
function petals(n,x,y){if(reduceMotion||S.settings.cheer===false)return;for(let i=0;i<n;i++){const f=document.createElement('div');f.className='fall';f.innerHTML=svg(`<path d="${PET}" fill="var(--p${1+i%3})"/>`,'-36 -80 72 88');document.body.appendChild(f);
  const dx=(Math.random()-.6)*240,r=Math.random()*360,h=innerHeight,X=x-11+(Math.random()-.5)*50;
  f.animate([{transform:`translate3d(${X}px,${y}px,0) rotate(${r}deg)`,opacity:0},{opacity:1,offset:.1},{transform:`translate3d(${X+dx*.6}px,${y+(h-y)*.45}px,0) rotate(${r+200}deg)`,offset:.55},{transform:`translate3d(${X+dx}px,${h}px,0) rotate(${r+420}deg)`,opacity:.9}],{duration:2400+Math.random()*1700,delay:i*70,easing:'cubic-bezier(.4,.1,.7,.9)',fill:'backwards'}).onfinish=()=>f.remove()}}
celebrate=function(kind){if(S.settings.cheer===false)return;const big=kind!=='one';
  if(big){const b=$('#big'),r=b&&b.getBoundingClientRect(),up=r&&r.bottom>80;petals(14,up?r.left+r.width/2:innerWidth/2,up?r.top+r.height/2:40)}
  sparks(lastClick.x,lastClick.y,big?14:8);
  try{if(navigator.vibrate)navigator.vibrate(big?[20,40,20]:12)}catch(e){}
  const c=$('#cheer');c.innerHTML=`<span class="${big?'big':''}">${esc(strip(cheerMsg(kind)))}</span>`;clearTimeout(cheerT);cheerT=setTimeout(()=>{c.innerHTML=''},big?3600:2200)};
meCelebrate=function(){celebrate('one');petals(6,lastClick.x,Math.max(40,lastClick.y-20))};
const oldToast=toast;toast=(m,u)=>{$('#cheer').innerHTML='';oldToast(strip(m),u)};
const oldModal=openModal;openModal=h=>{const was=!$('#modalwrap').hidden;h=h.replace(/<h2>([^<]*)<\/h2>/,(m,t)=>{const k=/appoint|calendar/i.test(t)?'appts':/note/i.test(t)?'notes':/pill/i.test(t)?'pills':/remind/i.test(t)?'soon':/setting/i.test(t)?'settings':/routine/i.test(t)?'routines':/gift/i.test(t)?'xmasgifts':/add anything/i.test(t)?'today':'';return k?`<h2 class="ih">${I.sec(k)}<span>${strip(t)}</span></h2>`:m});oldModal(pillMenus(tidy(h)).replace(/color:#1a56c4/g,'color:var(--pri)').replace(/<label>Glass effects<\/label><div class="seg">.*?<\/div>/s,'').replace('📌 Keep at','Keep at').replace('All themes live under More.','All looks are behind the flower button.'));if(!was&&!reduceMotion){const f=$('#modal form');[...$('#modal').children].flatMap(e=>e===f?[...f.children]:[e]).slice(0,14).forEach((e,i)=>e.animate([{opacity:0,transform:'translate3d(0,26px,0)'},{opacity:1,transform:'none'}],{duration:460,delay:90+i*34,easing:SPR,fill:'backwards'}))}};
micBtn=t=>SR?`<button type="button" class="mic" id="mic-${t}" onclick="mic('${t}')" aria-label="Speak">${ic(IC.mic)}</button>`:'';
renderBanner=function(){$('#banner').innerHTML=alerts.map(a=>`<div class="alert" role="alert"><b>${esc(a.title.replace(/^(⏰|💊|📅)\s/u,''))}</b>${esc(a.body)}<div class="acts">${a.tid?`<button onclick="bnDone('${a.key}')">Done</button>`:''}<button onclick="bnSnooze('${a.key}')">Snooze 10 min</button><button onclick="bnOk('${a.key}')">OK</button></div></div>`).join('')};

/* ---------- shared pieces ---------- */
const top=(t,p,back,k)=>`<div class="top">${back?`<button class="back" onclick="${back[1]}">${ic(IC.l)}${back[0]}</button>`:''}<h1 class="ih">${k?I.sec(k,'xl'):''}<span>${t}</span></h1>${p?`<p>${p}</p>`:''}</div>`;
/* [id, label, note, panel()] opens in place; [id, label, note, null, action] goes somewhere */
const lines=(t,open,fn)=>{const on=t.find(x=>x[3]&&x[0]===open);return `<div class="lines">${t.map(x=>`<button type="button" class="line" id="tile-${x[0]}" ${x[3]?`aria-expanded="${open===x[0]}"`:''} onclick="${x[3]?`${fn}('${x[0]}')`:x[4]}">${x[5]||I.sec(x[0])}<span>${esc(x[1])}${x[2]?`<small>${esc(x[2])}</small>`:''}</span></button>`).join('')}${on?`<div class="home-panel" data-k="panel-${on[0]}">${on[3]()}</div>`:''}</div>`};
/* Drop-down menus become pills. The real menu stays underneath, so saving works exactly as before. */
const pillMenus=h=>h.replace(/<select id="(\w+)">([\s\S]*?)<\/select>/g,(m,id,o)=>`<select id="${id}" class="sr" tabindex="-1" aria-hidden="true">${o}</select><div class="opts" role="group" data-for="${id}">${[...o.matchAll(/<option value="([^"]*)"\s*(selected)?[^>]*>([^<]*)</g)].map((x,i,all)=>`<button type="button" data-v="${x[1]}" aria-pressed="${x[2]?true:!i&&!all.some(y=>y[2])}" onclick="flSel('${id}',this.dataset.v)">${x[3]}</button>`).join('')}</div>`);
const syncMenus=()=>document.querySelectorAll('.opts').forEach(g=>{const s=document.getElementById(g.dataset.for);[...g.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===s.value))});
window.flSel=(id,v)=>{document.getElementById(id).value=v;syncMenus()};
const dayNo=d=>`<span class="n"><b>${pd(d).getDate()}</b><span>${pd(d).toLocaleDateString('en-GB',{weekday:'short'})}</span></span>`;
const inDays=d=>{const n=daysUntil(d);return n===0?'today':n===1?'tomorrow':n>1&&n<=7?`in ${n} days`:pd(d).toLocaleDateString('en-GB',{day:'numeric',month:'long'})};
const apLine=a=>`<button class="ap" style="--h:${I.hue(bgType(a))}" data-k="ap-${a.id}" onclick="apptModal('${a.id}')">${dayNo(a.date)}<span><strong>${esc(a.title)}</strong><small>${a.time?fmtTime(a.time):'All day'}, ${inDays(a.date)}${a.place?', '+esc(a.place):''}</small></span>${I.sec(bgType(a))}</button>`;
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

/* ---------- today ---------- */
const WORD=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'];
function vJob(t,td){const on=isDone(t,td),late=!t.rep&&t.date<td&&!t.done,info=[t.time?fmtTime(t.time):'',t.rep?REP[t.rep].toLowerCase():'',late?'from earlier':''].filter(Boolean).join(', ');
  return `<li class="row${on?' done':''}" data-sw="t:${t.id}:${td}"><button class="chk" data-pop="${t.id}" aria-pressed="${on}" onclick="toggleTask('${t.id}','${td}')" aria-label="Tick ${esc(t.t)}">${bud(on)}</button><button class="txt" onclick="taskModal('${t.id}')"><b>${esc(t.t)}</b>${info?`<small>${cap(info)}</small>`:''}</button>${late?`<button class="lnk" onclick="moveToday('${t.id}')">Today</button>`:''}</li>`}
vToday=function(){
  const td=todayStr(),mine=new Set(tasksFor(td)),all=S.tasks.filter(t=>mine.has(t)).sort(byTime),left=all.filter(t=>!isDone(t,td)),done=all.length-left.length;
  let show=all;if(all.length>7&&!tasksAll){const keep=new Set([...left,...all.filter(t=>isDone(t,td))].slice(0,7));show=all.filter(t=>keep.has(t))}
  const h=new Date().getHours(),o=launch?.1+.9*(all.length?done/all.length:0):.02,x=isXmasTheme(),c=x&&christmasCountdown(td);
  const say=!all.length?'Nothing planned. Enjoy the quiet.':left.length?`${WORD[left.length]||left.length} ${left.length===1?'bud':'buds'} left to open.`:'Your day is in full bloom.';
  const p=x?xmasDailyPrayer(td):bloomDailyPrayer(td),v=x?xmasDailyVerse(td):bloomDailyVerse(td);
  const live=S.notes.filter(n=>!noteDone(n)).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0));
  const pills=S.pills||[],due=pills.some(q=>q.doneOn!==td),inbox=Array.isArray(S.bloomInbox)?S.bloomInbox:[],ext=window.MyDay11||{};
  const more=[['capture','Jot it down',inbox.length?inbox.length+' to sort':'Sort it later',vInbox]];
  if(S.settings.moti!==false)more.push(['boost','A little boost','For today',()=>tidy(motiCard())]);
  if(S.settings.v11verse!==false&&ext.verseCard)more.push(['verse','Daily verse','Copy or share',()=>tidy(ext.verseCard())]);
  if(!due)more.push(['pills','Pills',pills.length?'All taken today':'Set one up',vPills]);
  return `<div class="plant" id="plant"><div class="fly" id="fly" data-own aria-hidden="true">${FLY}</div><svg class="stem" id="stem" data-own aria-hidden="true"></svg>
  <div class="hero"><p class="date" id="dt">${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p>${c?`<p class="meta xmas-countdown">${esc(c.title)}</p>`:''}<h1 id="hi">${((h<12?'Good morning':h<18?'Good afternoon':'Good evening')+(S.name?', '+S.name:'')).split(' ').map(w=>`<span class="w">${esc(w)}</span>`).join(' ')}</h1><p class="say" aria-live="polite">${say}</p><div class="big" id="big" aria-hidden="true">${svg(peony(o),'-100 -100 200 200')}</div></div>
  <ul class="jobs bg-today-tasks" data-flip>${show.map(t=>vJob(t,td)).join('')}</ul>
  <div class="jobadd">${all.length>7?`<button class="lnk" onclick="tasksAll=!tasksAll;render()">${tasksAll?'Show fewer':'Show '+(all.length-7)+' more'}</button>`:''}
    <div class="add"><input id="nt" aria-label="Add a job" placeholder="Add a job" onkeydown="if(event.key==='Enter')addTask()" autocomplete="off" enterkeyhint="done">${micBtn('nt')}<button class="btn" onclick="addTask()">Add</button></div>
    <details id="ndet"><summary>Day, time or repeat</summary><p class="meta">Or just type it: “Bins tomorrow”, “Vitamins every day”, “Nursery on Friday at 9am”</p><div class="grid2"><div><label for="ntd">Day</label><input type="date" id="ntd" value="${td}"></div><div><label for="ntt">Time</label><input type="time" lang="en-GB" step="60" id="ntt"></div></div><label for="ntr">Repeat</label>${pillMenus(`<select id="ntr">${Object.keys(REP).map(k=>`<option value="${k}">${REP[k]}</option>`).join('')}</select>`)}</details>
    ${all.some(t=>!t.rep&&t.done)?'<button class="a-del" onclick="clearDoneTasks()">Clear ticked</button>':''}</div></div>
  ${due?`<section class="band" data-k="pills"><h2 class="ih">${I.sec('pills')}Still to take</h2>${vPills()}</section>`:''}
  <section class="pray bloom-home-faith" aria-label="Today's prayer and Bible verse">${BloomSnow.on()?`<div class="lights" data-own aria-hidden="true">${BloomSnow.string(BloomSnow.wide())}</div>`:''}${svg(blossom(1,false),'-80 -90 160 180').replace('<svg','<svg class="sprig"')}<h2 class="ih">${I.sec('prayer')}Today’s prayer</h2><p>${esc(p[1])}</p><blockquote>${esc(v[1])}<cite>${esc(v[0])}, KJV</cite></blockquote></section>
  <section class="sec home-notes"><div class="hd"><h2 class="ih">${I.sec('notes')}Notes</h2><button class="lnk" aria-label="All notes" onclick="MyDay11.notes()">${live.length>4?`See all ${live.length}`:'See all'}</button></div>
    <div class="add"><input id="hn-in" maxlength="2000" aria-label="New note" placeholder="Write a note" onkeydown="if(event.key==='Enter')homeNoteAdd()" autocomplete="off" enterkeyhint="done">${micBtn('hn-in')}<button class="btn" aria-label="Save note" onclick="homeNoteAdd()">Save</button></div>
    ${live.length?`<div class="board" data-flip>${live.slice(0,4).map(n=>vNote(n,true)).join('')}</div>`:'<p class="empty">Nothing to remember right now.</p>'}</section>
  <section class="sec bg-coming-up"><div class="hd"><h2 class="ih">${I.sec('soon')}Coming up</h2><button class="lnk" onclick="flGo('appts')">Calendar</button></div>${upcoming().slice(0,2).map(apLine).join('')||'<p class="empty">Nothing booked.</p>'}</section>
  <section class="sec"><h2>A little more</h2>${lines(more,homeOpen,'homeTile')}</section>
  ${safeWebLink(S.settings.babyUrl)?`<div class="sec"><a class="btn wide" href="${esc(safeWebLink(S.settings.babyUrl))}" target="_blank" rel="noopener">Open baby tracker</a></div>`:''}`};
function vNote(n,small){return `<article class="note home-note" data-md11-note="${n.id}" style="${noteBgStyle(n.color)}">${n.pin&&!small?'<i class="pin"></i>':''}<button type="button" class="hn-text" onclick="noteModal('${n.id}')"><span>${esc(n.text).replace(/\n/g,'<br>')||'Photo note'}</span>${small?'':noteImgHtml(n.img)}</button><button type="button" class="hn-done" aria-label="Mark done: ${esc(n.text)}" onclick="MyDay11.toggle('${n.id}')">${ic(IC.tick)}Done</button></article>`}
function vInbox(){const items=Array.isArray(S.bloomInbox)?S.bloomInbox:[];return `<p class="meta">Write it down now, decide what to do with it later.</p><div class="add"><input id="bloom-inbox-input" maxlength="500" placeholder="Something on your mind?" aria-label="Quick thought" onkeydown="if(event.key==='Enter')bloomInboxAdd()"><button class="btn" onclick="bloomInboxAdd()">Save</button></div>${items.map((x,i)=>`<div class="inb"><p>${esc(x.text)}</p><div class="acts">${[['today','Today'],['tomorrow','Tomorrow'],['note','Note'],['remove','Remove']].map(([a,l])=>`<button class="${a==='remove'?'a-del':'a-cal'}" onclick="bloomInboxAction(${i},'${a}')">${l}</button>`).join('')}</div></div>`).join('')}`}
function vPills(){const td=todayStr(),p=(S.pills||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));return `<div class="rt" style="padding:0">${p.map(q=>{const on=q.doneOn===td;return `<div class="row${on?' done':''}" data-k="pill-${q.id}" style="grid-template-columns:44px 1fr auto"><button class="chk" aria-pressed="${on}" onclick="pillToggle('${q.id}')" aria-label="Mark ${esc(q.name)} ${on?'not taken':'taken'}">${bud(on)}</button><button class="txt" onclick="pillToggle('${q.id}')"><b>${esc(q.name)}</b><small>${fmtTime(q.time)}${on?', taken today':''}</small></button><button class="lnk" onclick="pillModal('${q.id}')">Edit</button></div>`}).join('')||'<p class="meta">No pill reminders yet.</p>'}</div><button class="lnk" onclick="pillModal()">Add a pill reminder</button><p class="meta">Alerts work while My Day is open. Background alerts are not guaranteed.</p>`}
/* The stem is drawn from where the buds really are, whatever the text size. */
function stem(){const p=$('#plant'),s=$('#stem'),big=$('#big');if(!p||!big)return;
  const at=e=>{let x=0,y=0,n=e;while(n&&n!==p){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}return[x+e.offsetWidth/2,y+e.offsetHeight/2]};
  const [fx,fy]=at(big),pts=[...p.querySelectorAll('.jobs .chk')].map(b=>{const q=at(b);return[q[0],q[1]+8]});
  const first=pts[0]||[34,p.querySelector('.hero').offsetHeight+30],[a,b]=first;
  let d=`M${fx} ${fy}C${fx+4} ${fy+150} ${a+66} ${b-78} ${a} ${b-14}`,x=a,y=b-14;
  pts.forEach(([u,v],i)=>{const k=i%2?7:-7;if(i)d+=`C${x+k} ${y+(v-y)/3} ${u+k} ${v-(v-y)/3} ${u} ${v-14}`;d+=`L${u} ${v}`;x=u;y=v});
  d+=`C${x-5} ${y+18} ${x+3} ${y+30} ${x} ${y+(pts.length?46:20)}`;if(s.dataset.d===d)return;s.dataset.d=d;s.innerHTML=`<path d="${d}"/>`;
  const P=s.firstChild,len=Math.min(P.getTotalLength(),700);s.insertAdjacentHTML('afterbegin',[[.23,-28,.95],[.35,168,.8]].map(([k,r,z])=>{const q=P.getPointAtLength(len*k);return `<path class="lf" transform="translate(${q.x} ${q.y}) rotate(${r}) scale(${z})" d="M0 0C10-14 30-16 44-6C32 8 12 10 0 0Z"/>`}).join(''))}
addEventListener('resize',()=>{if(tab==='today')stem()});if(document.fonts)document.fonts.ready.then(()=>{if(tab==='today')stem()});

/* ---------- lists ---------- */
const listTabs=sel=>`<div class="seg2">${S.lists.map(x=>[x.id,x.name]).concat([['xmasgifts','Gifts'],['meals','Meals'],['routines','Routines']]).map(([id,n])=>`<button style="--h:${I.hue(I.has(id)?id:'todo')}" aria-pressed="${id===sel}" onclick="curList='${id}';confirmDel=false;render()">${I.sec(I.has(id)?id:'todo','sm')}${esc(n)}</button>`).join('')}</div>`;
const X=(fn,l)=>`<button class="x" onclick="${fn}" aria-label="${l}">${ic(IC.x)}</button>`;
vLists=function(){
  if(curList==='xmasgifts')return top('Gifts','Ideas, who they’re for and what they cost.',0,'xmasgifts')+listTabs(curList)+vXmasGifts();
  if(curList==='meals')return top('Meals','Plan the week, then send it to Groceries.',0,'meals')+listTabs(curList)+vMeals();
  if(curList==='routines')return top('Routines','They start fresh every day.',0,'routines')+listTabs(curList)+rtCard();
  const l=curL(),open=l.items.filter(i=>!i.done),done=l.items.filter(i=>i.done);
  const row=i=>{const [p,hu]=I.item(i.t,l.id);return `<li class="row${i.done?' done':''}" style="--h:${hu}" data-sw="i:${i.id}"><button class="chk" data-pop="${i.id}" aria-pressed="${!!i.done}" onclick="toggleItem('${i.id}')" aria-label="Tick ${esc(i.t)}">${I.med(p,hu)}${bud(i.done)}</button><button class="txt plain" onclick="toggleItem('${i.id}')"><b>${esc(i.t)}</b></button>${X(`delItem('${i.id}')`,'Remove '+esc(i.t))}</li>`};
  return top(esc(l.name),l.items.length?open.length?plural(open.length,'thing')+' still to '+(l.id==='todo'?'do.':'get.'):'All done.':'',0,I.has(l.id)?l.id:'todo')+listTabs(l.id)+`
  <div class="pad" style="padding-top:.6rem"><div class="add"><input id="ni" aria-label="Add items" placeholder="Milk, nappies, bread" onkeydown="if(event.key==='Enter')addItem()" autocomplete="off" enterkeyhint="done">${micBtn('ni')}<button class="btn" onclick="addItem()">Add</button></div></div>
  <ul class="items bg-active-list" data-flip>${open.map(row).join('')}${done.length?`<li class="got" data-k="got">${l.id==='todo'?'Finished':'In the basket'}</li>${done.map(row).join('')}`:''}</ul>${l.items.length?'':'<p class="empty pad">Nothing here yet. Type or say what you need.</p>'}
  <div class="acts pad">${open.length?`<button class="a-cal" onclick="shareList()">Share</button><a class="a-cal" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText(l))}">WhatsApp</a>`:''}${done.length?'<button class="a-cal" onclick="clearDoneItems()">Remove ticked</button><button class="a-cal" onclick="uncheckAll()">Untick all</button>':''}<button class="a-del" onclick="renameList()">Rename</button>${l.id!=='groc'?`<button class="a-del" onclick="delList()">${confirmDel?'Tap again to delete list':'Delete list'}</button>`:''}</div>
  ${l.id==='groc'?quickCard(l):''}
  <section class="sec bg-new-list"><h2>New list</h2><div class="add"><input id="nl" aria-label="New list name" placeholder="Chemist, hospital bag" onkeydown="if(event.key==='Enter')newListGo()"><button class="btn" onclick="newListGo()">Create</button></div></section>`};
quickCard=function(l){const have=new Set(l.items.filter(i=>!i.done).map(i=>i.t.toLowerCase())),cats=(S.custom&&S.custom.length?[['','My regulars',S.custom]]:[]).concat(CAT),off=cats.length-CAT.length,ix=i=>i<off?CAT.length:i-off,at=openCat==null?-1:cats.findIndex((c,i)=>ix(i)===openCat),end=at<0?-1:Math.min(at-at%3+2,cats.length-1);
  return `<section class="band shop-band"><h2 class="ih">${I.sec('shop')}Quick add</h2><p class="meta">Pick an aisle, then tap what you need. Tap again to take it off.</p><div class="aisles">${cats.map((c,i)=>{const [p,h]=I.aisle(ix(i)),n=c[2].filter(x=>have.has(x.toLowerCase())).length;return `<button type="button" class="cat-tile" style="--h:${h}" data-k="cat${ix(i)}" aria-expanded="${i===at}" onclick="toggleCat(${ix(i)})">${I.med(p,h,'xl')}<span>${esc(c[1].replace(' & ',' & '))}</span>${n?`<em aria-label="${n} on your list">${n}</em>`:''}</button>${i===end?`<div class="cat-items" style="--h:${I.aisle(ix(at))[1]}" data-k="shelf${openCat}">${cats[at][2].map(x=>{const g=have.has(x.toLowerCase()),[q,k]=I.item(x,l.id);return `<button class="chip${g?' got':''}" style="--h:${k}" data-k="buy-${esc(x)}" aria-pressed="${g}" data-n="${esc(x)}" onclick="flBuy(this)">${I.med(q,k,'sm')}${esc(x)}${g?ic(IC.tick):''}</button>`}).join('')}</div>`:''}`}).join('')}</div></section>`};
/* tapping something to buy: its icon hops into the basket at the bottom of the screen */
window.flBuy=b=>{const n=b.dataset.n,m=b.querySelector('.med'),r=m.getBoundingClientRect(),had=curL().items.some(i=>!i.done&&i.t.toLowerCase()===n.toLowerCase());qa(n);try{if(navigator.vibrate)navigator.vibrate(had?5:12)}catch(e){}
  if(reduceMotion)return;b.animate([{scale:1},{scale:.9},{scale:had?.97:1.07},{scale:1}],{duration:420,easing:'ease-out'});if(had)return;
  const t=document.querySelector('#tabs .t:nth-of-type(2) .ni');if(!t)return;const q=t.getBoundingClientRect(),c=m.cloneNode(true);c.classList.add('hop');document.body.appendChild(c);const X1=r.left,Y1=r.top,X2=q.left+q.width/2-r.width/2,Y2=q.top-4;
  c.animate([{transform:`translate3d(${X1}px,${Y1}px,0) scale(1.1)`,easing:'cubic-bezier(.2,.7,.4,1)'},{transform:`translate3d(${X1+(X2-X1)*.4}px,${Math.min(Y1,Y2)-90}px,0) scale(1.7) rotate(-14deg)`,offset:.45,easing:'cubic-bezier(.6,0,.8,.5)'},{transform:`translate3d(${X2}px,${Y2}px,0) scale(.5) rotate(20deg)`,opacity:.9}],{duration:780}).onfinish=()=>{c.remove();t.animate([{transform:'none'},{transform:'translateY(5px) scale(1.25,.8)'},{transform:'translateY(-5px) scale(.94,1.12)'},{transform:'none'}],{duration:480,easing:'ease-out'})}};
vXmasGifts=function(){const g=S.xmasGifts||[],rows=[...g.filter(x=>!x.done),...g.filter(x=>x.done)];return `<div class="pad"><label for="xg-name">Gift</label><input id="xg-name" maxlength="120" placeholder="Soft blanket" autocomplete="off"><div class="grid2"><div><label for="xg-for">For</label><input id="xg-for" maxlength="80" placeholder="Mum" autocomplete="off"></div><div><label for="xg-cost">Cost, if you like</label><input id="xg-cost" maxlength="24" placeholder="£15" autocomplete="off"></div></div><button class="btn wide" style="margin-top:1.1rem" onclick="addGift()">Add gift</button></div>
  <ul class="items" data-flip>${rows.map(x=>`<li class="row${x.done?' done':''}" style="--h:25" data-k="gift-${x.id}"><button class="chk" aria-pressed="${!!x.done}" onclick="toggleGift('${x.id}')" aria-label="Mark ${esc(x.t)} ${x.done?'not purchased':'purchased'}">${I.sec('xmasgifts')}${bud(x.done)}</button><button class="txt xmas-gift-row" onclick="giftModal('${x.id}')"><b>${esc(x.t)}</b><small>${x.for?'For '+esc(x.for):'Add who it’s for'}${x.cost?', '+esc(x.cost):''}</small></button>${X(`delGift('${x.id}')`,'Delete '+esc(x.t))}</li>`).join('')}</ul>${g.length?'':'<p class="empty pad">No gifts yet.</p>'}`};
vMeals=function(){return `<div class="pad">${Array.from({length:7},(_,i)=>{const d=addDays(todayStr(),i),m=S.meals[d]||{t:'',ing:''},n=i===0?'Today':i===1?'Tomorrow':pd(d).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});return `<div class="meal" data-k="meal-${d}"><b class="ih">${I.med('bowl',[25,55,85,145,200,265,330][pd(d).getDay()])}${n}</b><input aria-label="Dinner, ${n}" placeholder="What’s for dinner?" value="${esc(m.t)}" onchange="mealSet('${d}','t',this.value)"><input aria-label="Ingredients, ${n}" placeholder="Ingredients, with commas between" value="${esc(m.ing)}" onchange="mealSet('${d}','ing',this.value)"><div class="acts"><button class="a-cal" onclick="mealAdd('${d}',this)">Add to Groceries</button></div></div>`}).join('')}<button class="btn wide" style="margin-top:1.4rem" onclick="mealAddAll()">Add the whole week to Groceries</button></div>`};
rtCard=function(){const lg=S.rlog[todayStr()]||{};return `<div class="rt rt-card">${lines(S.routines.map(r=>{const n=r.items.length,d=r.items.filter(i=>lg[i.id]).length;return ['rt-'+r.id,r.name,n&&d===n?'All done':d+' of '+n,()=>r.items.map(i=>`<div class="row${lg[i.id]?' done':''}" data-sw="r:${i.id}"><button class="chk" data-pop="${i.id}" aria-pressed="${!!lg[i.id]}" onclick="rtTick('${i.id}')" aria-label="Tick ${esc(i.t)}">${bud(lg[i.id])}</button><button class="txt plain" onclick="rtTick('${i.id}')"><b>${esc(i.t)}</b></button></div>`).join('')+`<button class="lnk" onclick="rtModal('${r.id}')">Edit steps</button>`,0,/morn|wake|day/i.test(r.name)?I.med('sun',75):/bed|night|even/i.test(r.name)?I.med('moon',275):I.sec('routines')]}),openRt?'rt-'+openRt:null,'flRt')}<button class="lnk" onclick="rtModal()">New routine</button></div>`};
window.flRt=id=>rtOpen(id.slice(3));

/* ---------- calendar ---------- */
bgChooseDay=function(d){bgDay=d;render()};
const petal=a=>`<i class="petal" style="--h:${I.hue(bgType(a))}"></i>`;
apptCard=function(a){return `<div class="ap" style="--h:${I.hue(bgType(a))}" data-k="card-${a.id}">${dayNo(a.date)}<div><strong>${esc(a.title)}</strong><small>${a.time?fmtTime(a.time):'All day'}, ${daysUntil(a.date)<0?fmtDate(a.date):inDays(a.date)}${a.place?', '+esc(a.place):''}</small>${a.notes?`<small>${esc(a.notes)}</small>`:''}</div>${I.sec(bgType(a))}<div class="acts"><button class="a-cal" onclick="apptModal('${a.id}')">Edit</button><a class="a-cal" href="${gcal({title:a.title,date:a.date,time:a.time,dur:a.dur,place:a.place,notes:a.notes})}" target="_blank" rel="noopener">Google Calendar</a><button class="a-del" onclick="icsAppt('${a.id}')">File</button></div></div>`};
vAppts=function(){
  const [y,m]=bgMonth.split('-').map(Number),lead=(new Date(y,m-1,1).getDay()+6)%7,last=new Date(y,m,0).getDate(),name=new Date(y,m-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'}),td=todayStr();
  const cells=Array.from({length:last},(_,i)=>{const d=bgMonth+'-'+pad(i+1),ev=S.appts.filter(a=>a.date===d);return `<button type="button" class="day bg-day${d===td?' now':''}" data-k="${d}" aria-label="${i+1} ${name}, ${plural(ev.length,'appointment')}" aria-pressed="${d===bgDay}" onclick="bgChooseDay('${d}')"><span>${i+1}</span>${ev.length?`<em>${ev.slice(0,3).map(petal).join('')}</em>`:''}</button>`}).join('');
  const on=S.appts.filter(a=>a.date===bgDay).sort(byTime),up=upcoming(),past=S.appts.filter(a=>daysUntil(a.date)<0).sort((a,b)=>b.date.localeCompare(a.date)),tm=addDays(td,1);
  const tom=[...S.tasks.filter(t=>occursOn(t,tm)&&!isDone(t,tm)).map(t=>({title:t.t,time:t.time})),...S.appts.filter(a=>a.date===tm)].sort(byTime);
  return top('Calendar','Petals mark your busy days.',0,'appts')+`<div class="mon"><button onclick="bgMoveMonth(-1)" aria-label="Previous month">${ic(IC.l)}</button><h2>${name}</h2><button onclick="bgMoveMonth(1)" aria-label="Next month">${ic(IC.r)}</button></div>
  <div class="days bg-calendar">${['M','T','W','T','F','S','S'].map(d=>`<i aria-hidden="true">${d}</i>`).join('')}${lead?`<b style="grid-column:span ${lead}"></b>`:''}${cells}</div><div class="legend">${['health','family','personal','other'].map(t=>`<span>${I.sec(t,'sm')}${cap(t)}</span>`).join('')}</div>
  <section class="band"><h2>${pd(bgDay).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h2>${on.map(apLine).join('')||'<p class="empty">Nothing on this day.</p>'}<button class="lnk" onclick="apptModal(null,bgDay)">Add an appointment</button></section>
  <section class="sec"><h2>Tomorrow</h2>${tom.map(t=>`<div class="bg-upcoming-item"><strong>${esc(t.title)}</strong><span>${t.time?fmtTime(t.time):'Any time'}</span></div>`).join('')||'<p class="empty">Nothing planned yet.</p>'}</section>
  <section class="sec"><h2 class="ih">${I.sec('appts')}Everything coming up</h2>${up.map(apptCard).join('')||'<p class="empty">No appointments yet.</p>'}<p class="tip">Add the ones you must not miss to Google Calendar. It reminds you even when My Day is closed.</p><div class="acts"><a class="a-cal" href="${esc(safeWebLink(S.settings.cal,'https://calendar.google.com/'))}" target="_blank" rel="noopener">Open my Google Calendar</a>${past.length?`<button class="a-del" onclick="showPast=!showPast;render()">${showPast?'Hide':'Show'} past (${past.length})</button>`:''}</div>${showPast?past.map(apptCard).join(''):''}</section>`};

/* ---------- notes ---------- */
vNotes=function(){const q=noteQ.trim().toLowerCase(),hit=S.notes.filter(n=>!q||(n.text||'').toLowerCase().includes(q)),live=hit.filter(n=>!noteDone(n)).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)),done=hit.filter(noteDone);
  return top('Notes','',['Today',"flGo('today')"],'notes')+`<div class="pad" id="more-notes"><textarea id="nn" rows="3" aria-label="New note" placeholder="Write it down so it’s off your mind"></textarea>
  ${safeNoteImg(pendingImg)?`<img src="${safeNoteImg(pendingImg)}" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px;margin-top:10px" alt="Attached photo"><button class="a-del" onclick="pendingImg='';render()">Remove photo</button>`:''}
  <div class="acts" style="gap:4px;margin-top:10px">${COLORS.map(c=>`<button type="button" data-c="${c}" onclick="noteColor=safeNoteColor(this.dataset.c);render()" aria-label="Note colour" aria-pressed="${safeNoteColor(noteColor)===c}" style="width:44px;height:44px;border-radius:50%;border:5px solid var(--g);${noteBgStyle(c)};${safeNoteColor(noteColor)===c?'box-shadow:0 0 0 2.5px var(--pri)':''}"></button>`).join('')}<span style="flex:1"></span>${micBtn('nn')}<label class="mic" aria-label="Add a photo">${ic(IC.cam)}<input type="file" accept="image/*" onchange="pickPhoto(this)" class="sr"></label></div><button class="btn wide" style="margin-top:.9rem" onclick="addNote()">Save note</button>
  ${S.notes.length>5||q?`<input id="nq" type="text" aria-label="Search notes" placeholder="Search my notes" value="${esc(noteQ)}" oninput="noteQ=this.value;render()" style="margin-top:1rem">`:''}
  ${live.length?`<div class="board notes" data-flip>${live.map(n=>vNote(n)).join('')}</div>`:`<p class="empty">${q?'No notes match.':done.length?'All done. Nothing left on your board.':'No notes yet. Things like “Parked on level 3” or “Ask about jabs”.'}</p>`}
  ${done.length?`<details class="done-notes" style="margin-top:1.4rem" ${doneOpen||q?'open':''} ontoggle="doneOpen=this.open"><summary>Finished notes (${done.length})</summary>${done.map(n=>`<div class="bg-note-all"><span>${esc(n.text)||'Photo note'}</span><button class="a-cal" onclick="MyDay11.toggle('${n.id}')">Restore</button></div>`).join('')}${q?'':'<button class="a-del" onclick="clearDoneNotes()">Delete finished notes</button>'}</details>`:''}</div>`};

/* ---------- me ---------- */
const MF={Loved:[1,0],Happy:[.86,0],Calm:[.62,0],Tired:[.34,14],Low:[.16,34],Overwhelmed:[.5,-22]};
const moodFlower=n=>{const [o,r]=MF[n];return svg(`<g transform="translate(0 ${r?-8:-14}) rotate(${r} 0 60)"><path d="M0 0C${r/3} 34 ${-r/4} 60 0 92" fill="none" stroke="var(--leaf)" stroke-width="4.500" stroke-linecap="round"/><path d="M0 62C10 48 28 46 38 54C28 66 10 70 0 62Z" fill="var(--leaf2)"/><g transform="scale(.82)">${blossom(o,o<.5)}</g></g>`,'-84 -92 168 184')};
meEntries=function(kind){const m=meToday(),it=(kind==='moments'?m.moments:m.littleWins)||[];return it.map(x=>`<div class="md131-entry"><span>${esc(x.text)}</span><button aria-label="Remove entry" onclick="meDelete('${kind}','${x.id}')">×</button></div>`).join('')||'<p class="meta">Nothing added yet. There is no rush.</p>'};
const oldMe=vMeTime,SUB={journal:['My journal',''],faith:['My faith',''],moments:['My moments',''],wins:['Little wins',''],garden:['My garden',''],play:['Play corner','']};
const allWins=()=>Object.values(S.meTime||{}).reduce((n,x)=>n+(Array.isArray(x.littleWins)?x.littleWins.length:0),0);
vMeTime=function(){
  if(meSection!=='home'){const s=SUB[meSection]||SUB.play,head=top(s[0],s[1],['Me',"meNavigate('home')"],SUB[meSection]?meSection:'play');
    if(meSection==='garden'){const n=allWins();return head+`<div class="pad"><p>Every little win grows a flower. They never fade when you take a day off.</p></div><div class="meadow" aria-label="${plural(n,'blossom')} earned">${Array.from({length:Math.min(n,24)},(_,i)=>`<div class="bloom-garden-flower">${bud(1)}<i style="height:${34+[14,38,22,46,30,8][i%6]+(i%5)*4}px"></i></div>`).join('')}</div><div class="pad"><p class="kind md131-total" style="padding-left:0">${n?plural(n,'blossom')+' grown.':'Your first blossom is waiting.'}</p><div class="mbtns"><button class="btn" onclick="meNavigate('wins')">Add a little win</button>${n?'<button class="btn alt" onclick="bloomGrowDemo()">Watch them open</button>':''}</div></div>`}
    let h=tidy(oldMe().replace(/^\s*<div class="bg-section-hero">.*?<\/div>\s*<button class="md131-back".*?<\/button>/s,'')).replace(/ · KJV companion| · KJV/g,', KJV').replace('Today’s prayer · ','').replace('verse as Home · a','verse as Today, with a').replace('<p>1 little wins','<p>1 little win').replace('id="bloom-journal-text"',`data-k="j-${bloomJournalDay||todayStr()}" id="bloom-journal-text"`);
    if(meSection==='play')h=strip(h);return head+`<div class="sub">${h}</div>`}
  const m=meToday(),cur=moodFor(todayStr()),mood=MOODS.find(x=>x[1]===cur),did=m.done||[],care=[['pause','Take a quiet moment'],['water','Drink some water'],['kind','Do one kind thing for myself']],wins=(m.littleWins||[]).length,mo=(m.moments||[]).length,n=winCount();
  const t0=(new Date().getDay()+6)%7;
  return top('How are you?','Pick the closest flower, or skip it.',0,'me')+`<div class="moods check-in">${MOODS.map(([,l])=>`<button type="button" class="mood md131-mood" aria-pressed="${cur===l}" aria-label="${l}" onclick="meUpdate('mood','${cur===l?'':l}')">${moodFlower(l)}${l==='Overwhelmed'?'Too much':l}</button>`).join('')}</div>
  <div class="kind" aria-live="polite">${mood?esc(mood[2]):''}${cur==='Low'||cur==='Overwhelmed'?tidy(helpDetails()):''}</div>
  <section class="sec" style="padding-top:.9rem"><h2 class="ih">${I.sec('rest')}What would help?</h2><div class="needs">${[['rest','Rest'],['food','Some food'],['water','A drink'],['fun','A little fun'],['support','Some support']].map(([id,l])=>`<button type="button" class="chip ${m.need===id?'on':''}" aria-pressed="${m.need===id}" onclick="meUpdate('need','${id}')">${I.sec(id,'sm')}${l}</button>`).join('')}</div>${m.need?`<p class="kind" style="padding-left:0" aria-live="polite">${esc(strip(meAdvice(m.need)))}</p>`:''}</section>
  <section class="breathe"><h2 class="ih">${I.sec('breathe')}Breathe with me</h2><p>In as the flower opens, out as it closes.</p>${svg(peony(.8),'-100 -100 200 200')}<div>${[1,3,5].map(x=>`<button onclick="flBreathe(${x},this)">${x} min</button>`).join('')}</div></section>
  <section class="sec"><h2 class="ih">${I.sec('me')}Just for me</h2>${care.map(([id,l])=>`<label class="md131-check"><input type="checkbox" ${did.includes(id)?'checked':''} onchange="meUpdate('toggle','${id}')">${l}</label>`).join('')}<label for="meReflection">One good thing today</label><textarea id="meReflection" rows="2" maxlength="500" placeholder="A little moment you appreciated" oninput="meUpdate('reflection',this.value)">${esc(m.reflection||'')}</textarea></section>
  <section class="sec"><h2 class="ih">${I.sec('bouquet')}This week’s bouquet</h2><p class="meta">${n?plural(n,'thing')+' done today. ':''}Every day counts, open or not.</p><div class="week">${Array.from({length:7},(_,i)=>{const d=addDays(todayStr(),i-t0),f=moodFor(d),o=f?MF[f]?MF[f][0]:.5:0;return `<div><span class="sr">${fmtDate(d)}: ${esc(f||'no check-in')}</span>${svg(blossom(o))}<i style="height:${40+[14,38,22,46,30,42,18][i]}px;${i>t0?'opacity:.4':''}"></i>${'MTWTFSS'[i]}</div>`}).join('')}</div></section>
  <section class="sec">${lines([['journal','My journal','',null,"meNavigate('journal')"],['faith','My faith','Prayer, verses',null,"meNavigate('faith')"],['moments','My moments',mo?mo+' today':'',null,"meNavigate('moments')"],['wins','Little wins',wins?wins+' today':'',null,"meNavigate('wins')"],['garden','My garden',plural(allWins(),'blossom'),null,"meNavigate('garden')"],['play','Play corner','',null,"meNavigate('play')"]],null,'')}</section>`};
bloomGrowDemo=function(){const f=[...document.querySelectorAll('.meadow .fl')];f.forEach(e=>e.style.setProperty('--o',0));setTimeout(()=>f.forEach((e,i)=>setTimeout(()=>e.style.setProperty('--o',1),i*70)),reduceMotion?0:700)};
window.flBreathe=(mins,from)=>{const c=document.createElement('div');c.id='calm';c.setAttribute('role','dialog');c.setAttribute('aria-modal','true');c.setAttribute('aria-label','Breathing');c.innerHTML=svg(peony(.08),'-100 -100 200 200')+'<p class="d" aria-live="polite">Get comfy</p><button>Finish</button>';document.body.appendChild(c);
  const f=c.querySelector('.fl'),t=c.querySelector('.d'),end=Date.now()+mins*60000;let T;const close=()=>{clearTimeout(T);removeEventListener('keydown',esc_);c.remove();if(from&&from.isConnected)from.focus()},esc_=e=>{if(e.key==='Escape')close();if(e.key==='Tab')e.preventDefault()};addEventListener('keydown',esc_);
  const go=inn=>{if(Date.now()>=end&&inn){t.textContent='Well done';return}c.style.setProperty('--t',inn?'4s':'6s');f.style.setProperty('--o',inn?1:.08);t.textContent=inn?'Breathe in':'Breathe out';T=setTimeout(()=>go(!inn),inn?4000:6000)};T=setTimeout(()=>go(true),1400);c.querySelector('button').onclick=close;c.querySelector('button').focus()};

/* ---------- looks and settings ---------- */
const FL={blossom:['#f9dde5','#f194b3','#c93a6b'],lavender:['#e6dff6','#b79ce6','#7a52c0'],sage:['#dbe9dc','#f6c3d2','#d5668a'],peach:['#fde0c8','#f7a27c','#d85a34'],midnight:['#2a1230','#e88bab','#a53a66'],'xmas-rose':['#f8dce0','#d9657d','#97213f'],'xmas-enchanted':['#dde9d9','#da5561','#9d2031'],'xmas-midnight':['#123b2c','#dc5464','#9c1f36']};
vMore=function(){const cur=bloomThemeId(),card=t=>`<button type="button" class="bloom-theme-card" aria-pressed="${t.id===cur}" onclick="setBloomTheme('${t.id}')"><span style="background:${FL[t.id][0]};--p2:${FL[t.id][1]};--p3:${FL[t.id][2]}">${svg(blossom(1,false))}</span>${esc(t.label)}</button>`,T=Object.values(BLOOM_THEMES);
  return top('Make it yours','Your choice is saved on this phone.',0,'more')+`<section class="pad"><div class="looks">${T.map(card).join('')}</div>${isXmasTheme()?`<div class="seg xmas-fx-toggle" role="group" aria-label="Falling snow"><button type="button" class="${xmasFxOn()?'on':''}" onclick="setXmasFx(true)">Falling snow</button><button type="button" class="${xmasFxOn()?'':'on'}" onclick="setXmasFx(false)">Calm</button></div>${BloomSnow.on()&&BloomSnow.asks()&&xmasFxOn()?'<button class="lnk" style="margin-top:.7rem" onclick="BloomSnow.allow()">Let shaking clear the snow</button>':''}`:''}<h2 style="margin-top:1.8rem">Movement</h2><div class="seg" role="group" aria-label="Movement"><button type="button" class="${S.settings.motion!=='gentle'?'on':''}" onclick="flMotion('')">Lively</button><button type="button" class="${S.settings.motion==='gentle'?'on':''}" onclick="flMotion('gentle')">Gentle</button></div>${reduceMotion?'<p class="meta" style="margin-top:.6rem">Your phone has animations turned off, so My Day keeps still. Battery saver can do this too.</p>':''}</section>
  <section class="sec">${lines([['settings','Settings','Name, size, backup',null,'openSettings()'],['allnotes','All notes','',null,'MyDay11.notes()'],['routines','Routines','',null,"tab='lists';curList='routines';render();scrollTo(0,0)"]],null,'')}</section>`};

/* ---------- add anything ---------- */
const KIND={job:'Job',shop:'Shopping',cal:'Calendar',note:'Note'};let kind='job',picked=false;
const FOOD=new Set(CAT.flatMap(c=>c[2]).flatMap(n=>{const a=n.toLowerCase();return[a,a.replace(/s$/,'')]}).concat(['bread','milk','cheese','chicken','fish','juice','tea','coffee','nappies','wipes','toilet roll']));
const isShop=s=>FOOD.has(s)||FOOD.has(s.replace(/^(some|more|a|\d+)\s+/,'').replace(/s$/,''))||(S.custom||[]).some(c=>c.toLowerCase()===s);
function readAdd(v){let raw=v.trim().replace(/(\d)\.(\d\d)\s?(am|pm)\b/i,'$1:$2$3'),k='job';const note=/^(note|remember|idea)\b:? ?(that |to )?/i;
  if(note.test(raw)&&!/^remember to\b/i.test(raw)){k='note';raw=raw.replace(note,'')}
  const parts=raw.toLowerCase().split(/,|\band\b/).map(s=>s.trim()).filter(Boolean),p=parseQuick(raw);
  if(k==='job'){if(parts.length&&parts.some(isShop)&&(parts.length>1?parts.every(s=>s.split(' ').length<4):true)&&!p.time)k='shop';
    else if((p.date||p.time)&&!p.rep&&/\b(gp|doctor|dentist|clinic|appointment|hospital|midwife|health visitor|vaccines?|jabs|nursery|party|hair|nails|coffee|lunch|dinner|visit|class)\b/i.test(raw)&&!/^(call|phone|ring|book|email|text|message|cancel|pay|buy|make|order)\b/i.test(raw))k='cal'}
  return{k,raw,p,parts}}
window.flHint=()=>{const v=$('#fa-in').value,r=readAdd(v);if(!picked)kind=r.k;const d=r.p.date||todayStr(),w=daysUntil(d)===0?'today':daysUntil(d)===1?'tomorrow':pd(d).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}),at=r.p.time?' at '+fmtTime(r.p.time):'';
  $('#fa-goes').textContent=!v.trim()?'Just type. I’ll work out where it goes.':kind==='cal'?`Goes in your calendar, ${w}${at}.`:kind==='shop'?'Goes on Groceries.':kind==='note'?'Goes in your notes.':`A job for ${w}${at}${r.p.rep?', '+REP[r.p.rep].toLowerCase():''}.`;
  $('#fa-pick').innerHTML=Object.entries(KIND).map(([a,b])=>`<button type="button" aria-pressed="${a===kind&&(picked||!!v.trim())}" onclick="flPick('${a}')">${I.sec(a)}${b}</button>`).join('')};
window.flPick=k=>{kind=k;picked=true;flHint()};
window.flAdd=()=>{picked=false;kind='job';openModal(`<h2>Add anything</h2><form onsubmit="flSave(event)"><div class="add"><input id="fa-in" aria-label="What do you need to remember?" placeholder="What’s on your mind?" oninput="flHint()" autocomplete="off" enterkeyhint="done">${micBtn('fa-in').replace('onclick="','onclick="setTimeout(function w(){if(document.getElementById(\'fa-in\')){flHint();if(recog)setTimeout(w,400)}},500);')}</div><p class="goes" id="fa-goes" aria-live="polite"></p><div class="pick" id="fa-pick"></div><button class="btn wide">Add</button></form>`);flHint()};
window.flSave=e=>{e.preventDefault();const v=$('#fa-in').value;if(!v.trim())return $('#fa-in').focus();const r=readAdd(v),p=r.p,d=p.date||todayStr();let msg;snap();
  if(kind==='shop'){msg=addToGroc(r.raw.split(/,|\band\b/i).map(s=>s.trim()).filter(Boolean))?'Added to Groceries':'Already on Groceries'}
  else if(kind==='cal'){S.appts.push({id:uid(),title:p.t,date:d,time:p.time||'',place:'',notes:'',dur:60,remind:60});bgDay=d;bgMonth=d.slice(0,7);msg='Added to your calendar'}
  else if(kind==='note'){S.notes.unshift({id:uid(),text:cap(r.raw),color:'#fff3a8',pin:true,img:''});msg='Saved to notes'}
  else{S.tasks.push({id:uid(),t:p.t,done:false,doneOn:{},date:d,time:p.time||'',rep:p.rep});msg=d===todayStr()?'Added to today':'Added for '+(daysUntil(d)===1?'tomorrow':fmtDate(d))}
  const ok=save();closeModal();render();toast(ok?msg:'Not saved — free up phone storage and try again',ok)};
Object.assign(window.MyDay11,{notes(){places[screenId()]=scrollY;tab='notes';render();scrollTo(0,0)},quick:window.flAdd});
$('.gear').innerHTML=ic(IC.look);

/* swipe a note right to finish it */
let sw=null,moved=false;const app=$('#app');
app.addEventListener('pointerdown',e=>{const n=e.target.closest('.note');moved=false;sw=n?{n,x:e.clientX,d:0}:null});
addEventListener('pointermove',e=>{if(!sw)return;sw.d=Math.max(0,e.clientX-sw.x);if(sw.d>8){moved=true;sw.n.style.transform=`translate3d(${sw.d}px,0,0) rotate(${sw.d/28}deg)`}},{passive:true});
const drop=ok=>{if(!sw)return;const{n,d}=sw;sw=null;if(d<=8)return;if(ok&&d>84)MyDay11.toggle(n.dataset.md11Note);else{n.animate([{transform:n.style.transform},{transform:'none'}],{duration:360,easing:'cubic-bezier(.3,1.45,.5,1)'});n.style.transform=''}};
addEventListener('pointerup',()=>drop(true));addEventListener('pointercancel',()=>drop(false));
app.addEventListener('click',e=>{if(moved){moved=false;e.stopPropagation();e.preventDefault()}},true);

render();if(!launch)requestAnimationFrame(()=>requestAnimationFrame(()=>{launch=1;render()}));
})();
