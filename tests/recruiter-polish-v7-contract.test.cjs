// Recruiter polish v7 contract: the visual layer is on the home page and every course page exactly once,
// loads after pro-polish-v6, never touches stored progress or injects HTML strings, and respects reduced motion.
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const css=read('assets/recruiter-polish-v7.css'),js=read('assets/recruiter-polish-v7.js');
const count=(s,re)=>(s.match(re)||[]).length;
const pages=['index.html'].concat(fs.readdirSync(path.join(root,'courses')).filter(f=>f.endsWith('.html')).map(f=>'courses/'+f));
for(const p of pages){
  const h=read(p);
  assert.strictEqual(count(h,/<link\b[^>]*recruiter-polish-v7\.css/g),1,p+': v7 css must be linked exactly once');
  assert.strictEqual(count(h,/<script\b[^>]*recruiter-polish-v7\.js/g),1,p+': v7 js must be loaded exactly once');
  assert(h.indexOf('recruiter-polish-v7.css')>h.indexOf('pro-polish-v6.css'),p+': v7 must load after pro-polish-v6');
}
assert(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(js),'v7 js must not touch browser storage');
assert(!/\beval\(|new Function|document\.write\(|innerHTML|outerHTML|insertAdjacentHTML/.test(js),'v7 js must not inject HTML strings');
assert(!/\bid\s*=|setAttribute\(\s*['"]id['"]/.test(js),'v7 js must not create element ids');
assert(/prefers-reduced-motion/.test(css)&&/prefers-reduced-motion/.test(js),'reduced motion must be respected in CSS and JS');
assert(!/@import|url\(\s*['"]?https?:/.test(css),'v7 css must not load remote resources');
assert(/main\.wrap\{min-width:0\}/.test(css),'course workspace keeps min-width:0');
console.log('Recruiter polish v7 contract: PASS across '+pages.length+' pages.');
