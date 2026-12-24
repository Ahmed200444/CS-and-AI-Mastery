(function(){
'use strict';

var meta={};
try{var n=document.getElementById('course-page-meta');meta=n?JSON.parse(n.textContent||'{}'):{};}catch(e){}
var courseId=String(meta.id||location.pathname.split('/').pop()||'').replace(/\.html$/,'');
var pyInstance=null,pyPromise=null,sqlInstance=null,sqlPromise=null,sqlSeedBytes=null,sqlSeedPromise=null;

function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function addStyle(){if(document.getElementById('csai-lesson-runner-style'))return;var s=document.createElement('style');s.id='csai-lesson-runner-style';s.textContent=`
.lesson-run-card{margin:10px 0 16px;border:1px solid var(--border);border-radius:11px;overflow:hidden;background:var(--panel)}.lesson-run-card>.code{margin:0!important;border-radius:0!important;border:0!important}.lesson-run-toolbar{display:flex;align-items:center;gap:8px;padding:9px 10px;border-top:1px solid var(--border);background:color-mix(in srgb,var(--panel) 90%,var(--bg))}.lesson-run-btn{border:1px solid #17649a;border-radius:8px;background:#17649a;color:#fff;padding:8px 12px;font:800 13px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;cursor:pointer}.lesson-run-btn:disabled{opacity:.58;cursor:wait}.lesson-run-lang{margin-left:auto;padding:3px 8px;border-radius:999px;background:var(--pill);color:var(--pilltext);font-size:.72rem;font-weight:850}.lesson-run-output{min-height:58px;padding:11px 13px;border-top:1px solid var(--border);background:var(--bg);color:var(--text);white-space:pre-wrap;overflow:auto;font:500 13px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace}.lesson-run-output .ok{color:#16805b;font-weight:850}.lesson-run-output .bad{color:#c44152;font-weight:850}.lesson-preview-frame{width:100%;height:230px;border:0;background:#fff}
`;document.head.appendChild(s)}

function inferLanguage(code,pre){var c=String(code||'').trim();if(!c)return'text';
 
 if(pre&&pre.getAttribute('data-reference-only')==='true')return'text';
 if(/^\s*#\s*include\s*[<"]/m.test(c)||/\bint\s+main\s*\(/.test(c)||/\busing\s+namespace\s+std\b/.test(c))return'cpp';
 if(/^Traceback \(/m.test(c)||/^HTTP\/\d/m.test(c))return'text';
 if(/(^|\n)\s*(Workflow|Daily pipeline|Example sequence|Browser\s+--|Input\s*\(|prompt\s*:)/i.test(c))return'text';
 if(/\s(?:-->|->)\s/.test(c)&&!/\bdef\s+\w+\s*\([^)]*\)\s*->/.test(c))return'text';
 if(/(^|\n)\s*[.#][A-Za-z_-][\w-]*\s*\{/.test(c)||/@media\s*\(/.test(c))return'text';
 if(/\buseState\s*\(|\buseEffect\s*\(|return\s*</.test(c))return'text';
 if(/<\/?[a-z][^>]*>/i.test(c))return'html';
 if(/\b(SELECT\s+|INSERT\s+INTO\s+|UPDATE\s+[A-Za-z_]|DELETE\s+FROM\s+|CREATE\s+TABLE\s+|ALTER\s+TABLE\s+|DROP\s+TABLE\s+)/i.test(c))return'sql';
 if(/\b(document\.|window\.|localStorage\.|sessionStorage\.)/.test(c))return'text';
 if(/(^|\n)\s*(def\s+|class\s+|import\s+|from\s+\S+\s+import\s+|print\s*\(|for\s+\w+\s+in\s+|while\s+|if\s+.+:|try\s*:)/m.test(c)||/\brange\s*\(|\bf["']/.test(c))return'python';
 if(/\b(console\.log|const\s+|let\s+|function\s+|=>)/.test(c.replace(/#[^\n]*/g,'')))return'javascript';
 if(/(^|\n)\s*(git\s+|ls\b|cd\s+|pwd\b|mkdir\b|docker\s+|npm\s+|pip\s+|curl\s+|ssh\s+)/m.test(c))return'shell';
 if(['python','dsa','oop','backend','ai-ml','testing','apis','debugging','problem-solving','deep-learning','llms','rag','ai-agents','data-science','computer-vision','nlp','transformers','generative-ai','pytorch','tensorflow','huggingface','mlops','data-engineering','ai-system-design','secure-ai-applications','llm-evaluation-testing','software-engineering-practice','classical-ai','reinforcement-learning-post-training','large-scale-ai'].indexOf(courseId)>=0){
   if(/^[A-Za-z][^\n]{70,}[.!?]$/.test(c)||/\b(is|are|can|should|with|without|instead of)\b/i.test(c)&&!/^[\w\s]+\s*=/.test(c))return'text';
   return'python';
 }
 if(['sql','databases'].indexOf(courseId)>=0)return'sql';if(['web-dev','frontend-dev'].indexOf(courseId)>=0)return'text';return'text'}
function label(lang){return{python:'Python',javascript:'JavaScript',sql:'SQL',html:'HTML',cpp:'C++',shell:'Shell',text:'Example'}[lang]||lang}
function loadScript(src,test){return new Promise(function(resolve,reject){if(test&&test())return resolve();var s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=function(){s.remove();reject(new Error('Could not load the browser runner. Check your connection and press Run again.'))};document.head.appendChild(s)})}

var PY_RUN=`import sys, io, traceback, builtins
from js import window as _csai_window
_buf=io.StringIO(); _old=sys.stdout; _old_input=builtins.input; sys.stdout=_buf; _err=None
def _csai_input(message=''):
    raise RuntimeError('Interactive input requires the in-page terminal runner.')
builtins.input=_csai_input
try:
    exec(compile(_SRC,'<lesson-example>','exec'), {'__name__':'__main__'})
except Exception:
    _err=traceback.format_exc()
finally:
    builtins.input=_old_input
    sys.stdout=_old
_RESULT=_buf.getvalue() if _err is None else _buf.getvalue()+'\n'+_err
_ISERR=_err is not None
`;
async function getPy(){if(pyInstance)return pyInstance;if(!pyPromise){pyPromise=(async function(){await loadScript('/runtime/pyodide/pyodide.js',function(){return typeof window.loadPyodide==='function'});pyInstance=await window.loadPyodide({indexURL:'/runtime/pyodide/'});return pyInstance})().catch(function(e){pyPromise=null;throw e})}return pyPromise}
async function runPython(code){if(window.CSAIPythonRunner&&typeof window.CSAIPythonRunner.runSource==='function')return window.CSAIPythonRunner.runSource(code);var py=await getPy();try{await py.loadPackagesFromImports(code)}catch(e){}py.globals.set('_SRC',code);py.runPython(PY_RUN);return{error:!!py.globals.get('_ISERR'),text:String(py.globals.get('_RESULT')||'')}}
function runJavaScript(code){if(window.CSAIJSRunner&&typeof window.CSAIJSRunner.runSource==='function')return window.CSAIJSRunner.runSource(code);return new Promise(function(resolve){var blob=new Blob([`self.console={log:(...a)=>self.postMessage({t:'log',v:a.map(String).join(' ')})};try{new Function(${JSON.stringify(code)})();self.postMessage({t:'done'})}catch(e){self.postMessage({t:'err',v:e.stack||String(e)})}`],{type:'text/javascript'});var url=URL.createObjectURL(blob),w=new Worker(url),lines=[],done=false,t=setTimeout(function(){if(done)return;done=true;w.terminate();URL.revokeObjectURL(url);resolve({error:true,text:'Execution stopped after 2 seconds.'})},2000);w.onmessage=function(e){if(done)return;var d=e.data||{};if(d.t==='log')lines.push(d.v);if(d.t==='err'){done=true;clearTimeout(t);w.terminate();URL.revokeObjectURL(url);resolve({error:true,text:lines.concat([d.v]).join('\n')})}else if(d.t==='done'){done=true;clearTimeout(t);w.terminate();URL.revokeObjectURL(url);resolve({error:false,text:lines.join('\n')})}}})}
async function getSql(){if(sqlInstance)return sqlInstance;if(!sqlPromise){sqlPromise=(async function(){await loadScript('/runtime/sql/sql-wasm.js',function(){return typeof window.initSqlJs==='function'});sqlInstance=await window.initSqlJs({locateFile:function(f){return'/runtime/sql/'+f}});return sqlInstance})().catch(function(e){sqlPromise=null;throw e})}return sqlPromise}
var SQL_SEED="CREATE TABLE customers (id INTEGER PRIMARY KEY, customer_id INTEGER, name TEXT, first_name TEXT, last_name TEXT, age INTEGER, country TEXT, city TEXT); INSERT INTO customers VALUES (1,1,'John Doe','John','Doe',31,'USA','Boston'),(2,2,'Robert Luna','Robert','Luna',22,'USA','Austin'),(3,3,'David Robinson','David','Robinson',22,'UK','London'),(4,4,'John Reinhardt','John','Reinhardt',25,'UK','Leeds'),(5,5,'Betty Doe','Betty','Doe',28,'Canada','Toronto'); CREATE TABLE orders (id INTEGER PRIMARY KEY, order_id INTEGER, item TEXT, amount INTEGER, total INTEGER, customer_id INTEGER, order_date TEXT); INSERT INTO orders VALUES (1,1,'Keyboard',400,400,4,'2026-01-03'),(2,2,'Mouse',300,300,4,'2026-02-03'),(3,3,'Monitor',1200,1200,3,'2026-02-10'),(4,4,'Keyboard',400,400,1,'2026-03-01'),(5,5,'Mousepad',250,250,2,'2026-03-05'); CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, age INTEGER); INSERT INTO students VALUES (1,'Ada',20),(2,'Linus',17),(3,'Grace',22); CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, email TEXT, deleted_at TEXT, created_at TEXT); INSERT INTO users VALUES (1,'Ada','ada@example.com',NULL,'2026-01-01'),(2,'Linus','linus@example.com','2026-02-01','2026-01-02'); CREATE TABLE products (id INTEGER PRIMARY KEY, category TEXT, price REAL); INSERT INTO products VALUES (1,'hardware',30),(2,'hardware',40),(3,'hardware',50),(4,'hardware',60),(5,'hardware',70),(6,'hardware',80),(7,'books',20); CREATE TABLE accounts (id INTEGER PRIMARY KEY, user_id INTEGER, balance INTEGER, version INTEGER, created_at TEXT); INSERT INTO accounts VALUES (1,42,1000,1,'2026-01-01'),(2,42,500,1,'2026-02-01');";
async function getSqlSeed(){if(sqlSeedBytes)return sqlSeedBytes;if(!sqlSeedPromise){sqlSeedPromise=(async function(){var SQL=await getSql(),seed=new SQL.Database();try{seed.run(SQL_SEED);sqlSeedBytes=seed.export();return sqlSeedBytes;}finally{try{seed.close();}catch(_){}}})().catch(function(e){sqlSeedPromise=null;throw e;});}return sqlSeedPromise;}
async function prewarmSql(){try{await getSql();await getSqlSeed();return true;}catch(e){return false;}}
async function runSql(code){var db=null;try{var SQL=await getSql(),blank=/\bCREATE\s+TABLE\b/i.test(code);db=blank?new SQL.Database():new SQL.Database(await getSqlSeed());var r=db.exec(code);if(!r.length)return{error:false,text:'Query ran successfully. 0 result rows.'};var last=r[r.length-1],cols=last.columns,rows=last.values.slice(0,30),out=[cols.join(' | '),cols.map(function(){return'---'}).join(' | ')];rows.forEach(function(row){out.push(row.map(function(v){return v===null?'NULL':String(v)}).join(' | '))});return{error:false,text:out.join('\n')}}catch(e){return{error:true,text:e.message||String(e)}}finally{if(db)try{db.close()}catch(_){}}}
window.CSAISQLRunner={prewarm:prewarmSql,runSource:function(code){return runSql(code).then(function(r){return window.CSAIAddFix?window.CSAIAddFix('sql',r,code):r;});},isReady:function(){return!!sqlInstance&&!!sqlSeedBytes;},seedSnapshot:true};

function enhance(pre,index){if(pre.closest('.lesson-run-card'))return;var initialCode=pre.textContent||'',lang=inferLanguage(initialCode,pre),card=document.createElement('div');card.className='lesson-run-card';pre.parentNode.insertBefore(card,pre);card.appendChild(pre);var toolbar=document.createElement('div');toolbar.className='lesson-run-toolbar';toolbar.innerHTML=((lang==='text'||lang==='shell')?'<span class="lesson-run-btn" aria-disabled="true" style="opacity:.65;cursor:default">Reference example</span>':'<button type="button" class="lesson-run-btn" data-run-example>▶ Run example</button>')+'<span class="lesson-run-lang">'+esc(label(lang))+'</span>';card.appendChild(toolbar);var out=document.createElement('div');out.className='lesson-run-output';out.setAttribute('data-example-output','');out.textContent=lang==='text'?'Reference material — read the explanation and trace the shown behavior.':lang==='shell'?'Shell reference — run these commands in an appropriate terminal.':'Ready.';card.appendChild(out);var runButton=toolbar.querySelector('[data-run-example]');if(!runButton)return;runButton.addEventListener('click',async function(){var btn=this,code=pre.textContent||'',liveLang=inferLanguage(code,pre);if(liveLang==='text'&&lang!=='text')liveLang=lang;btn.disabled=true;out.textContent=liveLang==='python'?'Loading Python runner…':'Running…';try{if(liveLang==='python'){var r=await runPython(code);out.innerHTML='<span class="'+(r.error?'bad':'ok')+'">'+(r.error?'Run error':'Output')+'</span>\n'+esc(r.text||'(no printed output)')}else if(liveLang==='javascript'){var j=await runJavaScript(code);out.innerHTML='<span class="'+(j.error?'bad':'ok')+'">'+(j.error?'Run error':'Output')+'</span>\n'+esc(j.text||'(no console output)')}else if(liveLang==='sql'){var q=await window.CSAISQLRunner.runSource(code);out.innerHTML='<span class="'+(q.error?'bad':'ok')+'">'+(q.error?'SQL error':'Output')+'</span>\n'+esc(q.text)}else if(liveLang==='cpp'){out.textContent='Loading C++ runner…';var cr=(window.CSAICppRunner&&window.CSAICppRunner.runSource)?await window.CSAICppRunner.runSource(code,{onStatus:function(t){out.textContent=t}}):{error:true,text:'The C++ runner is not available on this page.'};out.innerHTML='<span class="'+(cr.error?'bad':'ok')+'">'+(cr.error?'Run error':'Output')+'</span>\n'+esc(cr.text||'(no printed output)')}else if(liveLang==='html'){out.innerHTML='';var f=document.createElement('iframe');f.className='lesson-preview-frame';f.setAttribute('sandbox','allow-scripts');f.srcdoc=code;out.appendChild(f)}else if(liveLang==='shell'){out.innerHTML='<span class="bad">Browser execution unavailable</span>\nShell commands are shown for learning, but this site does not execute system commands in your browser.'}else{out.innerHTML='<span class="ok">Reference example</span>\nThis example is explanatory rather than directly executable in the browser.'}var badge=card.querySelector('.lesson-run-lang');if(badge)badge.textContent=label(liveLang);}catch(error){out.innerHTML='<span class="bad">Runner error</span>\n'+esc(error.message||String(error))}finally{btn.disabled=false}})}

function run(){addStyle();Array.from(document.querySelectorAll('.lesson .body pre.code')).forEach(enhance)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
setTimeout(run,300);
})();
