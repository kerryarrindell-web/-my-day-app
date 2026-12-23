const {test,expect}=require('@playwright/test');
/* Home shows today's jobs in full; other sections are tiles that open on tap. */
const openTile=(page,id)=>page.evaluate(t=>{const s=document.getElementById('myday-opening');if(s)s.hidden=true;tab='today';homeOpen=t;render()},id);
test('mobile home and faith navigation render without runtime errors',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');
 await openTile(page,'feel');
 await expect(page.locator('#app')).toContainText('How are you feeling?');
 await page.evaluate(()=>{tab='me';render()});
 await expect(page.getByText('My faith',{exact:true})).toBeVisible();
 await page.getByText('My faith',{exact:true}).click();
 await expect(page.locator('.bloom-daily-prayer')).toContainText('Amen.');
 await expect(page.locator('#bloom-prayer')).toHaveCount(0);
 await page.reload();
 await expect(page.locator('#app')).toBeVisible();
 expect(errors).toEqual([]);
});
test('energy selection persists across reload',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await openTile(page,'feel');
 await page.getByRole('button',{name:'Tired',exact:true}).first().click();
 await page.reload();
 await openTile(page,'feel');
 await expect(page.getByRole('button',{name:'Tired',exact:true}).first()).toHaveAttribute('aria-pressed','true');
});

test('offline shell reload preserves energy and prayer',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await page.reload();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await openTile(page,'feel');
 await page.getByRole('button',{name:'Tired',exact:true}).first().click();
 await context.setOffline(true);
 await page.reload();
 await openTile(page,'feel');
 await expect(page.getByRole('button',{name:'Tired',exact:true}).first()).toHaveAttribute('aria-pressed','true');
 await page.evaluate(()=>{tab='me';meNavigate('faith')});
 await expect(page.locator('.bloom-daily-prayer')).toContainText('Amen.');
});
test('day and night hero and verse gradients match',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 for(const dark of [false,true]){
 await page.evaluate(d=>{S.settings.dark=d;S.settings.theme=d?'midnight':'blossom';render()},dark);
 const hero=await page.locator('.bg-home-hero').first().evaluate(e=>getComputedStyle(e).backgroundImage);
 await openTile(page,'prayer');
 const verse=await page.locator('.bg-verse').first().evaluate(e=>getComputedStyle(e).backgroundImage);
 expect(hero).toEqual(verse);
 await openTile(page,'feel');
 expect(await page.locator('.bloom-journey').first().evaluate(e=>getComputedStyle(e).boxShadow)).not.toBe('none');
 }
});

test('LED glow is restricted to night mode',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await openTile(page,'feel');
 const card=page.locator('.bloom-journey').first();
 await page.evaluate(()=>{S.settings.dark=false;S.settings.theme='blossom';render()});
 const day=await card.evaluate(e=>getComputedStyle(e).boxShadow);
 const dayLed=await page.evaluate(()=>document.body.classList.contains('bloom-led'));
 await page.evaluate(()=>{S.settings.dark=true;S.settings.theme='midnight';render()});
 const night=await card.evaluate(e=>getComputedStyle(e).boxShadow);
 const nightLed=await page.evaluate(()=>document.body.classList.contains('bloom-led')&&document.body.dataset.theme==='midnight');
 expect(dayLed).toBe(false);
 expect(nightLed).toBe(true);
 expect(day).not.toContain('inset');
 expect(night).toContain('inset');
 expect(day).not.toEqual(night);
 await page.evaluate(()=>{S.settings.dark=false;S.settings.theme='blossom';render()});
 const navDay=await page.locator('#tabs').evaluate(e=>getComputedStyle(e).boxShadow);
 expect(navDay.includes('140, 100, 200')||navDay.includes('140,100,200')).toBe(false);
 await page.evaluate(()=>{S.settings.dark=true;S.settings.theme='midnight';render()});
 const navNight=await page.locator('#tabs').evaluate(e=>getComputedStyle(e).boxShadow);
 expect(navNight.includes('140, 100, 200')||navNight.includes('140,100,200')).toBe(true);
});

