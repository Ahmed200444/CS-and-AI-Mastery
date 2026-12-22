// Python & ML workshop contract: every mapped concept has a working lab or diagram and real lesson links, the
// timeline is 120 minutes, the page reuses the shared runner, and existing course data is untouched.
const fs=require('fs'),path=require('path'),assert=require('assert'),{pathToFileURL}=require('url'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'..'),base=path.join(root,'assets/python-ml-workshop'),src=path.join(base,'src');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const load=rel=>import(pathToFileURL(path.join(src,rel)).href);
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const count=(s,re)=>(s.match(re)||[]).length;
const LABS=['types-lab','loop-trace','vector-lab','mask-lab','missing-groupby-lab','plot-lab','split-lab','fit-lab','linreg-lab','logreg-lab','knn-lab','scaling-leak-lab','compare-lab','practice-lab'];
const COURSES=['ai-ml','python','data-science','practical-math-ml'];

// Unit tests for the ML library, labs (mounted in a fake DOM), progress store and lesson content.
const unit=walk(path.join(base,'tests')).filter(f=>f.endsWith('.test.mjs'));
assert(unit.length>=8,'workshop unit tests are missing');
execFileSync(process.execPath,['--test',...unit],{cwd:base,stdio:['ignore','pipe','inherit'],maxBuffer:1<<26});

