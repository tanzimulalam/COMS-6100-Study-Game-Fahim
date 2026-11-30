/* ================= LINUX LAB: CORE (vfs, parser, executor) ================= */
const USER='mf9i', UID=24117, GROUPS=['mf9i','csds'];
const T0=Date.now();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ERR={ENOENT:'No such file or directory',EACCES:'Permission denied',ENOTDIR:'Not a directory',EISDIR:'Is a directory',EEXIST:'File exists',ENOTEMPTY:'Directory not empty',ELOOP:'Too many levels of symbolic links'};
class ShellError extends Error{constructor(m,c=1){super(m);this.code=c}}
class Interrupt extends Error{constructor(c=130){super('interrupt');this.code=c}}
class ExitScript extends Error{constructor(c=0){super('exit');this.code=c}}
class SessionExit extends Error{constructor(c=0){super('logout');this.code=c}}

/* ---------- signals (Ctrl-C / Ctrl-Z / kill) ---------- */
const mkSig=()=>({state:'run',code:130,l:[]});
const setSig=(s,st,code)=>{s.state=st;if(code)s.code=code;s.l.slice().forEach(f=>f(st))};
const whenSig=(s,st)=>new Promise(res=>{if(s.state===st)return res();const f=x=>{if(x===st){s.l.splice(s.l.indexOf(f),1);res()}};s.l.push(f)});
async function tick(ctx,ms=100){ // one interruptible tick; pauses while stopped
  for(;;){const st=ctx.sig.state;if(st==='kill')throw new Interrupt(ctx.sig.code);if(st==='run')break;await wait(100)}
  await wait(ms);if(ctx.sig.state==='kill')throw new Interrupt(ctx.sig.code);
}

/* ---------- vfs ---------- */
const dnode=(m=0o755,u=USER,g=USER,mt=T0)=>({t:'d',m,u,g,mt,kids:{}});
const fnode=(c='',o={})=>Object.assign({t:'f',m:0o644,u:USER,g:USER,mt:T0,c},o);
const lnode=target=>({t:'l',m:0o777,u:USER,g:USER,mt:T0,target});
const parts=p=>p.split('/').filter(Boolean);
function normPath(p){const out=[];for(const s of parts(p)){if(s==='.')continue;if(s==='..')out.pop();else out.push(s)}return '/'+out.join('/')}
function absPath(sess,p){
  const home=sess.host.home;p=String(p);
  if(p==='~'||p.startsWith('~/'))p=home+p.slice(1);
  else if(/^~[a-z]/i.test(p)){const m=p.match(/^~([^/]+)(.*)$/);p='/home/'+m[1]+m[2]}
  return normPath(p.startsWith('/')?p:sess.cwd+'/'+p);
}
const dirname=p=>{const a=parts(p);a.pop();return '/'+a.join('/')};
const basename=p=>{const a=parts(p);return a.length?a[a.length-1]:'/'};
function can(node,user,bit){if(user==='root')return true;const sh=node.u===user?6:GROUPS.includes(node.g)?3:0;return !!((node.m>>sh)&bit)}
function walk(host,abs,follow=true,depth=0,user=USER){
  let cur=host.root;const ps=parts(abs);
  for(let i=0;i<ps.length;i++){
    if(cur.t!=='d')return {err:'ENOTDIR'};
    if(!can(cur,user,1))return {err:'EACCES'};
    let nx=cur.kids[ps[i]];if(!nx)return {err:'ENOENT'};
    if(nx.t==='l'&&(follow||i<ps.length-1)){
      if(depth>8)return {err:'ELOOP'};
      const tg=nx.target.startsWith('/')?nx.target:'/'+ps.slice(0,i).join('/')+'/'+nx.target;
      const r=walk(host,normPath(tg),true,depth+1,user);if(r.err)return r;nx=r.node;
    }
    cur=nx;
  }
  return {node:cur};
}
function parentOf(host,abs){const r=walk(host,dirname(abs));if(r.err)return r;if(r.node.t!=='d')return {err:'ENOTDIR'};return {dir:r.node,name:basename(abs)}}
function ensureDir(host,abs,m=0o755,u=USER){let cur=host.root;for(const s of parts(abs)){if(!cur.kids[s])cur.kids[s]=dnode(m,u,u==='root'?'root':USER);cur=cur.kids[s]}return cur}
function put(host,abs,c,o={}){const d=ensureDir(host,dirname(abs));const n=fnode(c,o);d.kids[basename(abs)]=n;return n}
const nsize=n=>n.sz!=null?n.sz:n.t==='d'?4096:n.t==='l'?n.target.length:n.gz||n.tar?Math.max(64,Math.ceil(n.c.length*0.27)):n.c.length;
const garble=n=>{let s='\x1f\x8b\x08\x00';const src=n.c||'x';for(let i=0;i<Math.min(260,src.length+40);i++){const k=(src.charCodeAt(i%src.length)*31+i*17)%94;s+=k%23===0?'\n':String.fromCharCode(k<30?0xfffd:k+33)}return s+'\n'};
const textOf=(n,unz=false)=>(n.gz||n.tar||n.bin)&&!unz?garble(n):(n.c||'');
const cloneNode=n=>n.t==='d'?Object.assign({},n,{kids:Object.fromEntries(Object.entries(n.kids).map(([k,v])=>[k,cloneNode(v)]))}):Object.assign({},n);
function modeStr(n){const t=n.t==='d'?'d':n.t==='l'?'l':'-';let s=t;for(const sh of [6,3,0]){const v=(n.m>>sh)&7;s+=(v&4?'r':'-')+(v&2?'w':'-')+(v&1?'x':'-')}if(n.m&0o2000)s=s.slice(0,6)+(s[6]==='x'?'s':'S')+s.slice(7);return s}
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const p2=x=>String(x).padStart(2,'0');
function lsDate(ms){const d=new Date(ms);const old=Date.now()-ms>182*864e5;return `${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${old?' '+d.getFullYear():p2(d.getHours())+':'+p2(d.getMinutes())}`}
function human(b){if(b<1024)return String(b);const u=['K','M','G','T'];let i=-1;do{b/=1024;i++}while(b>=1024&&i<3);return (b<10?Math.ceil(b*10)/10:Math.ceil(b))+u[i]}