test('inbox converts a thought into a pinned sticky note',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await openTile(page,'capture');
 await page.locator('#bloom-inbox-input').fill('Synthetic reminder');
 await page.locator('.bloom-inbox').first().getByRole('button',{name:'Save',exact:true}).click();
 await page.locator('.bloom-inbox').first().getByRole('button',{name:'Sticky note',exact:true}).click();
 expect(await page.evaluate(()=>S.notes.some(n=>n.text==='Synthetic reminder'&&n.pin))).toBe(true);
 await page.reload();
 expect(await page.evaluate(()=>S.notes.some(n=>n.text==='Synthetic reminder'&&n.pin))).toBe(true);
});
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

test('rapid navigation settles without persistent screen animation',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{for(const t of ['me','appts','lists','today','me','today']){tab=t;render()}});
 await page.waitForFunction(()=>document.querySelector('#app').getAnimations().every(a=>a.playState!=='running'));
 await openTile(page,'feel');
 await expect(page.locator('#app')).toContainText('How are you feeling?');
 expect(await page.evaluate(()=>getComputedStyle(document.querySelector('#app')).opacity)).toBe('1');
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

test('dark mode toggle applies during settings sheet slide-in',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{localStorage.setItem('myday-opening','1');S.settings.dark=false;S.settings.openingSeen=true;render()});
 await page.locator('.gear:not(.hd-add)').click();
 await expect(page.locator('#modalwrap')).toBeVisible();
 // Click Dark immediately while sheetin (~500ms) is still running
 await page.getByRole('button',{name:'Dark',exact:true}).click({trial:false});
 await expect.poll(async()=>page.evaluate(()=>!!(S.settings.dark&&document.body.classList.contains('dark')))).toBe(true);
 await expect(page.locator('#modalwrap')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Settings'})).toBeVisible();
});

test('scrim cannot dismiss settings during sheet slide-in',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.locator('.gear:not(.hd-add)').click();
 await expect(page.locator('#modalwrap')).toBeVisible();
 await page.locator('#modalwrap .scrim').click({force:true,position:{x:8,y:8}});
 await expect(page.locator('#modalwrap')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Settings'})).toBeVisible();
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

test('home tiles open one at a time',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8080/');
 const ids=await page.locator('.home-tile').evaluateAll(e=>e.map(x=>x.dataset.tile));
 expect(ids).toEqual(['feel','capture','boost','verse','pills']);
 for(const [id,sel] of [['verse','.md11-verse'],['feel','.bloom-journey'],['capture','#bloom-inbox-input'],['boost','.moti'],['pills','.bg-pills']]){
  await page.locator('#tile-'+id).click();
  await expect(page.locator('.home-panel')).toHaveCount(1);
  await expect(page.locator('.home-panel '+sel)).toHaveCount(1);
  await expect(page.locator('#tile-'+id)).toHaveAttribute('aria-expanded','true');
  const y=await page.locator('.home-panel').evaluate(e=>e.getBoundingClientRect().top);
  expect(y).toBeGreaterThan(0);expect(y).toBeLessThan(700);
 }
 await page.locator('#tile-pills').click();await expect(page.locator('.home-panel')).toHaveCount(0);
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

test('Home stays short, keeps untaken pills in view and never hides jobs silently',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8080/');
 for(const th of ['blossom','xmas-rose','xmas-midnight']){await page.evaluate(t=>setBloomTheme(t),th);
  expect(await page.evaluate(()=>document.body.scrollHeight)).toBeLessThan(844*2)}
 await page.evaluate(()=>{S.pills=[{id:'p1',name:'Tablet',time:'23:59',doneOn:''}];S.tasks=Array.from({length:8},(_,i)=>({id:'j'+i,t:'Job '+i,date:todayStr(),rep:'',time:'',done:false}));render()});
 await expect(page.locator('.bg-pills')).toBeVisible();
 await expect(page.locator('.bg-today-tasks .row')).toHaveCount(5);
 await page.getByRole('button',{name:'Show 3 more'}).click();
 await expect(page.locator('.bg-today-tasks .row')).toHaveCount(8);
 await page.evaluate(()=>pillToggle('p1'));
 await expect(page.locator('.bg-pills')).toHaveCount(0);
 await expect(page.locator('#tile-pills')).toContainText('All taken today');
});

test('sticky note rejects unsafe image src in render',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{
  S.notes=[{id:'n1',text:'Synthetic',color:'#fff3a8',pin:false,img:'javascript:alert(1)'}];
  tab='more';render();
 });
 const bad=await page.locator('.notes img').count();
 expect(bad).toBe(0);
 await page.evaluate(()=>{
  S.notes=[{id:'n2',text:'Photo note',color:'#fff3a8',pin:false,img:'data:image/png;base64,iVBORw0KGgo='}];
  tab='more';render();
 });
 await expect(page.locator('.notes img').first()).toHaveAttribute('src',/data:image\/png;base64,/);
});