(async()=>{
  const {modules:raw,timeline}=await load('content/index.js');
  const modules=Array.isArray(raw)?raw:Object.values(raw);
  const coverage=(await load('content/coverage.js')).default;
  const {labs}=await load('labs/registry.js');
  const {diagrams}=await load('diagrams/index.js');
  const data=JSON.parse(read('assets/coursedata-source.json'));
  const lessonIds=new Set(data.flatMap(c=>c.lessons.map(l=>c.id+'#'+l.id)));
  const checkLink=(l,where)=>assert(lessonIds.has(l.course+'#'+l.lesson),`${where}: no lesson ${l.course}#${l.lesson}`);

  // Timeline
  const byId=new Map(modules.map(m=>[m.id,m]));
  const minutes=timeline.map(e=>typeof e==='string'?byId.get(e).minutes:(e.minutes??byId.get(e.id).minutes));
  assert.strictEqual(minutes.reduce((a,b)=>a+b,0),120,'timeline must total 120 minutes');

  // Labs, diagrams, quizzes, links
  assert.deepStrictEqual(Object.keys(labs).sort(),[...LABS].sort(),'lab registry');
  const used=modules.flatMap(m=>m.blocks.filter(b=>b.type==='lab').map(b=>b.labId));
  assert.deepStrictEqual([...used].sort(),[...LABS].sort(),'each lab is used exactly once');
  for(const id of LABS){const mod=await labs[id].load();assert.strictEqual(typeof mod.mount,'function',id+' has mount()');}
  for(const m of modules){
    for(const b of m.blocks){
      if(b.type==='diagram'){assert(diagrams[b.name],m.id+': diagram '+b.name);assert(b.alt&&b.alt.length>20,m.id+'/'+b.id+': text description');}
      if(b.type==='links')b.items.forEach(i=>checkLink(i,m.id));
      if(b.type==='quiz')for(const q of b.questions){assert(Number.isInteger(q.answer)&&q.choices[q.answer]!==undefined,m.id+': quiz answer');assert(q.explain&&q.explain.length>20,m.id+': quiz explanation');}
    }
    if(m.id!=='welcome')assert(m.blocks.some(b=>b.type==='quiz'),m.id+' needs a checkpoint quiz');
  }

  // Coverage map is complete and true
  assert(coverage.length>=21,'coverage map lost a concept');
  for(const c of coverage){
    assert(byId.has(c.module),c.concept+': module');
    const blocks=byId.get(c.module).blocks;
    for(const l of c.labs)assert(blocks.some(b=>b.type==='lab'&&b.labId===l),`${c.concept}: ${l} is not in ${c.module}`);
    if(c.diagram)assert(blocks.some(b=>b.type==='diagram'&&b.name===c.diagram),`${c.concept}: diagram ${c.diagram} is not in ${c.module}`);
    assert(c.labs.length||c.diagram||c.feature,c.concept+': nothing to practise with');
    c.lessons.forEach(l=>checkLink(l,c.concept));
  }
  assert.deepStrictEqual(LABS.filter(l=>!coverage.some(c=>c.labs.includes(l))),[],'every lab is in the coverage map');

  // Code safety and isolation
  for(const f of walk(src)){
    const s=fs.readFileSync(f,'utf8'),n=path.relative(root,f);
    if(f.endsWith('.js')){
      assert(!/\beval\(|new Function|document\.write\(|innerHTML|outerHTML|insertAdjacentHTML/.test(s),n+': no HTML or code injection');
      assert(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(s),n+': no external URLs');
      assert(!/loadPyodide|new Worker\(|pyodide/i.test(s),n+': must reuse the shared runner');
      if(!/(?:store|theme)\.js$/.test(f))assert(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(s),n+': storage only through store.js and theme.js');
    }
    if(f.endsWith('.css')){
      assert(!/@import|url\(/.test(s),n+': no remote resources');
      const flat=s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g,'');
      for(const m of flat.matchAll(/([^{}]+)\{/g)){const sel=m[1].trim();if(sel.startsWith('@'))continue;for(const part of sel.split(/,(?![^(]*\))/))assert(/\.pmw\b/.test(part),`${n}: unscoped selector "${part.trim()}"`);}
    }
  }
  const store=fs.readFileSync(path.join(src,'core/store.js'),'utf8');
  assert(/'csai_pyml_workshop_v1'/.test(store),'namespaced progress key');
  assert(!/courses_progress_v1|csai_resume_v1|csai_activity_v1/.test(store),'must not touch course progress');
  assert(walk(src).some(f=>f.endsWith('.css')&&/prefers-reduced-motion/.test(fs.readFileSync(f,'utf8'))),'reduced motion');

  // Generated page and entry points
  const page=read('workshops/python-ml.html');
  for(const re of [/<html lang="en">/,/<title>/,/name="description"/,/<main id="pmw-main"/,/class="skip-link"/,/aria-live="polite"/])assert(re.test(page),'page needs '+re);
  assert.strictEqual(count(page,/python-inline-terminal\.js/g),1,'shared runner loaded once');
  for(const m of page.matchAll(/(?:src|href)="(\.\.\/[^"?#]+)/g))assert(fs.existsSync(path.join(root,'workshops',m[1])),'missing file '+m[1]);
  for(const id of COURSES){const h=read(`courses/${id}.html`);assert.strictEqual(count(h,/data-pmw="callout"/g),1,id+': one workshop link');}
  assert.strictEqual(count(read('assets/adaptive-v4-live.js'),/href="workshops\/python-ml\.html"/g),1,'home: one workshop link in the dashboard');
  assert.strictEqual(count(read('index.html'),/data-pmw="css"/g),1,'home: workshop link styles');
  assert.strictEqual(data.length,63);assert.strictEqual(lessonIds.size,808);

  // Leakage column never becomes a training feature
  const ml=await load('ml/index.js');
  assert.strictEqual(ml.LEAKY_FEATURE,'closing_receipts');
  assert(!ml.MORNING_FEATURES.includes(ml.LEAKY_FEATURE),'leaky column must not be a feature');
  const table=ml.parseCsv(fs.readFileSync(path.join(base,'data/cafe_days.csv'),'utf8'));
  assert.strictEqual(table.rows.length,300);
  console.log(`Python & ML workshop contract: PASS (${modules.length} parts, ${LABS.length} labs, ${coverage.length} concepts, 120 minutes).`);
})().catch(e=>{console.error(e);process.exit(1);});
