const {test,expect}=require('@playwright/test');
test('storage failure is reported instead of claiming a successful save',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 expect(await page.evaluate(()=>{const original=Storage.prototype.setItem;try{Storage.prototype.setItem=function(){throw new Error('synthetic quota failure')};return save()}finally{Storage.prototype.setItem=original}})).toBe(false);
});

test('small mobile viewport has no horizontal page overflow',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8080/');
 for(const section of ['today','appts','me','lists']){
 await page.evaluate(t=>{tab=t;render()},section);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
});
test('journal entries persist independently by date',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{tab='me';meNavigate('journal')});
 const field=page.locator('#bloom-journal-text');
 await field.fill('Synthetic reflection today');
 await page.getByRole('button',{name:'Save reflection',exact:true}).click();
 await page.evaluate(()=>bloomJournalSelect(addDays(todayStr(),-1)));
 await expect(field).not.toHaveValue('Synthetic reflection today');
 await field.fill('Synthetic reflection yesterday');
 await page.getByRole('button',{name:'Save reflection',exact:true}).click();
 await page.evaluate(()=>bloomJournalSelect(todayStr()));
 await expect(field).toHaveValue('Synthetic reflection today');
});

test('reduced motion disables screen transition',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{tab='me';render()});
 expect(await page.evaluate(()=>document.querySelector('#app').getAnimations().length)).toBe(0);
 await expect(page.locator('#myday-opening')).toBeHidden();
});

test('unsafe imported external links cannot become executable links',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{S.settings.babyUrl='javascript:alert(1)';S.settings.cal='javascript:alert(1)';render()});
 await expect(page.getByText('Open baby tracker',{exact:false})).toHaveCount(0);
 await page.evaluate(()=>{tab='appts';render()});
 await expect(page.getByText('Open my Google Calendar')).toHaveAttribute('href','https://calendar.google.com/');
});

test('grocery input clears only after a successful save',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{tab='lists';curList='groc';render()});
 await page.locator('#ni').fill('Synthetic milk');
 await page.getByRole('button',{name:'Add',exact:true}).click();
 await expect(page.locator('#app')).toContainText('Synthetic milk');
 await expect(page.locator('#ni')).toHaveValue('');
 // Failed save keeps the typed text for retry
 await page.locator('#ni').fill('Synthetic bread');
 await page.evaluate(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('synthetic quota')};window.__restoreSetItem=()=>{Storage.prototype.setItem=o}});
 await page.getByRole('button',{name:'Add',exact:true}).click();
 await expect(page.locator('#ni')).toHaveValue('Synthetic bread');
 await page.evaluate(()=>window.__restoreSetItem());
});

test('prayer and notes are always open on Home',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8080/');
 for(const th of ['blossom','xmas-rose','xmas-midnight']){
  await page.evaluate(t=>{S.notes=[{id:'u',text:'Not pinned',color:'#ffd1dc',pin:false,img:''},{id:'q',text:'<b>Pinned</b>',color:'#fff3a8',pin:true,img:''}];homeOpen=null;tab='today';setBloomTheme(t)},th);
  await expect(page.locator('.bloom-home-faith')).toBeVisible();
  await expect(page.locator('.bloom-home-faith')).toContainText('Amen.');
  await expect(page.locator('.home-note')).toHaveCount(2);
  await expect(page.locator('.home-note').first()).toContainText('<b>Pinned</b>');
 }
 await page.locator('.home-note .hn-text').first().click();await expect(page.locator('#mnt')).toHaveValue('<b>Pinned</b>');
 await page.evaluate(()=>closeModal());
 await page.locator('.home-note .hn-done').first().click();await expect(page.locator('.home-note')).toHaveCount(1);
 await page.locator('#toast').getByText('Undo').click();
 await expect(page.locator('.home-note')).toHaveCount(2);
});