test('garden and moments panels keep light text for contrast',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 for(const theme of ['blossom','lavender','sage','peach','midnight']){
  await page.evaluate(th=>{setBloomTheme(th);tab='me';meNavigate('garden')},theme);
  const color=await page.locator('.md131-panel.green h2').evaluate(e=>getComputedStyle(e).color);
  const rgb=color.match(/\d+/g).map(Number);
  const luminance=(0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2])/255;
  expect(luminance,'garden h2 '+theme).toBeGreaterThan(0.7);
  await page.evaluate(()=>meNavigate('moments'));
  const mColor=await page.locator('.md131-panel.purple h2').evaluate(e=>getComputedStyle(e).color);
  const mrgb=mColor.match(/\d+/g).map(Number);
  const mLum=(0.2126*mrgb[0]+0.7152*mrgb[1]+0.0722*mrgb[2])/255;
  expect(mLum,'moments h2 '+theme).toBeGreaterThan(0.7);
 }
});

test('Quick Add sits in the top bar and never covers page content',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:8080/');
 for(const th of ['blossom','xmas-rose'])for(const w of [320,390]){
  await page.setViewportSize({width:w,height:844});await page.evaluate(x=>{tab='today';setBloomTheme(x);window.scrollTo(0,0)},th);
  const r=await page.evaluate(()=>{const b=q=>document.querySelector(q).getBoundingClientRect(),a=b('#hd-add'),g=b('.gear:not(.hd-add)'),h=b('header');return {size:Math.min(a.width,a.height),inside:a.bottom<=h.bottom+1,apart:a.right<=g.left,fit:g.right<=innerWidth,old:!!document.getElementById('md11-fab')}});
  expect(r.size).toBeGreaterThanOrEqual(44);expect(r).toMatchObject({inside:true,apart:true,fit:true,old:false});
 }
 await page.getByRole('button',{name:'Quick Add',exact:true}).click();await expect(page.locator('#modal')).toContainText('Quick Add');
 await page.locator('#modal').getByText('Sticky note').click();await page.fill('#md11-note-text','From the top bar');await page.getByRole('button',{name:'Stick to Today'}).click();
 await expect(page.locator('.home-note').first()).toContainText('From the top bar');
});