/* ---------- hosts & sessions ---------- */
const SIM={hosts:{},stack:[],history:[],jobs:[],notices:[],nextPid:31337,events:[],term:null,known:{}};
function mkHost(id,name,fqdn,style){const h={id,name,fqdn,style,home:'/home/'+USER,root:dnode(0o755,'root','root'),procs:[],tmux:{}};
  for(const d of ['/bin','/usr/bin','/etc','/tmp','/var/log','/proc'])ensureDir(h,d,0o755,'root');h.root.kids.tmp.m=0o1777;
  ensureDir(h,'/home',0o755,'root');ensureDir(h,h.home,0o700);put(h,'/etc/shells','/bin/sh\n/bin/bash\n/usr/bin/zsh\n',{u:'root',g:'root'});
  put(h,h.home+'/.bashrc',"# ~/.bashrc\nalias ll='ls -lhtr'\nexport HISTSIZE=100000\n");SIM.hosts[id]=h;return h}
function mkSession(host,o={}){return Object.assign({host,cwd:host.home,oldpwd:null,vars:{},aliases:{ll:'ls -lhtr'},last:0,opt:{e:false,u:false,pipefail:false},modules:[],args:[],interactive:true,node:null,batch:null,tmux:null},o)}
const cur=()=>SIM.stack[SIM.stack.length-1];
const hostLabel=s=>s.node||s.host.name;
function getVar(sess,k){
  if(k in sess.vars)return sess.vars[k];
  switch(k){case 'HOME':return sess.host.home;case 'USER':case 'LOGNAME':return USER;case 'PWD':return sess.cwd;case 'OLDPWD':return sess.oldpwd??undefined;
    case 'HOSTNAME':return hostLabel(sess);case 'SHELL':return '/bin/bash';case 'PATH':return '/usr/local/bin:/usr/bin:/bin'+(sess.modules.length?':'+sess.modules.map(m=>'/opt/apps/'+m+'/bin').join(':'):'');
    case 'RANDOM':return String(Math.random()*32768|0);case 'TMPDIR':return sess.node?'/tmp/job':'/tmp'}
  return undefined;
}

