/* ================= LINUX LAB: TEXT TOOLS ================= */
const POSIX={'[:digit:]':'0-9','[:alpha:]':'A-Za-z','[:alnum:]':'A-Za-z0-9','[:upper:]':'A-Z','[:lower:]':'a-z','[:space:]':' \\t\\r\\n\\v\\f','[:blank:]':' \\t','[:punct:]':'!-\\/:-@\\[-`{-~'};
function toJsRe(p,ere){ // POSIX BRE/ERE -> JS source
  p=p.replace(/\[:(\w+):\]/g,m=>POSIX[m]||m);
  if(ere)return p.replace(/\\</g,'\\b').replace(/\\>/g,'\\b');
  let o='';for(let i=0;i<p.length;i++){const c=p[i];
    if(c==='\\'&&i+1<p.length){const n=p[i+1];if('+?|(){}'.includes(n))o+=n;else if(n==='<'||n==='>')o+='\\b';else o+='\\'+n;i++;continue}
    if('+?|(){}'.includes(c)){o+='\\'+c;continue}
    if(c==='['){const j=p.indexOf(']',i+(p[i+1]===']'||p[i+1]==='^'&&p[i+2]===']'?2:1)+1);if(j>0){o+=p.slice(i,j+1);i=j;continue}}
    o+=c}
  return o;
}
function mkRe(ctx,pat,{ere,fixed,icase,word,line,global}={}){
  let src=fixed?pat.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&'):toJsRe(pat,ere);
  if(word)src='(?<![\\w])(?:'+src+')(?![\\w])';if(line)src='^(?:'+src+')$';
  try{return new RegExp(src,(icase?'i':'')+(global?'g':''))}catch(e){throw new ShellError(`${ctx.name}: Invalid regular expression: ${pat}`,2)}
}
/* ---------- grep ---------- */
async function grepImpl(ctx,unz){
  const {f,rest}=opt(ctx,'ivcnlLrRowEFqxhHsf:e:A:B:C:m:',{'ignore-case':'i','invert-match':'v',count:'c','line-number':'n','files-with-matches':'l',recursive:'r','only-matching':'o','word-regexp':'w','extended-regexp':'E','fixed-strings':'F',quiet:'q',silent:'q','line-regexp':'x','no-filename':'h','with-filename':'H','regexp=':'e','after-context=':'A','before-context=':'B','context=':'C','max-count=':'m','file=':'Ff'});
  let pats=[];if(f.e!==undefined)pats.push(f.e);
  if(f.Ff){const n=readFileNode(ctx,f.Ff,'grep');if(!n)return 2;pats=linesOf(n.c)}
  else if(f.f!==undefined&&typeof f.f==='string'){const n=readFileNode(ctx,f.f,'grep');if(!n)return 2;pats=linesOf(n.c)}
  if(!pats.length){if(!rest.length)return fail(ctx,"Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.",2);pats.push(rest.shift())}
  const ere=!!f.E||ctx.name==='egrep';
  const res=pats.map(p=>mkRe(ctx,p,{ere,fixed:!!f.F,icase:!!f.i,word:!!f.w,line:!!f.x}));
  const resG=pats.map(p=>mkRe(ctx,p,{ere,fixed:!!f.F,icase:!!f.i,word:!!f.w,line:!!f.x,global:true}));
  let files=rest;const list=[];let bad=false;
  if(f.r||f.R){if(!files.length)files=['.'];for(const t of files){const r=walk(ctx.host,absPath(ctx.sess,t));if(r.err){ctx.err(`grep: ${t}: ${ERR[r.err]}\n`);bad=true;continue}
      const rec=(n,p)=>{if(n.t==='d'){Object.keys(n.kids).sort().forEach(k=>rec(n.kids[k],p.replace(/\/$/,'')+'/'+k))}else if(n.t==='f')list.push({name:p,text:textOf(n,unz),node:n})};rec(r.node,t)}}
  else{const x=inputs(ctx,files,unz);list.push(...x.list);bad=x.bad}
  const showName=!f.h&&(f.H||list.length>1||f.r||f.R);const A=+(f.A??f.C??0),B=+(f.B??f.C??0);let any=false;
  for(const x of list){
    if(x.node&&(x.node.gz||x.node.bin||x.node.tar)&&!unz){if(res.some(r=>r.test(textOf(x.node)))&&!f.v){any=true;if(!f.q&&!f.c)ctx.out(`grep: ${x.name}: binary file matches\n`)}continue}
    const ls=linesOf(x.text);let cnt=0;const out=[];let lastPrinted=-1;
    for(let i=0;i<ls.length;i++){const m=res.some(r=>r.test(ls[i]))!==!!f.v;if(!m)continue;cnt++;any=true;if(f.q)return 0;if(f.m&&cnt>+f.m){cnt--;break}
      if(f.c||f.l||f.L)continue;
      const pre=(n,sep)=>(showName?x.name+sep:'')+(f.n?(n+1)+sep:'');
      if(f.o&&!f.v){for(const r of resG){r.lastIndex=0;for(const mm of ls[i].matchAll(r))if(mm[0])out.push(pre(i,':')+mm[0])}continue}
      for(let k=Math.max(lastPrinted+1,i-B);k<i;k++)out.push(pre(k,'-')+ls[k]);
      if((A||B)&&lastPrinted>=0&&Math.max(lastPrinted+1,i-B)>lastPrinted+1)out.splice(out.length-(i-Math.max(lastPrinted+1,i-B)),0,'--');
      out.push(pre(i,':')+ls[i]);lastPrinted=i;
      for(let k=i+1;k<=Math.min(ls.length-1,i+A);k++){if(res.some(r=>r.test(ls[k]))!==!!f.v)break;out.push(pre(k,'-')+ls[k]);lastPrinted=k}
    }
    if(f.c)out.push((showName?x.name+':':'')+cnt);
    if(f.l&&cnt)out.push(x.name);if(f.L&&!cnt)out.push(x.name);
    ctx.out(joinLines(out));
  }
  return bad&&!f.s?2:any?0:1;
}
C.grep=C.egrep=ctx=>grepImpl(ctx,false);C.zgrep=ctx=>grepImpl(ctx,true);
/* ---------- sort / uniq ---------- */
const hnum=s=>{const m=String(s).trim().match(/^(-?[\d.]+)\s*([KMGTP]?)/i);if(!m)return 0;return +m[1]*Math.pow(1024,'KMGTP'.indexOf((m[2]||'').toUpperCase())+1)};
const numPrefix=s=>{const m=String(s).trim().match(/^-?\d*\.?\d+(e[+-]?\d+)?/i);return m?parseFloat(m[0]):0};
C.sort=ctx=>{
  const args=[];ctx.args.forEach(a=>{if(/^-k\d/.test(a)){args.push('-k',a.slice(2))}else args.push(a)});
  const keys=[];let f={},rest=[];
  for(let i=0;i<args.length;i++){const a=args[i];
    if(a==='-k'||a==='--key'){keys.push(args[++i]);continue}if(a.startsWith('--key=')){keys.push(a.slice(6));continue}
    if(a==='-t'){f.t=args[++i];continue}if(/^-t./.test(a)){f.t=a.slice(2);continue}if(a.startsWith('--field-separator=')){f.t=a.split('=')[1];continue}
    if(a==='-o'){f.o=args[++i];continue}
    if(/^--(numeric-sort|reverse|unique|human-numeric-sort|general-numeric-sort|stable|ignore-case)$/.test(a)){f[{'numeric-sort':'n',reverse:'r',unique:'u','human-numeric-sort':'h','general-numeric-sort':'g',stable:'s','ignore-case':'f'}[a.slice(2)]]=1;continue}
    if(/^-[nrughsfbVM]+$/.test(a)){for(const c of a.slice(1))f[c]=1;continue}
    if(a.startsWith('-')&&a!=='-')throw new ShellError(`sort: invalid option -- '${a[1]}'`,2);
    rest.push(a)}
  const {list,bad}=inputs(ctx,rest);let ls=list.flatMap(x=>linesOf(x.text));
  const fields=l=>f.t?l.split(f.t):(l.match(/\s*\S+/g)||['']);
  const ks=keys.map(k=>{const m=k.match(/^(\d+)(?:\.(\d+))?([a-zA-Z]*)(?:,(\d+)(?:\.(\d+))?([a-zA-Z]*))?$/);if(!m)throw new ShellError(`sort: invalid number at field start: invalid count at start of '${k}'`,2);
    const fl=(m[3]||'')+(m[6]||'');return {s:+m[1],e:m[4]?+m[4]:null,n:fl.includes('n'),g:fl.includes('g'),h:fl.includes('h'),r:fl.includes('r'),fl:!!fl}});
  const keyOf=(l,k)=>{const fs=fields(l);const part=k.e?fs.slice(k.s-1,k.e):fs.slice(k.s-1);return f.t?part.join(f.t):part.join('')};
  const cmpv=(a,b,o)=>{if(o.n)return numPrefix(a)-numPrefix(b);if(o.g)return (parseFloat(a)||0)-(parseFloat(b)||0);if(o.h)return hnum(a)-hnum(b);if(f.f){a=a.toLowerCase();b=b.toLowerCase()}return a<b?-1:a>b?1:0};
  const glob={n:f.n,g:f.g,h:f.h,r:f.r};
  ls=ls.map((l,i)=>[l,i]).sort((A,B)=>{for(const k of ks){const o=k.fl?k:Object.assign({},glob,{r:k.r||glob.r});let c=cmpv(keyOf(A[0],k).trim(),keyOf(B[0],k).trim(),o);if(o.r)c=-c;if(c)return c}
    if(ks.length&&f.s)return A[1]-B[1];let c=ks.length?cmpv(A[0],B[0],{}):cmpv(A[0],B[0],glob);if(f.r)c=-c;return c||A[1]-B[1]}).map(x=>x[0]);
  if(f.u)ls=ls.filter((l,i)=>i===0||(ks.length?ks.some(k=>keyOf(l,k)!==keyOf(ls[i-1],k)):l!==ls[i-1]));
  if(f.o){const n=openWrite(ctx.sess,f.o,false);n.c=joinLines(ls)}else ctx.out(joinLines(ls));return bad?2:0};