test('Groceries list cannot be deleted and restores if missing',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{
  S.lists=[{id:'party',name:'Party',emoji:'🎉',items:[{id:'c1',t:'cups',done:false}]}];
  S=norm(S);save();
  curList='groc';tab='lists';confirmDel=false;render();
 });
 await expect(page.locator('#app')).toContainText('Groceries');
 await expect(page.getByRole('button',{name:'Delete list'})).toHaveCount(0);
 const blocked=await page.evaluate(()=>{
  const before=S.lists.find(l=>l.id==='groc');
  curList='groc';confirmDel=true;delList();
  const after=S.lists.find(l=>l.id==='groc');
  return !!(before&&after&&S.lists.some(l=>l.id==='party'&&l.items[0].t==='cups'));
 });
 expect(blocked).toBe(true);
 await page.evaluate(()=>{
  curList='party';confirmDel=false;render();
 });
 await expect(page.getByRole('button',{name:'Delete list'})).toBeVisible();
 await page.getByRole('button',{name:'Delete list'}).click();
 await expect(page.getByRole('button',{name:'Tap again to delete list'})).toBeVisible();
 await page.getByRole('button',{name:'Tap again to delete list'}).click();
 await expect(page.locator('#app')).not.toContainText('Party');
 await expect(page.locator('#app')).toContainText('Groceries');
 const grocAlive=await page.evaluate(()=>!!S.lists.find(l=>l.id==='groc'));
 expect(grocAlive).toBe(true);
});

test('Christmas gift list supports add edit delete without new tab',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{
  const s=document.getElementById('myday-opening');if(s)s.hidden=true;
  tab='lists';curList='xmasgifts';render();
 });
 await page.locator('#xg-name').fill('Soft blanket');
 await page.locator('#xg-for').fill('Mum');
 await page.locator('#xg-cost').fill('£20');
 await page.getByRole('button',{name:'Add gift',exact:true}).click();
 await expect(page.locator('#app')).toContainText('Soft blanket');
 await expect(page.locator('#app')).toContainText('Mum');
 await page.locator('.xmas-gift-row').first().click();
 await page.locator('#eg-name').fill('Cashmere socks');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.locator('#app')).toContainText('Cashmere socks');
 await page.getByRole('button',{name:'Delete Cashmere socks'}).click();
 await expect(page.locator('#app')).not.toContainText('Cashmere socks');
 const tabs=await page.locator('#tabs button').count();
 expect(tabs).toBe(5);
});

test('gift fields reject angle-bracket injection on save',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{
  S.xmasGifts=[];tab='lists';curList='xmasgifts';render();
  document.getElementById('xg-name').value='Gift<script>';
  document.getElementById('xg-for').value='A<b>B';
  document.getElementById('xg-cost').value='£1>';
  addGift();
 });
 const g=await page.evaluate(()=>S.xmasGifts[0]);
 expect(g.t).toBe('Giftscript');
 expect(g.for).toBe('AbB');
 expect(g.cost).toBe('£1');
 await expect(page.locator('#app script')).toHaveCount(0);
});

test('reduced motion disables Christmas snowfall animation',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{
  const s=document.getElementById('myday-opening');if(s)s.hidden=true;
  S.settings.xmasFx=true;setBloomTheme('xmas-enchanted');render();
 });
 const anim=await page.locator('#xa-snow .xa-flake').first().evaluate(e=>getComputedStyle(e).animationName);
 expect(anim==='none'||anim==='').toBeTruthy();
});

test('Calm mode stops seasonal animation processing',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{const s=document.getElementById('myday-opening');if(s)s.hidden=true});
 await page.evaluate(()=>{S.settings.xmasFx=true;setBloomTheme('xmas-midnight');tab='today';render()});
 const before=await page.locator('#xa-snow .xa-flake').count();
 expect(before).toBeGreaterThan(10);
 await page.evaluate(()=>setXmasFx(false));
 const after=await page.evaluate(()=>{
  const atm=document.getElementById('xmas-atmosphere');
  const cs=getComputedStyle(atm);
  const running=[...document.querySelectorAll('#xmas-atmosphere *, .xg-lights')].filter(el=>{
   const a=getComputedStyle(el).animationName;
   return a && a!=='none';
  }).length;
  return {
   display:cs.display,
   flakes:document.querySelectorAll('#xa-snow .xa-flake').length,
   stars:document.querySelectorAll('#xa-stars .xa-star').length,
   baubles:document.querySelectorAll('#xa-ornaments .xa-bauble').length,
   running
  };
 });
 expect(after.display).toBe('none');
 expect(after.flakes).toBe(0);
 expect(after.stars).toBe(0);
 expect(after.baubles).toBe(0);
 expect(after.running).toBe(0);
});

