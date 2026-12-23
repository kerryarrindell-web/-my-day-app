/* Midnight Christmas: fairy lights, falling snow, and snow that settles on whatever is on screen.
   She can wipe it away with a finger, shake the phone, or tug the lights. Nothing here is saved except that the tip was shown. */
const BloomSnow=(()=>{
const on=()=>bloomThemeId()==='xmas-midnight',moving=()=>on()&&!reduceMotion&&S.settings.motion!=='gentle'&&xmasFxOn();
/* ---------- fairy lights ---------- */
const HUE=['#ff5d5d','#ffc64a','#4bd28a','#5cb8ff','#ff8ccf'],BULB='<svg viewBox="0 0 16 24" aria-hidden="true"><path d="M5 1h6v5H5Z" fill="#0b1f17"/><path d="M8 5c4 0 6 3.500 6 7.500C14 18 10 23 8 23S2 18 2 12.500C2 8.500 4 5 8 5Z" fill="currentColor"/><path d="M5.500 9.500c-.8 1.500-.8 3.500 0 5" stroke="#fff" stroke-opacity=".75" stroke-width="1.400" stroke-linecap="round" fill="none"/></svg>';
function string(w){const n=Math.max(2,Math.round(w/150)),L=w/n,sag=20;let d='M0 4',b='',k=0;const at=t=>4+4*sag*t*(1-t);
  for(let i=0;i<n;i++){d+=`Q${(i+.5)*L} ${4+sag*2} ${(i+1)*L} 4`;for(const t of [.14,.38,.62,.86]){b+=`<b style="left:${((i+t)*L).toFixed(1)}px;top:${at(t).toFixed(1)}px;color:${HUE[k%5]};--r:${((t-.5)*-26).toFixed(0)}deg;--d:${(-(k*1.37)%4).toFixed(2)}s">${BULB}<i></i></b>`;k++}}
  return `<svg class="wire" width="${w}" height="50" aria-hidden="true"><path d="${d}" fill="none" stroke="#0b1f17" stroke-width="2.600"/><path d="${d}" fill="none" stroke="#7fae8f" stroke-width="1"/></svg>${b}`}
const wide=()=>Math.min(innerWidth,560);
function lights(){let l=$('#lights');if(!on()){if(l)l.remove();return}const w=innerWidth;if(l&&+l.dataset.w===w)return;if(l)l.remove();l=document.createElement('button');l.id='lights';l.className='lights';l.dataset.w=w;l.setAttribute('aria-label','Shake the snow off');l.innerHTML=string(w);l.onclick=shake;document.body.appendChild(l)}
/* ---------- falling ---------- */
const FLAKE='<svg viewBox="-12 -12 24 24" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round">'+[0,60,120].map(a=>`<path transform="rotate(${a})" d="M0-11V11M-3-8.500 0-5.500 3-8.500M-3 8.500 0 5.500 3 8.500M-2-3 0-1 2-3M-2 3 0 1 2 3"/>`).join('')+'</g></svg>';
function falling(){const go=moving();document.querySelectorAll('.frost').forEach(e=>{if(!go)e.remove()});if(!go||$('.frost'))return;
  [['far',14],['near',16]].forEach(([c,n],j)=>{const f=document.createElement('div');f.className='frost '+c;f.setAttribute('aria-hidden','true');f.innerHTML=Array.from({length:n},(_,i)=>{const big=i%2===0,s=big?(j?13+i%4*3:9+i%3*2):4+i%3*1.500,t=(j?8:13)+(i*7)%6;return `<b style="--x:${((i*61.8+j*29)%100).toFixed(1)}vw;--w:${((i%5)-2)*5}vw;width:${s}px;height:${s}px;animation-duration:${t}s;animation-delay:${-(i*2.9)%t}s">${big?`<u style="animation-duration:${7+i%5*2}s">${FLAKE}</u>`:'<s></s>'}</b>`}).join('');document.body.appendChild(f)})}
/* ---------- settling ----------
   Each ledge keeps a row of snow depths, one every 8px, and draws them as one soft shape that follows its rounded corners. */
const LEDGE='.items .row,.ap,.note,.line,.meal,.cat-tile,.add,.btn.wide,.home-panel,.mood[aria-pressed=true],.gear,#hd-add,#tabs,#drift',STEP=8,caps=new Map();let depth=0,timer=0,pause=0;
const most=e=>e.id==='drift'?34:e.id==='tabs'?20:e.id==='hd-add'?14:e.matches('.note,.home-panel,.meal')?16:11;
function cap(e){let c=caps.get(e);if(c&&c.el.parentNode===e)return c;const el=document.createElement('i');el.className='cap';el.setAttribute('aria-hidden','true');el.innerHTML='<svg><path class="lo"/><path class="hi"/></svg>';e.appendChild(el);const m=most(e);c={el,max:m,h:[],w:0,r:0};size(e,c);c.h=c.h.map((_,i)=>depth*peak(c,i)*(.8+Math.random()*.2));caps.set(e,c);return c}
const peak=(c,i)=>c.max*(.62+.26*Math.sin(i*.52+c.max+c.w)+.2*Math.sin(i*.21+c.w*.3));
function size(e,c){const w=e.offsetWidth;if(w===c.w)return;c.w=w;c.r=e.id==='drift'?0:Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius)||0,e.offsetHeight/2,w/2);const n=Math.ceil(w/STEP)+1;c.h=Array.from({length:n},(_,i)=>c.h[i]||0)}
const base=(c,x)=>{const d=Math.min(x,c.w-x);return d>=c.r?0:c.r-Math.sqrt(Math.max(0,c.r*c.r-(c.r-d)*(c.r-d)))},hold=(c,x)=>{const d=Math.min(x,c.w-x);if(!c.r)return 1;const s=(c.r-d)/c.r;return s<=0?1:s>.86?0:Math.sqrt(1-s*s/.74)};
function draw(c){const p=c.h.map((v,i)=>{const x=Math.min(i*STEP,c.w),b=base(c,x);return[x,b,Math.max(0,v*(hold(c,x)||0))]}),any=p.some(q=>q[2]>.6);
  const curve=(q,f)=>q.map((a,i)=>i?`Q${q[i-1][0]} ${f(q[i-1])} ${(q[i-1][0]+a[0])/2} ${(f(q[i-1])+f(a))/2}`:`M${a[0]} ${f(a)}`).join('')+`L${q[q.length-1][0]} ${f(q[q.length-1])}`;
  let hi='',lo='',run=[];const flush=()=>{if(run.length>1){const t=curve(run,a=>a[1]-a[2]),back=[...run].reverse();hi+=t+back.map(a=>`L${a[0]} ${a[1]+Math.min(3,a[2]*.35)}`).join('')+'Z';lo+=t.replace(/^M/,'M')+back.map(a=>`L${a[0]} ${a[1]+Math.min(5,a[2]*.6)}`).join('')+'Z'}run=[]};
  if(any)p.forEach((a,i)=>{const near=a[2]>.4||(p[i-1]&&p[i-1][2]>.4)||(p[i+1]&&p[i+1][2]>.4);near?run.push(a):flush()});flush();
  c.el.querySelector('.hi').setAttribute('d',hi);c.el.querySelector('.lo').setAttribute('d',lo)}