C.uniq=ctx=>{const {f,rest}=opt(ctx,'cdui',{count:'c',repeated:'d',unique:'u','ignore-case':'i'});const {list}=inputs(ctx,rest.slice(0,1));const ls=list.flatMap(x=>linesOf(x.text));
  const g=[];for(const l of ls){const k=f.i?l.toLowerCase():l;if(g.length&&g[g.length-1].k===k)g[g.length-1].n++;else g.push({k,l,n:1})}
  ctx.out(joinLines(g.filter(x=>f.d?x.n>1:f.u?x.n===1:true).map(x=>f.c?String(x.n).padStart(7)+' '+x.l:x.l)))};
/* ---------- cut / paste / tr / join ---------- */
function rangeList(spec,ctx){const set=[];for(const part of String(spec).split(',')){const m=part.match(/^(\d*)-?(\d*)$/);if(!m||part==='')throw new ShellError(`${ctx.name}: invalid field value '${part}'`);
  const a=m[1]?+m[1]:1,b=part.includes('-')?(m[2]?+m[2]:1e9):a;set.push([a,b])}return i=>set.some(([a,b])=>i>=a&&i<=b)}
C.cut=ctx=>{const {f,rest}=opt(ctx,'d:f:c:b:s',{delimiter:'d',fields:'f',characters:'c',bytes:'b','only-delimited':'s'});
  if(f.d!==undefined&&f.d.length!==1)return fail(ctx,'cut: the delimiter must be a single character');
  if(!f.f&&!f.c&&!f.b)return fail(ctx,'cut: you must specify a list of bytes, characters, or fields');
  const {list,bad}=inputs(ctx,rest);const d=f.d??'\t';const sel=rangeList(f.f||f.c||f.b,ctx);
  const out=list.flatMap(x=>linesOf(x.text)).map(l=>{if(f.c||f.b)return [...l].filter((_,i)=>sel(i+1)).join('');if(!l.includes(d))return f.s?null:l;return l.split(d).filter((_,i)=>sel(i+1)).join(d)}).filter(x=>x!==null);
  ctx.out(joinLines(out));return bad?1:0};
