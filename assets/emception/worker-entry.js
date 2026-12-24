var ee=class{mounts=new Map;writeLayer;defaultFs;constructor(e,t){this.defaultFs=e,this.writeLayer=t}mount(e,t){this.mounts.set(this.normalizePath(e),t)}async clearMount(e){let t=this.normalizePath(e),s=this.mounts.get(t);s&&typeof s.clear=="function"&&await s.clear()}getFs(e){let t=this.normalizePath(e),s="",r=this.defaultFs;for(let[o,i]of this.mounts)(t===o||t.startsWith(o+"/"))&&o.length>s.length&&(s=o,r=i);let n=s?t.slice(s.length)||"/":t;return{fs:r,relativePath:n}}async readFile(e){let t=await this.writeLayer.readFile(e);if(t)return t;let{fs:s,relativePath:r}=this.getFs(e);return s.readFile(r)}async writeFile(e,t){let{fs:s,relativePath:r}=this.getFs(e);return await s.writeFile(r,t)?!0:this.writeLayer.writeFile(e,t)}async exists(e){if(await this.writeLayer.exists(e))return!0;let{fs:t,relativePath:s}=this.getFs(e);return t.exists(s)}async stat(e){let t=await this.writeLayer.stat(e);if(t)return t;let{fs:s,relativePath:r}=this.getFs(e);return s.stat(r)}async readdir(e){let t=this.normalizePath(e),{fs:s,relativePath:r}=this.getFs(e),n=new Set(await s.readdir(r)),o=await this.writeLayer.readdir(t);for(let c of o)n.add(c);let i=t==="/"?"/":t+"/";for(let c of this.mounts.keys())if(c.startsWith(i)&&c!==t){let f=c.slice(i.length);f.includes("/")||n.add(f)}return[...n]}async deleteFile(e){let{fs:t,relativePath:s}=this.getFs(e);return t.deleteFile(s)}async mkdir(e){let{fs:t,relativePath:s}=this.getFs(e);return await t.exists(s)||await t.mkdir(s)?!0:this.writeLayer.mkdir(e)}hasSyncMethod(e,t){return typeof e[t]=="function"}readFileSync(e){if(this.hasSyncMethod(this.writeLayer,"readFileSync")){let r=this.writeLayer.readFileSync(e);if(r)return r}let{fs:t,relativePath:s}=this.getFs(e);return this.hasSyncMethod(t,"readFileSync")?t.readFileSync(s):null}writeFileSync(e,t){let{fs:s,relativePath:r}=this.getFs(e);this.hasSyncMethod(s,"writeFileSync")?s.writeFileSync(r,t):this.hasSyncMethod(this.writeLayer,"writeFileSync")&&this.writeLayer.writeFileSync(e,t)}statSync(e){if(this.hasSyncMethod(this.writeLayer,"statSync")){let r=this.writeLayer.statSync(e);if(r)return r}let{fs:t,relativePath:s}=this.getFs(e);return this.hasSyncMethod(t,"statSync")?t.statSync(s):null}readdirSync(e){let t=this.normalizePath(e),s=new Set,{fs:r,relativePath:n}=this.getFs(e);if(this.hasSyncMethod(r,"readdirSync"))for(let i of r.readdirSync(n))s.add(i);if(this.hasSyncMethod(this.writeLayer,"readdirSync"))for(let i of this.writeLayer.readdirSync(t))s.add(i);let o=t==="/"?"/":t+"/";for(let i of this.mounts.keys())if(i.startsWith(o)&&i!==t){let c=i.slice(o.length);c.includes("/")||s.add(c)}return[...s]}existsSync(e){if(this.hasSyncMethod(this.writeLayer,"existsSync")&&this.writeLayer.existsSync(e))return!0;let{fs:t,relativePath:s}=this.getFs(e);return this.hasSyncMethod(t,"existsSync")?t.existsSync(s):!1}mkdirSync(e){let{fs:t,relativePath:s}=this.getFs(e);this.hasSyncMethod(t,"mkdirSync")?t.mkdirSync(s):this.hasSyncMethod(this.writeLayer,"mkdirSync")&&this.writeLayer.mkdirSync(e)}deleteFileSync(e){let{fs:t,relativePath:s}=this.getFs(e);return this.hasSyncMethod(t,"deleteFileSync")?t.deleteFileSync(s):!1}normalizePath(e){let t=e.split("/").filter(r=>r&&r!=="."),s=[];for(let r of t)r===".."?s.pop():s.push(r);return"/"+s.join("/")}};var ie=class{async fetch(e,t={}){let s=t.followRedirects!==!1?"follow":"manual",r=await fetch(e,{redirect:s});return{status:r.status,headers:Object.fromEntries(r.headers.entries()),body:new Uint8Array(await r.arrayBuffer())}}};var ae=class{runner;tty;vfs;cwd="/home/user";env={PATH:"/usr/bin",HOME:"/home/user",TERM:"xterm-256color"};history=[];historyIndex=-1;MAX_HISTORY=200;constructor(e,t,s){this.runner=e,this.tty=t,this.vfs=s??null}async start(){for(this.tty.writeLine("Browser Toolchain Shell"),this.tty.writeLine(`Type "help" for available commands.
`);;){this.tty.write(`\x1B[32m${this.cwd}\x1B[0m $ `);let e=await this.readLine();if(!e.trim())continue;if(this.addHistory(e.trim()),await this.execute(e.trim())===-1)return}}async execute(e){let[t,...s]=this.parseCommand(e),r="[Emception:Shell]";switch(t){case"cd":return this.builtinCd(s);case"pwd":return this.tty.writeLine(this.cwd),0;case"env":for(let[n,o]of Object.entries(this.env))this.tty.writeLine(`${n}=${o}`);return 0;case"echo":return this.tty.writeLine(s.join(" ")),0;case"export":{let[n,...o]=(s[0]??"").split("=");return n&&(this.env[n]=o.join("=").trim()),0}case"ls":return this.builtinLs(s);case"cat":return this.builtinCat(s);case"mkdir":return this.builtinMkdir(s);case"rm":return this.builtinRm(s);case"touch":return this.builtinTouch(s);case"write":return this.builtinWrite(s);case"history":for(let n=0;n<this.history.length;n++)this.tty.writeLine(`  ${n+1}  ${this.history[n]}`);return 0;case"clear":return this.tty.clear(),0;case"curl":case"wget":return this.builtinCurl(s);case"help":return this.tty.writeLine("Built-in: cd, pwd, export, env, echo, ls, cat, mkdir, rm, touch, write, curl, wget, history, clear, help, exit"),this.tty.writeLine("Tools: emcc, em++, clang, clang++, python3, wasm-opt, ninja, cmake"),0;case"exit":return-1;default:{let n=t.replace(/^\.\//,"");if(n.endsWith(".wasm")){let c=this.tty,f=this.resolvePath(n),C=performance.now();c.enterExclusiveStdin?.(),c.setStdinEcho?.(!0);let M;try{M=await this.runner.run("wasi-run",["wasi-run",f,...s],{env:this.env,cwd:this.cwd,onStdout:O=>this.tty.write(O.replace(/\n/g,`\r
`)),onStderr:O=>this.tty.write(`\x1B[31m${O.replace(/\n/g,`\r
`)}\x1B[0m`),stdin:c.supportsSynchronousExclusiveStdin&&c.readByteExclusive?()=>c.readByteExclusive():()=>-1})}finally{c.setStdinEcho?.(!1),c.exitExclusiveStdin?.()}return M.exitCode!==0&&this.tty.writeError(`Exit code: ${M.exitCode}`),M.exitCode}let o=performance.now(),i=await this.runner.run(t,[t,...s],{env:this.env,cwd:this.cwd,onStdout:c=>this.tty.writeLine(c),onStderr:c=>this.tty.writeError(c)});return i.exitCode!==0&&this.tty.writeError(`Exit code: ${i.exitCode}`),i.exitCode}}}resolvePath(e){return e.startsWith("/")?this.normalizePath(e):this.normalizePath(this.cwd+"/"+e)}normalizePath(e){let t=e.split("/").filter(r=>r&&r!=="."),s=[];for(let r of t)r===".."?s.pop():s.push(r);return"/"+s.join("/")}builtinCd(e){let t=e[0]||(this.env.HOME??"/home/user");return this.cwd=this.resolvePath(t),0}async builtinLs(e){if(!this.vfs)return this.tty.writeError("ls: VFS not available"),1;let t=e[0]?this.resolvePath(e[0]):this.cwd;try{let s=await this.vfs.overlay.readdir(t);if(s.length===0)this.tty.writeLine("(empty)");else{let r=[...s].sort();this.tty.writeLine(r.join("  "))}return 0}catch(s){return this.tty.writeError(`ls: ${s instanceof Error?s.message:String(s)}`),1}}async builtinCat(e){if(!this.vfs)return this.tty.writeError("cat: VFS not available"),1;if(e.length===0)return this.tty.writeError("cat: missing file operand"),1;for(let t of e){let s=this.resolvePath(t),r=await this.vfs.overlay.readFile(s);if(r===null)return this.tty.writeError(`cat: ${t}: No such file`),1;this.tty.writeLine(new TextDecoder().decode(r))}return 0}async builtinMkdir(e){if(!this.vfs)return this.tty.writeError("mkdir: VFS not available"),1;if(e.length===0)return this.tty.writeError("mkdir: missing operand"),1;for(let t of e){let s=this.resolvePath(t);await this.vfs.overlay.mkdir(s)||this.tty.writeError(`mkdir: cannot create directory '${t}'`)}return 0}async builtinRm(e){if(!this.vfs)return this.tty.writeError("rm: VFS not available"),1;if(e.length===0)return this.tty.writeError("rm: missing operand"),1;for(let t of e){let s=this.resolvePath(t);await this.vfs.overlay.deleteFile(s)||this.tty.writeError(`rm: cannot remove '${t}'`)}return 0}async builtinTouch(e){if(!this.vfs)return this.tty.writeError("touch: VFS not available"),1;if(e.length===0)return this.tty.writeError("touch: missing operand"),1;for(let t of e){let s=this.resolvePath(t);await this.vfs.overlay.readFile(s)===null&&await this.vfs.overlay.writeFile(s,new Uint8Array(0))}return 0}async builtinWrite(e){if(!this.vfs)return this.tty.writeError("write: VFS not available"),1;if(e.length<2)return this.tty.writeError("Usage: write <file> <content>"),1;let t=this.resolvePath(e[0]),s=e.slice(1).join(" ");return await this.vfs.overlay.writeFile(t,new TextEncoder().encode(s+`
`)),0}async builtinCurl(e){let t=null,s=!1,r=null;for(let n=0;n<e.length;n++)e[n]==="-o"&&n+1<e.length?t=e[++n]:e[n]==="-O"?t="__auto__":e[n]==="-s"||e[n]==="--silent"||e[n]==="-q"?s=!0:e[n]==="-L"||e[n]==="--location"||e[n].startsWith("-")||(r=e[n]);if(!r)return this.tty.writeError("Usage: curl [-o file] [-s] URL"),1;t==="__auto__"&&(t=new URL(r).pathname.split("/").pop()||"download"),s||this.tty.writeLine(`Fetching ${r}...`);try{let n=await fetch(r,{mode:"cors",redirect:"follow"});if(!n.ok)return this.tty.writeError(`curl: (${n.status}) ${n.statusText}`),1;let o=new Uint8Array(await n.arrayBuffer());if(t&&this.vfs){let i=this.resolvePath(t);await this.vfs.overlay.writeFile(i,o),s||this.tty.writeLine(`Saved ${o.length} bytes to ${t}`)}else{let i=new TextDecoder().decode(o);this.tty.writeLine(i)}return 0}catch(n){let o=n instanceof Error?n.message:String(n);return o.includes("Failed to fetch")||o.includes("NetworkError")||o.includes("CORS")?(this.tty.writeError(`curl: CORS blocked by ${new URL(r).hostname}`),this.tty.writeError("  The remote server does not allow cross-origin requests from the browser."),this.tty.writeError("  Try a CORS-friendly API (e.g. httpbin.org, jsonplaceholder.typicode.com).")):this.tty.writeError(`curl: ${o}`),1}}addHistory(e){this.history.length>0&&this.history[this.history.length-1]===e||(this.history.push(e),this.history.length>this.MAX_HISTORY&&this.history.shift(),this.historyIndex=-1)}async readLine(){let e="",t=0;this.historyIndex=-1;let s="";for(;;){let r=this.tty.readByte(),n=r===null?null:typeof r.then=="function"?await r:r;if(n!==null){if(n===13||n===10)return this.tty.writeLine(""),e;if(n===127||n===8){t>0&&(e=e.slice(0,t-1)+e.slice(t),t--,this.tty.write("\b \b"));continue}if(n===27){let o=this.tty.readByte();if((typeof o.then=="function"?await o:o)===91){let c=this.tty.readByte(),f=typeof c.then=="function"?await c:c;f===65?this.history.length>0&&(this.historyIndex===-1?(s=e,this.historyIndex=this.history.length-1):this.historyIndex>0&&this.historyIndex--,this.clearLine(e),e=this.history[this.historyIndex],t=e.length,this.tty.write(e)):f===66&&this.historyIndex!==-1&&(this.historyIndex<this.history.length-1?(this.historyIndex++,this.clearLine(e),e=this.history[this.historyIndex]):(this.historyIndex=-1,this.clearLine(e),e=s),t=e.length,this.tty.write(e))}continue}if(n===9){let o=this.tabComplete(e);o&&o!==e&&(this.clearLine(e),e=o,t=e.length,this.tty.write(e));continue}if(n>=32){let o=String.fromCharCode(n);e=e.slice(0,t)+o+e.slice(t),t++,this.tty.write(o)}}}}clearLine(e){for(let t=0;t<e.length;t++)this.tty.write("\b \b")}tabComplete(e){let t=e.split(/\s+/),s=t[t.length-1]??"";if(!s)return null;if(t.length===1){let n=["cd","pwd","env","echo","export","ls","cat","mkdir","rm","touch","write","curl","wget","history","clear","help","exit","clang","clang++","emcc","em++","python3","wasm-opt","lld","wasm-ld","llvm-nm","llvm-ar","llvm-objcopy","llc","ninja","cmake"].filter(o=>o.startsWith(s));if(n.length===1)return n[0]+" ";if(n.length>1)return this.tty.writeLine(""),this.tty.writeLine(n.join("  ")),e}return null}parseCommand(e){let t=[],s="",r=null;for(let n of e)r?n===r?r=null:s+=n:n==='"'||n==="'"?r=n:n===" "||n==="	"?s&&(t.push(s),s=""):s+=n;return s&&t.push(s),t}};var te=`"""
Python subprocess shim for Emscripten driver integration.

When emcc.py calls subprocess.run() or subprocess.Popen, this shim
intercepts the call and routes it through the ToolRunner instead of
spawning a real process (impossible in the browser).

Communication protocol:
  1. Write JSON request to /tmp/.subprocess_request
  2. Open /tmp/__dispatch_subprocess__ for reading \u2014 this triggers the
     patched ___syscall_openat in python.mjs which calls
     Module["subprocessDispatch"]() via Asyncify.handleAsync
  3. subprocessDispatch runs the tool and writes results to /tmp/
  4. Read exit code from /tmp/__dispatch_subprocess__
  5. Read stdout/stderr from /tmp/.subprocess_stdout and /tmp/.subprocess_stderr
  6. Remove /tmp/__dispatch_subprocess__ so next dispatch re-triggers the hook

This file is injected into CPython's module path as \`subprocess.py\`,
replacing the standard library's subprocess module.
"""

import os
import json
import shlex

class CompletedProcess:
    def __init__(self, args, returncode, stdout=b'', stderr=b''):
        self.args = args
        self.returncode = returncode
        self.stdout = stdout
        self.stderr = stderr

DEVNULL = -3
PIPE = -1
STDOUT = -2

def _dispatch(cmd_str, cwd=None, input_data=None):
    """Dispatch a subprocess via file-based IPC + os.system JSPI bridge."""
    # Log every dispatch for debugging
    try:
        with open('/tmp/subprocess_dispatch.log', 'a') as _dlog:
            _dlog.write(f'_dispatch called: cmd={cmd_str}\\n')
    except: pass

    request = json.dumps({'cmd': cmd_str, 'cwd': cwd or ''})
    with open('/tmp/.subprocess_request', 'w') as f:
        f.write(request)

    # Write input data (stdin) if provided
    if input_data is not None:
        stdin_str = input_data if isinstance(input_data, str) else input_data.decode('utf-8', errors='replace')
        with open('/tmp/.subprocess_stdin', 'w') as f:
            f.write(stdin_str)
    else:
        # Remove any stale stdin file
        try:
            os.unlink('/tmp/.subprocess_stdin')
        except (FileNotFoundError, OSError):
            pass

    # Trigger dispatch via file open \u2014 uses __syscall_openat \u2192 Asyncify.
    # os.system() uses __emscripten_system which is NOT properly Asyncify-
    # instrumented through CPython's indirect call dispatch (tp_call etc.),
    # causing 'unreachable' WASM traps. File open goes through __syscall_openat
    # which IS in ASYNCIFY_IMPORTS and works reliably.
    # The patched ___syscall_openat in python.mjs intercepts this path,
    # calls Module["subprocessDispatch"]() via Asyncify.handleAsync,
    # which runs the tool and writes results to /tmp/.
    with open('/tmp/__dispatch_subprocess__', 'r') as f:
        rc = int(f.read().strip() or '1')
    # Remove trigger file so next dispatch re-triggers the async onPreOpen hook
    # (otherwise isCachedSync finds stale data and skips the hook)
    try:
        os.unlink('/tmp/__dispatch_subprocess__')
    except (FileNotFoundError, OSError):
        pass

    stdout = ''
    stderr = ''
    try:
        with open('/tmp/.subprocess_stdout', 'r') as f:
            stdout = f.read()
    except (FileNotFoundError, OSError):
        pass
    try:
        with open('/tmp/.subprocess_stderr', 'r') as f:
            stderr = f.read()
    except (FileNotFoundError, OSError):
        pass

    # Clean up IPC files
    for p in ['/tmp/.subprocess_request', '/tmp/.subprocess_stdout', '/tmp/.subprocess_stderr', '/tmp/.subprocess_stdin']:
        try:
            os.unlink(p)
        except (FileNotFoundError, OSError):
            pass

    return rc, stdout, stderr

def run(args, capture_output=False, text=False, cwd=None, env=None,
        check=False, input=None, timeout=None, **kwargs):
    stdout_mode = kwargs.get('stdout', None)
    stderr_mode = kwargs.get('stderr', None)

    if isinstance(args, str):
        cmd = args
    else:
        cmd = shlex.join(args) if hasattr(shlex, 'join') else ' '.join(str(a) for a in args)

    rc, out, err = _dispatch(cmd, cwd, input_data=input)

    if text:
        stdout = out
        stderr = err
    else:
        stdout = out.encode('utf-8', errors='replace') if isinstance(out, str) else out
        stderr = err.encode('utf-8', errors='replace') if isinstance(err, str) else err

    # If stdout/stderr were not requested (not PIPE), don't capture
    if not capture_output and stdout_mode != PIPE:
        stdout = b'' if not text else ''
    if not capture_output and stderr_mode != PIPE:
        stderr = b'' if not text else ''

    result = CompletedProcess(args, rc, stdout, stderr)
    if check and rc != 0:
        raise CalledProcessError(rc, args, stdout, stderr)
    return result

def call(args, **kwargs):
    return run(args, **kwargs).returncode

def check_call(args, **kwargs):
    return run(args, check=True, **kwargs).returncode

def check_output(args, **kwargs):
    return run(args, capture_output=True, check=True, **kwargs).stdout

class Popen:
    def __init__(self, args, stdin=None, stdout=None, stderr=None,
                 cwd=None, env=None, **kwargs):
        self.args = args
        if isinstance(args, str):
            cmd = args
        else:
            cmd = shlex.join(args) if hasattr(shlex, 'join') else ' '.join(str(a) for a in args)
        rc, out, err = _dispatch(cmd, cwd)
        self.returncode = rc
        if isinstance(out, str):
            self.stdout = out.encode('utf-8', errors='replace')
        else:
            self.stdout = out
        if isinstance(err, str):
            self.stderr = err.encode('utf-8', errors='replace')
        else:
            self.stderr = err
        self.pid = 0

    def communicate(self, input=None, timeout=None):
        return self.stdout, self.stderr

    def wait(self, timeout=None):
        return self.returncode

    def poll(self):
        return self.returncode

    def kill(self):
        pass

    def terminate(self):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

class SubprocessError(Exception):
    pass

class CalledProcessError(SubprocessError):
    def __init__(self, returncode, cmd, output=None, stderr=None):
        self.returncode = returncode
        self.cmd = cmd
        self.output = output
        self.stderr = stderr

class TimeoutExpired(SubprocessError):
    def __init__(self, cmd, timeout, output=None, stderr=None):
        self.cmd = cmd
        self.timeout = timeout
        self.output = output
        self.stderr = stderr
`;var _e=new Map;async function ye(u,e){let t=_e.get(u);if(t)return t;let s=performance.now(),r=e.importFn??(i=>import(i)),n=e.getGlueUrl(u);if(e.patchGlueContent)try{let i=await fetch(n);if(!i.ok)throw new Error(`HTTP ${i.status}`);let c=await i.text();c=e.patchGlueContent(c);let f=new Blob([c],{type:"application/javascript"});n=URL.createObjectURL(f)}catch{}let o;try{let i=performance.now(),c=await r(n),f=c.default??c.createModule;if(typeof f!="function"){let C=Object.keys(c).join(", ")||"(none)";throw new Error(`WASM glue at ${n} did not export a factory function. Found keys: ${C}`)}o=f}catch(i){throw new Error(`Could not load WASM module at ${n}: ${i instanceof Error?i.message:String(i)}`)}return _e.set(u,o),o}function H(u){let e=u.split("/").filter(s=>s&&s!=="."),t=[];for(let s of e)s===".."?t.pop():t.push(s);return"/"+t.join("/")}function se(u){return u==="/"||u.startsWith("/dev")||u.startsWith("/proc")}function ce(u){return u==="/tmp/__dispatch_subprocess__"||u.startsWith("/tmp/.subprocess_")}function ue(u){let e=H(u);return e==="/tmp"||e.startsWith("/tmp/")?!ce(e):e==="/home/user"||e.startsWith("/home/user/")?!e.startsWith("/home/user/.emscripten_cache"):!1}function Y(u,e){for(let[t,s]of e){if(u===t)return s;if(u.startsWith(t+"/"))return s+u.slice(t.length)}return u}function xe(u,e,t,s,r,n,o){function f(l){if(l.__vfsPath)return l.__vfsPath;let y=[],p=l;for(;p&&p!==p.parent;)y.unshift(p.name),p=p.parent;let w=l.mount?.mountpoint||"",E=y.join("/");return H(w+(E?"/"+E:""))}function C(){return o?.HEAPU8 instanceof Uint8Array?o.HEAPU8:o?.HEAP8 instanceof Int8Array?new Uint8Array(o.HEAP8.buffer):null}let M={lookup(l,y){let p=f(l),w=H(p+"/"+y),E=Y(w,t);if(l.contents&&l.contents[y])return l.contents[y];let m=e.statSync(E);if(!m){if(s.has(w)){let I=u.createNode(l,y,33261,0);return I.__vfsPath=w,I.node_ops=M,I.stream_ops=O,I.usedBytes=s.get(w).length,I}let b=w+"/";for(let I of s.keys())if(I.startsWith(b)){let x=u.createNode(l,y,16877,0);return x.__vfsPath=w,x.node_ops=M,x.stream_ops=O,x.contents={},x}throw new u.ErrnoError(44)}let a=m.type==="dir"?16877:33261,d=u.createNode(l,y,a,0);return d.__vfsPath=w,d.node_ops=M,d.stream_ops=O,m.type==="dir"?d.contents={}:d.usedBytes=m.size,d},getattr(l){let y=f(l),p=Y(y,t),w=e.statSync(p),E=u.isDir(l.mode),m=E?4096:s.get(y)?.length??w?.size??0,a=w?.mtimeNs?Number(w.mtimeNs/1000000n):Date.now();return{dev:1,ino:l.id,mode:l.mode,nlink:E?2:1,uid:0,gid:0,rdev:0,size:m,atime:new Date(a),mtime:new Date(a),ctime:new Date(a),blksize:4096,blocks:Math.ceil(m/512)}},readdir(l){let y=f(l),p=Y(y,t),w=new Set([".",".."]),E=e.readdirSync(p);for(let a of E)w.add(a);if(l.contents)for(let a of Object.keys(l.contents))w.add(a);let m=y==="/"?"/":y+"/";for(let a of s.keys())if(a.startsWith(m)){let b=a.slice(m.length).split("/")[0];b&&w.add(b)}return[...w]},mknod(l,y,p){let w=f(l),E=H(w+"/"+y),m=u.createNode(l,y,p,0);if(m.__vfsPath=E,m.node_ops=M,m.stream_ops=O,u.isDir(p)){m.contents={};try{e.mkdirSync(E)}catch{}}else m.usedBytes=0,s.set(E,new Uint8Array(0));return m},unlink(l,y){let p=f(l),w=H(p+"/"+y);if(r.has(w)||s.delete(w),l.contents&&delete l.contents[y],!r.has(w))try{e.deleteFileSync(w)}catch{}},rmdir(l,y){let p=f(l),w=H(p+"/"+y);l.contents&&delete l.contents[y];try{e.deleteFileSync(w)}catch{}},rename(l,y,p){let w=f(l),E=f(y),m=H(E+"/"+p),a=s.get(w);if(a){s.set(m,a),s.delete(w),e.writeFileSync(m,a);try{e.deleteFileSync(w)}catch{}}l.__vfsPath=m,l.name=p},setattr(l,y){if(y.mode!==void 0&&(l.mode=y.mode),y.size!==void 0){let p=y.size,w=f(l),E=s.get(w);if(E){if(p===0)s.set(w,new Uint8Array(0));else if(p<E.length)s.set(w,E.slice(0,p));else if(p>E.length){let m=new Uint8Array(p);m.set(E),s.set(w,m)}}l.usedBytes=p}}},O={open(l){let y=l.node;if(u.isDir(y.mode))return;let p=f(y);if(n.opens++,n.opens<=20,!s.has(p)){let w=Y(p,t),E=e.readFileSync(w);E&&s.set(p,E)}},read(l,y,p,w,E){let m=l.node,a=f(m),d=s.get(a);if(!d||E>=d.length)return 0;let b=Math.min(w,d.length-E);return y.set(d.subarray(E,E+b),p),b},write(l,y,p,w,E){let m=l.node,a=f(m),d=s.get(a)??new Uint8Array(0),b=E+w;if(b>d.length){let I=new Uint8Array(b);I.set(d),d=I}if(d.set(y.subarray(p,p+w),E),s.set(a,d),m.usedBytes=d.length,n.writes++,n.bytes+=w,n.writes<=20||n.writes%100,!se(a))try{e.writeFileSync(a,d)}catch{}return w},close(l){let y=l.node;if(u.isDir(y.mode))return;let p=f(y),w=s.get(p);if(!(!w||se(p)))try{e.writeFileSync(p,w)}catch{}},mmap(l,y,p,w,E){let m=l.node;if(!u.isFile(m.mode))throw new u.ErrnoError(43);let a=o?._malloc,d=C();if(typeof a!="function"||!d)throw new u.ErrnoError(43);let b=a(y);if(!b)throw new u.ErrnoError(48);let I=f(m),x=s.get(I);if(x&&p<x.length){let j=Math.min(x.length,p+y);d.set(x.subarray(p,j),b)}return n.mmaps++,n.mmaps<=20||n.mmaps%100,{ptr:b,allocated:!0}},msync(l,y,p,w,E){return O.write(l,y,0,w,p),0},llseek(l,y,p){let w=l.node,E=f(w),m=s.get(E)?.length??0,a=l.position;if(p===0?a=y:p===1?a+=y:p===2&&(a=m+y),a<0)throw new u.ErrnoError(28);return a}};return{mount(l){let y=u.createNode(null,"/",16877,0);return y.__vfsPath=l.mountpoint,y.node_ops=M,y.stream_ops=O,y.contents={},y},createNode:u.createNode,node_ops:M,stream_ops:O}}function we(u,e,t,s){let r=s.pathAliases??new Map,n=new Map,o=new Set,i=new Set,f=xe(u,t,r,n,o,{opens:0,writes:0,bytes:0,mmaps:0},s.runtime);u.filesystems=u.filesystems||{},u.filesystems.VFSFS=f;for(let d of s.mountPoints){try{u.mkdirTree(d)}catch{}try{u.mount(f,{},d)}catch{}}function C(d){if(d.startsWith("/"))return d;try{let b=u.cwd?.()??"/";return b==="/"?"/"+d:b+"/"+d}catch{return"/"+d}}async function M(d){let b=H(C(d));if(se(b)||b==="/"||ce(b)||ue(b)||n.has(b)||i.has(b))return;let I=Y(b,r),x=t.readFileSync(I);if(x){n.set(b,x);return}let j=t.statSync(I);if(!j){i.add(b);return}if(j.type!=="file")return;let v=await t.fetchFile(I);if(v)n.set(b,v);else{let U=b+"/",K=!1;for(let Q of n.keys())if(Q.startsWith(U)){K=!0;break}K||i.add(b)}}async function O(d){let b=H(C(d));if(se(b)||b==="/"||ce(b)||ue(b)||n.has(b)||i.has(b))return;let I=Y(b,r),x=t.statSync(I);if(x!==null){if(x.type==="file"){let U=t.readFileSync(I);U&&n.set(b,U)}return}let j=b+"/",v=!1;for(let U of n.keys())if(U.startsWith(j)){v=!0;break}v||i.add(b)}let l=0,y="",p=0,w=setInterval(()=>{l>0||a>0},5e3),E=e.onExit;e.onExit=()=>{clearInterval(w);let d=[];for(let[b,I]of n)I.length>0&&!b.startsWith("/usr/")&&!b.startsWith("/etc/")&&d.push(`${b}(${I.length}B)`);E?.()};let m=(d,b)=>{l++,y=`${d}: ${b}`,l<=100||l%100},a=0;return e.isCachedSync=d=>{let b=H(C(d));if(ce(b))return!1;if(ue(b)||se(b)||b==="/"||n.has(b)||i.has(b))return a++,!0;let I=Y(b,r),x=t.statSync(I);if(x!==null){if(x.type==="file"){let v=t.readFileSync(I);return v?(n.set(b,v),a++,!0):!1}return a++,!0}let j=b+"/";for(let v of n.keys())if(v.startsWith(j))return a++,!0;return i.add(b),a++,!0},e.onPreOpen=async d=>{m("open",d),p++,await M(d)},e.onPreStat=async d=>{m("stat",d),p++,await O(d)},e.onPreAccess=async d=>{m("access",d),p++,await O(d)},{fileData:n,protectedPaths:o}}var Te="[Emception:Kernel]";var J=class extends Error{code;constructor(e){super(`WASI proc_exit(${e})`),this.code=e}},Ee={clang:{modulePath:"/usr/lib/clang.wasm"},"clang++":{modulePath:"/usr/lib/clang.wasm"},lld:{modulePath:"/usr/lib/lld.wasm"},"wasm-ld":{modulePath:"/usr/lib/lld.wasm"},"llvm-nm":{modulePath:"/usr/lib/llvm-nm.wasm"},"llvm-ar":{modulePath:"/usr/lib/llvm-ar.wasm"},"llvm-objcopy":{modulePath:"/usr/lib/llvm-objcopy.wasm"},llc:{modulePath:"/usr/lib/llc.wasm"},"wasm-opt":{modulePath:"/usr/lib/wasm-opt.wasm"},"wasm-as":{modulePath:"/usr/lib/wasm-as.wasm"},"wasm-ctor-eval":{modulePath:"/usr/lib/wasm-ctor-eval.wasm"},"wasm-emscripten-finalize":{modulePath:"/usr/lib/wasm-emscripten-finalize.wasm"},"wasm-metadce":{modulePath:"/usr/lib/wasm-metadce.wasm"},ninja:{modulePath:"/usr/lib/ninja.wasm"},cmake:{modulePath:"/usr/lib/cmake.wasm",env:{CMAKE_ROOT:"/usr/share/cmake-4.3",CC:"/usr/bin/clang",CXX:"/usr/bin/clang++"}},curl:{modulePath:"/usr/lib/curl.wasm"}},re=new Set(["llvm-objcopy","llvm-strip","wasm-opt","wasm-metadce","wasm-ctor-eval","wasm-emscripten-finalize"]),ge="4.3.1",be=`set(CMAKE_HOST_SYSTEM "Generic-1")
set(CMAKE_HOST_SYSTEM_NAME "Generic")
set(CMAKE_HOST_SYSTEM_VERSION "1")
set(CMAKE_HOST_SYSTEM_PROCESSOR "wasm32")

set(CMAKE_SYSTEM "Generic-1")
set(CMAKE_SYSTEM_NAME "Generic")
set(CMAKE_SYSTEM_VERSION "1")
set(CMAKE_SYSTEM_PROCESSOR "wasm32")

set(CMAKE_CROSSCOMPILING "TRUE")

set(CMAKE_SYSTEM_LOADED 1)
`,Se=`set(CMAKE_CXX_COMPILER "/usr/bin/clang++")
set(CMAKE_CXX_COMPILER_ARG1 "")
set(CMAKE_CXX_COMPILER_ID "Clang")
set(CMAKE_CXX_COMPILER_VERSION "20.0.0")
set(CMAKE_CXX_COMPILER_VERSION_INTERNAL "")
set(CMAKE_CXX_COMPILER_WRAPPER "")
set(CMAKE_CXX_STANDARD_COMPUTED_DEFAULT "17")
set(CMAKE_CXX_EXTENSIONS_COMPUTED_DEFAULT "ON")
set(CMAKE_CXX_STANDARD_LATEST "26")
set(CMAKE_CXX_COMPILE_FEATURES "cxx_std_98;cxx_std_11;cxx_std_14;cxx_std_17;cxx_std_20;cxx_std_23;cxx_std_26")
set(CMAKE_CXX98_COMPILE_FEATURES "cxx_std_98")
set(CMAKE_CXX11_COMPILE_FEATURES "cxx_std_11")
set(CMAKE_CXX14_COMPILE_FEATURES "cxx_std_14")
set(CMAKE_CXX17_COMPILE_FEATURES "cxx_std_17")
set(CMAKE_CXX20_COMPILE_FEATURES "cxx_std_20")
set(CMAKE_CXX23_COMPILE_FEATURES "cxx_std_23")
set(CMAKE_CXX26_COMPILE_FEATURES "cxx_std_26")

set(CMAKE_CXX_PLATFORM_ID "")
set(CMAKE_CXX_SIMULATE_ID "")
set(CMAKE_CXX_COMPILER_FRONTEND_VARIANT "GNU")
set(CMAKE_CXX_COMPILER_APPLE_SYSROOT "")
set(CMAKE_CXX_SIMULATE_VERSION "")
set(CMAKE_CXX_COMPILER_ARCHITECTURE_ID "")

set(CMAKE_AR "/usr/bin/llvm-ar")
set(CMAKE_CXX_COMPILER_AR "")
set(CMAKE_RANLIB "/usr/bin/llvm-ar")
set(CMAKE_CXX_COMPILER_RANLIB "")
set(CMAKE_LINKER "/usr/bin/wasm-ld")
set(CMAKE_LINKER_LINK "")
set(CMAKE_LINKER_LLD "")
set(CMAKE_CXX_COMPILER_LINKER "")
set(CMAKE_CXX_COMPILER_LINKER_ID "")
set(CMAKE_CXX_COMPILER_LINKER_VERSION )
set(CMAKE_CXX_COMPILER_LINKER_FRONTEND_VARIANT )
set(CMAKE_MT "")
set(CMAKE_TAPI "")
set(CMAKE_COMPILER_IS_GNUCXX )
set(CMAKE_CXX_COMPILER_LOADED 1)
set(CMAKE_CXX_COMPILER_WORKS TRUE)
set(CMAKE_CXX_ABI_COMPILED TRUE)

set(CMAKE_CXX_COMPILER_ENV_VAR "CXX")

set(CMAKE_CXX_COMPILER_ID_RUN 1)
set(CMAKE_CXX_SOURCE_FILE_EXTENSIONS C;M;c++;cc;cpp;cxx;m;mm;mpp;CPP;ixx;cppm;ccm;cxxm;c++m)
set(CMAKE_CXX_IGNORE_EXTENSIONS inl;h;hpp;HPP;H;o;O;obj;OBJ;def;DEF;rc;RC)

set(CMAKE_CXX_LINKER_PREFERENCE 30)
set(CMAKE_CXX_LINKER_PREFERENCE_PROPAGATES 1)
set(CMAKE_CXX_LINKER_DEPFILE_SUPPORTED )
set(CMAKE_LINKER_PUSHPOP_STATE_SUPPORTED )
set(CMAKE_CXX_LINKER_PUSHPOP_STATE_SUPPORTED )

# Compiler ABI information.
set(CMAKE_CXX_SIZEOF_DATA_PTR "4")
set(CMAKE_CXX_COMPILER_ABI "")
set(CMAKE_CXX_BYTE_ORDER "LITTLE_ENDIAN")
set(CMAKE_CXX_LIBRARY_ARCHITECTURE "")

if(CMAKE_CXX_SIZEOF_DATA_PTR)
  set(CMAKE_SIZEOF_VOID_P "\${CMAKE_CXX_SIZEOF_DATA_PTR}")
endif()

set(CMAKE_CXX_CL_SHOWINCLUDES_PREFIX "")

set(CMAKE_CXX_IMPLICIT_INCLUDE_DIRECTORIES "")
set(CMAKE_CXX_IMPLICIT_LINK_LIBRARIES "")
set(CMAKE_CXX_IMPLICIT_LINK_DIRECTORIES "")
set(CMAKE_CXX_IMPLICIT_LINK_FRAMEWORK_DIRECTORIES "")
set(CMAKE_CXX_COMPILER_CLANG_RESOURCE_DIR "")

set(CMAKE_CXX_COMPILER_IMPORT_STD "")
set(CMAKE_CXX_COMPILER_IMPORT_STD_ERROR_MESSAGE  "")
set(CMAKE_CXX_STDLIB_MODULES_JSON "")
`,Pe=`set(CMAKE_C_COMPILER "/usr/bin/clang")
set(CMAKE_C_COMPILER_ARG1 "")
set(CMAKE_C_COMPILER_ID "Clang")
set(CMAKE_C_COMPILER_VERSION "20.0.0")
set(CMAKE_C_COMPILER_VERSION_INTERNAL "")
set(CMAKE_C_COMPILER_WRAPPER "")
set(CMAKE_C_STANDARD_COMPUTED_DEFAULT "17")
set(CMAKE_C_EXTENSIONS_COMPUTED_DEFAULT "ON")
set(CMAKE_C_STANDARD_LATEST "23")
set(CMAKE_C_COMPILE_FEATURES "c_std_90;c_std_99;c_std_11;c_std_17;c_std_23")
set(CMAKE_C90_COMPILE_FEATURES "c_std_90")
set(CMAKE_C99_COMPILE_FEATURES "c_std_99")
set(CMAKE_C11_COMPILE_FEATURES "c_std_11")
set(CMAKE_C17_COMPILE_FEATURES "c_std_17")
set(CMAKE_C23_COMPILE_FEATURES "c_std_23")

set(CMAKE_C_PLATFORM_ID "")
set(CMAKE_C_SIMULATE_ID "")
set(CMAKE_C_COMPILER_FRONTEND_VARIANT "GNU")
set(CMAKE_C_COMPILER_APPLE_SYSROOT "")
set(CMAKE_C_SIMULATE_VERSION "")
set(CMAKE_C_COMPILER_ARCHITECTURE_ID "")

set(CMAKE_AR "/usr/bin/llvm-ar")
set(CMAKE_C_COMPILER_AR "")
set(CMAKE_RANLIB "/usr/bin/llvm-ar")
set(CMAKE_C_COMPILER_RANLIB "")
set(CMAKE_LINKER "/usr/bin/wasm-ld")
set(CMAKE_LINKER_LINK "")
set(CMAKE_LINKER_LLD "")
set(CMAKE_C_COMPILER_LINKER "")
set(CMAKE_C_COMPILER_LINKER_ID "")
set(CMAKE_C_COMPILER_LINKER_VERSION )
set(CMAKE_C_COMPILER_LINKER_FRONTEND_VARIANT )
set(CMAKE_MT "")
set(CMAKE_TAPI "")
set(CMAKE_COMPILER_IS_GNUCC )
set(CMAKE_C_COMPILER_LOADED 1)
set(CMAKE_C_COMPILER_WORKS TRUE)
set(CMAKE_C_ABI_COMPILED TRUE)

set(CMAKE_C_COMPILER_ENV_VAR "CC")

set(CMAKE_C_COMPILER_ID_RUN 1)
set(CMAKE_C_SOURCE_FILE_EXTENSIONS c;m)
set(CMAKE_C_IGNORE_EXTENSIONS h;H;o;O;obj;OBJ;def;DEF;rc;RC)
set(CMAKE_C_LINKER_PREFERENCE 10)
set(CMAKE_C_LINKER_DEPFILE_SUPPORTED )
set(CMAKE_LINKER_PUSHPOP_STATE_SUPPORTED )
set(CMAKE_C_LINKER_PUSHPOP_STATE_SUPPORTED )

# Compiler ABI information.
set(CMAKE_C_SIZEOF_DATA_PTR "4")
set(CMAKE_C_COMPILER_ABI "")
set(CMAKE_C_BYTE_ORDER "LITTLE_ENDIAN")
set(CMAKE_C_LIBRARY_ARCHITECTURE "")

if(CMAKE_C_SIZEOF_DATA_PTR)
  set(CMAKE_SIZEOF_VOID_P "\${CMAKE_C_SIZEOF_DATA_PTR}")
endif()

set(CMAKE_C_CL_SHOWINCLUDES_PREFIX "")

set(CMAKE_C_IMPLICIT_INCLUDE_DIRECTORIES "")
set(CMAKE_C_IMPLICIT_LINK_LIBRARIES "")
set(CMAKE_C_IMPLICIT_LINK_DIRECTORIES "")
set(CMAKE_C_IMPLICIT_LINK_FRAMEWORK_DIRECTORIES "")
`,le=class{vfs;versions;constructor(e,t={pythonMajorMinor:"3.13",pythonMajorMinorCompact:"313"}){this.vfs=e,this.versions=t}getOutputPathFromArgv(e,t){let s=e.lastIndexOf("-o");if(s<0||s+1>=e.length)return null;let r=e[s+1];return r?r.startsWith("/")?r:`${(t&&t.startsWith("/")?t:"/home/user").replace(/\/$/,"")}/${r}`:null}escapeRegExp(e){return e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}tryReadProcessFile(e,t,s){let r=m=>{try{let a=e.readFile(m);return a&&a.length>0?a:null}catch{return null}},n=m=>{let a=s?.get(m)??null;return a&&a.length>0?a:null},o=r(t)??n(t);if(o)return o;if(!s)return null;let i=t.lastIndexOf("/"),c=i>=0?i===0?"/":t.slice(0,i):"/",f=i>=0?t.slice(i+1):t,C=f.lastIndexOf("."),M=C>0?f.slice(0,C):f,O=C>0?f.slice(C):"",l=c==="/"?"/":`${c}/`,y=new RegExp(`^(?:${this.escapeRegExp(f)}\\.tmp|${this.escapeRegExp(M)}-[0-9a-f]+${this.escapeRegExp(O)}\\.tmp)$`,"i"),p=new Set;p.add(`${t}.tmp`);for(let m of s.keys()){if(!m.startsWith(l))continue;let a=m.slice(l.length);a.includes("/")||y.test(a)&&p.add(m)}try{let m=e.readdir(c).filter(a=>a!=="."&&a!=="..");for(let a of m)y.test(a)&&p.add(`${l}${a}`.replace(/^\/\//,"/"))}catch{}let w=null,E=null;for(let m of p){let a=r(m)??n(m);a&&(!w||a.length>w.length)&&(w=a,E=m)}return w}async run(e,t,s={}){let r=performance.now(),n=e.includes("/")&&e.split("/").pop()||e;if(n==="node")return this.runJavaScript(t,s);if(n==="wasi-run")return this.runWasi(t,s);if(n==="ninja"){let c=s.isInfoQuery||t.some(C=>C==="--version"||C==="-v"),f=t.some(C=>C==="-t");if(!c&&!f)return this.ninjaBuildBypass(t,s)}if(n==="emcc"||n==="em++"){let c="/usr/lib/emscripten/emcc.py";t.length>0?t=[t[0],c,...t.slice(1)]:t=[e,c]}if(n==="wasm-ld"||n==="lld"){t=t.map(f=>f.replace("/usr/lib/emscripten/cache/sysroot/lib","/usr/lib/emscripten/cache-lib").replace("/home/user/.emscripten_cache/sysroot/lib","/usr/lib/emscripten/cache-lib"));let c=t.some(f=>f.endsWith("/crt1.o"));t=t.filter(f=>!f.endsWith("/crt1.o")),c&&!t.some(f=>f.startsWith("--entry=")||f==="--entry"||f==="--no-entry")&&t.push("--entry=main")}if(n==="cmake"){let c=[["CMAKE_SYSTEM_NAME","Generic"],["CMAKE_MAKE_PROGRAM","/usr/bin/ninja"],["CMAKE_C_COMPILER","/usr/bin/clang"],["CMAKE_CXX_COMPILER","/usr/bin/clang++"],["CMAKE_C_COMPILER_FORCED:BOOL","TRUE"],["CMAKE_CXX_COMPILER_FORCED:BOOL","TRUE"],["CMAKE_C_COMPILER_WORKS:BOOL","TRUE"],["CMAKE_CXX_COMPILER_WORKS:BOOL","TRUE"],["CMAKE_C_COMPILER_ID_RUN:BOOL","1"],["CMAKE_CXX_COMPILER_ID_RUN:BOOL","1"],["CMAKE_C_COMPILER_ID:STRING","Clang"],["CMAKE_CXX_COMPILER_ID:STRING","Clang"],["CMAKE_AR","/usr/bin/llvm-ar"],["CMAKE_RANLIB","/usr/bin/llvm-ar"],["CMAKE_C_FLAGS","--target=wasm32-unknown-emscripten --sysroot=/usr -isystem /usr/include/compat"],["CMAKE_CXX_FLAGS","--target=wasm32-unknown-emscripten --sysroot=/usr -isystem /usr/include/compat"],["CMAKE_C_COMPILER_ENV_VAR:STRING","CC"],["CMAKE_CXX_COMPILER_ENV_VAR:STRING","CXX"]],f=[];for(let[C,M]of c){let O=C.replace(/:.*$/,"");t.some(y=>y.match(/^-D([^:=]+)/)?.[1]===O)||f.push(`-D${C}=${M}`)}f.length>0&&(t=[...t,...f])}let o;try{o=this.resolveToolDescriptor(e)}catch{let c=`${n}: command not found`;return s.onStderr?.(c),{exitCode:127,stdout:"",stderr:c}}if(!await this.vfs.fetchFile(o.modulePath)){if(re.has(n))return{exitCode:0,stdout:"",stderr:""};let f=`${n}: tool not available (WASM module not found at ${o.modulePath}). Build it first with: npm run build:${n}`;return s.onStderr?.(f),{exitCode:127,stdout:"",stderr:f}}if(n==="emcc"||n==="em++"){let c=t.some(M=>/^-g[1-9]?$/.test(M)||M==="-O0"),f=t.some(M=>/^-fsanitize=/.test(M)),C=[];c&&C.push(this.vfs.preloadBundle("cache-debug").catch(()=>{})),f&&C.push(this.vfs.preloadBundle("cache-sanitizers").catch(()=>{})),C.length>0&&Promise.all(C)}return await this.spawnProcess(o,t,s,n)}async ninjaBuildBypass(e,t){let s=performance.now(),r=".",n=e.indexOf("-C");n>=0&&n+1<e.length&&(r=e[n+1]);let o=`${r}/build.ninja`,i=await this.vfs.fetchFile(o);if(!i){let m=`ninja: error: loading '${o}'.`;return t.onStderr?.(m),{exitCode:1,stdout:"",stderr:m}}let c=new TextDecoder().decode(i),f=await this.resolveNinjaIncludes(c,r),C=this.parseBuildNinja(f);if(C.length===0){let m="ninja: no work to do.";return t.onStdout?.(m),{exitCode:0,stdout:m,stderr:""}}let M=performance.now(),O=C.join(" "),l=/\s-g[1-9]?\s|\s-O0\s/.test(O),y=/-fsanitize=/.test(O);try{await Promise.all([this.vfs.preloadBundle("clang"),this.vfs.preloadBundle("lld"),this.vfs.preloadBundle("usr-include"),this.vfs.preloadBundle("sdl3"),this.vfs.preloadBundle("cache-core"),this.vfs.preloadBundle("python-runtime"),this.vfs.preloadBundle("emscripten-core"),...l?[this.vfs.preloadBundle("cache-debug")]:[],...y?[this.vfs.preloadBundle("cache-sanitizers")]:[]])}catch{}let p=[],w=[];for(let m=0;m<C.length;m++){let a=C[m],d=`[${m+1}/${C.length}]`,b=a.replace(/^:\s*&&\s*/,"").replace(/\s*&&\s*:$/,"").trim();if(!b||b===":")continue;let I=b.length>120?b.slice(0,117)+"...":b;t.onStdout?.(`${d} ${I}`);let x=this.parseCommand(b);if(x.length===0)continue;let j=x[0].split("/").pop()??"";if((j==="clang"||j==="clang++")&&!x.includes("-c")){x=this.transformLinkToWasmLd(x);let K=x.join(" ")}let U=await this.run(x[0],x,{cwd:r,onStdout:K=>{p.push(K),t.onStdout?.(K)},onStderr:K=>{w.push(K),t.onStderr?.(K)}});if(U.exitCode!==0)return{exitCode:U.exitCode,stdout:p.join(`
`),stderr:w.join(`
`)}}let E=((performance.now()-s)/1e3).toFixed(2);return{exitCode:0,stdout:p.join(`
`),stderr:w.join(`
`)}}transformLinkToWasmLd(e){let t=[],s="a.out",r=[];for(let n=1;n<e.length;n++){let o=e[n];if(o==="-o"&&n+1<e.length){s=e[n+1],n++;continue}if(!(o.startsWith("--target=")||o.startsWith("--sysroot=")||o.startsWith("-std="))){if(o==="--target"||o==="--sysroot"||o==="-isystem"){n++;continue}if(!o.startsWith("-isystem")){if(o.endsWith(".obj")||o.endsWith(".o")||o.endsWith(".a")){t.push(o);continue}(o.startsWith("-L")||o.startsWith("-l")||o.startsWith("-Wl,"))&&r.push(o)}}}return["/usr/bin/wasm-ld",...t,"-o",s,"-L/usr/lib/emscripten/cache-lib/wasm32-emscripten","-lc++-noexcept","-lc++abi-noexcept","-lc","-ldlmalloc","-lcompiler_rt","--entry=main","--export=__wasm_call_ctors","--allow-undefined",...r]}async resolveNinjaIncludes(e,t){let s=e.split(`
`),r=[];for(let n of s){let o=n.trim();if(o.startsWith("include ")||o.startsWith("subninja ")){let i=o.startsWith("include")?"include":"subninja",c=o.slice(i.length+1).trim(),f=c.startsWith("/")?c:`${t}/${c}`,C=await this.vfs.fetchFile(f);if(C){let M=new TextDecoder().decode(C),O=await this.resolveNinjaIncludes(M,t);r.push(O)}}else r.push(n)}return r.join(`
`)}parseBuildNinja(e){let t=new Map,s=new Map,r=[],n=e.split(`
`),o=0,i=null,c=new Map,f=null;for(;o<n.length;){let p=n[o],E=p.trimEnd();for(;E.endsWith("$")&&o+1<n.length;)o++,E=E.slice(0,-1)+n[o].trimEnd();if(E.trim()===""||E.trim().startsWith("#")){o++;continue}if(p.startsWith("  ")||p.startsWith("	")){let m=E.trim(),a=m.indexOf(" = ");if(a>0){let d=m.slice(0,a).trim(),b=m.slice(a+3);i?c.set(d,b):f&&f.vars.set(d,b)}else m.startsWith("command = ")&&i&&c.set("command",m.slice(10));o++;continue}if(i){let m=c.get("command");m&&t.set(i,m),i=null,c=new Map}if(f&&(r.push(f),f=null),E.startsWith("rule "))i=E.slice(5).trim(),c=new Map;else if(E.startsWith("build ")){let m=E.slice(6),a=m.indexOf(": ");if(a<0){o++;continue}let d=m.slice(0,a).trim(),I=m.slice(a+2).trim().split(/\s+/),x=I[0]||"",j=[],v=[],U=!1;for(let K=1;K<I.length;K++){if(I[K]==="|"||I[K]==="||"){U=!0;continue}(U?v:j).push(I[K])}if(x==="phony"||x==="RERUN_CMAKE"||x==="CLEAN"||x==="HELP"||x==="CUSTOM_COMMAND"){o++;continue}f={outputs:d.split(/\s+/).filter(Boolean),rule:x,inputs:j,orderOnly:v,vars:new Map}}else if(E.includes(" = ")&&!E.startsWith(" ")){let m=E.indexOf(" = "),a=E.slice(0,m).trim(),d=E.slice(m+3);s.set(a,d)}else E.startsWith("default ")||E.startsWith("pool ")||E.startsWith("include ")||E.startsWith("subninja ");o++}if(i){let p=c.get("command");p&&t.set(i,p)}f&&r.push(f);let C=new Map;for(let p=0;p<r.length;p++)for(let w of r[p].outputs)C.set(w,p);let M=new Set,O=[],l=p=>{if(M.has(p))return;M.add(p);let w=r[p];for(let E of w.inputs){let m=C.get(E);m!==void 0&&l(m)}O.push(p)};for(let p=0;p<r.length;p++)l(p);let y=[];for(let p of O){let w=r[p],E=t.get(w.rule);if(!E)continue;let m=new Map(s);for(let[d,b]of w.vars)m.set(d,b);m.set("in",w.inputs.join(" ")),m.set("in_newline",w.inputs.join(`
`)),m.set("out",w.outputs.join(" "));let a=E;a=a.replace(/\$\{([^}]+)\}|\$([a-zA-Z_][a-zA-Z0-9_]*)/g,(d,b,I)=>{let x=b||I;return m.get(x)??""}),a=a.replace(/\$\n\s*/g,""),y.push(a)}return y}async system(e,t){let s=this.parseCommand(e);return s.length===0?0:(await this.run(s[0],s,{cwd:t})).exitCode}async getFile(e){return this.vfs.fetchFile(e)}async listDir(e){try{return await this.vfs.overlay.readdir(e)}catch{return[]}}async spawnProcess(e,t,s,r){let n=performance.now(),o=[],i=[],c=performance.now(),f=await this.loadModuleFactory(e.modulePath),C=e.modulePath.includes("python"),M=!!s.stdin,O={PYTHONHOME:"/usr",PYTHONPATH:`/usr/lib/python${this.versions.pythonMajorMinor}:/usr/lib/emscripten`,PATH:"/usr/bin",HOME:"/home/user",TMPDIR:"/tmp",EM_CONFIG:"/etc/emscripten.config",PYTHONDONTWRITEBYTECODE:"1",PYTHONUNBUFFERED:"1",...C?{EMCC_SKIP_SANITY_CHECK:"1"}:{},...M?{_EMCEPTION_INTERACTIVE:"1"}:{},...e.env||{},...s.env||{}},l=this.vfs,y,p=performance.now(),w=t[0]||"tool",m={noInitialRun:!0,noExitRuntime:!1,thisProgram:w.startsWith("/")?w:`/usr/bin/${w}`,ENV:O,onAbort:h=>{},print:h=>{o.push(h),s.onStdout?.(h)},printErr:h=>{i.push(h),s.onStderr?.(h)},stdin:s.stdin?(()=>{let h=!1;return()=>{if(y?.(),h)return h=!1,null;let _=s.stdin();return _===10&&(h=!0),_}})():()=>null,locateFile:h=>{if(h.endsWith(".wasm")){let _=l.getUrl(e.modulePath);if(_)return _.startsWith("blob:")?_:_.replace(/\.(br|gz)$/,"")}return h},arguments:t.slice(1)},a=null;m.systemCallbackSync=h=>{if(h==="__dispatch_subprocess"&&a)try{let _=String(a.FS.readFile("/tmp/.subprocess_request",{encoding:"utf8"})),$=JSON.parse(_),P=this.parseCommand($.cmd);if(P.length===0)return a.FS.writeFile("/tmp/.subprocess_stdout",""),a.FS.writeFile("/tmp/.subprocess_stderr",""),0;let S=P[0].split("/").pop()??"",A=P.includes("--version")||P.includes("-v");if(S==="ninja"&&A)return a.FS.writeFile("/tmp/.subprocess_stdout",`1.12.1
`),a.FS.writeFile("/tmp/.subprocess_stderr",""),0;if(S==="ninja"&&P.includes("-t")&&P.includes("restat")||re.has(S)&&A)return a.FS.writeFile("/tmp/.subprocess_stdout",""),a.FS.writeFile("/tmp/.subprocess_stderr",""),0}catch{}},m.systemCallback=async h=>{if(h==="__dispatch_subprocess"&&a)try{let _=String(a.FS.readFile("/tmp/.subprocess_request",{encoding:"utf8"})),$=JSON.parse(_),P=this.parseCommand($.cmd);if(P.length===0)return a.FS.writeFile("/tmp/.subprocess_stdout",""),a.FS.writeFile("/tmp/.subprocess_stderr",""),0;let S=P[0].split("/").pop()??P[0],A=P.includes("--version")||P.includes("-v"),T=[],k=[],L=await this.run(P[0],P,{cwd:$.cwd||s.cwd,onStdout:B=>T.push(B),onStderr:B=>k.push(B),isInfoQuery:A}),R=S==="ninja"&&A,F=L.exitCode;if(R){let B=T.join(`
`).trim();if(!B||F!==0){T.length=0,T.push(`1.12.1
`),F=0;let N=`${Te}   [subprocess] ninja --version probe was unusable (exit=${L.exitCode}, stdout="${B}"); using fallback version 1.12.1`;s.onStderr?.(N)}}if(a.FS.writeFile("/tmp/.subprocess_stdout",T.join(`
`)),a.FS.writeFile("/tmp/.subprocess_stderr",k.join(`
`)),k.length>0)for(let B of k);return F!==0&&re.has(S)&&(F=0,a.FS.writeFile("/tmp/.subprocess_stderr","")),F<<8|0}catch(_){let $=_ instanceof Error?_.message:String(_);return a&&(a.FS.writeFile("/tmp/.subprocess_stdout",""),a.FS.writeFile("/tmp/.subprocess_stderr",$)),256}if(h==="__dispatch_curl"&&a)try{let $=String(a.FS.readFile("/tmp/.curl_request",{encoding:"utf8"})).split(`
`).filter(G=>G.length>0);if($.length===0)return 256;let P=$[0].indexOf(" "),S=P>0?$[0].slice(0,P):"GET",A=P>0?$[0].slice(P+1):$[0],T=new Headers,k=!1,L=0;for(let G=1;G<$.length;G++){let W=$[G].indexOf(":");if(W<=0)continue;let V=$[G].slice(0,W).trim(),q=$[G].slice(W+1).trim();if(V==="X-Curl-Follow"){k=q==="1";continue}if(V==="X-Curl-Timeout"){L=parseInt(q,10)*1e3;continue}T.set(V,q)}let R;try{R=a.FS.readFile("/tmp/.curl_request_body"),R.length===0&&(R=void 0)}catch{R=void 0}let F={method:S,headers:T,redirect:k?"follow":"manual"};R&&S!=="GET"&&S!=="HEAD"&&(F.body=R);let g;if(L>0){let G=new AbortController,W=setTimeout(()=>G.abort(),L);F.signal=G.signal;try{g=await fetch(A,F)}finally{clearTimeout(W)}}else g=await fetch(A,F);let B=[String(g.status)];g.headers.forEach((G,W)=>{B.push(`${W}: ${G}`)}),a.FS.writeFile("/tmp/.curl_response",B.join(`
`)+`
`);let N=new Uint8Array(await g.arrayBuffer());return a.FS.writeFile("/tmp/.curl_response_body",N),0}catch(_){let $=_ instanceof Error?_.message:String(_);return a&&(a.FS.writeFile("/tmp/.curl_response",`0
`),a.FS.writeFile("/tmp/.curl_response_body",new Uint8Array(0))),256}return-52};let d;try{d=await f(m),a=d}catch(h){let _=h instanceof Error?h.message:String(h);return{exitCode:1,stdout:o.join(`
`),stderr:`Failed to instantiate ${e.modulePath}: ${_}`}}if((r==="clang"||r==="wasm-ld"||r==="lld")&&typeof d.callMain=="function"){let h=String(d.callMain)}if(!d.FS)return{exitCode:0,stdout:o.join(`
`),stderr:i.join(`
`)};let b=performance.now();m.__modulePath=e.modulePath;let{fileData:I,protectedPaths:x}=this.setupProcessFS(d,m,s);if(M){try{let h=d.FS.streams;if(h)for(let _ of[1,2]){let $=h[_];if(!$?.tty)continue;let P=_===1;$.tty.output=[];let S=$.stream_ops;$.stream_ops={...S,write:(A,T,k,L)=>{if(!L)return 0;let R=new TextDecoder().decode(T.subarray(k,k+L));return P?(o.push(R),s.onStdout?.(R)):(i.push(R),s.onStderr?.(R)),L}}}}catch{}y=()=>{}}if(C){try{let $=typeof te=="string"?new TextEncoder().encode(te):te,P=`/usr/lib/python${this.versions.pythonMajorMinor}`;I.set(`${P}/subprocess.py`,$);let S=this.versions.pythonMajorMinor.replace(".",""),A=["subprocess","sitecustomize"];for(let T of A){let k=`${P}/__pycache__/${T}.cpython-${S}.pyc`;I.set(k,new Uint8Array(0))}}catch{}try{I.set(`/usr/lib/python${this.versions.pythonMajorMinor}/sitecustomize.py`,new TextEncoder().encode(`
import sys, io, os, traceback as _tb

_interactive = os.environ.get('_EMCEPTION_INTERACTIVE') == '1'

# Write a marker file so we know sitecustomize.py ran
try:
    with open('/tmp/site_init.ok', 'w') as _f:
        _f.write('sitecustomize loaded\\n')
        _f.write(f'sys.path = {sys.path}\\n')
        _f.write(f'sys.argv = {sys.argv}\\n')
        _f.write(f'interactive = {_interactive}\\n')
        _f.write(f'sys.stdout = {sys.stdout!r}\\n')
        _f.write(f'sys.stderr = {sys.stderr!r}\\n')
        _f.write(f'sys.stdin  = {sys.stdin!r}\\n')
except: pass

if not _interactive:
    class _SafeStderr(io.TextIOBase):
        """File-backed stderr replacement since WASM fd 2 yields EBADF."""
        def write(self, s):
            try:
                with open('/tmp/stderr.log', 'a') as f:
                    f.write(str(s))
            except: pass
            return len(str(s))
        def flush(self): pass
        def writable(self): return True
        @property
        def encoding(self): return 'utf-8'
        @property
        def errors(self): return 'backslashreplace'

    class _SafeStdout(io.TextIOBase):
        """File-backed stdout replacement since WASM fd 1 may be None/invalid."""
        def write(self, s):
            try:
                with open('/tmp/stdout.log', 'a') as f:
                    f.write(str(s))
            except: pass
            return len(str(s))
        def flush(self): pass
        def writable(self): return True
        @property
        def encoding(self): return 'utf-8'
        @property
        def errors(self): return 'backslashreplace'

    if sys.stdout is None:
        sys.stdout = _SafeStdout()
        sys.__stdout__ = sys.stdout

    sys.stderr = _SafeStderr()
    sys.__stderr__ = sys.stderr
else:
    # Interactive mode: Emscripten's TTY is wired to forward output to
    # the browser terminal, but CPython may set sys.stdout/sys.stderr to
    # None when it cannot detect a valid terminal at startup.  Always
    # re-create stdio wrappers around fd 0/1/2 so print()/input() work.
    try:
        sys.stdout = io.TextIOWrapper(
            io.BufferedWriter(io.FileIO(1, 'w', closefd=False)),
            line_buffering=True, write_through=True)
        sys.__stdout__ = sys.stdout
    except Exception as _e:
        with open('/tmp/site_init.ok', 'a') as _f:
            _f.write(f'stdout reconstruction failed: {_e}\\n')
    try:
        sys.stderr = io.TextIOWrapper(
            io.BufferedWriter(io.FileIO(2, 'w', closefd=False)),
            line_buffering=True, write_through=True)
        sys.__stderr__ = sys.stderr
    except Exception as _e:
        with open('/tmp/site_init.ok', 'a') as _f:
            _f.write(f'stderr reconstruction failed: {_e}\\n')
    try:
        sys.stdin = io.TextIOWrapper(
            io.BufferedReader(io.FileIO(0, 'r', closefd=False)))
        sys.__stdin__ = sys.stdin
    except Exception as _e:
        with open('/tmp/site_init.ok', 'a') as _f:
            _f.write(f'stdin reconstruction failed: {_e}\\n')

_orig = sys.excepthook
def _hook(t, v, tb):
    try:
        with open('/tmp/python_error.txt', 'w') as f:
            _tb.print_exception(t, v, tb, file=f)
    except: pass
    try: _orig(t, v, tb)
    except: pass
sys.excepthook = _hook
`))}catch{}try{let $="/usr/lib/emscripten/tools/ports/__init__.py",P=await this.vfs.fetchFile?.($).catch(()=>null);if(P){let S=new TextDecoder().decode(P),A=!1,T=`    """This function only fetches the port and returns True when the port is up to date, False otherwise"""
    # To compute the sha512 hash`;if(S.includes(T)&&(S=S.replace(T,`    """This function only fetches the port and returns True when the port is up to date, False otherwise"""
    return True  # Emception: all ports pre-built in CDN bundles
    # To compute the sha512 hash`),A=!0),A){I.set($,new TextEncoder().encode(S));let L=`/usr/lib/emscripten/tools/ports/__pycache__/__init__.cpython-${this.versions.pythonMajorMinor.replace(".","")}.pyc`;I.set(L,new Uint8Array(0))}}}catch{}let h=`#!/bin/sh
echo "emscripten sdl-config called with $*" >&2
for arg in "$@"; do
  case "$arg" in
    --cflags|--libs)
      echo "-sUSE_SDL"
      ;;
    --version)
      echo "1.3.0"
      ;;
  esac
done
`,_=`#!/bin/sh
echo "emscripten sdl2-config called with $*" >&2
for arg in "$@"; do
  case "$arg" in
    --cflags|--libs)
      echo "-sUSE_SDL=2"
      ;;
    --version)
      echo "2.0.10"
      ;;
  esac
done
`;I.set("/usr/lib/emscripten/system/bin/sdl-config",new TextEncoder().encode(h)),I.set("/usr/lib/emscripten/system/bin/sdl2-config",new TextEncoder().encode(_)),this.installToolStubs(I)}if(e.modulePath==="/usr/lib/cmake.wasm"&&this.installToolStubs(I),e.modulePath==="/usr/lib/cmake.wasm"){this.preSeedCmakeBuildDir(t,I,x,d,s.onStderr);let h=[];h.push(`[cmake-diag] fileData entries (${I.size}):`);for(let P of I.keys())(P.includes("CMakeFiles")||P.includes("cmake"))&&h.push(`  ${P} (${I.get(P).length}B)`);h.push(`[cmake-diag] protectedPaths (${x.size}): ${[...x].join(", ")}`);let _=t.filter(P=>P.startsWith("-D"));h.push(`[cmake-diag] -D flags (${_.length}): ${_.join(" ")}`),h.push(`[cmake-diag] argv: ${t.join(" ")}`);let $=h.join(`
`);s.onStderr?.($)}if(e.modulePath==="/usr/lib/cmake.wasm"){let h=performance.now();try{await Promise.all([this.vfs.preloadBundle("usr-share"),this.vfs.preloadBundle("usr-bin")])}catch{}let _=[],$="/usr/share/cmake-4.3/Modules/CMakeDetermineCXXCompiler.cmake";try{let P=await this.vfs.fetchFile($);if(P){let A=new TextDecoder().decode(P).includes("CMAKE_CXX_COMPILER AND CMAKE_CXX_COMPILER_ID AND CMAKE_CXX_COMPILER_FORCED");_.push(`[cmake-diag] sysroot ${$}: loaded (${P.length}B), early-return=${A}`),A||_.push("[cmake-diag] \u26A0\uFE0F SYSROOT MISSING EARLY-RETURN PATCH! CDN bundle is stale.")}else _.push(`[cmake-diag] \u26A0\uFE0F sysroot ${$}: NOT FOUND in VFS`)}catch(P){_.push(`[cmake-diag] \u26A0\uFE0F sysroot check failed: ${P}`)}if(_.length>0){let P=_.join(`
`);s.onStderr?.(P)}{let S=`${this.extractCmakeBuildDir(t)}/CMakeFiles/${ge}`,A=[[`${S}/CMakeSystem.cmake`,be],[`${S}/CMakeCXXCompiler.cmake`,Se],[`${S}/CMakeCCompiler.cmake`,Pe]],T=new TextEncoder,k=["[cmake-diag] FS verification (pre-callMain):"];for(let[R,F]of A)try{let g=d.FS.stat(R);k.push(`  FS.stat(${R}): OK size=${g.size}`)}catch(g){let B=g instanceof Error?g.message:String(g);k.push(`  FS.stat(${R}): FAIL \u2014 ${B}`);try{d.FS.mkdirTree(S)}catch{}try{d.FS.writeFile(R,T.encode(F)),k.push("    \u2192 retry writeFile: OK")}catch(N){let G=N instanceof Error?N.message:String(N);k.push(`    \u2192 retry writeFile: FAIL \u2014 ${G}`)}}try{let R=d.FS.readdir(S);k.push(`  readdir(${S}): [${R.join(", ")}]`)}catch(R){let F=R instanceof Error?R.message:String(R);k.push(`  readdir(${S}): FAIL \u2014 ${F}`)}let L=k.join(`
`);s.onStderr?.(L)}{let P=performance.now(),S=["usr-share","usr-bin"],A=[];for(let L of S){let R=this.vfs.getBundleFilePaths(L);for(let F of R)A.push(F)}let T=50,k=0;for(let L=0;L<A.length;L+=T){let R=A.slice(L,L+T),F=await Promise.all(R.map(g=>this.vfs.fetchFile(g).catch(()=>null)));for(let g=0;g<R.length;g++)if(F[g])try{d.FS.writeFile(R[g],F[g]),k++}catch{}}}}if(e.modulePath==="/usr/lib/clang.wasm"){let h=performance.now(),_=(s.hints?.bundlesNeeded??[]).includes("sdl3");try{await Promise.all([this.vfs.preloadBundle("clang-headers"),this.vfs.preloadBundle("usr-include"),this.vfs.preloadBundle("sdl3"),this.vfs.preloadBundle("cache-core"),..._?[this.vfs.preloadBundle("imgui").catch(()=>{})]:[]])}catch{}let $=performance.now(),P=_?["clang-headers","usr-include","sdl3","imgui"]:["clang-headers","usr-include","sdl3"],S=[];for(let k of P)for(let L of this.vfs.getBundleFilePaths(k))S.push(L);let A=100,T=0;for(let k=0;k<S.length;k+=A){let L=S.slice(k,k+A),R=await Promise.all(L.map(F=>this.vfs.fetchFile(F).catch(()=>null)));for(let F=0;F<L.length;F++)if(R[F])try{d.FS.writeFile(L[F],R[F]),T++}catch{}}}if(e.modulePath==="/usr/lib/lld.wasm"){let h=performance.now(),_=s.hints?.bundlesNeeded??[],$=["sdl3","raylib","allegro"].filter(F=>_.includes(F));try{await Promise.all([this.vfs.preloadBundle("cache-core"),...$.map(g=>this.vfs.preloadBundle(g))]);let F=["cache-core",...$].join(" + ")}catch{}let P=performance.now(),S=[];for(let F of["cache-core",...$])for(let g of this.vfs.getBundleFilePaths(F))S.push(g);let A=0,T=await Promise.all(S.map(F=>this.vfs.fetchFile(F).catch(()=>null)));for(let F=0;F<S.length;F++)if(T[F])try{d.FS.writeFile(S[F],T[F]),A++}catch{}let k=["cache-core",...$].join("+"),L=new Set(S),R=t.filter(F=>F.endsWith(".a")&&!L.has(F));if(R.length>0){let F=performance.now(),g=0,B=await Promise.all(R.map(N=>this.vfs.fetchFile(N).catch(()=>null)));for(let N=0;N<R.length;N++)if(B[N])try{d.FS.writeFile(R[N],B[N]),g++}catch{}}}if(C){let h=performance.now(),_=s.hints?.bundlesNeeded?.includes("sdl3")??!1;try{await Promise.all([this.vfs.preloadBundle("python-runtime"),this.vfs.preloadBundle("emscripten-core"),..._?[this.vfs.preloadBundle("sdl3")]:[]])}catch{}let $=performance.now(),P=new Set(["subprocess","sitecustomize"]),S=["python-runtime","emscripten-core","sdl3"],A=[];for(let L of S)for(let R of this.vfs.getBundleFilePaths(L))if(!I.has(R)){if(R.includes("__pycache__/")){let g=(R.split("/").pop()??"").split(".")[0];if(P.has(g))continue}A.push(R)}let T=100,k=0;for(let L=0;L<A.length;L+=T){let R=A.slice(L,L+T),F=await Promise.all(R.map(g=>this.vfs.fetchFile(g).catch(()=>null)));for(let g=0;g<R.length;g++)if(F[g])try{d.FS.writeFile(R[g],F[g]),k++}catch{}}{let L=this;m.subprocessDispatch=async()=>{if(!a)return;let R;try{let W=String(a.FS.readFile("/tmp/.subprocess_request",{encoding:"utf8"}));R=JSON.parse(W)}catch{a.FS.writeFile("/tmp/__dispatch_subprocess__","1"),a.FS.writeFile("/tmp/.subprocess_stdout",""),a.FS.writeFile("/tmp/.subprocess_stderr","Failed to read subprocess request");return}let F=L.parseCommand(R.cmd);if(F.length===0){a.FS.writeFile("/tmp/__dispatch_subprocess__","0"),a.FS.writeFile("/tmp/.subprocess_stdout",""),a.FS.writeFile("/tmp/.subprocess_stderr","");return}let g=F[0].split("/").pop()??F[0],B=F.includes("--version")||F.includes("-v");if(g==="ninja"&&B){a.FS.writeFile("/tmp/__dispatch_subprocess__","0"),a.FS.writeFile("/tmp/.subprocess_stdout",`1.12.1
`),a.FS.writeFile("/tmp/.subprocess_stderr","");return}let N=[],G=[];try{let V=(await L.run(F[0],F,{cwd:R.cwd||s.cwd,onStdout:q=>N.push(q),onStderr:q=>G.push(q),isInfoQuery:B})).exitCode;if(g==="ninja"&&B&&(!N.join(`
`).trim()||V!==0)&&(N.length=0,N.push(`1.12.1
`),V=0),V!==0&&re.has(g)&&(V=0),a.FS.writeFile("/tmp/__dispatch_subprocess__",String(V)),a.FS.writeFile("/tmp/.subprocess_stdout",N.join(`
`)),a.FS.writeFile("/tmp/.subprocess_stderr",G.join(`
`)),G.length>0)for(let q of G);}catch(W){let V=W instanceof Error?W.message:String(W);a.FS.writeFile("/tmp/__dispatch_subprocess__","1"),a.FS.writeFile("/tmp/.subprocess_stdout",""),a.FS.writeFile("/tmp/.subprocess_stderr",V)}},d.subprocessDispatch=m.subprocessDispatch}}let j=re.has(r),v=this.getOutputPathFromArgv(t,s.cwd),U=null;if(j&&v)try{let h=await this.vfs.fetchFile(v);h&&(U=new Uint8Array(h))}catch{}let K=performance.now(),Q=t.slice(1),X;try{if(typeof d.callMain=="function"){let h=d.callMain(Q);if(h&&typeof h.then=="function"){let _=!1,$=setInterval(()=>{},1e4);try{X=await h??0}finally{_=!0,clearInterval($)}}else X=h??0}else X=d.EXITSTATUS??0}catch(h){if(h&&typeof h=="object"&&"status"in h)X=h.status;else{X=d.EXITSTATUS??1;let _=h instanceof Error?h.message:String(h);if(_.includes("exit(0)")||X===0)X=0;else{h instanceof Error&&h.stack;try{let $=d.wasmMemory}catch{}i.length>0,i.push(_),s.onStderr?.(_)}}}if(y?.(),C&&X===120&&(X=0),j&&X!==0&&v&&U&&this.vfs.writeFileSync(v,U),X===0&&d.FS&&v){let h=this.tryReadProcessFile(d.FS,v,I);if(h)this.vfs.writeFileSync(v,h);else{try{let _=v.substring(0,v.lastIndexOf("/"))||"/",$=d.FS.readdir(_).filter(P=>P!=="."&&P!=="..");for(let P of $)try{let S=(_==="/"?"":_)+"/"+P,A=d.FS.stat(S)}catch{}}catch{}for(let _ of["/tmp","/home/user"])if(_!==v.substring(0,v.lastIndexOf("/")))try{let $=d.FS.readdir(_).filter(P=>P!=="."&&P!=="..")}catch{}}}if(C&&d.FS)try{try{let h=new TextDecoder().decode(d.FS.readFile("/tmp/site_init.ok"))}catch{}try{let h=new TextDecoder().decode(d.FS.readFile("/tmp/python_error.txt"));h.length>0;for(let _ of h.split(`
`))_.length>0&&(i.push(_),s.onStderr?.(_))}catch{}try{let h=new TextDecoder().decode(d.FS.readFile("/tmp/stderr.log"));if(h.length>0)for(let _ of h.split(`
`))_.length>0&&(i.push(_),s.onStderr?.(_))}catch{}try{let h=new TextDecoder().decode(d.FS.readFile("/tmp/stdout.log"));if(h.length>0)for(let _ of h.split(`
`))_.length>0&&(o.push(_),s.onStdout?.(_))}catch{}}catch{}return{exitCode:X,stdout:o.join(`
`),stderr:i.join(`
`)}}installToolStubs(e){let t=new TextEncoder().encode(`stub
`),s=["/usr/bin/clang","/usr/bin/clang++","/usr/bin/wasm-ld","/usr/bin/lld","/usr/bin/llvm-ar","/usr/bin/llvm-nm","/usr/bin/llvm-objcopy","/usr/bin/llc","/usr/bin/wasm-opt","/usr/bin/wasm-as","/usr/bin/wasm-ctor-eval","/usr/bin/wasm-emscripten-finalize","/usr/bin/wasm-metadce","/usr/bin/node","/usr/bin/python3","/usr/bin/em++","/usr/bin/emcc","/usr/bin/ninja","/usr/bin/cmake"];for(let r of s)e.set(r,t)}preSeedCmakeBuildDir(e,t,s,r,n){let i=`${this.extractCmakeBuildDir(e)}/CMakeFiles/${ge}`,c=new TextEncoder,f=[];try{r.FS.mkdirTree(i),f.push(`[cmake-preSeed] mkdirTree(${i}) OK`)}catch(O){let l=O instanceof Error?O.message:String(O);f.push(`[cmake-preSeed] \u26A0\uFE0F mkdirTree(${i}) FAILED: ${l}`)}let C=[[`${i}/CMakeSystem.cmake`,be],[`${i}/CMakeCXXCompiler.cmake`,Se],[`${i}/CMakeCCompiler.cmake`,Pe]];for(let[O,l]of C){let y=c.encode(l);t.set(O,y);try{r.FS.writeFile(O,y),f.push(`[cmake-preSeed] FS.writeFile(${O}) OK (${y.length}B)`)}catch(p){let w=p instanceof Error?p.message:String(p);f.push(`[cmake-preSeed] FS.writeFile(${O}) FAILED: ${w}`)}try{this.vfs.writeFileSync(O,y)}catch{}s.add(O)}f.push(`[cmake-preSeed] Done: ${i} (${C.length} files, ${s.size} protected)`);let M=f.join(`
`);n?.(M)}extractCmakeBuildDir(e){for(let t=0;t<e.length;t++){if(e[t]==="-B"&&t+1<e.length)return e[t+1];if(e[t].startsWith("-B")&&e[t].length>2)return e[t].slice(2)}return"/home/user/build"}setupProcessFS(e,t,s){let r=e.FS,n=s.isInfoQuery===!0,o=(t.__modulePath||"").includes("python");if(n){let M=s.cwd||"/home/user";try{r.mkdirTree(M)}catch{}try{r.chdir(M)}catch{}return{fileData:new Map,protectedPaths:new Set}}let i=new Map;i.set("/usr/lib/emscripten/cache/sysroot/lib","/usr/lib/emscripten/cache-lib"),i.set("/usr/lib/emscripten/cache/sysroot/include","/usr/include"),i.set("/usr/lib/emscripten/cache/ports","/usr/lib/emscripten_ports"),i.set("/home/user/.emscripten_cache/sysroot/lib","/usr/lib/emscripten/cache-lib"),i.set("/home/user/.emscripten_cache/sysroot/include","/usr/include"),i.set("/home/user/.emscripten_cache/ports","/usr/lib/emscripten_ports");let{fileData:c,protectedPaths:f}=we(r,t,this.vfs,{mountPoints:["/usr","/etc","/home","/tmp"],pathAliases:i,runtime:e});if(o){for(let O of["/usr/lib/emscripten/cache","/home/user/.emscripten_cache"]){try{r.mkdirTree(`${O}/sysroot/lib`)}catch{}try{r.mkdirTree(`${O}/sysroot/include`)}catch{}c.set(`${O}/sysroot_install.stamp`,new TextEncoder().encode("prebuilt"))}c.set("/etc/emscripten.config",new TextEncoder().encode(`import os
EMSCRIPTEN_ROOT = '/usr/lib/emscripten'
LLVM_ROOT = '/usr/bin'
BINARYEN_ROOT = '/usr'
NODE_JS = '/usr/bin/node'
PYTHON = '/usr/bin/python3'
CACHE = '/usr/lib/emscripten/cache'
FROZEN_CACHE = False
COMPILER_OPTS = []
`))}let C=s.cwd||"/home/user";try{r.mkdirTree(C)}catch{}try{r.chdir(C)}catch{}return{fileData:c,protectedPaths:f}}async runWasi(e,t={}){let s=performance.now(),r=e.length>1?e[1]:"/home/user/main.wasm",n=await this.vfs.fetchFile(r);if(!n){let h=`WASI run: compiled WASM not found: ${r}`;return t.onStderr?.(h),{exitCode:1,stdout:"",stderr:h}}let o=[],i=[],c=0,f=new TextDecoder,C=(h,_,$,P)=>{if(!X)return 8;let S=new DataView(X.buffer),A=0;for(let T=0;T<$;T++){let k=_+T*8,L=S.getUint32(k,!0),R=S.getUint32(k+4,!0),F=new Uint8Array(X.buffer,L,R),g=f.decode(F,{stream:!0});A+=R,h===1?(o.push(g),t.onStdout?.(g)):h===2&&(i.push(g),t.onStderr?.(g))}return S.setUint32(P,A,!0),0},M=(h,_)=>{let $=new DataView(X.buffer);return $.setUint32(h,0,!0),$.setUint32(_,0,!0),0},O=()=>0,l=e.slice(1),y=l.map(h=>new TextEncoder().encode(h+"\0")),p=y.reduce((h,_)=>h+_.length,0),w=(h,_)=>{let $=new DataView(X.buffer);return $.setUint32(h,l.length,!0),$.setUint32(_,p,!0),0},E=(h,_)=>{let $=new DataView(X.buffer),P=new Uint8Array(X.buffer),S=_;for(let A=0;A<y.length;A++)$.setUint32(h+A*4,S,!0),P.set(y[A],S),S+=y[A].length;return 0},m=h=>{throw c=h,new J(h)},a=()=>0,d=()=>8,b=t.stdin??null,Q={fd_write:C,fd_read:(h,_,$,P)=>{let S=new DataView(X.buffer);if(h!==0)return S.setUint32(P,0,!0),8;if(!b)return S.setUint32(P,0,!0),0;for(let A=0;A<$;A++){let T=_+A*8,k=S.getUint32(T,!0),L=S.getUint32(T+4,!0);if(L===0)continue;let R=new Uint8Array(X.buffer,k,L),F=b();if(F!==null&&typeof F=="object"&&"then"in F)throw new Error("WASI stdin provider must be synchronous");let g=F;return g===null||g===-1?(S.setUint32(P,0,!0),0):(R[0]=g===13?10:g,S.setUint32(P,1,!0),0)}return S.setUint32(P,0,!0),0},fd_close:a,fd_seek:d,fd_fdstat_get:(h,_)=>{let $=new DataView(X.buffer);$.setUint8(_,h<=2?2:4),$.setUint16(_+2,0,!0);let P=BigInt(0);return h===0?P=BigInt(2):(h===1||h===2)&&(P=BigInt(64)),$.setBigUint64(_+8,P,!0),$.setBigUint64(_+16,BigInt(0),!0),0},fd_prestat_get:()=>8,fd_prestat_dir_name:()=>8,proc_exit:m,environ_sizes_get:M,environ_get:O,args_sizes_get:w,args_get:E,clock_time_get:(h,_,$)=>{let P=new DataView(X.buffer),S=BigInt(Math.round(performance.now()*1e6));return P.setBigUint64($,S,!0),0},random_get:(h,_)=>{let $=new Uint8Array(X.buffer,h,_);return crypto.getRandomValues($),0},path_open:()=>44,path_filestat_get:()=>44,path_create_directory:()=>63,path_remove_directory:()=>63,path_unlink_file:()=>63,path_rename:()=>63,path_readlink:()=>63,path_symlink:()=>63,fd_advise:()=>0,fd_allocate:()=>63,fd_datasync:()=>0,fd_sync:()=>0,fd_tell:()=>63,fd_readdir:()=>63,fd_renumber:()=>63,fd_pwrite:()=>63,fd_pread:()=>63,poll_oneoff:(h,_,$,P)=>{let S=new DataView(X.buffer),A=48,T=32,k=0;for(let L=0;L<$;L++){let R=h+L*A,F=_+k*T,g=S.getBigUint64(R,!0),B=S.getUint8(R+8);S.setBigUint64(F,g,!0),S.setUint16(F+8,0,!0),S.setUint8(F+10,B),S.setBigUint64(F+16,BigInt(1),!0),S.setUint16(F+24,0,!0),k++}return S.setUint32(P,k,!0),0},sched_yield:()=>0,sock_accept:()=>63,sock_recv:()=>63,sock_send:()=>63,sock_shutdown:()=>63},X;try{let h=performance.now(),_=new ArrayBuffer(n.byteLength);new Uint8Array(_).set(n);let $=await WebAssembly.compile(_),P=WebAssembly.Module.imports($),S={};for(let g of P)if(S[g.module]||(S[g.module]={}),g.module==="wasi_snapshot_preview1"||g.module==="wasi_unstable"){let B=Q[g.name]??(()=>0);S[g.module][g.name]=B}else if(g.kind==="memory"){let B=new WebAssembly.Memory({initial:256,maximum:16384});S[g.module][g.name]=B,X=B}else g.kind==="table"?S[g.module][g.name]=new WebAssembly.Table({initial:0,element:"anyfunc"}):S[g.module][g.name]=()=>0;let A=performance.now(),T=await WebAssembly.instantiate($,S);!X&&T.exports.memory&&(X=T.exports.memory);let k=Object.keys(T.exports),L=T.exports._start,R=T.exports.main,F=T.exports.__wasm_call_ctors;if(F)try{F()}catch{}if(L)try{let g=L();g&&typeof g.then=="function"&&await g}catch(g){if(g instanceof J)c=g.code;else throw g}else if(R)try{let g=R(0,0);g&&typeof g.then=="function"?(await g,c=0):c=Number(g??0)}catch(g){if(g instanceof J)c=g.code;else throw g}else c=0}catch(h){if(h instanceof J)c=h.code;else{let _=h instanceof Error?h.message:String(h);return h instanceof Error&&h.stack,i.push(_),t.onStderr?.(_),{exitCode:1,stdout:o.join(`
`),stderr:i.join(`
`)}}}return{exitCode:c,stdout:o.join(`
`),stderr:i.join(`
`)}}async runJavaScript(e,t={}){let s=performance.now(),r=e.length>1?e[1]:e[0];if(r.includes("compiler.mjs")){let l=JSON.stringify({deps:{},asyncFuncs:[],extraLibraryFuncs:[]});return t.onStdout?.(l),{exitCode:0,stdout:l,stderr:""}}let n=await this.vfs.fetchFile(r);if(!n){let l=`File not found: ${r}`;return t.onStderr?.(l),{exitCode:1,stdout:"",stderr:l}}let o=new TextDecoder().decode(n),i=r.replace(/\.js$/,".wasm"),c=await this.vfs.fetchFile(i),f=[],C=[],M=l=>{f.push(l),t.onStdout?.(l)},O=l=>{C.push(l),t.onStderr?.(l)};try{let l={print:M,printErr:O,noExitRuntime:!1,arguments:e.slice(2)};c&&(l.wasmBinary=c.buffer.slice(c.byteOffset,c.byteOffset+c.byteLength));let y=()=>({assert:{ok:()=>{}},util:{parseArgs:()=>({values:{},positionals:[]}),debuglog:()=>()=>{}},fs:{readFileSync:()=>"",writeFileSync:()=>{},promises:{readFile:()=>""}},path:{resolve:(...I)=>I[I.length-1]??""},process:{argv:[],exit:()=>{},cwd:()=>"/"},module:{exports:{}},require:I=>y()[I]||{}}),p=o;p=p.replace(/import\s+(?:(?:\{[^}]*\})|(?:[a-zA-Z_$][a-zA-Z0-9_$]*))\s+from\s+['"]node:([^'"]+)['"]/g,I=>"/* "+I+" */"),p=p.replace(/import\s+\{[\s\S]*?\}\s+from\s+['"]node:([^'"]+)['"]/g,"/* multiline import removed */");let w=y(),m=`
        return (async function(Module) {
          ${Object.entries(w).map(([I,x])=>`const ${I} = ${JSON.stringify(x,(j,v)=>typeof v=="function"?"[Function]":v)};`).join(`
`)}
          ${p}
          return Module;
        })(Module);
      `,a=performance.now();return await new Function("Module",m)(l),{exitCode:typeof l.EXITSTATUS=="number"?l.EXITSTATUS:0,stdout:f.join(`
`),stderr:C.join(`
`)}}catch(l){let y=l instanceof Error?l.message:String(l);return C.push(y),t.onStderr?.(y),{exitCode:1,stdout:f.join(`
`),stderr:C.join(`
`)}}}resolveToolDescriptor(e){let t=Ee[e];if(t)return t;if(e.includes("/")){let r=e.split("/").pop()||e,n=Ee[r];if(n)return n;if(r==="python3"||r==="python"||r===`python${this.versions.pythonMajorMinor}`)return{modulePath:"/usr/lib/python.wasm"}}if(e==="python3"||e==="python")return{modulePath:"/usr/lib/python.wasm"};let s=e.includes("/")&&e.split("/").pop()||e;if(s==="emcc"||s==="em++")return{modulePath:"/usr/lib/python.wasm"};throw new Error(`Unknown tool: ${e}`)}async loadModuleFactory(e){let t=this.vfs.getBundleForFile(e);t&&await this.vfs.preloadBundle(t);let s=e.includes("python");return ye(e,{getGlueUrl:r=>{let n=r.replace(/\.wasm$/,".mjs"),o=this.vfs.getUrl(n);if(o&&o.startsWith("blob:"))return o;let i=this.vfs.getUrl(r);return i?i.replace(/\.(br|gz)$/,"").replace(/\.wasm$/,".mjs"):`/cdn${r.replace(".wasm",".mjs")}`},...s?{patchGlueContent:r=>{if(r.includes("__dispatch_subprocess__"))return r;let n="path=SYSCALLS.getStr(path);path=SYSCALLS.calculateAt(dirfd,path);var mode=varargs?syscallGetVarargI():0;",o=n+'if(path==="/tmp/__dispatch_subprocess__"&&Module["subprocessDispatch"]){return Asyncify.handleAsync(function(){return Module["subprocessDispatch"]().then(function(){return FS.open(path,flags,mode).fd})})}';return r.includes(n)?r.replace(n,o):r}}:{}})}parseCommand(e){let t=[],s="",r=null;for(let n of e)r?n===r?r=null:s+=n:n==='"'||n==="'"?r=n:n===" "||n==="	"?s&&(t.push(s),s=""):s+=n;return s&&t.push(s),t}};var Ce="__idbfs_version__",Z=class{dbName;volatile;version;idb=null;writeCache=new Map;constructor(e,t){this.dbName=e,this.volatile=t?.volatile??!1,this.version=t?.version}async init(){if(!this.volatile&&(this.idb=await new Promise((e,t)=>{let s=indexedDB.open(this.dbName,1);s.onerror=()=>t(s.error),s.onsuccess=()=>e(s.result),s.onupgradeneeded=r=>{let n=r.target.result;n.objectStoreNames.contains("files")||n.createObjectStore("files",{keyPath:"path"})}}),this.version!==void 0)){let e=await this.dbGet(Ce);(e?new TextDecoder().decode(e.data):null)!==this.version&&(await this.dbClear(),await this.dbPut({path:Ce,data:new TextEncoder().encode(this.version),dir:!1,mtime:Date.now()}))}}async preloadAll(){}normalizePath(e){let t=e.split("/").filter(r=>r&&r!=="."),s=[];for(let r of t)r===".."?s.pop():s.push(r);return"/"+s.join("/")}ensureParentDirInCache(e){let t=e.substring(0,e.lastIndexOf("/"))||"/";t!=="/"&&!this.writeCache.has(t)&&(this.ensureParentDirInCache(t),this.writeCache.set(t,{path:t,data:new Uint8Array(0),dir:!0,mtime:Date.now()}))}async dbGet(e){return this.idb?new Promise(t=>{let r=this.idb.transaction("files","readonly").objectStore("files").get(e);r.onsuccess=()=>t(r.result??null),r.onerror=()=>t(null)}):null}async dbPut(e){if(this.idb)return new Promise((t,s)=>{let n=this.idb.transaction("files","readwrite").objectStore("files").put(e);n.onsuccess=()=>t(),n.onerror=()=>s(n.error)})}async dbDelete(e){if(this.idb)return new Promise((t,s)=>{let n=this.idb.transaction("files","readwrite").objectStore("files").delete(e);n.onsuccess=()=>t(),n.onerror=()=>s(n.error)})}async dbClear(){if(this.idb)return new Promise((e,t)=>{let r=this.idb.transaction("files","readwrite").objectStore("files").clear();r.onsuccess=()=>{this.writeCache.clear(),e()},r.onerror=()=>t(r.error)})}async dbKeys(e){return this.idb?new Promise(t=>{let r=this.idb.transaction("files","readonly").objectStore("files").openKeyCursor(),n=[],o=e.endsWith("/")?e:e+"/";r.onsuccess=()=>{let i=r.result;if(!i){t(n);return}let c=i.primaryKey;(c===e||c.startsWith(o))&&n.push(c),i.continue()},r.onerror=()=>t([])}):[]}memKeys(e){let t=[],s=e.endsWith("/")?e:e+"/";for(let r of this.writeCache.keys())(r===e||r.startsWith(s))&&t.push(r);return t}async readFile(e){let t=this.normalizePath(e),s=this.writeCache.get(t);if(s)return s.dir?null:s.data;if(this.volatile)return null;let r=await this.dbGet(t);return!r||r.dir?null:r.data}readFileSync(e){let t=this.writeCache.get(this.normalizePath(e));return t&&!t.dir?t.data:null}writeFileSync(e,t){let s=this.normalizePath(e);this.ensureParentDirInCache(s);let r={path:s,data:t,dir:!1,mtime:Date.now()};this.writeCache.set(s,r),!this.volatile&&this.idb&&this.dbPut(r).catch(()=>{})}statSync(e){let t=this.writeCache.get(this.normalizePath(e));return t?{type:t.dir?"dir":"file",size:t.data?.length??0,mode:t.dir?493:420,mtimeNs:BigInt(t.mtime)*1000000n}:null}readdirSync(e){let t=this.normalizePath(e),s=t==="/"?"/":t+"/",r=new Set;for(let n of this.writeCache.keys())if(n.startsWith(s)){let i=n.slice(s.length).split("/")[0];i&&r.add(i)}return[...r]}existsSync(e){return this.writeCache.has(this.normalizePath(e))}mkdirSync(e){let t=this.normalizePath(e);if(this.writeCache.has(t))return;this.ensureParentDirInCache(t);let s={path:t,data:new Uint8Array(0),dir:!0,mtime:Date.now()};this.writeCache.set(t,s),!this.volatile&&this.idb&&this.dbPut(s).catch(()=>{})}deleteFileSync(e){let t=this.normalizePath(e),s=this.writeCache.get(t);return!s||s.dir?!1:(this.writeCache.delete(t),!this.volatile&&this.idb&&this.dbDelete(t).catch(()=>{}),!0)}async writeFile(e,t){let s=this.normalizePath(e);this.ensureParentDirInCache(s);let r={path:s,data:t,dir:!1,mtime:Date.now()};if(this.writeCache.set(s,r),!this.volatile){let n=s.substring(0,s.lastIndexOf("/"))||"/";n!=="/"&&this.writeCache.get(n)&&!await this.dbGet(n)&&await this.persistDirChain(n),await this.dbPut(r)}return!0}async persistDirChain(e){let t=e.substring(0,e.lastIndexOf("/"))||"/";t!=="/"&&this.writeCache.get(t)&&!await this.dbGet(t)&&await this.persistDirChain(t);let s=this.writeCache.get(e);s&&await this.dbPut(s)}async exists(e){let t=this.normalizePath(e);if(this.writeCache.has(t))return!0;if(this.volatile)return!1;let s=await this.dbGet(t);return s&&this.writeCache.set(t,s),s!==null}async stat(e){let t=this.normalizePath(e),s=this.writeCache.get(t);return!s&&!this.volatile&&(s=await this.dbGet(t)??void 0,s&&this.writeCache.set(t,s)),s?{type:s.dir?"dir":"file",size:s.data?.length??0,mode:s.dir?493:420,mtimeNs:BigInt(s.mtime)*1000000n}:null}async readdir(e){let t=this.normalizePath(e),s=t==="/"?"/":t+"/",r=this.volatile?this.memKeys(s):await this.dbKeys(s);if(!this.volatile){let o=this.memKeys(s);for(let i of o)r.includes(i)||r.push(i)}let n=new Set;for(let o of r)if(o.startsWith(s)){let c=o.slice(s.length).split("/")[0];c&&n.add(c)}return[...n]}async deleteFile(e){let t=this.normalizePath(e),s=this.writeCache.get(t);if(s)return s.dir?!1:(this.writeCache.delete(t),this.volatile||await this.dbDelete(t),!0);if(this.volatile)return!1;let r=await this.dbGet(t);return!r||r.dir?!1:(await this.dbDelete(t),!0)}async mkdir(e){let t=this.normalizePath(e);if(this.writeCache.has(t)||!this.volatile&&await this.dbGet(t))return!1;this.ensureParentDirInCache(t);let s={path:t,data:new Uint8Array(0),dir:!0,mtime:Date.now()};return this.writeCache.set(t,s),this.volatile||(await this.persistDirChain(t),await this.dbPut(s)),!0}async clear(){this.writeCache.clear(),!this.volatile&&this.idb&&await this.dbClear()}};var ne=class u{manifest;static customBrotliDecompressor=null;pendingFetches=new Map;pendingBundles=new Map;blobUrls=new Map;loadedBundles=new Set;idb=null;dbName;dirIndex=new Map;static P="[Emception:LazyFS]";static fmtSize(e){return e<1024?`${e}B`:e<1024*1024?`${(e/1024).toFixed(1)}KB`:`${(e/(1024*1024)).toFixed(1)}MB`}constructor(e,t="lazyfs-cache-v3"){this.manifest=e,this.dbName=t,this.buildDirIndex()}buildDirIndex(){for(let e of Object.keys(this.manifest.files)){let t=e.substring(0,e.lastIndexOf("/"))||"/",s=e.substring(e.lastIndexOf("/")+1);if(!s)continue;let r=this.dirIndex.get(t);for(r||(r=new Set,this.dirIndex.set(t,r)),r.add(s);t!=="/";){let n=t.substring(0,t.lastIndexOf("/"))||"/",o=t.substring(t.lastIndexOf("/")+1),i=this.dirIndex.get(n);if(i||(i=new Set,this.dirIndex.set(n,i)),i.has(o))break;i.add(o),t=n}}}async init(){let e=performance.now(),{P:t}=u;this.idb=await this.openDatabase(),await this.invalidateStaleCache();let s=Object.entries(this.manifest.files).filter(([,r])=>r.priority==="critical").map(([r])=>r);s.length>0&&await this.preload(s)}async invalidateStaleCache(){if(!this.idb)return;let s=this.idb.transaction("files","readwrite").objectStore("files").openCursor();await new Promise(r=>{s.onsuccess=()=>{let n=s.result;if(!n){r();return}let{path:o,hash:i}=n.value,c=this.manifest.files[o];(!c||c.hash!==i)&&n.delete(),n.continue()},s.onerror=()=>r()})}openDatabase(){return new Promise((e,t)=>{let s=indexedDB.open(this.dbName,1);s.onerror=()=>t(s.error),s.onsuccess=()=>e(s.result),s.onupgradeneeded=r=>{let n=r.target.result;n.objectStoreNames.contains("files")||n.createObjectStore("files",{keyPath:"path"})}})}async readFile(e){let{P:t,fmtSize:s}=u,r=this.normalizePath(e),n=this.manifest.files[r];if(!n)return null;if(n.symlink){let f=this.resolveSymlink(r,n.symlink);return this.readFile(f)}let o=await this.idbGet(r);if(o&&o.hash===n.hash)return o.data;if(this.pendingFetches.has(r))return this.pendingFetches.get(r);let i=performance.now(),c=this.fetchFile(r,n);this.pendingFetches.set(r,c);try{return await c}finally{this.pendingFetches.delete(r)}}createBlobUrl(e,t){if(this.blobUrls.has(e))return;let s="application/octet-stream";e.endsWith(".wasm")?s="application/wasm":(e.endsWith(".mjs")||e.endsWith(".js"))&&(s="text/javascript");let r=new Blob([t.buffer],{type:s});this.blobUrls.set(e,URL.createObjectURL(r))}async fetchFile(e,t){let{P:s}=u;if(!t.bundle)throw new Error(`File ${e} is not assigned to any bundle. Run build:bundles to fix.`);await this.loadBundle(t.bundle,e);let r=await this.idbGet(e);if(r)return r.data;throw new Error(`File ${e} not found in IDB after loading bundle ${t.bundle}`)}async loadBundle(e,t){let{P:s,fmtSize:r}=u,n=this.manifest.bundles[e];if(!n)throw new Error(`Bundle not found: ${e}`);if(this.loadedBundles.has(e))return;if(this.pendingBundles.has(e))return this.pendingBundles.get(e);let o=this.loadBundleImpl(e,n,t);this.pendingBundles.set(e,o);try{await o}finally{this.pendingBundles.delete(e)}}async loadBundleImpl(e,t,s){let{P:r,fmtSize:n}=u,o=performance.now(),i=await fetch(t.url);if(!i.ok)throw new Error(`Failed to fetch bundle ${e}: HTTP ${i.status}`);let c=new Uint8Array(await i.arrayBuffer()),f=c.length;if(await this.computeHash(c)!==t.hash)throw new Error(`Bundle hash mismatch for ${e}`);if(t.url.endsWith(".tar.br")||t.url.endsWith(".br")){let M=performance.now();c=new Uint8Array(await this.decompressBrotli(c))}else if(t.url.endsWith(".tar.gz")||t.url.endsWith(".gz")){let M=performance.now();c=new Uint8Array(await this.decompressGzip(c))}await this.extractTar(c),this.loadedBundles.add(e)}async idbPutBatch(e){if(!(!this.idb||e.length===0))return new Promise((t,s)=>{let r=this.idb.transaction("files","readwrite"),n=r.objectStore("files");for(let o of e)n.put({path:o.path,data:o.data,hash:o.hash});r.oncomplete=()=>t(),r.onerror=()=>s(r.error)})}async extractTar(e){let t=[],s=0;for(;s<e.length;){let r=e.slice(s,s+512);if(s+=512,r.every(f=>f===0))break;let n="/"+this.readTarString(r,0,100).replace(/\0+$/,""),o=parseInt(this.readTarString(r,124,12),8)||0,i=r[156],c=e.slice(s,s+o);if(s+=Math.ceil(o/512)*512,i===48||i===0){let f=new Uint8Array(c),C=this.manifest.files[n];C&&t.push({path:n,data:f,hash:C.hash}),(n.endsWith(".wasm")||n.endsWith(".mjs")||n.endsWith(".js"))&&this.createBlobUrl(n,f)}}await this.idbPutBatch(t)}async exists(e){let t=this.normalizePath(e);return this.existsSync(t)}existsSync(e){let t=this.normalizePath(e);return t in this.manifest.files?!0:this.dirIndex.has(t)}async stat(e){return this.statSync(this.normalizePath(e))}statSync(e){let t=this.normalizePath(e),s=this.manifest.files[t];return s?{type:s.symlink?"symlink":"file",size:s.size??0,mode:s.executable?493:420,mtimeNs:BigInt(Date.parse(this.manifest.generated))*1000000n,...s.symlink?{symlinkTarget:s.symlink}:{}}:this.dirIndex.has(t)?{type:"dir",size:0,mode:493,mtimeNs:BigInt(Date.parse(this.manifest.generated))*1000000n}:null}async readdir(e){return this.readdirSync(this.normalizePath(e))}readdirSync(e){let t=this.normalizePath(e),s=this.dirIndex.get(t);return s?[...s]:[]}readFileSync(e){return null}async preload(e){await Promise.all(e.map(t=>this.readFile(t).catch(()=>null)))}async preloadBundle(e){return this.loadBundle(e)}async preloadAllBundles(){let e=Object.keys(this.manifest.bundles);if(e.length===0)return;let{P:t}=u,s=performance.now();await Promise.all(e.map(r=>this.loadBundle(r)))}async preloadDir(e){let t=this.normalizePath(e),s=[];if(this.collectFilesInDir(t,s),s.length>0){let{P:r}=u;await this.preload(s)}}collectFilesInDir(e,t){let s=this.dirIndex.get(e);if(s)for(let r of s){let n=e==="/"?`/${r}`:`${e}/${r}`;this.manifest.files[n]&&t.push(n),this.dirIndex.has(n)&&this.collectFilesInDir(n,t)}}getBundleForFile(e){let t=this.normalizePath(e);return this.manifest.files[t]?.bundle}getBundleFilePaths(e){return this.manifest.bundles[e]?.files??[]}async getUrlAsync(e){let t=this.normalizePath(e),s=this.manifest.files[t];return s?(s.bundle&&await this.loadBundle(s.bundle),this.getUrl(e)):""}async writeFile(){return!1}async deleteFile(){return!1}async mkdir(){return!1}getUrl(e){let t=this.normalizePath(e);if(!this.manifest.files[t])return"";let r=this.blobUrls.get(t);return r||`${this.manifest.baseUrl}${e}`}normalizePath(e){let t=e.split("/").filter(r=>r&&r!=="."),s=[];for(let r of t)r===".."?s.pop():s.push(r);return"/"+s.join("/")}resolveSymlink(e,t){if(t.startsWith("/"))return t;let s=e.substring(0,e.lastIndexOf("/"));return this.normalizePath(s+"/"+t)}async idbGet(e){return this.idb?new Promise(t=>{let r=this.idb.transaction("files","readonly").objectStore("files").get(e);r.onsuccess=()=>t(r.result??null),r.onerror=()=>t(null)}):null}async idbPut(e,t,s){if(this.idb)return new Promise((r,n)=>{let i=this.idb.transaction("files","readwrite").objectStore("files").put({path:e,data:t,hash:s});i.onsuccess=()=>r(),i.onerror=()=>n(i.error)})}readTarString(e,t,s){let r=e.slice(t,t+s),n=r.indexOf(0);return new TextDecoder().decode(n>=0?r.slice(0,n):r)}async computeHash(e){let t=await crypto.subtle.digest("SHA-256",e.buffer);return[...new Uint8Array(t)].map(s=>s.toString(16).padStart(2,"0")).join("")}async decompressGzip(e){let t=new DecompressionStream("gzip"),s=t.writable.getWriter();s.write(new Uint8Array(e)),s.close();let r=t.readable.getReader(),n=[];for(;;){let{done:f,value:C}=await r.read();if(f)break;n.push(C)}let o=n.reduce((f,C)=>f+C.length,0),i=new Uint8Array(o),c=0;for(let f of n)i.set(new Uint8Array(f),c),c+=f.length;return new Uint8Array(i)}async decompressBrotli(e){let{P:t,fmtSize:s}=u;try{let r=new DecompressionStream("br"),n=r.writable.getWriter();n.write(new Uint8Array(e)),n.close();let o=r.readable.getReader(),i=[];for(;;){let{done:M,value:O}=await o.read();if(M)break;i.push(O)}let c=i.reduce((M,O)=>M+O.length,0),f=new Uint8Array(c),C=0;for(let M of i)f.set(new Uint8Array(M),C),C+=M.length;return f}catch{if(u.customBrotliDecompressor)return new Uint8Array(u.customBrotliDecompressor(e));throw new Error('Brotli decompression failed: DecompressionStream("br") is not supported and no customBrotliDecompressor was injected. Use a browser that supports Brotli natively.')}}};function $e(u,e){return{overlay:u,lazyFs:e,async fetchFile(t){return u.readFile(t)},getUrl(t){return e.getUrl(t)},async getUrlAsync(t){return e.getUrlAsync(t)},async preloadBundle(t){return e.preloadBundle(t)},getBundleForFile(t){return e.getBundleForFile(t)},getBundleFilePaths(t){return e.getBundleFilePaths(t)},readFileSync(t){return u.readFileSync(t)},writeFileSync(t,s){u.writeFileSync(t,s)},statSync(t){return u.statSync(t)},readdirSync(t){return u.readdirSync(t)},existsSync(t){return u.existsSync(t)},mkdirSync(t){u.mkdirSync(t)},deleteFileSync(t){return u.deleteFileSync(t)},async preloadDir(t){return e.preloadDir(t)}}}var ke={log:(()=>{}).bind(console),warn:(()=>{}).bind(console),error:(()=>{}).bind(console),info:(()=>{}).bind(console),debug:(()=>{}).bind(console)};function oe(u,e){ke[u](...e);try{let t=e.map(s=>typeof s=="string"||typeof s=="number"||typeof s=="boolean"||s===null||s===void 0?s:String(s));self.postMessage({type:"log",level:u,args:t})}catch{}}console.log=(...u)=>oe("log",u);console.warn=(...u)=>oe("warn",u);console.error=(...u)=>oe("error",u);console.info=(...u)=>oe("info",u);console.debug=(...u)=>oe("debug",u);var fe="";function ve(u){return new Promise(e=>setTimeout(e,u))}async function Xe(u,e=3){let t;for(let s=1;s<=e;s++)try{let r=await fetch(u,{cache:"no-store"}),n=await r.text();if(!r.ok)throw new Error(`HTTP ${r.status} ${r.statusText}`);if(n.trimStart().startsWith("<"))throw new Error("received HTML instead of manifest JSON");return JSON.parse(n)}catch(r){t=r,s<e&&await ve(200*s)}throw new Error(`Failed to load manifest from ${u}: ${t instanceof Error?t.message:String(t)}`)}var me=self.fetch.bind(self);self.fetch=(u,e)=>(typeof u=="string"&&u.startsWith("/")&&fe&&(u=`${fe}${u}`),me(u,e));var de=null,z=null,Fe=null,Ie=4096,Re=0,he=1,Oe=2;function Me(){let u=new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT*3),e=new SharedArrayBuffer(Ie),t=new Int32Array(u),s=new Uint8Array(e);return{controlBuffer:u,dataBuffer:e,readByte:()=>{for(;;){let r=Atomics.load(t,Re),n=Atomics.load(t,he);if(r!==n){let o=s[r]??0;return Atomics.store(t,Re,(r+1)%Ie),o}if(Atomics.load(t,Oe)===1)return-1;Atomics.wait(t,he,n)}},close:()=>{Atomics.store(t,Oe,1),Atomics.notify(t,he,1)}}}function D(u,e){e&&e.length>0?self.postMessage(u,{transfer:e}):self.postMessage(u)}var pe=class{byteBuffer=[];byteResolvers=[];shellSharedStdin=null;supportsSynchronousExclusiveStdin=!0;readByte(){return this.byteBuffer.length>0?this.byteBuffer.shift():new Promise(e=>{this.byteResolvers.push(e)})}pushByte(e){this.byteResolvers.length>0?this.byteResolvers.shift()(e):this.byteBuffer.push(e)}writeLine(e){D({type:"shellOutput",text:e})}write(e){D({type:"shellWrite",text:e})}writeError(e){D({type:"shellOutput",text:`\x1B[31m${e}\x1B[0m`})}clear(){D({type:"shellClear"})}setStdinEcho(e){D({type:"shellSetEcho",enabled:e})}enterExclusiveStdin(){this.shellSharedStdin||typeof SharedArrayBuffer>"u"||(this.shellSharedStdin=Me(),D({type:"shellStdinRequest",controlBuffer:this.shellSharedStdin.controlBuffer,dataBuffer:this.shellSharedStdin.dataBuffer}))}exitExclusiveStdin(){this.shellSharedStdin?.close(),this.shellSharedStdin=null,D({type:"shellExclusiveStdin",enter:!1})}readByteExclusive(){return this.shellSharedStdin?.readByte()??-1}},Le=new pe;async function De(u,e){let t=performance.now(),s=d=>`${(performance.now()-d).toFixed(1)}ms`,r=performance.now(),n=await Xe(u),o=u.replace(/\/[^/]*$/,"");if(n.baseUrl=o,n.bundles){for(let d of Object.values(n.bundles))if(d.url&&!d.url.startsWith("http")){let b="/cdn",I=d.url.startsWith(b)?d.url.slice(b.length):d.url;d.url=o+I}}let i=Object.keys(n.files).length,c=n.bundles?Object.keys(n.bundles).length:0,f=performance.now(),C=new ne(n);await C.init();let M=performance.now(),O=[n.baseUrl,String(n.version),n.generated,String(Object.keys(n.files).length)].join(":"),l=new Z("overlay-writes",{version:O}),y=new Z("tmp-fs",{volatile:!0}),p=new Z("user-files");await l.init(),await y.init(),await p.init();let w=performance.now(),E=new ee(C,l);E.mount("/tmp",y),E.mount("/home",p),await E.mkdir("/tmp"),await E.mkdir("/home"),await E.mkdir("/home/user"),z=$e(E,C);let m=performance.now();new ie;let a={pythonMajorMinor:e?.pythonMajorMinor??n.toolVersions?.pythonMajorMinor??"3.13",pythonMajorMinorCompact:e?.pythonMajorMinorCompact??n.toolVersions?.pythonMajorMinorCompact??"313"};de=new le(z,a),Fe=new ae(de,Le,z),Fe.start()}async function Be(u,e,t,s){if(!de){D({type:"runResult",id:u,exitCode:1,stdout:"",stderr:"Worker not booted"});return}let r,n=null;s.wantStdin&&(typeof SharedArrayBuffer<"u"?(n=Me(),r=()=>n.readByte(),D({type:"stdinRequest",id:u,controlBuffer:n.controlBuffer,dataBuffer:n.dataBuffer})):r=()=>-1);let o=await de.run(e,t,{env:s.env,cwd:s.cwd,onStdout:i=>D({type:"stdout",id:u,text:i}),onStderr:i=>D({type:"stderr",id:u,text:i}),stdin:r,hints:s.hints});n?.close(),D({type:"runResult",id:u,exitCode:o.exitCode,stdout:o.stdout,stderr:o.stderr})}self.onmessage=async u=>{let e=u.data;switch(e.type){case"boot":try{fe=e.origin||"";try{let t=e.manifestUrl.replace(/\/[^/]*$/,""),s=`${t}/brotli_wasm.js`,r=`${t}/brotli_wasm.wasm`,n=await me(r,{cache:"no-store"}).catch(()=>null);if(!n||!n.ok)throw new Error(`Failed to fetch ${r}: HTTP ${n?.status??"no response"}`);let o=await n.arrayBuffer(),i=new Uint8Array(o);if(i.length<4||i[0]!==0||i[1]!==97||i[2]!==115||i[3]!==109){let E=[...i.subarray(0,4)].map(m=>m.toString(16).padStart(2,"0")).join(" ");throw new Error(`${r} is not a wasm module (got ${i.length}B starting with ${E})`)}let c=await me(s,{cache:"no-store"});if(!c.ok)throw new Error(`Failed to fetch ${s}: HTTP ${c.status}`);let f=await c.text();if(f.trimStart().startsWith("<"))throw new Error(`Failed to fetch ${s}: received HTML instead of JS`);let C=new Blob([f],{type:"text/javascript"}),M=URL.createObjectURL(C),O=await import(M);if(typeof O.default!="function")throw URL.revokeObjectURL(M),new Error("brotli_wasm.js does not export a default factory \u2014 rebuild with -sMODULARIZE=1 -sEXPORT_ES6=1 (see tools/emception/scripts/build-brotli.ts).");let l=await O.default({wasmBinary:o,locateFile:E=>E.endsWith(".wasm")?r:E});URL.revokeObjectURL(M);let y=l.cwrap("brotli_decompress_buffer","number",["number","number","number"]),p=l.cwrap("brotli_free_buffer",null,["number"]),w=l.cwrap("brotli_get_last_error_message","string",[]);ne.customBrotliDecompressor=E=>{let m=l._malloc(Math.max(E.length,1)),a=l._malloc(4),d=0;try{if(E.length>0&&l.HEAPU8.set(E,m),l.HEAPU32[a>>>2]=0,d=y(m,E.length,a),!d)throw new Error(w()||"brotli decompression failed");let b=l.HEAPU32[a>>>2]>>>0;return new Uint8Array(l.HEAPU8.subarray(d,d+b))}finally{d&&p(d),l._free(a),l._free(m)}}}catch{}await De(e.manifestUrl,e.toolVersions),D({type:"booted"})}catch(t){D({type:"bootError",error:t instanceof Error?t.message:String(t)})}break;case"run":Be(e.id,e.tool,e.argv,e.options);break;case"stdin":{e.id===0&&Le.pushByte(e.byte);break}case"getFile":if(!z){D({type:"getFileResult",id:e.id,data:null});break}try{let t=await z.fetchFile(e.path);if(t){let s=new Uint8Array(t);D({type:"getFileResult",id:e.id,data:s},[s.buffer])}else D({type:"getFileResult",id:e.id,data:null})}catch{D({type:"getFileResult",id:e.id,data:null})}break;case"writeFile":if(!z){D({type:"writeFileResult",id:e.id,ok:!1,error:"Not booted"});break}try{await z.overlay.writeFile(e.path,e.data),D({type:"writeFileResult",id:e.id,ok:!0})}catch(t){D({type:"writeFileResult",id:e.id,ok:!1,error:String(t)})}break;case"listDir":if(!z){D({type:"listDirResult",id:e.id,entries:[]});break}try{let t=await z.overlay.readdir(e.path);D({type:"listDirResult",id:e.id,entries:t})}catch{D({type:"listDirResult",id:e.id,entries:[]})}break;case"resetVfs":if(!z){D({type:"resetVfsResult",id:e.id,ok:!1,error:"Not booted"});break}try{let t=performance.now();await z.overlay.clearMount("/tmp"),await z.overlay.mkdir("/tmp"),await z.overlay.clearMount("/home"),await z.overlay.mkdir("/home"),await z.overlay.mkdir("/home/user"),D({type:"resetVfsResult",id:e.id,ok:!0})}catch(t){D({type:"resetVfsResult",id:e.id,ok:!1,error:String(t)})}break}};