function tidyUp(all){caps.forEach((c,e)=>{if(all||!e.isConnected||c.el.parentNode!==e){c.el.remove();caps.delete(e)}})}
function grow(){if(document.hidden||!moving())return;tidyUp();if(Date.now()<pause)return;depth=Math.min(1,depth+.022);const H=innerHeight;
  document.querySelectorAll(LEDGE).forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom<-40||r.top>H+40||!r.width)return;const c=cap(e);size(e,c);const n=c.h.length;
    for(let k=0;k<Math.max(2,n/5);k++){const i=Math.floor(Math.random()*n),room=1-c.h[i]/peak(c,i);if(room>0){const a=c.max*(.03+Math.random()*.07)*(.3+room);c.h[i]+=a;if(i)c.h[i-1]+=a*.6;if(i<n-1)c.h[i+1]+=a*.6}}
    for(let i=1;i<n-1;i++)c.h[i]=Math.min(peak(c,i),c.h[i]*.8+(c.h[i-1]+c.h[i+1])*.1);draw(c)});
  if(depth>.4&&!S.settings.snowTip&&$('#modalwrap').hidden){S.settings.snowTip=1;save();toast('Wipe the snow away, or shake your phone')}}
/* ---------- clearing it ---------- */
let puffs=0;function powder(x,y,n,dx=0){for(let i=0;i<n&&puffs<70;i++){puffs++;const p=document.createElement('div'),s=3+Math.random()*7;p.className='puff';p.style.width=p.style.height=s+'px';document.body.appendChild(p);const X=x+(Math.random()-.5)*26,sx=dx+(Math.random()-.5)*70,up=-12-Math.random()*26,down=110+Math.random()*190;
  p.animate([{transform:`translate3d(${X}px,${y}px,0)`,opacity:1,easing:'ease-out'},{transform:`translate3d(${X+sx*.5}px,${y+up}px,0)`,opacity:1,offset:.22,easing:'ease-in'},{transform:`translate3d(${X+sx}px,${y+down}px,0) scale(.5)`,opacity:0}],{duration:800+Math.random()*600}).onfinish=()=>{p.remove();puffs--}}}
