'use strict';
// Behaviour checks for: saved code shown exactly as saved, safe backup import, mixed quiz option order, and one corrected expected value.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function storage(init){const m=new Map(Object.entries(init||{}));return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size},map:m}}

// 1. Explanations are never written inside a multi-line string.
const lineBox={window:{},document:{readyState:'loading',addEventListener(){},getElementById(){return null}},setTimeout(){return 1},clearTimeout(){},MutationObserver:function(){this.observe=function(){}},WeakMap,console};
vm.createContext(lineBox);vm.runInContext(read('assets/line-by-line-explanations.js'),lineBox);
const commented=lineBox.window.CSAILineExplainer.commentedCode('msg = """Dear user,\nplease "wait"\nbye"""\nprint(msg)  # it\'s done\nx = "#"\ny = 1','python').split('\n');
assert.equal(commented[0],'msg = """Dear user,');assert.equal(commented[1],'please "wait"');
for(const i of [2,3,4,5])assert.match(commented[i],/# Explanation: /,'line '+i+' is ordinary code and keeps its explanation');

// 1b. Every place that restores saved code marks the editor, and the marked editor is left alone.
for(const f of ['assessment-practice','oa-assessment-fallback','course-project-workspace'])assert.match(read('assets/'+f+'.js'),/data-learner-draft/,f+' must mark restored code');
const editable=read('assets/universal-editable-code.js');
const area=draft=>({tagName:'TEXTAREA',value:'s = "a"\nprint(s)',dataset:{},attrs:draft?{'data-learner-draft':'1'}:{},getAttribute(n){return this.attrs[n]||null},setAttribute(n,v){this.attrs[n]=v},removeAttribute(){},hasAttribute(){return false},closest(){return null},matches(s){return /textarea\.oa-editor/.test(s)},querySelectorAll(){return[]},nodeType:1,disabled:false});
const docStub={readyState:'loading',addEventListener(){},getElementById(){return{}},querySelectorAll(){return[]},head:{appendChild(){}},documentElement:{},createElement(){return{}}};
const edBox={window:{CSAILineExplainer:{commentedCode:c=>c.split('\n').map(l=>l+'  # Explanation: x').join('\n'),inferLanguage:()=>'python'}},document:docStub,MutationObserver:function(){this.observe=function(){}},WeakMap,Set,Event:function(){},setTimeout(){},clearTimeout(){},console};
vm.createContext(edBox);vm.runInContext(editable,edBox);
const mine=area(true),starter=area(false);edBox.window.CSAIEditableCode.enhance(mine);edBox.window.CSAIEditableCode.enhance(mine);edBox.window.CSAIEditableCode.enhance(starter);
assert.equal(mine.value,'s = "a"\nprint(s)','saved code must not change');assert.match(starter.value,/# Explanation: x/,'starter code keeps its explanations');

// 2. Backup import: publishing settings are refused, vault drafts are reduced to known fields.
const src=read('assets/runtime-inline/index-077.js');
const importBox={window:{addEventListener(){}},document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return[]},createElement(){return{click(){}}},body:{appendChild(){},removeChild(){}}},localStorage:storage({csai_github_sync_config_v2:'{}','csai-assessment-draft:a:b':'x'}),console,setTimeout(){},Blob:function(){},URL:{createObjectURL(){return''},revokeObjectURL(){}}};
importBox.window.localStorage=importBox.localStorage;vm.createContext(importBox);
vm.runInContext(src,importBox);
const good={id:'abc123',content:'print(1)',title:"It's fine",relativePath:'practice/python/a.py',favorite:true,remoteSha:'f00'};
const vault={abc123:good,'abc123-readme':{id:'abc123-readme',content:'# hi',relativePath:'practice/python/a/README.md'},"x');alert(1);('":{content:'bad'},evil1:{content:'c',relativePath:'../../.github/workflows/x.yml',onload:'x'},nocontent:{title:'t'}};
const file=importBox.window.cxExportProgress();
assert.deepEqual(Object.keys(file.extraKeys),['csai-assessment-draft:a:b'],'export leaves publishing settings out');
file.extraKeys={csai_code_vault_v2:JSON.stringify(vault),csai_github_sync_config_v2:'{"autoPublishOnComplete":1}',csai_github_sync_queue_v2:'["abc123"]',csai_github_sync_history_v2:'[]','csai-assessment-draft:python:x':'print("mine")'};
const checked=importBox.window.cxValidateImport(JSON.stringify(file));
assert.ok(checked.ok,JSON.stringify(checked.errors));
const kept=checked.data.extraKeys;
assert.deepEqual(Object.keys(kept).sort(),['csai-assessment-draft:python:x','csai_code_vault_v2']);
const drafts=JSON.parse(kept.csai_code_vault_v2);
assert.deepEqual(Object.keys(drafts).sort(),['abc123','abc123-readme','evil1']);assert.deepEqual(drafts.abc123,good);
assert.equal(drafts.evil1.relativePath,undefined);assert.equal(drafts.evil1.onload,undefined);
const vaultSrc=read('assets/runtime-inline/index-067.js');
assert.match(vaultSrc,/"'":'&#39;'/,'vault text must escape apostrophes');
assert.match(read('assets/progress-resume.js'),/\^courses\\\/\[A-Za-z0-9\._-\]\+\$/,'resume link must stay on course pages');

