'use strict';
// The v8 layer loads once, last, on every page; stays flat; and covers every course icon.
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const count=(s,re)=>(s.match(re)||[]).length;
const pages=['index.html'].concat(fs.readdirSync(path.join(root,'courses')).filter(f=>f.endsWith('.html')).map(f=>'courses/'+f));
for(const p of pages){
  const h=read(p);
  assert.strictEqual(count(h,/<link\b[^>]*lab-notebook-v8\.css/g),1,p+': v8 css must be linked exactly once');
  assert.strictEqual(count(h,/<script\b[^>]*lab-notebook-v8\.js/g),1,p+': v8 js must be loaded exactly once');
  assert(h.indexOf('lab-notebook-v8.css')>h.indexOf('recruiter-polish-v7.css'),p+': v8 must load after v7');
}
const css=read('assets/lab-notebook-v8.css'),js=read('assets/lab-notebook-v8.js'),sprite=read('assets/lab-icons-v8.svg');
assert(!/url\(\s*['"]?https?:|@import/.test(css),'v8 css must not load remote resources');
assert(!/radial-gradient|@keyframes|text-transform:uppercase/.test(css),'v8 css must stay flat and still');
assert(/prefers-reduced-motion/.test(css),'reduced motion must be respected');
for(const m of css.matchAll(/url\("(fonts\/[^"]+)"\)/g))assert(fs.existsSync(path.join(root,'assets',m[1])),m[1]+' is missing');
assert(!/localStorage|sessionStorage|document\.cookie|innerHTML|\beval\(/.test(js),'v8 js must not touch storage or inject HTML strings');

const icons=JSON.parse(js.match(/var ICONS=(\{.*?\});/)[1]);
const ids=new Set([...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(m=>m[1]));
for(const [emoji,name] of Object.entries(icons))assert(ids.has(name),emoji+': icon "'+name+'" is not in the sprite');
const catalog=JSON.parse(read('index.html').match(/id="csai-inline-catalog-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
for(const c of catalog.courses)assert(icons[c.icon.replace(/\uFE0F/g,'')],c.id+': no line icon for '+c.icon);
for(const f of ['assets/adaptive-v4-live.js','assets/hero-polish.js']){
  assert(!/[\u{1F300}-\u{1FAFF}]/u.test(read(f)),f+' must not use emoji icons');
  for(const m of read(f).matchAll(/lab-icons-v8\.svg#([\w-]+)/g))assert(ids.has(m[1]),m[1]+' is not in the sprite');
}
console.log('lab-notebook-v8 contract: OK ('+pages.length+' pages, '+catalog.courses.length+' course icons)');
