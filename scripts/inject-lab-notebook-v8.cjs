'use strict';
// Adds the lab notebook v8 layer to the home page and every course page, directly after the v7 layer,
// and refreshes the version of the scripts changed with it. Safe to run again: earlier v8 tags are removed first.
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const V='20260822-v567&lab=20261226-v8',UI='ui=20261226-v8';
const CHANGED=['adaptive-v4-live.js','hero-polish.js','course-theme-toggle.js','course-practice-routing.js','course-project-workspace.js','evergreen-learning-engine.js','evergreen-review-navigation.js','catalog-recovery.js'];
// Inline scripts were moved to numbered files; all of them carry the theme label, so refresh them together.
const REFS=CHANGED.map(f=>f.replace(/\./g,'\\.')).concat('runtime-inline/[\\w-]+\\.js');
const pages=['index.html'].concat(fs.readdirSync(path.join(root,'courses')).filter(f=>f.endsWith('.html')).map(f=>'courses/'+f));
for(const rel of pages){
  const file=path.join(root,rel);
  let html=fs.readFileSync(file,'utf8');
  html=html.replace(/\n?<link\b[^>]*lab-notebook-v8\.css[^>]*>/g,'').replace(/\n?<script\b[^>]*lab-notebook-v8\.js[^>]*><\/script>/g,'');
  const m=html.match(/<script\b[^>]*src="([^"]*)recruiter-polish-v7\.js[^"]*"[^>]*><\/script>/);
  if(!m)throw new Error(rel+': recruiter-polish-v7.js tag not found; v8 must load after it');
  html=html.replace(m[0],()=>m[0]+`\n<link rel="stylesheet" href="${m[1]}lab-notebook-v8.css?v=${V}">\n<script src="${m[1]}lab-notebook-v8.js?v=${V}" defer></script>`);
  for(const name of REFS){
    const ref=new RegExp('(src="[^"?]*/'+name+')(?:\\?([^"]*))?"','g');
    html=html.replace(ref,(all,src,query)=>{
      const parts=(query||'').split('&').filter(p=>p&&p!==UI);
      return src+'?'+parts.concat(UI).join('&')+'"';
    });
  }
  fs.writeFileSync(file,html);
}
console.log('Lab notebook v8 linked on '+pages.length+' pages.');