const touching=(x,y)=>{for(const [e,c] of caps){if(!e.isConnected)continue;const r=e.getBoundingClientRect();if(x<r.left-4||x>r.right+4)continue;const i=Math.max(0,Math.min(c.h.length-1,Math.round((x-r.left)/STEP))),t=r.top+base(c,Math.max(0,Math.min(c.w,x-r.left)));if(c.h[i]>2&&y>t-c.h[i]-12&&y<t+10)return{c,i,t}}return null};
function wipe(x,y,dx){const f=touching(x,y);if(!f)return false;const{c,i,t}=f,go=Math.sign(dx)||1;let got=0;for(let k=-2;k<=2;k++)if(c.h[i+k]){got+=c.h[i+k];c.h[i+k]=0}const j=i+go*3;if(c.h[j]!==undefined)c.h[j]=Math.min(c.max*1.7,c.h[j]+got*.3);draw(c);powder(x,t-4,3,dx*2.500);pause=Math.max(pause,Date.now()+1500);return true}
let busy=0;function shake(){const l=$('#lights');if(l&&!reduceMotion)l.animate([{transform:'none'},{transform:'translate3d(0,9px,0) rotate(.8deg)'},{transform:'translate3d(0,-3px,0) rotate(-.7deg)'},{transform:'translate3d(0,4px,0) rotate(.4deg)'},{transform:'none'}],{duration:800,easing:'ease-in-out'});if(!moving()||Date.now()-busy<900)return;busy=Date.now();
  try{if(navigator.vibrate)navigator.vibrate([18,40,18])}catch(e){}$('#app').animate([{transform:'none'},{transform:'translate3d(-5px,0,0) rotate(-.25deg)'},{transform:'translate3d(5px,0,0) rotate(.25deg)'},{transform:'translate3d(-3px,0,0)'},{transform:'none'}],{duration:420});
  const seen=[...caps].filter(([e])=>{const r=e.getBoundingClientRect();return e.isConnected&&r.bottom>-20&&r.top<innerHeight+20});seen.forEach(([e,c],k)=>{const r=e.getBoundingClientRect(),amt=c.h.reduce((a,b)=>a+b,0)/c.h.length;if(amt<1)return;
    if(e.id!=='drift'){const g=c.el.cloneNode(true);g.className='cap loose';g.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;document.body.appendChild(g);const tilt=(k%2?1:-1)*(3+Math.random()*6);g.animate([{transform:'none',opacity:1},{transform:`translate3d(${tilt*2}px,-5px,0) rotate(${tilt*.2}deg)`,opacity:1,offset:.15,easing:'cubic-bezier(.5,0,.9,.6)'},{transform:`translate3d(${tilt*5}px,${220+Math.random()*160}px,0) rotate(${tilt}deg)`,opacity:0}],{duration:850+Math.random()*350,delay:k*22,fill:'backwards'}).onfinish=()=>g.remove()}
    for(let q=.2;q<1;q+=.3)powder(r.left+r.width*q,r.top,2)});
  caps.forEach(c=>{c.h=c.h.map(()=>0);draw(c)});depth=0;pause=Date.now()+3500}