/* ---------- tokenizer ---------- */
function matchParen(s,i){ // s[i]==='(' ; returns index of matching ')'
  let d=0,q=null;for(let j=i;j<s.length;j++){const c=s[j];if(q){if(c==='\\'&&q==='"'){j++;continue}if(c===q)q=null;continue}
    if(c==="'"||c==='"'){q=c;continue}if(c==='(')d++;else if(c===')'){d--;if(!d)return j}}return -1}
function tokenize(src){
  const toks=[];let i=0,word=null;const n=src.length;
  const push=()=>{if(word){toks.push({w:word});word=null}};
  const add=(s,q)=>{word=word||[];const l=word[word.length-1];if(l&&l.q===q)l.s+=s;else word.push({s,q})};
  while(i<n){
    const c=src[i];
    if(c===' '||c==='\t'||c==='\n'||c==='\r'){push();i++;continue}
    if(c==='#'&&!word)break;
    if(!word&&/^[012]>&[12]/.test(src.slice(i,i+4))){toks.push({op:src[i]==='2'&&src[i+3]==='1'?'2>&1':'1>&2'});i+=4;continue}
    if(!word&&/^[12]>>/.test(src.slice(i,i+3))){toks.push({op:src[i]==='2'?'2>>':'>>'});i+=3;continue}
    if(!word&&/^[12]>/.test(src.slice(i,i+2))){toks.push({op:src[i]==='2'?'2>':'>'});i+=2;continue}
    const two=src.slice(i,i+2);
    if(two==='&&'||two==='||'||two==='>>'||two==='&>'){push();toks.push({op:two});i+=2;continue}
    if('|;&<>'.includes(c)){push();toks.push({op:c});i++;continue}
    if(c==="'"){const j=src.indexOf("'",i+1);if(j<0)throw new ShellError('bash: unexpected EOF while looking for matching `\'\'',2);add(src.slice(i+1,j),1);if(!word.length)add('',1);i=j+1;continue}
    if(c==='"'){let j=i+1,s='';for(;j<n&&src[j]!=='"';j++){
        if(src[j]==='\\'&&'"\\$`'.includes(src[j+1])){s+=src[j+1]==='$'?'\\$':src[j+1];j++;continue}
        if(src[j]==='$'&&src[j+1]==='('){const k=matchParen(src,j+1);if(k<0)break;s+=src.slice(j,k+1);j=k;continue}
        s+=src[j]}
      if(j>=n)throw new ShellError('bash: unexpected EOF while looking for matching `"\'',2);add(s,2);if(!word.length)add('',2);i=j+1;continue}
    if(c==='\\'){if(i+1<n)add(src[i+1],1);i+=2;continue}
    if(c==='$'&&src[i+1]==='('){const k=matchParen(src,i+1);if(k<0)throw new ShellError('bash: unexpected EOF while looking for matching `)\'',2);add(src.slice(i,k+1),0);i=k+1;continue}
    add(c,0);i++;
  }
  push();return toks;
}
function parse(toks){
  const items=[];let pipe=[],cmd={words:[],redirs:[]};
  const endCmd=()=>{if(!cmd.words.length&&!cmd.redirs.length)throw new ShellError("bash: syntax error near unexpected token `"+(toks[k]?.op||'newline')+"'",2);pipe.push(cmd);cmd={words:[],redirs:[]}};
  let k=0;
  for(;k<toks.length;k++){const t=toks[k];
    if(t.w){cmd.words.push(t.w);continue}
    const op=t.op;
    if(['>','>>','<','2>','2>>','&>'].includes(op)){const nx=toks[k+1];if(!nx||!nx.w){k++;throw new ShellError("bash: syntax error near unexpected token `"+(nx?.op||'newline')+"'",2)}cmd.redirs.push({op,w:nx.w});k++;continue}
    if(op==='2>&1'||op==='1>&2'){cmd.redirs.push({op});continue}
    if(op==='|'){endCmd();continue}
    endCmd();items.push({pipe,op});pipe=[];
  }
  if(cmd.words.length||cmd.redirs.length){pipe.push(cmd)}
  if(pipe.length)items.push({pipe,op:';'});
  else if(items.length&&items[items.length-1].op==='|')throw new ShellError("bash: syntax error near unexpected token `newline'",2);
  return items;
}