C.paste=ctx=>{const {f,rest}=opt(ctx,'d:s',{delimiters:'d',serial:'s'});const d=(f.d??'\t').replace(/\\t/g,'\t');const {list}=inputs(ctx,rest);const cols=list.map(x=>linesOf(x.text));
  if(f.s){ctx.out(joinLines(cols.map(c=>c.join(d))));return}const n=Math.max(0,...cols.map(c=>c.length));const o=[];for(let i=0;i<n;i++)o.push(cols.map(c=>c[i]??'').join(d));ctx.out(joinLines(o))};
function trSet(s){s=s.replace(/\[:(\w+):\]/g,(m,c)=>({digit:'0-9',alpha:'A-Za-z',upper:'A-Z',lower:'a-z',alnum:'A-Za-z0-9',space:' \t\n\r',blank:' \t',punct:'!-/:-@[-`{-~'}[c]||m));
  s=s.replace(/\\(n|t|r|\\)/g,(m,c)=>({n:'\n',t:'\t',r:'\r','\\':'\\'}[c]));const o=[];
  for(let i=0;i<s.length;i++){if(s[i+1]==='-'&&i+2<s.length){for(let c=s.charCodeAt(i);c<=s.charCodeAt(i+2);c++)o.push(String.fromCharCode(c));i+=2}else o.push(s[i])}return o}
C.tr=ctx=>{const {f,rest}=opt(ctx,'dscC',{delete:'d','squeeze-repeats':'s',complement:'c'});
  if(rest.length>2||(rest.length===2&&f.d&&!f.s))return fail(ctx,`tr: extra operand '${rest[rest.length-1]}'\nOnly one string may be given when deleting without squeezing repeats.\nTry 'tr --help' for more information.`);
  if(!rest.length)return fail(ctx,'tr: missing operand');
  const s1=trSet(rest[0]),s2=rest[1]!==undefined?trSet(rest[1]):null;const comp=!!(f.c||f.C);const inS1=ch=>comp?!s1.includes(ch):s1.includes(ch);let t=ctx.stdin??'';let o='';
  if(f.d){for(const ch of t)if(!inS1(ch))o+=ch;t=o;if(f.s&&s2){o='';for(const ch of t){if(s2.includes(ch)&&o[o.length-1]===ch)continue;o+=ch}t=o}ctx.out(t);return}
  if(s2){for(const ch of t){if(inS1(ch)){o+=comp?s2[s2.length-1]:(s2[s1.indexOf(ch)]??s2[s2.length-1])}else o+=ch}t=o}
  if(f.s){const sq=s2||s1;o='';for(const ch of t){if((s2?sq.includes(ch):inS1(ch))&&o[o.length-1]===ch)continue;o+=ch}t=o}
  ctx.out(t)};
C.join=ctx=>{const a=ctx.args.slice();let t=null,f1=1,f2=1,A=[],V=[],e=null,oauto=false;const files=[];
  for(let i=0;i<a.length;i++){const x=a[i];if(x==='-t')t=a[++i];else if(x.startsWith('-t'))t=x.slice(2);else if(x==='-1')f1=+a[++i];else if(x==='-2')f2=+a[++i];else if(x==='-a')A.push(+a[++i]);else if(x==='-v')V.push(+a[++i]);else if(x==='-e')e=a[++i];else if(x==='-o'){oauto=a[++i]==='auto'}else files.push(x)}
  if(files.length!==2)return fail(ctx,'join: missing operand');const {list,bad}=inputs(ctx,files);if(bad)return 1;
  const split=l=>t?l.split(t):l.trim().split(/\s+/);const L=linesOf(list[0].text).map(split),R=linesOf(list[1].text).map(split);const sep=t||' ';
  [[L,f1,files[0]],[R,f2,files[1]]].forEach(([rows,k,nm])=>{for(let i=1;i<rows.length;i++)if((rows[i][k-1]??'')<(rows[i-1][k-1]??'')){ctx.err(`join: ${nm}:${i+1}: is not sorted: ${rows[i].join(sep)}\n`);break}});
  const out=[];let i=0,j=0;let warned=false;
  const emit=(l,r)=>{const key=(l||r)[l?f1-1:f2-1];const lr=l?l.filter((_,k)=>k!==f1-1):[],rr=r?r.filter((_,k)=>k!==f2-1):[];
    if(oauto&&e!==null){if(!l)while(lr.length<L[0].length-1)lr.push(e);if(!r)while(rr.length<R[0].length-1)rr.push(e)}return [key,...lr,...rr].join(sep)};
  while(i<L.length&&j<R.length){const a1=L[i][f1-1]??'',b1=R[j][f2-1]??'';
    if(a1===b1){if(!V.length)out.push(emit(L[i],R[j]));i++;j++}
    else if(a1<b1){if(A.includes(1)||V.includes(1))out.push(V.includes(1)?L[i].join(sep):emit(L[i],null));i++}
    else{if(A.includes(2)||V.includes(2))out.push(V.includes(2)?R[j].join(sep):emit(null,R[j]));j++}}
  for(;i<L.length;i++)if(A.includes(1)||V.includes(1))out.push(V.includes(1)?L[i].join(sep):emit(L[i],null));
  for(;j<R.length;j++)if(A.includes(2)||V.includes(2))out.push(V.includes(2)?R[j].join(sep):emit(null,R[j]));
  ctx.out(joinLines(out))};