test('sticky note colour XSS is blocked by allowlist styling',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 const payload='red; background-image:url("javascript:alert(1)"); color:expression(alert(1))';
 await page.evaluate(color=>{
  S.notes=[{id:'xss1',text:'Colour probe',color,pin:true,img:''}];
  S=norm(S);save();tab='more';render();
 },payload);
 const bg=await page.locator('.notes .note').first().evaluate(e=>e.style.backgroundColor||e.style.background);
 const norm=s=>String(s).toLowerCase().replace(/\s/g,'');
 expect(['#fff3a8','rgb(255,243,168)']).toContain(norm(bg));
 expect(bg).not.toMatch(/javascript|expression|url\(/i);
 const attr=await page.locator('.notes .note').first().getAttribute('style');
 expect(attr||'').toMatch(/background:\s*#fff3a8/i);
 expect(attr||'').not.toMatch(/javascript|expression|url\(/i);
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

test('eight themes persist including Christmas Seasonal Collection',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{const s=document.getElementById('myday-opening');if(s)s.hidden=true});
 const ids=['blossom','lavender','sage','peach','midnight','xmas-rose','xmas-enchanted','xmas-midnight'];
 for(const id of ids){
  await page.evaluate(th=>{setBloomTheme(th);tab='more';render()},id);
  await expect(page.locator('body')).toHaveAttribute('data-theme',id);
  const led=await page.evaluate(()=>document.body.classList.contains('bloom-led'));
  expect(led).toBe(id==='midnight'||id==='xmas-midnight');
 }
 await page.reload();
 await page.evaluate(()=>{const s=document.getElementById('myday-opening');if(s)s.hidden=true});
 await expect(page.locator('body')).toHaveAttribute('data-theme','xmas-midnight');
 await page.evaluate(()=>{tab='more';render()});
 await page.evaluate(()=>{themesOpen=true;render()});
 await expect(page.getByText(/Seasonal Collection/)).toBeVisible();
});

test('Christmas home shows countdown prayer and festive greeting',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{
  const s=document.getElementById('myday-opening');if(s)s.hidden=true;
  setBloomTheme('xmas-rose');tab='today';render();
 });
 await openTile(page,'prayer');
 await expect(page.locator('.xmas-greet')).toContainText('Christmas');
 await expect(page.locator('.xmas-countdown')).toBeVisible();
 const faith=page.locator('.bloom-home-faith').first();
 await expect(faith).toContainText('Christmas prayer');
 await expect(faith).toContainText('KJV');
 const order=await page.evaluate(()=>{
  const g=document.querySelector('.xmas-greet');
  const c=document.querySelector('.xmas-countdown');
  const f=document.querySelector('.bloom-home-faith');
  return !!(g&&c&&f&&(g.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)&&
   (c.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING));
 });
 expect(order).toBe(true);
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

test('festive garden preserves blossom count across theme switch',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{
  const s=document.getElementById('myday-opening');if(s)s.hidden=true;
  S.meTime=S.meTime||{};S.meTime['2099-01-01']={littleWins:['a','b','c']};save();
  setBloomTheme('blossom');tab='me';meNavigate('garden');
 });
 await expect(page.locator('.md131-total')).toContainText('3 blossoms');
 await page.evaluate(()=>{setBloomTheme('xmas-enchanted');tab='me';meNavigate('garden')});
 await expect(page.getByRole('heading',{name:'Festive Blossom Garden'})).toBeVisible();
 await expect(page.locator('.md131-total')).toContainText('3 blossoms');
 await expect(page.locator('.xmas-garden-stage')).toHaveCount(1);
});

test('Christmas opening uses seasonal stage for xmas themes',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('myday-v1',JSON.stringify({settings:{theme:'xmas-enchanted',dark:false,size:'m'},lists:[{id:'groc',name:'Groceries',emoji:'🛒',items:[]}],tasks:[],appts:[],notes:[],xmasGifts:[]}));
 });
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('http://127.0.0.1:8080/');
 const cls=await page.locator('#myday-opening').getAttribute('class');
 expect(cls||'').toContain('xmas-open');
 await expect(page.locator('#myday-xmas-opening')).toBeVisible();
 await expect(page.locator('#myday-opening-video')).toBeHidden();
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

