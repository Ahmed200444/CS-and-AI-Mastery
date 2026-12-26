(function(){
'use strict';
// Dashboard hero: a real exercise from the Python course ("Word frequency"), shown as a notebook
// cell with the code going in and the result coming out. The output is what this code returns.

var EXERCISE=''+
  '<div class="av4-code-visual lab-cell">'+
    '<div class="lab-cell-head"><strong>Word frequency</strong><span>Python exercise</span></div>'+
    '<p class="lab-cell-task">Return a dict mapping each word in a string to its count.</p>'+
    '<div class="lab-cell-row"><span class="lab-cell-gutter">In</span><pre><code>'+
      '<b>def</b> word_count(text):\n'+
      '    count = {}\n'+
      '    <b>for</b> w <b>in</b> text.split():\n'+
      '        count[w] = count.get(w, 0) + 1\n'+
      '    <b>return</b> count\n\n'+
      'word_count(<i>"to be or not to be"</i>)'+
    '</code></pre></div>'+
    '<div class="lab-cell-row lab-cell-out"><span class="lab-cell-gutter">Out</span><pre><code>'+
      '{\'to\': 2, \'be\': 2, \'or\': 1, \'not\': 1}'+
    '</code></pre></div>'+
    '<a class="lab-cell-link" href="courses/python.html">Open the Python course</a>'+
  '</div>';

function decorateHero(){
  var hero=document.querySelector('#hub .av4-hero');
  if(!hero)return false;
  var row=hero.querySelector('.av4-hero-row');
  if(row&&row.firstElementChild)row.firstElementChild.classList.add('av4-hero-copy');
  var art=hero.querySelector('.av4-hero-art');
  if(!art)return false;
  if(art.querySelector('.av4-code-visual'))return true;
  art.innerHTML=EXERCISE;
  return true;
}

function boot(){
  if(!document.getElementById('hub'))return;
  decorateHero();
  var tries=0;
  var timer=setInterval(function(){tries++;if(decorateHero()||tries>20)clearInterval(timer);},100);
  var observer=new MutationObserver(function(records){if(records.some(function(r){return r.addedNodes&&r.addedNodes.length;}))decorateHero();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