/* ---------- sed ---------- */
function sedParse(ctx,script,ere){
  const cmds=[];let i=0;const s=script;
  const skipWs=()=>{while(i<s.length&&/[\s;]/.test(s[i]))i++};
  const readRe=()=>{const d=s[i++];let o='';while(i<s.length&&s[i]!==d){if(s[i]==='\\'&&s[i+1]===d){o+=d;i+=2;continue}if(s[i]==='\\'){o+=s[i]+s[i+1];i+=2;continue}o+=s[i++]}i++;return o};
  const readAddr=()=>{if(s[i]==='$'){i++;return {t:'last'}}if(/\d/.test(s[i])){let n='';while(/\d/.test(s[i]))n+=s[i++];return {t:'line',n:+n}}if(s[i]==='/'||s[i]==='\\'){if(s[i]==='\\')i++;const r=readRe();return {t:'re',re:mkRe(ctx,r,{ere})}}return null};
  while(i<s.length){skipWs();if(i>=s.length)break;
    const a1=readAddr();let a2=null;if(a1&&s[i]===','){i++;a2=readAddr()}
    let neg=false;while(s[i]===' ')i++;if(s[i]==='!'){neg=true;i++}
    const c=s[i++];const cmd={a1,a2,neg,c,inRange:false};
    if(c==='s'){const d=s[i];const pat=readRe();i--;s[i]===d;let rep='';i++;while(i<s.length&&s[i]!==d){if(s[i]==='\\'&&i+1<s.length){rep+=s[i]+s[i+1];i+=2;continue}rep+=s[i++]}i++;
      let flags='';while(i<s.length&&/[gpiI0-9]/.test(s[i]))flags+=s[i++];
      cmd.re=mkRe(ctx,pat,{ere,icase:/[iI]/.test(flags),global:true});cmd.rep=rep;cmd.g=flags.includes('g');cmd.nth=+(flags.match(/\d+/)||[0])[0];cmd.p=flags.includes('p');
      if(!pat&&pat!=='')throw new ShellError("sed: -e expression #1: unterminated `s' command");}
    else if(c==='y'){const d=s[i++];let a='',b='';while(s[i]!==d)a+=s[i++];i++;while(s[i]!==d)b+=s[i++];i++;cmd.a=a;cmd.b=b}
    else if('aic'.includes(c)){while(s[i]===' '||s[i]==='\\')i++;let t='';while(i<s.length&&s[i]!==';'&&s[i]!=='\n')t+=s[i++];cmd.text=t}
    else if(!'dpqP=nN'.includes(c)||c===undefined)throw new ShellError(`sed: -e expression #1, char ${i}: unknown command: \`${c??''}'`);
    cmds.push(cmd)}
  return cmds;
}
function sedRep(m,args,rep){const groups=args.slice(1,-2);let o='';for(let i=0;i<rep.length;i++){const c=rep[i];if(c==='\\'&&i+1<rep.length){const n=rep[i+1];if(/\d/.test(n))o+=n==='0'?m:(groups[+n-1]??'');else if(n==='n')o+='\n';else if(n==='t')o+='\t';else o+=n;i++;continue}if(c==='&'){o+=m;continue}o+=c}return o}
function sedRun(text,cmds,quiet){
  const ls=linesOf(text);const out=[];
  for(let li=0;li<ls.length;li++){let line=ls[li];const n=li+1,last=li===ls.length-1;let del=false,printed=[];let append=[];
    const match=a=>a.t==='last'?last:a.t==='line'?n===a.n:a.re.test(line);
    for(const c of cmds){let sel=true;
      if(c.a1){if(!c.a2)sel=match(c.a1);
        else if(!c.inRange){sel=match(c.a1);if(sel)c.inRange=c.a2.t==='line'?c.a2.n>n:c.a2.t==='last'?!last:true}
        else{sel=true;if(c.a2.t==='line'?n>=c.a2.n:match(c.a2))c.inRange=false}}
      if(c.neg)sel=!sel;if(!sel)continue;
      if(c.c==='d'){del=true;break}
      if(c.c==='p'){printed.push(line)}
      if(c.c==='='){printed.push(String(n))}
      if(c.c==='q'){if(!quiet)out.push(...printed,line);return {out,quit:true}}
      if(c.c==='s'){let k=0,did=false;c.re.lastIndex=0;line=line.replace(c.re,(m,...a)=>{k++;if(c.g?(c.nth?k>=c.nth:true):(c.nth?k===c.nth:k===1)){did=true;return sedRep(m,[m,...a],c.rep)}return m});if(did&&c.p)printed.push(line)}
      if(c.c==='y'){line=[...line].map(ch=>{const i=c.a.indexOf(ch);return i>=0?c.b[i]:ch}).join('')}
      if(c.c==='a')append.push(c.text);if(c.c==='i')printed.unshift(c.text);if(c.c==='c'){line=c.text}
    }
    out.push(...printed);if(!del&&!quiet)out.push(line);out.push(...append);
  }
  return {out};
}
C.sed=async ctx=>{
  const a=ctx.args.slice();let quiet=false,ere=false,inplace=null;const scripts=[];const files=[];
  for(let i=0;i<a.length;i++){const x=a[i];
    if(x==='-n'||x==='--quiet')quiet=true;else if(x==='-E'||x==='-r')ere=true;else if(x==='-e')scripts.push(a[++i]);
    else if(x.startsWith('-i')){inplace=x.slice(2);if(inplace.startsWith('='))inplace=inplace.slice(1)}
    else if(/^-[nEr]+$/.test(x)){if(x.includes('n'))quiet=true;if(/[Er]/.test(x))ere=true}
    else if(x.startsWith('-')&&x.length>1)return fail(ctx,`sed: invalid option -- '${x[1]}'`);
    else if(!scripts.length)scripts.push(x);else files.push(x)}
  if(!scripts.length)return fail(ctx,'Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...');
  const cmds=sedParse(ctx,scripts.join(';'),ere);
  if(inplace!==null){if(!files.length)return fail(ctx,'sed: no input files');let code=0;
    for(const t of files){const n=readFileNode(ctx,t,'sed');if(!n){code=2;continue}if(!can(n,USER,2)){ctx.err(`sed: couldn't open temporary file ./sedXyZ12: Permission denied\n`);code=4;continue}
      if(inplace){const p=parentOf(ctx.host,absPath(ctx.sess,t));p.dir.kids[p.name+inplace]=cloneNode(n)}
      cmds.forEach(c=>c.inRange=false);n.c=joinLines(sedRun(n.c,cmds,quiet).out);n.mt=Date.now()}
    SIM.emit&&SIM.emit({type:'sedi',suffix:inplace});return code}
  const {list,bad}=inputs(ctx,files);ctx.out(joinLines(sedRun(list.map(x=>x.text).join(''),cmds,quiet).out));return bad?2:0};