test('Christmas atmosphere decorations render with clearance and theme isolation',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(async()=>{
  const regs=await navigator.serviceWorker.getRegistrations();
  for(const r of regs)await r.unregister();
  const keys=await caches.keys();
  for(const k of keys)await caches.delete(k);
 });
 await page.reload({waitUntil:'networkidle'});
 await page.evaluate(()=>{const s=document.getElementById('myday-opening');if(s)s.hidden=true});
 await page.evaluate(()=>{setBloomTheme('blossom');tab='today';render()});
 await expect(page.locator('body')).not.toHaveClass(/bloom-xmas/);
 const hidden=await page.locator('#xmas-atmosphere').evaluate(e=>getComputedStyle(e).visibility);
 expect(hidden).toBe('hidden');
 for(const id of ['xmas-rose','xmas-enchanted','xmas-midnight']){
  await page.evaluate(th=>{S.settings.xmasFx=true;setBloomTheme(th);tab='today';render()},id);
  await expect(page.locator('body')).toHaveClass(/bloom-xmas/);
  await expect(page.locator('.xmas-rail')).toBeVisible();
  await expect(page.locator('.xmas-rail .xmas-rail-svg')).toBeVisible();
  await expect(page.locator('#xmas-atmosphere .xa-garland')).toBeVisible();
  await expect(page.locator('#xmas-atmosphere .xa-garland svg')).toBeVisible();
  await expect(page.locator('#xmas-atmosphere .xa-corner.tl')).toBeVisible();
  await expect(page.locator('#xmas-atmosphere .xa-edge-lights')).toBeVisible();
  await expect(page.locator('#xmas-atmosphere .xa-side.left')).toBeVisible();
  await expect(page.locator('#xmas-atmosphere .xa-ambient')).toBeVisible();
  const flakes=await page.locator('#xa-snow .xa-flake').count();
  expect(flakes).toBeGreaterThan(10);
  const baubles=await page.locator('#xa-ornaments .xa-bauble').count();
  expect(baubles).toBeGreaterThan(3);
  const stars=await page.locator('#xa-stars .xa-star').count();
  expect(stars).toBeGreaterThan(5);
  await expect(page.locator('.xmas-greet .xg-lights')).toBeVisible();
  const pe=await page.locator('#xmas-atmosphere').evaluate(e=>getComputedStyle(e).pointerEvents);
  expect(pe).toBe('none');
  await expect(page.locator('#tabs')).toBeVisible();
  const zOk=await page.evaluate(()=>{
   const atm=getComputedStyle(document.getElementById('xmas-atmosphere')).zIndex;
   const tabs=getComputedStyle(document.getElementById('tabs')).zIndex;
   return Number(tabs)>Number(atm);
  });
  expect(zOk).toBe(true);
  const fab=page.locator('#md11-fab');
  if(await fab.count()){
   const clear=await page.evaluate(()=>{
    const f=document.getElementById('md11-fab'),t=document.getElementById('tabs');
    const fr=f.getBoundingClientRect(),tr=t.getBoundingClientRect();
    return fr.bottom <= tr.top + 1;
   });
   expect(clear).toBe(true);
  }
 }
 await page.evaluate(()=>setXmasFx(false));
 await expect(page.locator('body')).toHaveClass(/xmas-fx-off/);
 const calmVis=await page.locator('#xmas-atmosphere').evaluate(e=>getComputedStyle(e).visibility);
 expect(calmVis).toBe('hidden');
 const calmDisplay=await page.locator('#xmas-atmosphere').evaluate(e=>getComputedStyle(e).display);
 expect(calmDisplay).toBe('none');
 const calmFlakes=await page.locator('#xa-snow .xa-flake').count();
 expect(calmFlakes).toBe(0);
 const calmBaubles=await page.locator('#xa-ornaments .xa-bauble').count();
 expect(calmBaubles).toBe(0);
 await page.evaluate(()=>setXmasFx(true));
 await page.evaluate(()=>{setBloomTheme('lavender');tab='today';render()});
 await expect(page.locator('body')).not.toHaveClass(/bloom-xmas/);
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

test('Christmas prayer card colours match each seasonal theme',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.evaluate(()=>{const s=document.getElementById('myday-opening');if(s)s.hidden=true});
 const samples={};
 for(const id of ['xmas-rose','xmas-enchanted','xmas-midnight']){
  await page.evaluate(th=>{S.settings.xmasFx=true;setBloomTheme(th);tab='today';homeOpen='prayer';render()},id);
  samples[id]=await page.locator('.bloom-home-faith').evaluate(e=>getComputedStyle(e).backgroundImage||getComputedStyle(e).backgroundColor);
 }
 expect(samples['xmas-rose']).toMatch(/943C54|148,\s*60,\s*84|c46a82|486A50/i);
 expect(samples['xmas-enchanted']).toMatch(/214F3C|33,\s*79,\s*60|A83E42|3a6e52/i);
 expect(samples['xmas-midnight']).toMatch(/2B4035|43,\s*64,\s*53|38282D|1a2420/i);
 expect(samples['xmas-rose']).not.toBe(samples['xmas-enchanted']);
 expect(samples['xmas-enchanted']).not.toBe(samples['xmas-midnight']);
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

test('Christmas tree is on screen, once a day, and leaves by itself',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'no-preference'});await seeded(page,'xmas-rose');await page.goto(URL017);
 expect(await inView(page.locator('.xo-tree'))).toBe(true);
 expect(await inView(page.locator('.xmas-brand'))).toBe(true);
 await expect(page.locator('#myday-opening')).toBeHidden({timeout:6000});
 await page.reload();await expect(page.locator('#myday-opening')).toBeHidden({timeout:300});
});

test('a slow font server does not hold up the first screen',async({page})=>{
 await page.route('**fonts.googleapis.com**',()=>{});
 await seeded(page,'blossom');await page.goto(URL017,{waitUntil:'commit'});
 await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0,null,{timeout:3000});
});