/* A touch that starts on the snow is for the snow: it must never tick, delete or finish what is underneath. */
let last=null,own=false;const pt=e=>e.touches?e.touches[0]:e;
const down=e=>{if(!caps.size)return;const p=pt(e);last=[p.clientX,p.clientY];if(touching(...last)){own=true;e.stopPropagation()}else if(e.type!=='pointerdown')own=false};
document.addEventListener('touchstart',down,{capture:true,passive:true});document.addEventListener('pointerdown',e=>{own=false;down(e)},{capture:true});
const move=e=>{if(!last||!caps.size)return;const p=pt(e),dx=p.clientX-last[0],dy=p.clientY-last[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/12));if(Math.abs(dx)+Math.abs(dy)<3)return;let hit=false;for(let i=1;i<=n;i++)hit=wipe(last[0]+dx*i/n,last[1]+dy*i/n,dx)||hit;if(hit&&own)wiped=true;last=[p.clientX,p.clientY]};let wiped=false;
document.addEventListener('touchmove',move,{capture:true,passive:true});document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons)move(e)},{capture:true});
document.addEventListener('click',e=>{if(wiped){wiped=false;e.stopPropagation();e.preventDefault()}},{capture:true});const up=()=>{last=null;own=false;setTimeout(()=>{wiped=false},350)};addEventListener('touchend',up);addEventListener('touchcancel',up);addEventListener('mouseup',up);
/* shaking: three hard changes of direction within a second, so walking or putting the phone down does nothing */
let prev=null,hits=[];function motion(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;felt=true;if(prev){const d=Math.abs(a.x-prev[0])+Math.abs(a.y-prev[1])+Math.abs(a.z-prev[2]),t=Date.now();if(d>17){if(!hits.length||t-hits[hits.length-1]>90)hits.push(t);hits=hits.filter(x=>t-x<1000);if(hits.length>=3){hits=[];shake()}}}prev=[a.x,a.y,a.z]}
let heard=false,felt=false;const listen=()=>{if(!heard){heard=true;addEventListener('devicemotion',motion)}},asks=()=>typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'&&!felt;
const allow=()=>DeviceMotionEvent.requestPermission().then(r=>{if(r==='granted'){toast('Shake your phone to clear the snow')}else toast('Your phone said no. You can still wipe the snow away.')}).catch(()=>toast('Shaking isn’t available here. You can still wipe the snow away.'));
function sync(){lights();falling();document.body.classList.toggle('lit',moving());let g=$('#drift');if(moving()){if(!g){g=document.createElement('div');g.id='drift';g.setAttribute('aria-hidden','true');document.body.appendChild(g)}listen();if(!timer)timer=setInterval(grow,900)}else{if(g)g.remove();tidyUp(true);depth=0;clearInterval(timer);timer=0}}
addEventListener('resize',()=>{if(on())lights()});
return{sync,shake,string,wide,on,asks,allow,grow,caps}})();
