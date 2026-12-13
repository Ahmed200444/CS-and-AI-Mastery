(function(){
'use strict';
// Recruiter polish v7 — decorative layer only. It adds a background layer to the dashboard hero,
// a cursor spotlight on dashboard cards and a gentle tilt on the hero code card. It never reads or
// writes stored progress, never changes routes or ids, and does nothing when reduced motion is on.
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');
var finePointer=window.matchMedia&&window.matchMedia('(hover: hover) and (pointer: fine)');
function calm(){return !!(reduce&&reduce.matches);}
function fine(){return !!(finePointer&&finePointer.matches);}

function el(tag,cls){var n=document.createElement(tag);if(cls)n.className=cls;return n;}

function decorateHero(){
  var heroes=document.querySelectorAll('.av4-hero');
  for(var i=0;i<heroes.length;i++){
    var hero=heroes[i];
    if(hero.querySelector(':scope > .v7-hero-fx'))continue;
    var fx=el('div','v7-hero-fx');fx.setAttribute('aria-hidden','true');
    fx.appendChild(el('span','v7-grid'));
    fx.appendChild(el('span','v7-orb o1'));
    fx.appendChild(el('span','v7-orb o2'));
    hero.insertBefore(fx,hero.firstChild);
  }
}

var CARD='.av4-stat,.av4-path-card,.av4-mini-course';
function spot(card){
  var s=card.querySelector(':scope > .v7-spot');
  if(!s){s=el('span','v7-spot');s.setAttribute('aria-hidden','true');card.appendChild(s);}
  return s;
}
var pending=null,frame=0;
function onMove(e){
  if(calm()||!fine())return;
  var t=e.target&&e.target.closest?e.target.closest(CARD):null;
  if(t){pending={card:t,x:e.clientX,y:e.clientY};}
  var art=e.target&&e.target.closest?e.target.closest('.av4-hero-art'):null;
  if(art){pending=pending||{};pending.art=art;pending.ax=e.clientX;pending.ay=e.clientY;}
  if(!frame)frame=requestAnimationFrame(apply);
}
function apply(){
  frame=0;var p=pending;pending=null;if(!p)return;
  if(p.card){
    spot(p.card);
    var r=p.card.getBoundingClientRect();
    p.card.style.setProperty('--v7x',Math.round(p.x-r.left)+'px');
    p.card.style.setProperty('--v7y',Math.round(p.y-r.top)+'px');
  }
  if(p.art){
    var code=p.art.querySelector('.av4-code-visual');
    if(code){
      var a=p.art.getBoundingClientRect();
      var rx=((p.ay-a.top)/a.height-.5)*-6, ry=((p.ax-a.left)/a.width-.5)*8;
      code.style.transform='perspective(800px) rotateX('+rx.toFixed(2)+'deg) rotateY('+ry.toFixed(2)+'deg)';
    }
  }
}
function onLeave(e){
  var art=e.target&&e.target.closest?e.target.closest('.av4-hero-art'):null;
  if(art&&!art.contains(e.relatedTarget)){var code=art.querySelector('.av4-code-visual');if(code)code.style.transform='';}
}

var queued=false;
function schedule(){if(queued)return;queued=true;requestAnimationFrame(function(){queued=false;decorateHero();});}

function boot(){
  decorateHero();
  document.addEventListener('pointermove',onMove,{passive:true});
  document.addEventListener('pointerout',onLeave,{passive:true});
  // The dashboard is re-rendered by earlier scripts; re-add the hero layer when that happens.
  var root=document.getElementById('hub');
  if(root&&window.MutationObserver)new MutationObserver(function(rs){for(var i=0;i<rs.length;i++){if(rs[i].addedNodes.length){schedule();return;}}}).observe(root,{childList:true,subtree:true});
  if(reduce&&reduce.addEventListener)reduce.addEventListener('change',function(){if(calm()){var c=document.querySelectorAll('.av4-code-visual');for(var i=0;i<c.length;i++)c[i].style.transform='';}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