test('entry boxes empty after saving',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 const go=async(set,sel,act)=>{await page.evaluate(set);await page.fill(sel,'Scarf');await page.evaluate(act);await expect(page.locator(sel)).toHaveValue('')};
 await go("tab='more';render()",'#nn','addNote()');
 await go("tab='lists';curList='groc';render()",'#nl','newListGo()');
 await go("curList='xmasgifts';render()",'#xg-name','addGift()');
 await go("tab='me';meSection='moments';render()",'#meMomentInput',"meAdd('moments')");
 await go("meSection='wins';render()",'#meWinInput',"meAdd('littleWins')");
 expect(await page.evaluate(()=>[S.notes.length,S.lists.length,S.xmasGifts.length])).toEqual([1,2,1]);
});

test('Clear ticked keeps today’s repeating tasks done, and undo restores the rest',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 const r=await page.evaluate(()=>{const d=todayStr();S.tasks=[{id:'v',t:'Vitamins',rep:'daily',date:'2026-01-01',time:'',doneOn:{[d]:1}},{id:'o',t:'Post',rep:'',date:d,time:'',done:true}];clearDoneTasks();const a=[S.tasks.length,isDone(S.tasks[0],d),isDone(S.tasks[0],addDays(d,1))];undo();return [...a,S.tasks.length]});
 expect(r).toEqual([1,true,false,2]);
});

test('Christmas encouragement saves to notes; All notes and Routines are reachable',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'xmas-rose');await page.goto(URL017);
 await openTile(page,'boost');
 await page.locator('.moti').getByText('Save to Notes').click();
 expect(await page.evaluate(()=>S.notes.length===1&&S.notes[0].text===xmasMotiText())).toBe(true);
 await openTile(page,'notes');
 await page.getByRole('button',{name:'All notes',exact:true}).click();
 expect(await page.evaluate(()=>tab)).toBe('more');
 await page.getByRole('button',{name:/Morning/}).click();
 await page.getByRole('button',{name:'Tick Breakfast'}).click();
 expect(await page.evaluate(()=>S.rlog[todayStr()].am2)).toBe(1);
 expect(errors).toEqual([]);
});

test('today’s jobs are on the first screen',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 for(const th of ['blossom','xmas-rose']){await page.goto(URL017);await page.evaluate(t=>{setBloomTheme(t);tab='today';render()},th);
  expect((await page.locator('.bg-today-tasks').boundingBox()).y).toBeLessThan(500)}
});

