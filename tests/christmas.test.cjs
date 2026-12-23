const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('bloom-flower.css','utf8'),flower=fs.readFileSync('bloom-flower.js','utf8'),snow=fs.readFileSync('bloom-snow.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');

test('build markers match and every file the page needs is kept offline',()=>{
 assert.ok(html.includes('content="flower-020"'));
 assert.ok(sw.includes("CACHE=PREFIX+'020'"));
 const kept=sw.match(/FILES=\[(.*?)\]/)[1];
 for(const f of ['bloom-flower.css','bloom-flower.js','bloom-icons.js','bloom-snow.js','my-day-v11.js'])assert.ok(html.includes(f)&&kept.includes(`'${f}'`),f);
 for(const m of css.matchAll(/url\((fonts\/[^)]+)\)/g)){assert.ok(kept.includes(`'${m[1]}'`),m[1]);assert.ok(fs.existsSync(m[1]))}
 for(const f of kept.split(',').map(x=>x.replace(/'/g,'')))if(f!=='./')assert.ok(fs.existsSync(f),f);
});

test('each Christmas look has its own prayer band colour',()=>{
 const band=t=>css.match(new RegExp('data-theme='+t+'\\]\\{[^}]*--band:(#\\w+)'))[1];
 assert.equal(new Set(['xmas-rose','xmas-enchanted','xmas-midnight'].map(band)).size,3);
});

test('Calm mode clears seasonal nodes and stops the snow',()=>{
 assert.ok(html.includes('function clearXmasFxNodes'));
 assert.ok(html.includes('replaceChildren'));
 assert.ok(snow.includes('xmasFxOn()'));
});

test('eight themes registered including seasonal trio',()=>{
 for(const id of ['blossom','lavender','sage','peach','midnight','xmas-rose','xmas-enchanted','xmas-midnight']){
  assert.ok(html.includes(`'${id}'`)||html.includes(`${id}:`),id);
 }
 assert.ok(html.includes('Seasonal Collection'));
 for(const t of ['lavender','sage','peach','midnight','xmas-rose','xmas-enchanted','xmas-midnight'])assert.ok(css.includes('data-theme='+t),t);
});

test('decorations are drawn, not emoji',()=>{
 assert.ok(html.includes('id="xa-snow"'));
 assert.ok(css.includes('.xa-flake'));
 assert.ok(!/\p{Extended_Pictographic}/u.test(snow));
});

test('seasonal effects toggle and reduced-motion hooks exist',()=>{
 assert.ok(html.includes('function setXmasFx'));
 assert.ok(html.includes('xmasFx'));
 assert.ok(css.includes('xmas-fx-paused'));
 assert.ok(html.includes("xmas-fx-paused"));
 assert.ok(css.includes('prefers-reduced-motion:reduce'));
});

test('Christmas countdown boundaries',()=>{
 const extract=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
 const ctx=vm.createContext({});
 vm.runInContext(
  'const pad=n=>String(n).padStart(2,"0");'+
  'const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());'+
  'const pd=s=>{const a=s.split("-").map(Number);return new Date(a[0],a[1]-1,a[2])};'+
  extract('function christmasCountdown(day){','function xmasCountdownCard(){')+
  ';globalThis.christmasCountdown=christmasCountdown',
  ctx
 );
 const day=ctx.christmasCountdown('2026-12-25');
 assert.equal(day.title,'Merry Christmas');
 const before=ctx.christmasCountdown('2026-12-24');
 assert.equal(before.n,'1');
 assert.match(before.title,/1 day until Christmas/);
 const after=ctx.christmasCountdown('2026-12-26');
 assert.ok(Number(after.n)>300);
 assert.match(after.title,/memories/i);
});

test('reduced motion is respected',()=>{
 assert.ok(html.includes('prefers-reduced-motion: reduce'));
 assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'));
 assert.ok(snow.includes('!reduceMotion'));
});

test('gift list helpers sanitize and groceries stay permanent',()=>{
 assert.ok(html.includes('function vXmasGifts'));
 assert.ok(html.includes("curList==='xmasgifts'"));
 assert.ok(html.includes('safeGiftText'));
 assert.ok(html.includes("curList==='groc'")&&html.includes('Groceries stays in My Day'));
 assert.ok(html.includes("l.id!=='groc'?`<button class=\"a-del\" onclick=\"delList()\">"));
});

test('storage key and security helpers preserved',()=>{
 assert.ok(html.includes("const KEY='myday-v1'"));
 assert.ok(html.includes('safeNoteColor'));
 assert.ok(html.includes('safeNoteImg'));
 assert.ok(html.includes('ensureGroceries'));
 assert.ok(html.includes('xmasGifts'));
});

test('lights and settling snow belong to Midnight Christmas only',()=>{
 assert.ok(snow.includes("bloomThemeId()==='xmas-midnight'"));
});