// 3. Quiz order: every option appears once, the order is stable, and the correct answer is spread out.
for(const f of ['assets/assessment-practice.js','assets/runtime-inline/index-064.js']){
  const m=read(f).match(/function optionOrder\(seed,count\)\{.*return order\}/);assert.ok(m,f);
  const order=vm.runInNewContext('('+m[0]+')');const at=[0,0,0,0];let total=0;
  for(const c of JSON.parse(read('assets/coursedata-source.json')))for(const q of c.quiz||[]){const o=order(q.q,q.options.length);assert.deepEqual([...o].sort(),q.options.map((_,i)=>i));assert.deepEqual([...o],[...order(q.q,q.options.length)]);if(q.options.length===4){at[o.indexOf(q.correct)]++;total++}}
  assert.ok(total>1000&&Math.max(...at)/total<.32,'correct answer positions '+at);
  if(f.includes('assessment'))console.log('correct answer positions A-D:',at.join(', '));
}

const tracks=fs.readdirSync(path.join(root,'assets/runtime-inline')).filter(f=>/^index-\d+\.js$/.test(f)).map(f=>[f,read('assets/runtime-inline/'+f)]).filter(x=>/l\.choices\b/.test(x[1])&&/choicesHtml/.test(x[1]));
assert.ok(tracks.length>=20,'in-page tracks found: '+tracks.length);
for(const [f,code] of tracks)assert.match(code,/cxOptionOrder\(l\.id, l\.choices\.length\)/,f+' must show its choices in mixed order');

// 4. Circles of radius 2 and 1: 3.14159*4 + 3.14159*1 = 15.70795.
const index=read('index.html');assert.ok(index.includes('15.70795')&&!index.includes('15.71795'));

// 6. Phones: course padding stays inside the screen, long file names wrap, and only one theme button shows.
const polish=read('assets/pro-polish-v6.css');
for(const rule of ['.app .main{box-sizing:border-box}',':not(pre) > code{overflow-wrap:anywhere}','minmax(min(280px,100%),1fr)'])assert(polish.includes(rule),'phone rule missing: '+rule);
for(const [hasDock,directOpen,expected] of [[true,false,0],[false,false,1],[true,true,1]]){
const added=[],track={hidden:false},dock={},direct={hidden:!directOpen};
const element=()=>({dataset:{},setAttribute(){},addEventListener(){},remove(){}});
const byId=id=>id==='g-theme-toggle'?(hasDock?dock:null):id==='csai-direct-course-view'?direct:id==='trackBox'?track:null;
const box={window:{TRACK_REGISTRY:{sql:{containerId:'trackBox'}},addEventListener(){}},location:{hash:'#sql'},localStorage:storage(),MutationObserver:function(){this.observe=function(){}},requestAnimationFrame(){},setTimeout(){},getComputedStyle:e=>({display:e===direct&&!directOpen?'none':'block',visibility:'visible'}),
document:{readyState:'complete',documentElement:{dataset:{}},head:{appendChild(){}},body:{appendChild:e=>added.push(e)},createElement:element,getElementById:byId,querySelectorAll:()=>[],addEventListener(){}}};
vm.createContext(box);vm.runInContext(read('assets/course-theme-toggle.js'),box);
assert.strictEqual(added.length,expected,'extra theme button: dock '+hasDock+', full-screen course '+directOpen);
}

// 7. Catalog: a search keeps its own result count, and the page that covers the bottom dock has a theme button.
const shownText=vm.runInNewContext('('+read('assets/home-path-polish.js').match(/function shownText\(.*\}/)[0]+')');
assert.deepStrictEqual(['3 of 63 courses shown','63 of 63 courses shown','0 of 62 courses shown'].map(t=>shownText(t,62)),['3 of 62 courses shown','62 of 62 courses shown','0 of 62 courses shown']);
assert.equal((read('assets/catalog-recovery.js').match(/data-scr-theme aria-label/g)||[]).length,2,'both catalog headers need a theme button');