/* —— xmas-018 tidy —— */
test('one check-in is shared by Home and Me Time, and older answers still show',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 await page.evaluate(()=>{S.bloomEnergy={[todayStr()]:'okay',[addDays(todayStr(),-1)]:'tired'};save()});
 await openTile(page,'feel');await expect(page.getByRole('button',{name:'Calm',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Low',exact:true}).click();
 await expect(page.locator('.check-in')).toContainText('Help is here');
 await page.evaluate(()=>{tab='me';meSection='home';render()});
 await expect(page.getByRole('button',{name:'Low',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.reload();
 expect(await page.evaluate(()=>[moodFor(todayStr()),moodFor(addDays(todayStr(),-1)),S.bloomEnergy[todayStr()]])).toEqual(['Low','Tired','okay']);
});

test('Me Time tiles all work and keep what she writes',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'xmas-rose');await page.goto(URL017);
 await page.evaluate(()=>{tab='me';render()});
 await page.click('#tile-breathe');await page.getByRole('button',{name:'3 min'}).click();await expect(page.locator('#bloom-timer-clock')).toContainText(/2:5|3:00/);
 await page.click('#tile-care');await page.getByText('Drink some water').click();await expect(page.locator('#tile-care')).toContainText('1 of 3');
 await page.click('#tile-good');await page.fill('#meReflection','A warm cuppa');await page.click('#tile-good');await expect(page.locator('#tile-good')).toContainText('Written today');
 for(const id of ['journal','faith','moments','wins','garden','play']){await page.click('#tile-'+id);expect(await page.evaluate(()=>meSection)).toBe(id);await page.getByText('← Back to Me Time').click()}
 await page.reload();expect(await page.evaluate(()=>meToday().reflection)).toBe('A warm cuppa');
 expect(errors).toEqual([]);
});

test('themes fold away, stay open while trying them, and every tab is compact',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'xmas-rose');await page.goto(URL017);
 await page.evaluate(()=>{tab='more';render()});await expect(page.locator('.bloom-theme-card')).toHaveCount(0);
 await page.click('#tile-theme');await expect(page.locator('.bloom-theme-card')).toHaveCount(8);
 await page.getByRole('option',{name:/Sage Garden/}).click();await expect(page.locator('.bloom-theme-card')).toHaveCount(8);await expect(page.locator('#tile-theme')).toContainText('Sage Garden');
 const max={appts:2,me:1.7,lists:1.9,more:1.4};
 for(const th of ['blossom','xmas-rose'])for(const t in max){await page.evaluate(([a,b])=>{setBloomTheme(a);themesOpen=false;meOpen=null;openCat=null;tab=b;render()},[th,t]);
  expect(await page.evaluate(()=>document.body.scrollHeight/844),th+' '+t).toBeLessThan(max[t]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)}
});

test('quick-add categories still add and remove shopping',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 await page.evaluate(()=>{tab='lists';curList='groc';render()});await expect(page.locator('.cat-tile')).toHaveCount(12);
 await page.getByRole('button',{name:/Bakery/}).click();await page.locator('.cat-items').getByText('Bread',{exact:true}).click();
 expect(await page.evaluate(()=>S.lists[0].items.map(i=>i.t))).toEqual(['Bread']);
 await page.locator('.cat-items').getByText('✓ Bread',{exact:true}).click();expect(await page.evaluate(()=>S.lists[0].items.length)).toBe(0);
});

test('tile labels fit and light-theme cards keep to three surfaces',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 for(const t of ['today','me','more']){await page.evaluate(x=>{tab=x;render()},t);
  expect(await page.locator('.home-tile b,.home-tile small').evaluateAll(e=>e.filter(x=>x.scrollWidth>x.clientWidth+1||(x.tagName==='B'&&x.getClientRects()[0].height>24)).map(x=>x.textContent)),t).toEqual([])}
 for(const th of ['blossom','lavender','sage','peach','xmas-rose','xmas-enchanted']){
  const n=await page.evaluate(x=>{setBloomTheme(x);const c=new Set();for(const t of ['today','appts','me','lists','more']){tab=t;render();document.querySelectorAll('#app .card:not(.bg-verse):not(.bg-calendar)').forEach(e=>c.add(getComputedStyle(e).backgroundColor+getComputedStyle(e).backgroundImage))}return c.size},th);
  expect(n,th).toBeLessThanOrEqual(3)}
});

test('she can write a note straight onto Home, and notes come first in More',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'xmas-rose');await page.goto(URL017);
 for(const t of ['One','Two','Three','Four','<i>Five</i>']){await page.fill('#hn-in',t);await page.press('#hn-in','Enter');await expect(page.locator('#hn-in')).toHaveValue('')}
 await page.press('#hn-in','Enter');
 await expect(page.locator('.home-note')).toHaveCount(4);await expect(page.locator('.home-note').first()).toContainText('<i>Five</i>');
 await expect(page.locator('#hn-in')).toBeFocused();
 await page.reload();expect(await page.evaluate(()=>S.notes.length)).toBe(5);
 await page.getByRole('button',{name:'All notes',exact:true}).click();
 const y=q=>page.locator(q).evaluate(e=>e.getBoundingClientRect().top);
 expect(await y('#more-notes')).toBeLessThan(await y('.rt-card'));await expect(page.locator('#more-notes')).toContainText('One');
});