/* ---------- awk (small interpreter) ---------- */
function awkLex(src){
  const T=[];let i=0;const kw=new Set(['BEGIN','END','if','else','for','while','do','in','print','printf','next','exit','delete','getline','function','return','break','continue']);
  let lastSig=null; // to decide if '/' starts a regex
  const push=(t,v)=>{T.push({t,v});lastSig=t==='nl'?lastSig:{t,v}};
  while(i<src.length){const c=src[i];
    if(c==='\\'&&src[i+1]==='\n'){i+=2;continue}
    if(c===' '||c==='\t'||c==='\r'){i++;continue}
    if(c==='\n'){push('nl');i++;continue}
    if(c==='#'){while(i<src.length&&src[i]!=='\n')i++;continue}
    if(c==='"'){let s='';i++;while(i<src.length&&src[i]!=='"'){if(src[i]==='\\'){const n=src[++i];s+=n==='n'?'\n':n==='t'?'\t':n==='r'?'\r':n==='"'?'"':n==='\\'?'\\':n==='/'?'/':'\\'+n;i++;continue}s+=src[i++]}i++;push('str',s);continue}
    if(c==='/'&&(!lastSig||['op','(','{',';','nl',','].includes(lastSig.t)&&lastSig.v!==')'||(lastSig.t==='kw'&&lastSig.v!=='getline'))){let s='';i++;while(i<src.length&&src[i]!=='/'){if(src[i]==='\\'&&src[i+1]==='/'){s+='/';i+=2;continue}if(src[i]==='\\'){s+=src[i]+src[i+1];i+=2;continue}s+=src[i++]}i++;push('re',s);continue}
    if(/[0-9]/.test(c)||(c==='.'&&/\d/.test(src[i+1]||''))){const m=src.slice(i).match(/^(\d*\.?\d+(?:[eE][+-]?\d+)?|\d+\.)/);push('num',parseFloat(m[0]));i+=m[0].length;continue}
    if(/[A-Za-z_]/.test(c)){const m=src.slice(i).match(/^[A-Za-z_]\w*/)[0];i+=m.length;if(kw.has(m))push('kw',m);else if(src[i]==='(')push('fn',m);else push('id',m);continue}
    const three=src.slice(i,i+3),two=src.slice(i,i+2);
    if(['**='].includes(three)){push('op',three);i+=3;continue}
    if(['+=','-=','*=','/=','%=','^=','==','!=','<=','>=','&&','||','++','--','!~','**','>>'].includes(two)){push('op',two);i+=2;continue}
    if('{}();,[]'.includes(c)){push(c,c);i++;continue}
    if('+-*/%^!<>=~?:$|'.includes(c)){push('op',c);i++;continue}
    throw new ShellError(`awk: syntax error at source line 1\n context is\n\t${src.slice(Math.max(0,i-15),i)} >>> ${c} <<<`,2);
  }
  T.push({t:'eof'});return T;
}
function awkParse(src){
  const T=awkLex(src);let p=0;
  const pk=(o=0)=>T[p+o],is=(t,v)=>pk().t===t&&(v===undefined||pk().v===v),eat=(t,v)=>{if(!is(t,v))throw new ShellError(`awk: syntax error at source line 1 near ${JSON.stringify(pk().v??pk().t)}`,2);return T[p++]};
  const skipNl=()=>{while(is('nl')||is(';'))p++};
  const skipNlOnly=()=>{while(is('nl'))p++};
  // expressions (precedence climbing)
  function primary(){const t=pk();
    if(t.t==='num'){p++;return {k:'num',v:t.v}}
    if(t.t==='str'){p++;return {k:'str',v:t.v}}
    if(t.t==='re'){p++;return {k:'re',v:t.v}}
    if(t.t==='('){p++;const sv=noGt;noGt=false;const e=expr();noGt=sv;eat(')');return {k:'grp',e}}
    if(t.t==='op'&&t.v==='$'){p++;const e=primaryPost();return {k:'field',e}}
    if(t.t==='op'&&(t.v==='-'||t.v==='+'||t.v==='!')){p++;const e=unary();return {k:'un',op:t.v,e}}
    if(t.t==='op'&&(t.v==='++'||t.v==='--')){p++;const e=primaryPost();return {k:'pre',op:t.v,e}}
    if(t.t==='fn'){p++;eat('(');const args=[];skipNlOnly();if(!is(')')){args.push(expr());while(is(',')){p++;skipNlOnly();args.push(expr())}}eat(')');return {k:'call',n:t.v,args}}
    if(t.t==='id'){p++;if(is('[')){p++;const ix=[expr()];while(is(',')){p++;ix.push(expr())}eat(']');return {k:'idx',n:t.v,ix}}return {k:'var',n:t.v}}
    if(t.t==='kw'&&t.v==='getline'){p++;return {k:'num',v:0}}
    throw new ShellError(`awk: syntax error at source line 1 near ${JSON.stringify(t.v??t.t)}`,2);
  }
  function primaryPost(){const t=pk();if(t.t==='num'){p++;return {k:'num',v:t.v}}if(t.t==='id'){p++;if(is('[')){p++;const ix=[expr()];eat(']');return {k:'idx',n:t.v,ix}}return {k:'var',n:t.v}}if(t.t==='('){p++;const e=expr();eat(')');return e}if(t.t==='op'&&t.v==='$'){p++;return {k:'field',e:primaryPost()}}if(t.t==='op'&&t.v==='-'){p++;return {k:'un',op:'-',e:primaryPost()}}return primary()}
  function postfix(){let e=primary();if(is('op','++')||is('op','--')){const op=T[p++].v;e={k:'post',op,e}}return e}
  function power(){const b=postfix();if(is('op','^')||is('op','**')){p++;return {k:'bin',op:'^',a:b,b:unary()}}return b}
  function unary(){if(is('op','!')||is('op','-')||is('op','+')){const op=T[p++].v;return {k:'un',op,e:unary()}}return power()}
  function mul(){let a=unary();while(is('op','*')||is('op','/')||is('op','%')){const op=T[p++].v;a={k:'bin',op,a,b:unary()}}return a}
  function add(){let a=mul();while(is('op','+')||is('op','-')){const op=T[p++].v;a={k:'bin',op,a,b:mul()}}return a}
  const startsOperand=()=>{const t=pk();return ['num','str','id','fn','('].includes(t.t)||(t.t==='op'&&(t.v==='$'||t.v==='++'||t.v==='--'))};
  function concat(){let a=add();while(startsOperand()&&!is('kw','in')){a={k:'cat',a,b:add()}}return a}
  let noGt=false;
  function cmp(){let a=concat();for(;;){if(is('op')&&['<','<=','==','!=','>=','>'].includes(pk().v)&&!(noGt&&pk().v==='>')){const op=T[p++].v;a={k:'bin',op,a,b:concat()};continue}break}return a}
  function match(){let a=cmp();while(is('op','~')||is('op','!~')){const op=T[p++].v;a={k:'match',neg:op==='!~',a,b:cmp()}}return a}
  function inop(){let a=match();while(is('kw','in')){p++;const n=eat('id').v;a={k:'in',key:a,n}}return a}
  function and(){let a=inop();while(is('op','&&')){p++;skipNlOnly();a={k:'and',a,b:inop()}}return a}
  function or(){let a=and();while(is('op','||')){p++;skipNlOnly();a={k:'or',a,b:and()}}return a}
  function tern(){const c=or();if(is('op','?')){p++;const a=tern();eat('op',':');const b=tern();return {k:'tern',c,a,b}}return c}
  function expr(){const l=tern();if(is('op')&&['=','+=','-=','*=','/=','%=','^='].includes(pk().v)&&['var','idx','field'].includes(l.k)){const op=T[p++].v;return {k:'asg',op,l,r:expr()}}return l}
  function simple(){
    if(is('kw','print')||is('kw','printf')){const kind=T[p++].v;const args=[];noGt=true;
      if(!is(';')&&!is('nl')&&!is('}')&&!(is('op','>'))&&!is('op','|')&&!is('op','>>')){
        if(is('(')){const save=p;p++;const list=[expr()];while(is(',')){p++;list.push(expr())}if(is(')')&&(T[p+1].t===';'||T[p+1].t==='nl'||T[p+1].t==='}'||T[p+1].t==='eof'||(T[p+1].t==='op'&&['>','>>','|'].includes(T[p+1].v)))){p++;args.push(...list)}else{p=save;args.push(expr());while(is(',')){p++;args.push(expr())}}}
        else{args.push(expr());while(is(',')){p++;args.push(expr())}}}
      noGt=false;let redir=null;if(is('op','>')||is('op','>>')){const op=T[p++].v;redir={op,e:concat()}}
      return {k:kind,args,redir}}
    if(is('kw','next')){p++;return {k:'next'}}if(is('kw','exit')){p++;const e=(is(';')||is('nl')||is('}'))?null:expr();return {k:'exit',e}}
    if(is('kw','break')){p++;return {k:'break'}}if(is('kw','continue')){p++;return {k:'continue'}}
    if(is('kw','delete')){p++;const n=eat('id').v;let ix=null;if(is('[')){p++;ix=[expr()];eat(']')}return {k:'delete',n,ix}}
    return {k:'expr',e:expr()};
  }
  function stmt(){skipNl();
    if(is('{'))return block();
    if(is('kw','if')){p++;eat('(');const c=expr();eat(')');skipNlOnly();const a=stmt();let b=null;const save=p;skipNl();if(is('kw','else')){p++;skipNlOnly();b=stmt()}else p=save;return {k:'if',c,a,b}}
    if(is('kw','while')){p++;eat('(');const c=expr();eat(')');skipNlOnly();return {k:'while',c,body:stmt()}}
    if(is('kw','for')){p++;eat('(');
      if(is('id')&&T[p+1].t==='kw'&&T[p+1].v==='in'){const v=T[p].v;p+=2;const arr=eat('id').v;eat(')');skipNlOnly();return {k:'forin',v,arr,body:stmt()}}
      const init=is(';')?null:simple();eat(';');const c=is(';')?null:expr();eat(';');const step=is(')')?null:simple();eat(')');skipNlOnly();return {k:'for',init,c,step,body:stmt()}}
    if(is(';')){p++;return {k:'nop'}}
    const s=simple();if(is(';'))p++;return s;
  }
  function block(){eat('{');const body=[];skipNl();while(!is('}')){body.push(stmt());skipNl()}eat('}');return {k:'block',body}}
  const prog={begin:[],end:[],rules:[]};skipNl();
  while(!is('eof')){
    if(is('kw','BEGIN')){p++;skipNlOnly();prog.begin.push(block())}
    else if(is('kw','END')){p++;skipNlOnly();prog.end.push(block())}
    else{let pat=null,pat2=null;if(!is('{')){pat=expr();if(is(',')){p++;pat2=expr()}}let act=null;if(is('{'))act=block();prog.rules.push({pat,pat2,act,inR:false})}
    skipNl()}
  return prog;
}
const awkNumStr=s=>typeof s==='number'||/^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(s);
const awkNum=v=>typeof v==='number'?v:(parseFloat(String(v).trim())||0);
const awkStr=v=>typeof v==='number'?(Number.isInteger(v)?String(v):String(+v.toPrecision(6))):String(v??'');
class AwkNext{} class AwkExit{constructor(c){this.c=c}} class AwkBrk{} class AwkCont{}
function awkRun(ctx,prog,inputsList,vars){
  const V=Object.assign({NR:0,NF:0,FNR:0,FS:' ',OFS:' ',ORS:'\n',SUBSEP:'\x1c',FILENAME:''},vars);const A={};let fields=[''];let out='';const files={};
  const splitRec=()=>{const r=fields[0];const fs=V.FS;let f;if(fs===' ')f=r.trim()?r.trim().split(/\s+/):[];else if(fs.length===1&&fs!=='\\')f=r.split(fs);else f=r.split(new RegExp(fs==='\\t'?'\t':fs));fields=[r,...f];V.NF=f.length};
  const rebuild=()=>{fields[0]=fields.slice(1).join(V.OFS)};
  const getF=i=>{i=Math.trunc(awkNum(i));if(i<0)throw new ShellError('awk: trying to access out of range field '+i,2);return fields[i]??''};
  const setF=(i,v)=>{i=Math.trunc(awkNum(i));if(i===0){fields[0]=awkStr(v);splitRec();return}while(fields.length<=i)fields.push('');fields[i]=awkStr(v);V.NF=fields.length-1;rebuild()};
  const reOf=e=>e.k==='re'?new RegExp(toJsRe(e.v,true)):new RegExp(toJsRe(awkStr(ev(e)),true));
  const lv=(e)=>({get:()=>e.k==='var'?V[e.n]??(A[e.n]?'':''):e.k==='field'?getF(ev(e.e)):((A[e.n]=A[e.n]||{})[e.ix.map(x=>awkStr(ev(x))).join(V.SUBSEP)]??''),
    set:v=>{if(e.k==='var'){V[e.n]=v;if(e.n==='NF'){fields.length=Math.trunc(awkNum(v))+1;rebuild()}}else if(e.k==='field')setF(ev(e.e),v);else (A[e.n]=A[e.n]||{})[e.ix.map(x=>awkStr(ev(x))).join(V.SUBSEP)]=v}});
  const cmp=(a,b,op)=>{let x,y;if(awkNumStr(a)&&awkNumStr(b)&&!(typeof a==='string'&&a.trim()===''&&typeof b==='string'&&b==='')){x=awkNum(a);y=awkNum(b)}else{x=awkStr(a);y=awkStr(b)}
    return op==='<'?x<y:op==='<='?x<=y:op==='>'?x>y:op==='>='?x>=y:op==='=='?x===y:x!==y};
  const fmt=(f,args)=>{let i=0;return awkStr(f).replace(/%([-+ 0#]*)(\*|\d*)(?:\.(\d+))?([sdicfeEgGxXou%])/g,(m,fl,w,pr,c)=>{if(c==='%')return '%';let v=args[i++];if(w==='*'){w=String(awkNum(v));v=args[i++]}
      let s;switch(c){case 'd':case 'i':s=String(Math.trunc(awkNum(v)));break;case 'f':s=awkNum(v).toFixed(pr??6);break;case 'e':case 'E':s=awkNum(v).toExponential(pr??6);break;case 'g':case 'G':s=String(+awkNum(v).toPrecision(pr?+pr||1:6));break;case 'x':s=Math.trunc(awkNum(v)).toString(16);break;case 'c':s=typeof v==='number'?String.fromCharCode(v):awkStr(v)[0]||'';break;default:s=awkStr(v);if(pr!=null)s=s.slice(0,+pr)}
      if(fl.includes('+')&&/[dfieg]/i.test(c)&&awkNum(v)>=0)s='+'+s;if(w)s=fl.includes('-')?s.padEnd(+w):s.padStart(+w,fl.includes('0')&&!fl.includes('-')&&c!=='s'?'0':' ');return s})};
  const ev=e=>{switch(e.k){
    case 'num':return e.v;case 'str':return e.v;case 're':return reOf(e).test(fields[0])?1:0;case 'grp':return ev(e.e);
    case 'field':return getF(ev(e.e));case 'var':if(e.n==='NF')return V.NF;return V[e.n]??'';
    case 'idx':return ((A[e.n]=A[e.n]||{}))[e.ix.map(x=>awkStr(ev(x))).join(V.SUBSEP)]??'';
    case 'un':{const v=ev(e.e);return e.op==='!'?(truthy(v)?0:1):e.op==='-'?-awkNum(v):awkNum(v)}
    case 'pre':{const l=lv(e.e);const v=awkNum(l.get())+(e.op==='++'?1:-1);l.set(v);return v}
    case 'post':{const l=lv(e.e);const v=awkNum(l.get());l.set(v+(e.op==='++'?1:-1));return v}
    case 'bin':{const a=ev(e.a),b=ev(e.b);switch(e.op){case '+':return awkNum(a)+awkNum(b);case '-':return awkNum(a)-awkNum(b);case '*':return awkNum(a)*awkNum(b);
      case '/':if(awkNum(b)===0)throw new ShellError('awk: division by zero',2);return awkNum(a)/awkNum(b);case '%':return awkNum(a)%awkNum(b);case '^':return Math.pow(awkNum(a),awkNum(b));default:return cmp(a,b,e.op)?1:0}}
    case 'cat':return awkStr(ev(e.a))+awkStr(ev(e.b));
    case 'match':{const r=e.b.k==='re'?reOf(e.b):new RegExp(toJsRe(awkStr(ev(e.b)),true));const m=r.test(awkStr(ev(e.a)));return (m!==e.neg)?1:0}
    case 'in':return ((A[e.n]||{})[awkStr(ev(e.key))]!==undefined)?1:0;
    case 'and':return truthy(ev(e.a))&&truthy(ev(e.b))?1:0;case 'or':return truthy(ev(e.a))||truthy(ev(e.b))?1:0;
    case 'tern':return truthy(ev(e.c))?ev(e.a):ev(e.b);
    case 'asg':{const l=lv(e.l);let v=ev(e.r);if(e.op!=='='){const o=awkNum(l.get()),r=awkNum(v);v=e.op==='+='?o+r:e.op==='-='?o-r:e.op==='*='?o*r:e.op==='/='?o/r:e.op==='%='?o%r:Math.pow(o,r)}l.set(v);return v}
    case 'call':return call(e);
  }};
  const truthy=v=>typeof v==='number'?v!==0:awkNumStr(v)&&String(v).trim()!==''?awkNum(v)!==0:String(v)!=='';
  const call=e=>{const a=e.args;switch(e.n){
    case 'length':return a.length?(a[0].k==='var'&&A[a[0].n]?Object.keys(A[a[0].n]).length:awkStr(ev(a[0])).length):fields[0].length;
    case 'substr':{const s=awkStr(ev(a[0]));const st=Math.round(awkNum(ev(a[1])));const n=a[2]?Math.round(awkNum(ev(a[2]))):Infinity;const b=Math.max(st,1),en=Math.min(s.length+1,st+n);return en>b?s.slice(b-1,en-1):''}
    case 'index':return awkStr(ev(a[0])).indexOf(awkStr(ev(a[1])))+1;
    case 'split':{const s=awkStr(ev(a[0]));const sep=a[2]?(a[2].k==='re'?new RegExp(toJsRe(a[2].v,true)):awkStr(ev(a[2]))):V.FS;const parts=sep===' '?s.trim().split(/\s+/).filter(Boolean):s.split(sep);A[a[1].n]={};parts.forEach((x,i)=>A[a[1].n][i+1]=x);return parts.length}
    case 'toupper':return awkStr(ev(a[0])).toUpperCase();case 'tolower':return awkStr(ev(a[0])).toLowerCase();
    case 'sprintf':return fmt(ev(a[0]),a.slice(1).map(ev));
    case 'int':return Math.trunc(awkNum(ev(a[0])));case 'sqrt':return Math.sqrt(awkNum(ev(a[0])));case 'exp':return Math.exp(awkNum(ev(a[0])));case 'log':return Math.log(awkNum(ev(a[0])));
    case 'sin':return Math.sin(awkNum(ev(a[0])));case 'cos':return Math.cos(awkNum(ev(a[0])));case 'atan2':return Math.atan2(awkNum(ev(a[0])),awkNum(ev(a[1])));case 'rand':return Math.random();case 'srand':return 0;
    case 'sub':case 'gsub':{const re=a[0].k==='re'?new RegExp(toJsRe(a[0].v,true),e.n==='gsub'?'g':''):new RegExp(toJsRe(awkStr(ev(a[0])),true),e.n==='gsub'?'g':'');const tgt=a[2]?lv(a[2]):lv({k:'field',e:{k:'num',v:0}});let n=0;const rep=awkStr(ev(a[1]));
      const s=awkStr(tgt.get()).replace(re,m=>{n++;return rep.replace(/\\&/g,'\u0001').replace(/&/g,m).replace(/\u0001/g,'&')});tgt.set(s);return n}
    case 'match':{const m=awkStr(ev(a[0])).match(a[1].k==='re'?new RegExp(toJsRe(a[1].v,true)):new RegExp(awkStr(ev(a[1]))));V.RSTART=m?m.index+1:0;V.RLENGTH=m?m[0].length:-1;return V.RSTART}
    case 'system':return 0;case 'close':return 0;
    default:throw new ShellError(`awk: calling undefined function ${e.n}`,2)}};
  const emit=(s,redir)=>{if(redir){const nm=awkStr(ev(redir.e));if(!files[nm]){files[nm]=openWrite(ctx.sess,nm,redir.op==='>>')}files[nm].c+=s}else out+=s};
  const exec=s=>{switch(s.k){
    case 'block':s.body.forEach(exec);break;case 'nop':break;case 'expr':ev(s.e);break;
    case 'print':emit((s.args.length?s.args.map(x=>awkStr(ev(x))).join(V.OFS):fields[0])+V.ORS,s.redir);break;
    case 'printf':{if(!s.args.length)throw new ShellError('awk: printf: no format',2);emit(fmt(ev(s.args[0]),s.args.slice(1).map(ev)),s.redir);break}
    case 'if':if(truthy(ev(s.c)))exec(s.a);else if(s.b)exec(s.b);break;
    case 'while':{let g=0;while(truthy(ev(s.c))){if(++g>1e6)throw new ShellError('awk: loop limit',2);try{exec(s.body)}catch(x){if(x instanceof AwkBrk)break;if(!(x instanceof AwkCont))throw x}}break}
    case 'for':{if(s.init)exec(s.init);let g=0;while(!s.c||truthy(ev(s.c))){if(++g>1e6)throw new ShellError('awk: loop limit',2);try{exec(s.body)}catch(x){if(x instanceof AwkBrk)break;if(!(x instanceof AwkCont))throw x}if(s.step)exec(s.step)}break}
    case 'forin':for(const k of Object.keys(A[s.arr]||{})){V[s.v]=k;try{exec(s.body)}catch(x){if(x instanceof AwkBrk)break;if(!(x instanceof AwkCont))throw x}}break;
    case 'next':throw new AwkNext();case 'exit':throw new AwkExit(s.e?awkNum(ev(s.e)):0);case 'break':throw new AwkBrk();case 'continue':throw new AwkCont();
    case 'delete':if(s.ix)delete (A[s.n]||{})[awkStr(ev(s.ix[0]))];else A[s.n]={};break;
  }};
  let code=0;
  try{
    prog.begin.forEach(exec);
    if(prog.rules.length||prog.end.length){
      for(const inp of inputsList){V.FILENAME=inp.name;V.FNR=0;
        for(const line of linesOf(inp.text)){V.NR++;V.FNR++;fields=[line];splitRec();
          try{for(const r of prog.rules){let sel;
              if(r.pat2){if(r.inR){sel=true;if(truthy(ev(r.pat2)))r.inR=false}else if(truthy(ev(r.pat))){sel=true;r.inR=!truthy(ev(r.pat2))}else sel=false}
              else sel=!r.pat||truthy(ev(r.pat));
              if(sel){if(r.act)exec(r.act);else out+=fields[0]+V.ORS}}}
          catch(x){if(!(x instanceof AwkNext))throw x}}}
    }
    prog.end.forEach(exec);
  }catch(x){if(x instanceof AwkExit){code=x.c;try{prog.end.forEach(exec)}catch(y){if(!(y instanceof AwkExit))throw y}}else throw x}
  return {out,code};
}
C.awk=C.gawk=ctx=>{
  const a=ctx.args.slice();let fs=null;const vars={};let prog=null;const files=[];
  for(let i=0;i<a.length;i++){const x=a[i];
    if(prog===null&&x==='-F'){fs=a[++i];continue}if(prog===null&&x.startsWith('-F')){fs=x.slice(2);continue}
    if(prog===null&&x==='-v'){const m=a[++i].match(/^(\w+)=(.*)$/s);if(m)vars[m[1]]=m[2];continue}
    if(prog===null&&x==='-f'){const n=readFileNode(ctx,a[++i],'awk');if(!n)return 2;prog=n.c;continue}
    if(prog===null){prog=x;continue}
    const m=x.match(/^(\w+)=(.*)$/s);if(m){vars[m[1]]=m[2];continue}files.push(x)}
  if(prog===null)return fail(ctx,"usage: awk [-F fs][-v var=value][prog | -f progfile][file ...]",2);
  if(fs!==null){fs=fs.replace(/^\\t$/,'\t').replace(/^t$/,'\t');vars.FS=fs}
  if(vars.OFS)vars.OFS=vars.OFS.replace(/\\t/g,'\t');
  const parsed=awkParse(prog);
  const {list,bad}=(parsed.rules.length||parsed.end.length)?inputs(ctx,files):{list:[],bad:false};
  const r=awkRun(ctx,parsed,list,vars);ctx.out(r.out);return bad?2:r.code};