/* —— xmas-017 regressions —— */
const URL017='http://127.0.0.1:8080/';
const seeded=(page,theme)=>page.addInitScript(th=>{if(!localStorage.getItem('myday-v1'))localStorage.setItem('myday-v1',JSON.stringify({settings:{theme:th,dark:false,size:'m'},lists:[{id:'groc',name:'Groceries',emoji:'🛒',items:[]}],tasks:[],appts:[],notes:[],xmasGifts:[]}))},theme);
const inView=async loc=>{const b=await loc.boundingBox(),h=await loc.page().evaluate(()=>innerHeight);return !!b&&b.y>=0&&b.y+b.height<=h+1};

for(const theme of ['blossom','xmas-rose','xmas-enchanted','xmas-midnight'])test(`pop-ups and messages open on screen: ${theme}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,theme);await page.goto(URL017);
 await page.evaluate(()=>openSettings());expect(await inView(page.locator('#modal'))).toBe(true);
 await page.evaluate(()=>{closeModal();apptModal()});expect(await inView(page.locator('#modal'))).toBe(true);
 await page.evaluate(()=>{closeModal();toast('hello')});expect(await inView(page.locator('#toast'))).toBe(true);
 await page.evaluate(()=>window.scrollTo(0,900));
 await page.evaluate(()=>{fire('k1','Test','now',null,todayStr())});expect(await inView(page.locator('#banner'))).toBe(true);
});

test('a slow font server does not hold up the first screen',async({page})=>{
 await page.route('**fonts.googleapis.com**',()=>{});
 await seeded(page,'blossom');await page.goto(URL017,{waitUntil:'commit'});
 await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0,null,{timeout:3000});
});

test('Clear ticked keeps today’s repeating tasks done, and undo restores the rest',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 const r=await page.evaluate(()=>{const d=todayStr();S.tasks=[{id:'v',t:'Vitamins',rep:'daily',date:'2026-01-01',time:'',doneOn:{[d]:1}},{id:'o',t:'Post',rep:'',date:d,time:'',done:true}];clearDoneTasks();const a=[S.tasks.length,isDone(S.tasks[0],d),isDone(S.tasks[0],addDays(d,1))];undo();return [...a,S.tasks.length]});
 expect(r).toEqual([1,true,false,2]);
});

test('today’s jobs are on the first screen',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 for(const th of ['blossom','xmas-rose']){await page.goto(URL017);await page.evaluate(t=>{setBloomTheme(t);tab='today';render()},th);
  expect((await page.locator('.bg-today-tasks').boundingBox()).y).toBeLessThan(500)}
});

/* —— xmas-018 tidy —— */
test('tile labels fit and light-theme cards keep to three surfaces',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 for(const t of ['today','me','more']){await page.evaluate(x=>{tab=x;render()},t);
  expect(await page.locator('.home-tile b,.home-tile small').evaluateAll(e=>e.filter(x=>x.scrollWidth>x.clientWidth+1||(x.tagName==='B'&&x.getClientRects()[0].height>24)).map(x=>x.textContent)),t).toEqual([])}
 for(const th of ['blossom','lavender','sage','peach','xmas-rose','xmas-enchanted']){
  const n=await page.evaluate(x=>{setBloomTheme(x);const c=new Set();for(const t of ['today','appts','me','lists','more']){tab=t;render();document.querySelectorAll('#app .card:not(.bg-verse):not(.bg-calendar)').forEach(e=>c.add(getComputedStyle(e).backgroundColor+getComputedStyle(e).backgroundImage))}return c.size},th);
  expect(n,th).toBeLessThanOrEqual(3)}
});

/* —— xmas-019: inspected in all eight themes —— */
const lum=`(c=>{const v=c.match(/[\\d.]+/g).map(Number);const k=c.startsWith('color')?1:255;const f=x=>{x/=k;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(v[0])+.7152*f(v[1])+.0722*f(v[2])})`;
test('small phones and extra-large words do not spill over',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 for(const [w,size] of [[320,'m'],[390,'xl']]){await page.setViewportSize({width:w,height:844});
  await page.evaluate(s=>{S.settings.size=s;tab='appts';render();apptModal()},size);
  expect(await page.locator('#atm').evaluate(e=>e.getBoundingClientRect().right<=innerWidth)).toBe(true);
  await page.evaluate(()=>{closeModal();tab='me';meSection='home';render()});
  if(size==='m')expect(await page.getByRole('button',{name:'Overwhelmed',exact:true}).evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)}
});

/* ---------- My Day in bloom (the flower design) ---------- */
const FLOWER='http://127.0.0.1:8080/';
const start=async(page,theme='blossom',motion='reduce')=>{
 await page.emulateMedia({reducedMotion:motion});await page.goto(FLOWER);
 await page.evaluate(th=>{const d=todayStr();tick=()=>{};S=norm({name:'Test',settings:{theme:th,size:'m',askedN:1},lists:[{id:'groc',name:'Groceries',emoji:'',items:[{id:'g1',t:'Milk',done:false},{id:'g2',t:'Bread',done:true}]},{id:'baby',name:'Baby',emoji:'',items:[]}],
  tasks:[{id:'t1',t:'Vitamins',rep:'daily',date:d,time:'',doneOn:{}},{id:'t2',t:'Call the clinic',rep:'',date:d,time:'',done:false}],appts:[{id:'a1',title:'Baby clinic',date:addDays(d,2),time:'10:00'}],notes:[{id:'n1',text:'First note',color:'#fff3a8',pin:true,img:''},{id:'n2',text:'Second note',color:'#ffd1dc',pin:false,img:''}]});save();alerts=[];renderBanner();setBloomTheme(th)},theme)};
const nav=(page,name)=>page.locator('#tabs').getByRole('button',{name,exact:true}).click();
const add=async(page,text)=>{await page.locator('#hd-add').click();await page.fill('#fa-in',text);const goes=await page.locator('#fa-goes').innerText();await page.locator('#modal .btn.wide').click();return goes};

test('every tab and Me page opens without errors',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
 for(const [t,h] of [['Lists','Groceries'],['Calendar','Calendar'],['Me','How are you?']]){await nav(page,t);await expect(page.locator('h1 > span:last-child')).toHaveText(h)}
 for(const h of ['My journal','My faith','My moments','Little wins','My garden','Play corner']){await nav(page,'Me');await page.locator('.line',{hasText:h}).click();await expect(page.locator('h1 > span:last-child')).toHaveText(h)}
 await page.locator('.gear').click();await expect(page.locator('.bloom-theme-card')).toHaveCount(8);expect(errors).toEqual([]);
});
test('ticking a job saves at once and keeps the page in place',async({page})=>{
 await start(page);await page.fill('#hn-in','half written');await page.evaluate(()=>{window.el=document.querySelector('[data-pop=t2]')});await page.locator('[data-pop=t2]').click();
 expect(await page.evaluate(()=>[JSON.parse(localStorage['myday-v1']).tasks[1].done,window.el===document.querySelector('[data-pop=t2]')])).toEqual([true,true]);
 await expect(page.locator('#hn-in')).toHaveValue('half written');await expect(page.locator('.say')).toContainText('One bud');
});
for(const motion of ['reduce','no-preference'])test(`a finished note leaves Today and All notes, and Undo returns it (${motion})`,async({page})=>{
 await start(page,'blossom',motion);await page.getByLabel('Mark done: First note').click();await expect(page.locator('.home-note')).toHaveCount(1);await page.locator('#toast button').click();await expect(page.locator('.home-note')).toHaveCount(2);
 await page.getByLabel('Mark done: First note').click();await expect(page.locator('.home-note')).toHaveCount(1);await page.reload();await expect(page.locator('.home-note')).toHaveCount(1);
 await page.getByLabel('All notes').click();await expect(page.locator('.notes .note')).toHaveCount(1);await page.locator('.done-notes summary').click();await page.locator('.done-notes').getByRole('button',{name:'Restore'}).click();await expect(page.locator('.notes .note')).toHaveCount(2);
});
test('Add anything sends each thought to the right place',async({page})=>{
 await start(page);
 expect(await add(page,'eggs, butter')).toContain('Groceries');expect(await add(page,'GP Tuesday 10am')).toContain('calendar');expect(await add(page,'Call the GP at 3pm')).toContain('job');expect(await add(page,'Bins tomorrow')).toContain('tomorrow');expect(await add(page,'remember Nan’s number')).toContain('notes');
 expect(await page.evaluate(()=>[S.lists[0].items.length,S.appts.at(-1).title,S.appts.at(-1).time,S.tasks.at(-2).time,S.tasks.at(-1).date===addDays(todayStr(),1),S.notes[0].text])).toEqual([4,'GP','10:00','15:00',true,'Nan’s number']);
 await page.locator('#toast button').click();expect(await page.evaluate(()=>S.notes[0].text)).toBe('First note');
});
test('choice pills save what the old menus saved',async({page})=>{
 await start(page);await page.locator('#ndet summary').click();await page.fill('#nt','Water plants');await page.locator('.opts[data-for=ntr]').getByRole('button',{name:'Every week'}).click();await page.fill('#ntt','18:30');await page.locator('.jobadd .add .btn').click();
 expect(await page.evaluate(()=>[S.tasks.at(-1).rep,S.tasks.at(-1).time])).toEqual(['weekly','18:30']);
 await page.evaluate(()=>apptModal('a1'));await page.locator('.opts[data-for=arm]').getByRole('button',{name:'The day before'}).click();await page.locator('#modal').getByRole('button',{name:'Save',exact:true}).click();expect(await page.evaluate(()=>S.appts[0].remind)).toBe(1440);
});
test('shopping: aisles add and remove, ticked things move to the basket',async({page})=>{
 await start(page);await nav(page,'Lists');await page.locator('.cat-tile',{hasText:'Fruit'}).click();const b=page.locator('[data-k="buy-Bananas"]');await b.click();await expect(b).toHaveAttribute('aria-pressed','true');expect(await page.evaluate(()=>S.lists[0].items.some(i=>i.t==='Bananas'))).toBe(true);await b.click();await expect(b).toHaveAttribute('aria-pressed','false');
 await page.getByLabel('Tick Milk').click();await expect(page.locator('.items .row:not(.done)')).toHaveCount(0);await expect(page.locator('.items .row.done')).toHaveCount(2);
});
test('entry boxes empty after saving on every page',async({page})=>{
 await start(page);const go=async(set,sel,act)=>{await page.evaluate(set);await page.fill(sel,'Scarf');await page.evaluate(act);await expect(page.locator(sel)).toHaveValue('')};
 await go("tab='notes';render()",'#nn','addNote()');await go("tab='lists';curList='groc';render()",'#nl','newListGo()');await go("curList='xmasgifts';render()",'#xg-name','addGift()');await go("tab='me';meSection='moments';render()",'#meMomentInput',"meAdd('moments')");await go("meSection='wins';render()",'#meWinInput',"meAdd('littleWins')");
});
test('unsafe notes: colours, pictures and text cannot run code',async({page})=>{
 await start(page);await page.evaluate(()=>{S=norm({notes:[{id:'x1',text:'<img src=x onerror=window.bad=1>',color:'red" onclick="window.bad=1',img:'javascript:alert(1)',pin:true},{id:'x2',text:'ok',color:'#fff3a8',img:'data:image/png;base64,iVBORw0KGgo='}]});tab='today';render();tab='notes';render()});
 expect(await page.evaluate(()=>window.bad)).toBeUndefined();await expect(page.locator('.notes .note img')).toHaveCount(1);await expect(page.locator('.notes')).toContainText('<img src=x');
});
test('feelings are saved, older answers still show, and help is offered on a hard day',async({page})=>{
 await start(page);await page.evaluate(()=>{S.bloomEnergy={[todayStr()]:'okay'};save()});await nav(page,'Me');await expect(page.getByRole('button',{name:'Calm',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Low',exact:true}).click();await page.reload();await nav(page,'Me');await expect(page.getByRole('button',{name:'Low',exact:true})).toHaveAttribute('aria-pressed','true');await page.getByText('Help is here').click();await expect(page.getByRole('link',{name:'116 123'})).toBeVisible();
});
test('the app opens offline with her things',async({page,context})=>{
 await start(page);await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForTimeout(800);await page.reload();await page.waitForTimeout(500);await context.setOffline(true);await page.reload();await expect(page.locator('.home-note')).toHaveCount(2);await expect(page.locator('#big svg')).toBeVisible();await context.setOffline(false);
});
test('pills due stay in view on Today and can be marked taken',async({page})=>{
 await start(page);await page.evaluate(()=>{S.pills=[{id:'p1',name:'Tablet',time:'23:00',doneOn:''}];render()});await expect(page.getByRole('heading',{name:'Still to take'})).toBeVisible();await page.getByLabel('Mark Tablet taken').click();await expect(page.getByRole('heading',{name:'Still to take'})).toHaveCount(0);expect(await page.evaluate(()=>S.pills[0].doneOn===todayStr())).toBe(true);
});
test('all jobs can be reached when there are many',async({page})=>{
 await start(page);await page.evaluate(()=>{for(let i=0;i<9;i++)S.tasks.push({id:'m'+i,t:'Job '+i,date:todayStr(),time:'',rep:'',done:false});render()});await expect(page.locator('.jobs .row')).toHaveCount(7);await page.getByRole('button',{name:'Show 4 more'}).click();await expect(page.locator('.jobs .row')).toHaveCount(11);
});
test('eight looks are saved and each has its own colours',async({page})=>{
 await start(page);const seen=new Set();for(const th of ['blossom','lavender','sage','peach','midnight','xmas-rose','xmas-enchanted','xmas-midnight']){await page.evaluate(t=>setBloomTheme(t),th);seen.add(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--g')+getComputedStyle(document.body).getPropertyValue('--band')))}expect(seen.size).toBe(8);await page.reload();expect(await page.evaluate(()=>document.body.dataset.theme)).toBe('xmas-midnight');
});
test('Gentle movement stops everything that moves by itself',async({page})=>{
 await start(page,'xmas-midnight','no-preference');await page.evaluate(()=>flMotion('gentle'));await page.waitForTimeout(700);expect(await page.evaluate(()=>[document.querySelectorAll('.frost,#air,.cap').length,document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getComputedTiming().iterations===Infinity).length])).toEqual([0,0]);
});
test('Midnight Christmas: lights show, snow settles, wipes away and shakes off without touching her list',async({page})=>{
 await start(page,'xmas-midnight','no-preference');await expect(page.locator('#lights b').first()).toBeVisible();await expect(page.locator('.pray .lights')).toHaveCount(1);await expect(page.locator('.xmas-countdown')).toBeVisible();await nav(page,'Lists');await page.waitForTimeout(900);
 const deep=()=>page.evaluate(()=>Math.max(0,...[...BloomSnow.caps.values()].flatMap(c=>c.h)));await page.evaluate(()=>{for(let i=0;i<50;i++)BloomSnow.grow()});expect(await deep()).toBeGreaterThan(6);
 const before=await page.evaluate(()=>JSON.stringify(S.lists)),b=await page.locator('.items .row').first().boundingBox(),mid=()=>page.evaluate(()=>{const c=BloomSnow.caps.get(document.querySelector('.items .row'));return c.h[Math.round(c.h.length/2)]});expect(await mid()).toBeGreaterThan(2);
 await page.mouse.move(b.x+80,b.y-3);await page.mouse.down();await page.mouse.move(b.x+280,b.y-3,{steps:20});await page.mouse.up();expect(await mid()).toBeLessThan(1);expect(await page.evaluate(()=>JSON.stringify(S.lists))).toBe(before);
 await page.evaluate(()=>{for(let i=0;i<4;i++)dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x:0,y:9.8,z:0}}))});expect(await deep()).toBeGreaterThan(6);
 for(let i=0;i<5;i++){await page.evaluate(k=>dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x:k%2?16:-16,y:9.8,z:0}})),i);await page.waitForTimeout(110)}expect(await deep()).toBe(0);
 await page.evaluate(()=>setBloomTheme('blossom'));await expect(page.locator('#lights,.frost,.cap,#drift')).toHaveCount(0);
});
test('reminder alerts stay on screen when scrolled',async({page})=>{
 await start(page);await page.evaluate(()=>{scrollTo(0,900);fire('k','⏰ Call the clinic','now','t2',todayStr())});const b=await page.locator('.alert').boundingBox();expect(b.y).toBeGreaterThanOrEqual(0);expect(b.y).toBeLessThan(200);await page.locator('.alert').getByRole('button',{name:'Done'}).click();expect(await page.evaluate(()=>S.tasks[1].done)).toBe(true);
});
test('a backup downloads and restores everything',async({page})=>{
 await start(page);await page.evaluate(()=>openSettings());const [d]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download backup'}).click()]);const text=require('node:fs').readFileSync(await d.path(),'utf8');
 await page.evaluate(()=>{hideModal();S.notes=[];S.tasks=[];save();render();restoreModal()});await page.fill('#bkt',text);await page.locator('#modal').getByRole('button',{name:'Restore',exact:true}).click();await expect(page.locator('.home-note')).toHaveCount(2);expect(await page.evaluate(()=>JSON.parse(localStorage['myday-v1']).tasks.length)).toBe(2);
});