for(const motion of ['reduce','no-preference'])test(`a note marked done leaves both Home and the notes list (${motion})`,async({page})=>{
 await page.setViewportSize({width:390,height:844});await seeded(page,'blossom');
 await page.addInitScript(()=>{const d=new Date();localStorage.setItem('myday-opening-day',d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate())});
 await page.emulateMedia({reducedMotion:motion});await page.goto(URL017);
 await page.evaluate(()=>{S.notes=[{id:'a',text:'Ring the clinic',color:'#fff3a8',pin:true,img:''},{id:'b',text:'Buy wipes',color:'#ffd1dc',pin:false,img:''},{id:'c',text:'Old finished',color:'#ffd1dc',pin:false,img:'',done:true}];tab='today';render();save()});
 await expect(page.locator('.home-note')).toHaveCount(2);
 await page.getByRole('button',{name:'Mark done: Ring the clinic'}).click();
 await expect(page.locator('.home-note')).toHaveCount(1);
 await page.evaluate(()=>{tab='more';render()});
 await expect(page.locator('.notes .note')).toHaveCount(1);await expect(page.locator('.notes')).not.toContainText('Ring the clinic');
 await page.locator('.notes').getByRole('button',{name:'Mark done: Buy wipes'}).click();
 await expect(page.locator('.notes .note')).toHaveCount(0);
 await page.reload();await page.evaluate(()=>{tab='more';render()});
 await expect(page.locator('.notes .note')).toHaveCount(0);await expect(page.locator('.done-notes summary')).toContainText('(3)');
 await page.locator('.done-notes summary').click();
 await page.locator('.done-notes .row',{hasText:'Old finished'}).getByText('Restore').click();
 await expect(page.locator('.notes .note')).toHaveCount(1);
 await page.getByText('Delete completed notes').click();expect(await page.evaluate(()=>S.notes.map(n=>n.id))).toEqual(['c']);
 await page.locator('#toast').getByText('Undo').click();expect(await page.evaluate(()=>S.notes.length)).toBe(3);
});

/* —— xmas-019: inspected in all eight themes —— */
const lum=`(c=>{const v=c.match(/[\\d.]+/g).map(Number);const k=c.startsWith('color')?1:255;const f=x=>{x/=k;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(v[0])+.7152*f(v[1])+.0722*f(v[2])})`;
test('dark themes keep their own colours and have no bright list tiles',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'xmas-midnight');await page.goto(URL017);
 const pri=()=>page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--pri').trim().toLowerCase());
 expect(await pri()).toBe('#e7c47a');
 await page.evaluate(()=>{S.lists.push({id:'b',name:'Baby',emoji:'🍼',items:[]});setBloomTheme('midnight');tab='lists';curList='groc';render()});
 expect(await pri()).toBe('#e09aba');
 expect(await page.evaluate(l=>eval(l)(getComputedStyle(document.querySelector('.myday-list-tile')).backgroundColor),lum)).toBeLessThan(.2);
});
test('the verse in My faith is readable in light themes',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 for(const th of ['blossom','lavender','sage','peach','xmas-rose','xmas-enchanted']){
  const L=await page.evaluate(([t,l])=>{setBloomTheme(t);tab='me';meSection='faith';render();return eval(l)(getComputedStyle(document.querySelector('#app .bloom-home-verse p')).color)},[th,lum]);
  expect(L,th).toBeLessThan(.12)}
});
test('short pages are filled to the bottom and buttons are readable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'midnight');await page.goto(URL017);
 for(const th of ['midnight','xmas-midnight','blossom']){
  const r=await page.evaluate(t=>{setBloomTheme(t);tab='me';meSection='moments';render();return document.body.getBoundingClientRect().height},th);expect(r).toBeGreaterThanOrEqual(844)}
 for(const th of ['blossom','lavender','sage','peach','xmas-rose','xmas-enchanted']){
  const c=await page.evaluate(([t,l])=>{setBloomTheme(t);tab='today';meSection='home';render();const L=eval(l),b=document.querySelector('.bg-today-tasks .btn');return 1.05/(L(getComputedStyle(b).backgroundColor)+.05)},[th,lum]);
  expect(c,th).toBeGreaterThanOrEqual(4.5)}
});
test('small phones and extra-large words do not spill over',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await seeded(page,'blossom');await page.goto(URL017);
 for(const [w,size] of [[320,'m'],[390,'xl']]){await page.setViewportSize({width:w,height:844});
  await page.evaluate(s=>{S.settings.size=s;tab='appts';render();apptModal()},size);
  expect(await page.locator('#atm').evaluate(e=>e.getBoundingClientRect().right<=innerWidth)).toBe(true);
  await page.evaluate(()=>{closeModal();tab='me';meSection='home';render()});
  if(size==='m')expect(await page.getByRole('button',{name:'Overwhelmed',exact:true}).evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)}
});