/* ---------- expansion ---------- */
const PROT={'*':'','?':'','[':'',']':'','{':'','}':'',',':'','~':''};
const UNP=Object.fromEntries(Object.entries(PROT).map(([a,b])=>[b,a]));
const protect=s=>s.replace(/[*?[\]{},~]/g,c=>PROT[c]);
const unprotect=s=>s.replace(/[-]/g,c=>UNP[c]);
async function expandVars(sess,t,env){
  let o='';
  for(let i=0;i<t.length;i++){const c=t[i];
    if(c==='\\'&&t[i+1]==='$'){o+='$';i++;continue}
    if(c!=='$'){o+=c;continue}
    const nx=t[i+1];
    if(nx==='('&&t[i+2]==='('){const k=t.indexOf('))',i);const expr=await expandVars(sess,t.slice(i+3,k),env);
      if(!/^[\d\s+\-*/%()]*$/.test(expr))throw new ShellError('bash: '+expr+': syntax error in expression',1);
      o+=String(Math.trunc(Function('return ('+(expr||0)+')')()));i=k+1;continue}
    if(nx==='('){const k=matchParen(t,i+1);o+=(await capture(sess,t.slice(i+2,k),env)).replace(/\n+$/,'');i=k;continue}
    if(nx==='{'){const k=t.indexOf('}',i);const body=t.slice(i+2,k);const m=body.match(/^(\w+)(:-(.*))?$/);const v=m?getVar(sess,m[1]):undefined;
      if(v===undefined&&m&&m[2]){o+=m[3]}else{if(v===undefined&&sess.opt.u)throw new ShellError(`bash: ${body}: unbound variable`,1);o+=v??''}i=k;continue}
    if(nx==='?'){o+=String(sess.last);i++;continue}
    if(nx==='$'){o+=String(sess.pid||4021);i++;continue}
    if(nx==='#'){o+=String(sess.args.length);i++;continue}
    if(/[0-9]/.test(nx||'')){o+=nx==='0'?(sess.script||'bash'):(sess.args[+nx-1]??'');i++;continue}
    if(nx==='@'||nx==='*'){o+=sess.args.join(' ');i++;continue}
    const m=t.slice(i+1).match(/^[A-Za-z_]\w*/);
    if(m){const v=getVar(sess,m[0]);if(v===undefined&&sess.opt.u)throw new ShellError(`bash: ${m[0]}: unbound variable`,1);o+=v??'';i+=m[0].length;continue}
    o+='$';
  }
  return o;
}
function braceExpand(s){
  for(let i=0;i<s.length;i++){if(s[i]!=='{')continue;let d=0,j=i;const commas=[];
    for(;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'){if(--d===0)break}else if(s[j]===','&&d===1)commas.push(j)}
    if(j>=s.length)return [s];
    const pre=s.slice(0,i),post=s.slice(j+1),body=s.slice(i+1,j);let items=null;
    if(commas.length){items=[];let st=i+1;for(const c of commas){items.push(s.slice(st,c));st=c+1}items.push(s.slice(st,j))}
    else{let m=body.match(/^(-?\d+)\.\.(-?\d+)(?:\.\.(\d+))?$/);
      if(m){const a=+m[1],b=+m[2],st=+(m[3]||1),w=(/^-?0\d/.test(m[1])||/^-?0\d/.test(m[2]))?Math.max(m[1].length,m[2].length):0;items=[];
        for(let x=a;a<=b?x<=b:x>=b;x+=a<=b?st:-st)items.push(w?String(x).padStart(w,'0'):String(x))}
      else if((m=body.match(/^([a-zA-Z])\.\.([a-zA-Z])$/))){const a=m[1].charCodeAt(0),b=m[2].charCodeAt(0);items=[];for(let x=a;a<=b?x<=b:x>=b;x+=a<=b?1:-1)items.push(String.fromCharCode(x))}}
    if(!items)continue;
    return items.flatMap(it=>braceExpand(pre+it+post));
  }
  return [s];
}
function globRe(seg){let r='^';for(let i=0;i<seg.length;i++){const c=seg[i];
  if(c==='*')r+='.*';else if(c==='?')r+='.';
  else if(c==='['){const j=seg.indexOf(']',i+2);if(j<0){r+='\\[';continue}let body=seg.slice(i+1,j);if(body[0]==='!')body='^'+body.slice(1);r+='['+body.replace(/\\/g,'\\\\')+']';i=j}
  else r+=c.replace(/[.+^${}()|\\\/]/g,'\\$&')}return new RegExp(r+'$')}
function globExpand(sess,w){
  if(!/[*?[]/.test(w))return [w];
  const isAbs=w.startsWith('/');const segs=w.split('/');let bases=[isAbs?'/':''];
  for(let k=0;k<segs.length;k++){const seg=segs[k];if(seg===''&&k===0)continue;if(seg==='')continue;
    const last=k===segs.length-1;const nb=[];
    for(const b of bases){
      if(!/[*?[]/.test(seg)){nb.push(b+(b&&!b.endsWith('/')?'/':'')+seg);continue}
      const r=walk(sess.host,absPath(sess,b||'.'));if(r.err||r.node.t!=='d'||!can(r.node,USER,4))continue;
      const re=globRe(seg);
      for(const name of Object.keys(r.node.kids).sort()){if(name[0]==='.'&&seg[0]!=='.')continue;if(re.test(name)){const kid=r.node.kids[name];if(!last&&kid.t!=='d'&&kid.t!=='l')continue;nb.push(b+(b&&!b.endsWith('/')?'/':'')+name)}}
    }
    bases=nb;if(!bases.length)break;
  }
  return bases.length?bases.sort():[w];
}
async function expandWord(sess,word,env,glob=true){
  let s='',unq=false;
  const lone=word.length===1&&word[0].q===0&&/^\$(\w+|\{\w+\}|\(.*\))$/s.test(word[0].s);
  for(let k=0;k<word.length;k++){const p=word[k];
    if(p.q===1)s+=protect(p.s);
    else if(p.q===2)s+=protect(await expandVars(sess,p.s,env));
    else{unq=true;let t=p.s;
      if(k===0&&(t==='~'||t.startsWith('~/')||/^~[a-z]/i.test(t))){const m=t.match(/^~([^/]*)(.*)$/s);t=(m[1]?'/home/'+m[1]:sess.host.home)+m[2]}
      s+=await expandVars(sess,t,env)}
  }
  if(lone){const v=unprotect(s).trim();return v?v.split(/\s+/):[]}
  let ws=unq?braceExpand(s):[s];
  if(glob&&unq)ws=ws.flatMap(x=>globExpand(sess,x));
  return ws.map(unprotect);
}

/* ---------- executor ---------- */
const CMDS={};
const termIO=()=>({out:s=>SIM.term.print(s),err:s=>SIM.term.print(s,'err')});
async function capture(sess,text,env){let buf='';await execLine(sess,text,{io:{out:s=>buf+=s,err:env?.io?.err||(s=>SIM.term.print(s,'err'))},sig:env?.sig||mkSig()});return buf}
const FOR_RE=/^\s*for\s+(\w+)\s+in\s+(.*?)\s*;\s*do\s+(.*?)\s*;?\s*done\s*(;.*)?$/s;
async function execLine(sess,line,env){
  const fm=line.match(FOR_RE);
  if(fm){const toks=tokenize(fm[2]);let list=[];for(const t of toks)if(t.w)list.push(...await expandWord(sess,t.w,env));let c=0;
    for(const v of list){sess.vars[fm[1]]=v;c=await execLine(sess,fm[3],env)}sess.last=c;if(fm[4])return execLine(sess,fm[4].slice(1),env);return c}
  if(/^\s*(if|while|until|case|function)\b/.test(line)){env.io.err('bash (simulator): if/while/case blocks are not simulated. Try a for loop or plain commands.\n');sess.last=2;return 2}
  let items;try{items=parse(tokenize(line))}catch(e){if(e instanceof ShellError){env.io.err(e.message+'\n');sess.last=e.code;return e.code}throw e}
  let last=sess.last;
  for(let k=0;k<items.length;k++){const it=items[k],prev=k?items[k-1].op:null;
    if(prev==='&&'&&last!==0)continue;
    if(prev==='||'&&last===0)continue;
    if(it.op==='&'){startBackground(sess,it.pipe,line.split('&')[0].trim()||line,env);last=0;sess.last=0;continue}
    last=await runPipeline(sess,it.pipe,env);sess.last=last;
    if(sess.opt.e&&!sess.interactive&&last!==0&&it.op!=='&&'&&it.op!=='||')throw new ExitScript(last);
  }
  return last;
}
async function runPipeline(sess,pipe,env){
  let input=null;const codes=[];
  for(let i=0;i<pipe.length;i++){const last=i===pipe.length-1;let buf='';
    const io=last?env.io:{out:s=>{buf+=s},err:env.io.err};
    codes.push(await runCmd(sess,pipe[i],input,{io,sig:env.sig,piped:!last,inPipe:i>0}));input=buf;
  }
  sess.pipestatus=codes;
  if(sess.opt.pipefail){const b=codes.filter(c=>c);if(b.length)return b[b.length-1]}
  return codes[codes.length-1];
}
function openWrite(sess,path,append){
  const abs=absPath(sess,path);const r=walk(sess.host,abs);
  if(r.node){if(r.node.t==='d')throw new ShellError(`bash: ${path}: Is a directory`);if(!can(r.node,USER,2))throw new ShellError(`bash: ${path}: Permission denied`);if(!append){r.node.c='';r.node.gz=false;r.node.tar=false;r.node.bin=false;delete r.node.sz}r.node.mt=Date.now();return r.node}
  const p=parentOf(sess.host,abs);if(p.err)throw new ShellError(`bash: ${path}: ${ERR[p.err]}`);if(!can(p.dir,USER,2))throw new ShellError(`bash: ${path}: Permission denied`);
  const n=fnode('',{mt:Date.now()});p.dir.kids[p.name]=n;return n;
}
async function runCmd(sess,cmd,stdin,env){
  const io=env.io;
  try{
    // assignments
    const ws=cmd.words.slice();const assigns=[];
    while(ws.length&&ws[0][0].q===0&&/^[A-Za-z_]\w*=/.test(ws[0][0].s)){const w=ws.shift();const k=w[0].s.indexOf('=');const name=w[0].s.slice(0,k);
      const rest=[{s:w[0].s.slice(k+1),q:0},...w.slice(1)];assigns.push([name,(await expandWord(sess,rest,env,false)).join(' ')])}
    let argv=[];for(const w of ws)argv.push(...await expandWord(sess,w,env));
    if(!argv.length&&!cmd.redirs.length){assigns.forEach(([k,v])=>sess.vars[k]=v);return 0}
    // aliases
    if(argv.length&&sess.aliases[argv[0]]&&sess.interactive){const at=tokenize(sess.aliases[argv[0]]);const aw=[];for(const t of at)if(t.w)aw.push(...await expandWord(sess,t.w,env));argv=[...aw,...argv.slice(1)]}
    assigns.forEach(([k,v])=>sess.vars[k]=v);
    // redirections (in order)
    const fd={1:{io:io.out},2:{io:io.err}};let input=stdin;
    for(const r of cmd.redirs){
      if(r.op==='2>&1'){fd[2]=fd[1];continue}
      if(r.op==='1>&2'){fd[1]=fd[2];continue}
      const tg=(await expandWord(sess,r.w,env))[0]??'';
      if(r.op==='<'){const x=walk(sess.host,absPath(sess,tg));if(x.err)throw new ShellError(`bash: ${tg}: ${ERR[x.err]}`);if(x.node.t==='d')throw new ShellError(`bash: ${tg}: Is a directory`);if(!can(x.node,USER,4))throw new ShellError(`bash: ${tg}: Permission denied`);input=textOf(x.node);continue}
      const node=openWrite(sess,tg,r.op.endsWith('>>'));const f={node};
      if(r.op==='&>'){fd[1]=f;fd[2]=f}else if(r.op.startsWith('2'))fd[2]=f;else fd[1]=f;
    }
    const writer=f=>s=>{if(!s)return;if(f.io)f.io(s);else{f.node.c+=s;f.node.mt=Date.now()}};
    if(!argv.length)return 0;
    const name=argv[0];
    const ctx={sess,host:sess.host,name,args:argv.slice(1),argv,stdin:input,out:writer(fd[1]),err:writer(fd[2]),sig:env.sig,env,tty:!env.piped&&!!io.tty&&fd[1].io===io.out,piped:env.piped};
    SIM.lastArgv=argv;
    const fn=CMDS[name];
    if(fn&&(!fn.where||fn.where(sess))){const c=await fn(ctx);return typeof c==='number'?c:0}
    if(name.includes('/'))return await runScript(ctx,name,true,argv.slice(1));
    if(fn&&fn.missing)return fail(ctx,fn.missing(sess),127);
    return fail(ctx,`${name}: command not found`,127);
  }catch(e){
    if(e instanceof ShellError){io.err(e.message+'\n');return e.code}
    if(e instanceof Interrupt)return e.code;
    throw e;
  }
}
function fail(ctx,msg,code=1){ctx.err(msg+'\n');return code}

/* ---------- options helper ---------- */
function getopt(args,spec,longs={}){ // spec: 'ab:c' (colon = takes value); longs: {'name':'x' or 'name=':'x'}
  const f={},rest=[];let i=0;
  for(;i<args.length;i++){const a=args[i];
    if(a==='--'){rest.push(...args.slice(i+1));break}
    if(a.startsWith('--')&&a.length>2){const [k,v]=a.slice(2).split(/=(.*)/s);
      if((k+'=') in longs){const key=longs[k+'='];f[key]=v!==undefined?v:args[++i];continue}
      if(k in longs){f[longs[k]]=true;continue}
      throw new ShellError(`unrecognized option '--${k}'`,1)}
    if(a.startsWith('-')&&a.length>1&&!/^-\d+$/.test(a)){
      for(let j=1;j<a.length;j++){const ch=a[j];const at=spec.indexOf(ch);
        if(at<0)throw new ShellError(`invalid option -- '${ch}'`,1);
        if(spec[at+1]===':'){f[ch]=a.slice(j+1)||args[++i];if(f[ch]===undefined)throw new ShellError(`option requires an argument -- '${ch}'`,1);break}
        f[ch]=(f[ch]||0)+1}
      continue}
    rest.push(a);
  }
  return {f,rest};
}
function opt(ctx,spec,longs){try{return getopt(ctx.args,spec,longs)}catch(e){throw new ShellError(`${ctx.name}: ${e.message}\nTry '${ctx.name} --help' for more information.`,e.code===1?(ctx.name==='grep'?2:1):e.code)}}

/* ---------- reading inputs ---------- */
function getNode(ctx,p,follow=true){const r=walk(ctx.host,absPath(ctx.sess,p),follow);return r}
function readFileNode(ctx,p,label){
  const r=getNode(ctx,p);label=label||ctx.name;
  if(r.err){ctx.err(`${label}: ${p}: ${ERR[r.err]}\n`);return null}
  if(r.node.t==='d'){ctx.err(`${label}: ${p}: Is a directory\n`);return null}
  if(!can(r.node,USER,4)){ctx.err(`${label}: ${p}: Permission denied\n`);return null}
  return r.node;
}
function inputs(ctx,files,unz=false){ // returns [{name,text}] ; bad flag on errors
  const res=[];let bad=false;
  if(!files.length||(files.length===1&&files[0]==='-'))return {list:[{name:'(standard input)',text:ctx.stdin??''}],bad};
  for(const f of files){if(f==='-'){res.push({name:'(standard input)',text:ctx.stdin??''});continue}const n=readFileNode(ctx,f);if(!n){bad=true;continue}res.push({name:f,text:textOf(n,unz),node:n})}
  return {list:res,bad};
}
const linesOf=t=>{if(!t)return [];const a=t.split('\n');if(a[a.length-1]==='')a.pop();return a};
const joinLines=a=>a.length?a.join('\n')+'\n':'';

/* ---------- scripts ---------- */
async function runScript(ctx,path,viaExec,args){
  const r=getNode(ctx,path);
  if(r.err)return fail(ctx,`bash: ${path}: ${ERR[r.err]}`,127);
  const n=r.node;if(n.t==='d')return fail(ctx,`bash: ${path}: Is a directory`,126);
  if(viaExec&&!can(n,USER,1))return fail(ctx,`bash: ${path}: Permission denied`,126);
  if(!can(n,USER,4))return fail(ctx,`bash: ${path}: Permission denied`,126);
  if(n.exe){ctx.out(n.exe);return 0}
  const text=n.c;
  if(/^#!.*python/.test(text))return CMDS.python3(Object.assign({},ctx,{args:[path,...args],name:'python3'}));
  const child=Object.assign({},ctx.sess,{vars:Object.assign({},ctx.sess.vars),opt:{e:false,u:false,pipefail:false},interactive:false,args,script:path,cwd:ctx.sess.cwd,pid:SIM.nextPid++});
  return await runScriptText(child,text,{io:{out:ctx.out,err:ctx.err},sig:ctx.sig});
}
async function runScriptText(sess,text,env){
  const lines=text.split('\n');let code=0;const buf=[];
  for(let i=0;i<lines.length;i++){let l=lines[i];
    if(!l.trim()||/^\s*#/.test(l))continue;
    while(/\\\s*$/.test(l)&&i+1<lines.length)l=l.replace(/\\\s*$/,' ')+lines[++i].trim();
    while(/\|\s*$/.test(l)&&i+1<lines.length)l=l+' '+lines[++i].trim();
    if(/^\s*for\b/.test(l)&&!/\bdone\s*$/.test(l)){const acc=[l];while(i+1<lines.length&&!/^\s*done\b/.test(lines[i]))acc.push(lines[++i].trim());l=acc.join('; ').replace(/\bdo;\s*/,'do ').replace(/;\s*;/g,';')}
    try{code=await execLine(sess,l,env)}catch(e){if(e instanceof ExitScript)return e.code;if(e instanceof ShellError){env.io.err(e.message+'\n');code=e.code;if(sess.opt.e)return code;continue}throw e}
  }
  return code;
}

/* ---------- background jobs ---------- */
function addProc(host,cmd,o={}){const p=Object.assign({pid:SIM.nextPid++,user:USER,cmd,tty:'pts/0',stat:'S',cpu:0,mem:0.1,start:Date.now()},o);host.procs.push(p);return p}
function rmProc(host,p){const i=host.procs.indexOf(p);if(i>=0)host.procs.splice(i,1)}
function newJobNum(){let n=1;while(SIM.jobs.some(j=>j.n===n&&j.state!=='Done'))n++;return n}
function startBackground(sess,pipe,text,env){
  const sig=mkSig();const proc=addProc(sess.host,text,{stat:'S'});
  const job={n:newJobNum(),pid:proc.pid,cmd:text,state:'Running',sig,proc,host:sess.host,tmux:sess.tmux};
  SIM.jobs.push(job);env.io.out(`[${job.n}] ${proc.pid}\n`);proc.job=job;
  job.promise=runPipeline(sess,pipe,{io:env.io,sig}).catch(e=>e.code??1).then(c=>{job.code=c;job.state='Done';rmProc(sess.host,proc);SIM.notices.push(`[${job.n}]+  ${c===0?'Done':c>=128?'Killed':'Exit '+c}                    ${job.cmd}`);SIM.onJobDone&&SIM.onJobDone(job)});
  SIM.emit&&SIM.emit({type:'bg',cmd:text});
  return job;
}
