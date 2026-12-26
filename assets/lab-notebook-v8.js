(function(){
'use strict';
// Lab notebook v8: draws one line-icon set in place of the emoji stored in the course data.
// It only changes the known icon slots below. No storage, routes, ids or lesson text are touched.
var SPRITE=(document.currentScript&&document.currentScript.src||'assets/lab-notebook-v8.js').replace(/lab-notebook-v8\.js.*$/,'lab-icons-v8.svg');
var SLOTS='.hero-icon,.scr-icon,.hcb-icon,.hub-card-icon,.hub-career-icon,.cx-card-icon';
// Slots that sometimes hold a number or words: drawn only when the whole text is a known symbol.
var MAYBE='.cx-hero div,.fsp-stage-badge,#themeicon';
var FALLBACK='file-text';
var ICONS={"🐍":"square-terminal","🧮":"binary","🧩":"puzzle","🧱":"boxes","🔀":"git-branch","🐧":"terminal","🗄":"table-2","🗃":"database","🔌":"plug","⚙":"server","🐛":"bug","✅":"circle-check","🌐":"globe","🏗":"network","🧠":"brain","🎨":"image","💬":"message-square-text","📚":"library","🕹":"workflow","🐳":"container","🤗":"package-open","🖥":"cpu","🕸":"waypoints","⚡":"braces","🚀":"rocket","☸":"ship-wheel","☁":"cloud","🔁":"refresh-cw","🔧":"wrench","📊":"chart-column","🛢":"cylinder","🛡":"shield","🧰":"briefcase","🤖":"bot","📈":"chart-line","📐":"ruler","👁":"eye","📝":"notebook-pen","🎭":"swords","🧬":"dna","🌫":"waves","✍":"pen-line","🔥":"flame","🔶":"shapes","🎯":"target","🏆":"award","📄":"file-text","🏢":"building-2","🤝":"handshake","♟":"crown","🗺":"layers","⌂":"house","▦":"layout-grid","🔎":"search","⌘":"notebook-text","💼":"briefcase-business","🎓":"graduation-cap","🧪":"flask-conical","🌱":"sprout","🔒":"lock","🌙":"moon","☀":"sun","▤":"table-2","▶":"square-terminal","◈":"route"};
var SVG='http://www.w3.org/2000/svg';

function iconName(text){
  var key=String(text||'').replace(/\uFE0F/g,'').trim();
  return ICONS[key]||'';
}
function draw(name){
  var svg=document.createElementNS(SVG,'svg'),use=document.createElementNS(SVG,'use');
  svg.setAttribute('class','lab-i');svg.setAttribute('aria-hidden','true');
  use.setAttribute('href',SPRITE+'#'+name);svg.appendChild(use);
  return svg;
}
function fill(selector,fallback){
  var slots=document.querySelectorAll(selector);
  for(var i=0;i<slots.length;i++){
    var slot=slots[i];
    if(slot.firstElementChild){if(slot.querySelector(':scope > svg'))slot.setAttribute('data-lab-icon','');continue;}
    var name=iconName(slot.textContent)||fallback;
    if(!name)continue;
    slot.textContent='';slot.appendChild(draw(name));
    slot.setAttribute('data-lab-icon',name);
  }
}
function swap(){fill(SLOTS,FALLBACK);fill(MAYBE,'');}

var queued=false;
function schedule(){if(queued)return;queued=true;requestAnimationFrame(function(){queued=false;swap();});}
function boot(){
  swap();
  new MutationObserver(function(records){
    if(records.some(function(r){return r.addedNodes.length;}))schedule();
  }).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
