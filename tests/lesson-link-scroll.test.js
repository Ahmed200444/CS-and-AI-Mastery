// A link such as courses/python.html#py-loops must still show that lesson after the course scripts have rebuilt
// the page above it, and must let go as soon as the learner scrolls, taps, types or moves the page any other way.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'../assets/progress-resume.js'),'utf8');

function openLink(hash){
  let now=0,seq=0;const jobs=new Map(),events={};
  const page={y:0,above:1200,height:9000,view:800};
  const add=(fn,ms,every)=>{const id=++seq;jobs.set(id,{fn,at:now+ms,every});return id;};
  const lesson={tagName:'DETAILS',id:'',open:false,isConnected:true,
    getAttribute:n=>n==='data-lesson'?'target':null,
    querySelector:s=>s==='.title'?{textContent:'Target'}:s==='[data-complete]'?{checked:false}:null,
    getBoundingClientRect:()=>({top:page.above-page.y}),
    scrollIntoView(){page.y=Math.max(0,Math.min(page.above,page.height-page.view));},closest(){return this;}};
  const on=(type,fn)=>{(events[type]=events[type]||new Set()).add(fn);},off=(type,fn)=>{if(events[type])events[type].delete(fn);};
  const document={readyState:'complete',body:{},head:{appendChild(){}},documentElement:{get scrollHeight(){return page.height;}},title:'T',
    getElementById:id=>id==='course-page-meta'?{textContent:'{"id":"demo"}'}:null,
    querySelector:()=>null,querySelectorAll:s=>s==='[data-lesson]'?[lesson]:[],
    createElement:()=>({setAttribute(){},appendChild(){}}),addEventListener(){}};
  const location={pathname:'/courses/demo.html',hash};
  const window={addEventListener:on,removeEventListener:off,dispatchEvent(){},location,get scrollY(){return page.y;}};
  class FakeDate extends Date{static now(){return now;}}
  vm.runInNewContext(source,{window,document,location,history:{replaceState(){}},console,Date:FakeDate,
    localStorage:{getItem:()=>null,setItem(){}},MutationObserver:function(){this.observe=()=>{};},CustomEvent:function(){},
    setTimeout:(f,ms)=>add(f,ms||0),clearTimeout:id=>jobs.delete(id),setInterval:(f,ms)=>add(f,ms,ms),clearInterval:id=>jobs.delete(id)});
  const run=ms=>{const end=now+ms;for(;;){const next=[...jobs].filter(([,j])=>j.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;
    const [id,j]=next;now=j.at;if(j.every)j.at+=j.every;else jobs.delete(id);j.fn();}now=end;};
  const fire=type=>[...(events[type]||[])].forEach(fn=>fn({type}));
  return{page,lesson,run,fire,top:()=>page.above-page.y,pending:()=>jobs.size,listeners:()=>['wheel','touchstart','pointerdown','mousedown','keydown'].reduce((n,t)=>n+(events[t]?events[t].size:0),0)};
}

{ // The page grows above the lesson several times after landing.
  const p=openLink('#target');p.run(200);
  assert(p.lesson.open,'lesson opens');assert.strictEqual(p.top(),0,'lands on the lesson');
  for(const grow of [1800,600,2400]){p.page.above+=grow;p.page.height+=grow;p.run(1200);assert.strictEqual(p.top(),0,'stays on the lesson after the page grows by '+grow);}
  p.run(20000);assert.strictEqual(p.pending(),0,'stops checking once the page is quiet');assert.strictEqual(p.listeners(),0,'removes its listeners');
}
{ // The page is too short at first, so the lesson only becomes reachable later.
  const p=openLink('#target');p.page.height=1000;p.run(300);assert(p.top()>0);
  p.page.height=9000;p.run(300);assert.strictEqual(p.top(),0,'reaches the lesson when the page is long enough');
}
for(const type of ['wheel','touchstart','pointerdown','mousedown','keydown']){
  const p=openLink('#target');p.run(300);p.fire(type);p.page.y=100;p.page.above+=500;p.page.height+=500;p.run(3000);
  assert.strictEqual(p.page.y,100,type+' hands control back to the learner');
}
{ // Scrolling that sends no input event, e.g. from a screen reader or the scroll bar.
  const p=openLink('#target');p.run(300);p.page.y=50;p.run(3000);assert.strictEqual(p.page.y,50,'other scrolling is never undone');
}
{ // A page that never settles must not hold the learner forever.
  const p=openLink('#target');for(let i=0;i<40;i++){p.page.above+=50;p.page.height+=50;p.run(500);}assert.strictEqual(p.pending(),0,'gives up after a fixed time');
}
{ const p=openLink('');p.run(3000);assert.strictEqual(p.page.y,0,'no lesson in the address: no scrolling'); }
console.log('Lesson link scroll contract: PASS.');