// 8. A failed run explains how to fix the error, in every language, and unknown errors get no made-up advice.
const helpBox={window:{}};vm.createContext(helpBox);vm.runInContext(read('assets/error-help.js'),helpBox);const advice=helpBox.window.CSAIErrorHelp.text;
const pyError='hello\nTraceback (most recent call last):\n  File "<example>", line 2, in <module>\nNameError: name \'totl\' is not defined\n';
assert.match(advice('python',pyError,'total = 5\nprint(totl)'),/How to fix it: NameError\nLook at line 2: print\(totl\)\nWhat it means: .+\nFix: .+[\s\S]+Before:\n[\s\S]+After:\n/);
assert.match(advice('sql','no such column: nme','SELECT nme'),/How to fix it: SQL error/);
assert.match(advice('javascript','ReferenceError: x is not defined\n    at a.js:1','x'),/How to fix it: ReferenceError/);
assert.match(advice('cpp',"main.cpp:2:10: error: expected ';' after expression",'int main() {\n  int x = 5\n}'),/missing semicolon\nLook at line 2: int x = 5/);
assert.match(advice('javascript','Execution stopped after 2 seconds.',''),/loop/);
assert.equal(advice('python','Traceback (most recent call last):\nMyError: x','raise MyError("x")'),'');
for(const [f,lang] of [['python-inline-terminal','python'],['fast-js-runner','javascript'],['lesson-example-runner','sql'],['example-learning-tools','cpp']])assert.ok(read('assets/'+f+'.js').includes("CSAIAddFix('"+lang+"'"),f+' must explain failed runs');

// 9. The C++ launcher comes from this site, and its 52 MB compiler is never downloaded before a learner presses Run.
const cppSource=read('assets/example-learning-tools.js');
assert.match(cppSource,/EMCEPTION_IMPORT='\/assets\/emception\/emception\.js'/);assert.match(read('assets/emception/emception.js'),/"\.\/worker-entry\.js"/);assert.ok(fs.existsSync(path.join(root,'assets/emception/worker-entry.js')));
assert.doesNotMatch(read('assets/runner-performance-guard.js'),/prewarmFull/);

// 10. The light C++ runner only takes programs that are certainly valid; mistakes go to the real compiler.
const lightBox={window:{},BigInt};vm.createContext(lightBox);vm.runInContext(read('assets/cpp-light.js'),lightBox);
const light=body=>lightBox.window.CSAICppLight.understands('#include <iostream>\nusing namespace std;\n'+body),inMain=body=>light('int main() {\n'+body+'\nreturn 0;\n}');
for(const good of ['int a = 7; cout << a / 2 << endl;','for (int i = 0; i < 3; i++) { cout << i; }\nfor (int i = 0; i < 3; i++) cout << i;','int a[3] = {1, 2, 3}; cout << a[1];','int x = 1; { int x = 2; cout << x; }'])assert.ok(inMain(good),'should run at once: '+good);
for(const wrong of ['int x = 5; int x = 6;','const int k = 1; k = 2;','const int k = 1; k++;','cout << nope;','if (false) { cout << nope; }','int x = 5\ncout << x;','int a[5] = {1, 2}; cout << a[4];','break;','int class = 3;','return 0'])assert.ok(!inMain(wrong),'needs the compiler: '+wrong);
assert.ok(!light('int twice(int n);\nint main() { return twice(2); }'));assert.ok(!light('int main() { cout << f(1); return 0; }\nint f(int a) { return a; }'));
assert.ok(!lightBox.window.CSAICppLight.understands('#include <iostream>\nint main() { cout << 1; return 0; }'),'cout without std');
assert.match(cppSource,/a!=='--allow-undefined'/);

// 5. Files are copied for offline use before the page reads them. A late copy throws and saves nothing.
(async()=>{
const saved=[],listeners={};
const swBox={URL,Promise,self:{location:{origin:'https://site.test'},addEventListener:(n,f)=>{listeners[n]=f},skipWaiting(){},clients:{claim(){}}},
caches:{open:()=>new Promise(r=>setTimeout(r,5)).then(()=>({put:async(q,r)=>saved.push(q.url+' '+await r.text())})),match:async()=>undefined,keys:async()=>[]},fetch:async()=>new Response('body')};
vm.createContext(swBox);vm.runInContext(read('sw.js'),swBox);
for(const mode of ['navigate','no-cors']){let answer;listeners.fetch({request:{method:'GET',mode,url:'https://site.test/'+mode},respondWith:p=>{answer=p}});assert.strictEqual(await (await answer).text(),'body')}
await new Promise(r=>setTimeout(r,20));
assert.deepStrictEqual(saved.sort(),['https://site.test/navigate body','https://site.test/no-cors body']);
console.log('Review fixes contract PASS');
})().catch(e=>{console.error(e);process.exit(1)});
