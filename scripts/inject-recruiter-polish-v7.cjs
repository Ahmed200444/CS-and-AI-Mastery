'use strict';
// Adds the recruiter polish v7 layer (one stylesheet + one deferred script) to the home page and
// every course page, directly after the pro-polish-v6 layer. Idempotent: earlier v7 tags are removed first.
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const V='20260822-v567&polish=20261212-v7';
const pages=['index.html'].concat(fs.readdirSync(path.join(root,'courses')).filter(f=>f.endsWith('.html')).map(f=>'courses/'+f));
let changed=0;
for(const rel of pages){
  const file=path.join(root,rel);
  let html=fs.readFileSync(file,'utf8');
  html=html.replace(/\n?<link\b[^>]*recruiter-polish-v7\.css[^>]*>/g,'').replace(/\n?<script\b[^>]*recruiter-polish-v7\.js[^>]*><\/script>/g,'');
  const m=html.match(/<script\b[^>]*src="([^"]*)pro-polish-v6\.js[^"]*"[^>]*><\/script>/);
  if(!m)throw new Error(rel+': pro-polish-v6.js tag not found; v7 must load after it');
  const prefix=m[1];
  const tags=`\n<link rel="stylesheet" href="${prefix}recruiter-polish-v7.css?v=${V}">\n<script src="${prefix}recruiter-polish-v7.js?v=${V}" defer></script>`;
  html=html.replace(m[0],m[0]+tags);
  fs.writeFileSync(file,html);changed++;
}
console.log('Recruiter polish v7 injected into '+changed+' pages.');
