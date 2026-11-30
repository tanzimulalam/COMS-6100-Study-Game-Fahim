/* ================= LINUX LAB: FILE & SHELL COMMANDS ================= */
const C=CMDS;
C.pwd=ctx=>{ctx.out(ctx.sess.cwd+'\n')};
C.cd=ctx=>{const s=ctx.sess;let t=ctx.args[0];
  if(ctx.args.length>1)return fail(ctx,'bash: cd: too many arguments');
  if(t===undefined||t==='~')t=s.host.home;
  if(t==='-'){if(!s.oldpwd)return fail(ctx,'bash: cd: OLDPWD not set');t=s.oldpwd;ctx.out(t+'\n')}
  const abs=absPath(s,t);const r=walk(s.host,abs);
  if(r.err)return fail(ctx,`bash: cd: ${t}: ${ERR[r.err]}`);
  if(r.node.t!=='d')return fail(ctx,`bash: cd: ${t}: Not a directory`);
  if(!can(r.node,USER,1))return fail(ctx,`bash: cd: ${t}: Permission denied`);
  s.oldpwd=s.cwd;s.cwd=abs;
};
function lsLong(n,name,f,linkTarget){const sz=f.h?human(nsize(n)):String(nsize(n));
  const links=n.t==='d'?2+Object.values(n.kids).filter(k=>k.t==='d').length:1;
  return `${modeStr(n)} ${String(links).padStart(2)} ${n.u.padEnd(5)} ${n.g.padEnd(5)} ${sz.padStart(f.h?5:6)} ${lsDate(n.mt)} ${name}${n.t==='l'?' -> '+n.target:''}${f.F&&n.t==='d'?'/':''}`}
C.ls=ctx=>{
  const {f,rest}=opt(ctx,'lahtrSdR1FAi',{all:'a','human-readable':'h',recursive:'R',directory:'d'});
  const targets=rest.length?rest:['.'];let code=0;const files=[],dirs=[];
  for(const t of targets){const r=walk(ctx.host,absPath(ctx.sess,t),!(f.l&&!f.d&&false));
    if(r.err){ctx.err(`ls: cannot access '${t}': ${ERR[r.err]}\n`);code=2;continue}
    const lr=walk(ctx.host,absPath(ctx.sess,t),false);
    if(r.node.t==='d'&&!f.d&&!(f.l&&lr.node&&lr.node.t==='l'&&!t.endsWith('/')))dirs.push([t,r.node]);else files.push([t,f.l?lr.node:r.node])}
  const sortE=es=>{es.sort((a,b)=>a[0]<b[0]?-1:1);if(f.t)es.sort((a,b)=>b[1].mt-a[1].mt);if(f.S)es.sort((a,b)=>nsize(b[1])-nsize(a[1]));if(f.r)es.reverse();return es};
  const cols=names=>{const W=SIM.term?.cols?.()||80;if(!names.length)return '';const w=Math.max(...names.map(n=>n.length))+2;const nc=Math.max(1,Math.floor(W/w));const nr=Math.ceil(names.length/nc);
    const rows=[];for(let r=0;r<nr;r++){let line='';for(let c=0;c<nc;c++){const k=c*nr+r;if(k<names.length)line+=(c<nc-1&&(c+1)*nr+r<names.length)?names[k].padEnd(w):names[k]}rows.push(line.trimEnd())}return rows.join('\n')+'\n'};
  const fmt=es=>{if(f.l)return es.map(([nm,n])=>lsLong(n,nm,f)).join('\n')+(es.length?'\n':'');const names=es.map(([nm,n])=>(/\s/.test(nm)&&ctx.tty?`'${nm}'`:nm)+(f.F&&n.t==='d'?'/':''));
    if(f[1]||!ctx.tty)return names.length?names.join('\n')+'\n':'';const one=names.join('  ');return one.length<=(SIM.term?.cols?.()||80)?(one?one+'\n':''):cols(names)};
  let out=fmt(sortE(files));
  const listDir=(label,d,first,path)=>{
    if(!can(d,USER,4)){ctx.err(`ls: cannot open directory '${label}': Permission denied\n`);code=2;return}
    let es=Object.entries(d.kids).filter(([k])=>f.a||f.A||k[0]!=='.');
    if(f.a)es=[['.',d],['..',d],...es];
    if(!can(d,USER,1)&&f.l){out+=(targets.length>1||f.R||!first?label+':\n':'')+es.map(([k])=>`-????????? ? ?     ?          ?            ? ${k}`).join('\n')+'\n';ctx.err(es.map(([k])=>`ls: cannot access '${label}/${k}': Permission denied\n`).join(''));code=1;return}
    sortE(es);
    if(targets.length>1||f.R||files.length)out+=(out?'\n':'')+label+':\n';
    if(f.l)out+=`total ${es.reduce((a,[,n])=>a+Math.ceil(nsize(n)/4096)*4,0)}\n`;
    out+=fmt(es);
    if(f.R)for(const [k,n] of es)if(n.t==='d'&&k!=='.'&&k!=='..')listDir(label.replace(/\/$/,'')+'/'+k,n,false);
  };
  dirs.sort((a,b)=>a[0]<b[0]?-1:1).forEach(([t,n],i)=>listDir(t,n,i===0));
  ctx.out(out);return code;
};
C.dir=C.ls;
C.mkdir=ctx=>{const {f,rest}=opt(ctx,'pvm:',{parents:'p'});if(!rest.length)return fail(ctx,'mkdir: missing operand');let code=0;
  for(const t of rest){const abs=absPath(ctx.sess,t);
    if(f.p){let cur=ctx.host.root,path='';for(const s of parts(abs)){path+='/'+s;let k=cur.kids[s];
        if(!k){if(!can(cur,USER,2)){ctx.err(`mkdir: cannot create directory '${t}': Permission denied\n`);code=1;break}k=cur.kids[s]=dnode(0o755);k.mt=Date.now();if(f.v)ctx.out(`mkdir: created directory '${path}'\n`)}
        else if(k.t==='l'){k=walk(ctx.host,path).node}
        if(!k||k.t!=='d'){ctx.err(`mkdir: cannot create directory '${t}': Not a directory\n`);code=1;break}cur=k}continue}
    const p=parentOf(ctx.host,abs);if(p.err){ctx.err(`mkdir: cannot create directory '${t}': ${ERR[p.err]}\n`);code=1;continue}
    if(p.dir.kids[p.name]){ctx.err(`mkdir: cannot create directory '${t}': File exists\n`);code=1;continue}
    if(!can(p.dir,USER,2)){ctx.err(`mkdir: cannot create directory '${t}': Permission denied\n`);code=1;continue}
    p.dir.kids[p.name]=Object.assign(dnode(),{mt:Date.now()});if(f.v)ctx.out(`mkdir: created directory '${t}'\n`)}
  return code};
C.rmdir=ctx=>{let code=0;for(const t of ctx.args){const abs=absPath(ctx.sess,t);const r=walk(ctx.host,abs,false);
  if(r.err){ctx.err(`rmdir: failed to remove '${t}': ${ERR[r.err]}\n`);code=1;continue}
  if(r.node.t!=='d'){ctx.err(`rmdir: failed to remove '${t}': Not a directory\n`);code=1;continue}
  if(Object.keys(r.node.kids).length){ctx.err(`rmdir: failed to remove '${t}': Directory not empty\n`);code=1;continue}
  const p=parentOf(ctx.host,abs);delete p.dir.kids[p.name]}return code};
C.touch=ctx=>{let code=0;for(const t of ctx.args.filter(a=>!a.startsWith('-'))){const abs=absPath(ctx.sess,t);const r=walk(ctx.host,abs);
  if(r.node){r.node.mt=Date.now();continue}
  const p=parentOf(ctx.host,abs);if(p.err){ctx.err(`touch: cannot touch '${t}': ${ERR[p.err]}\n`);code=1;continue}
  if(!can(p.dir,USER,2)){ctx.err(`touch: cannot touch '${t}': Permission denied\n`);code=1;continue}
  p.dir.kids[p.name]=fnode('',{mt:Date.now()})}return code};
async function confirm(ctx,q){if(!SIM.term?.ask)return true;const a=await SIM.term.ask(q);return /^y/i.test(a.trim())}
async function copyInto(ctx,srcPath,dstPath,f,label,move=false){
  const sess=ctx.sess,host=ctx.host;const sabs=absPath(sess,srcPath);
  const sr=walk(host,sabs,!(f.a||f.P));
  if(sr.err){ctx.err(`${label}: cannot stat '${srcPath}': ${ERR[sr.err]}\n`);return 1}
  const contents=/\/\.$/.test(srcPath)||srcPath==='.';
  const src=sr.node;
  if(src.t==='d'&&!(f.r||f.R||f.a)&&!move){ctx.err(`${label}: -r not specified; omitting directory '${srcPath}'\n`);return 1}
  if(src.t!=='d'&&!can(src,USER,4)){ctx.err(`${label}: cannot open '${srcPath}' for reading: Permission denied\n`);return 1}
  const dabs=absPath(sess,dstPath);const dr=walk(host,dabs);
  let destDir,destName;
  if(dr.node&&dr.node.t==='d'){ if(contents){ // copy contents of src into dest
      for(const [k,v] of Object.entries(src.kids)){dr.node.kids[k]=cloneNode(v)}return 0}
    destDir=dr.node;destName=basename(sabs)}
  else{const p=parentOf(host,dabs);if(p.err){ctx.err(`${label}: cannot create '${dstPath}': ${ERR[p.err]}\n`);return 1}destDir=p.dir;destName=p.name;
    if(contents){const nd=dnode();Object.entries(src.kids).forEach(([k,v])=>nd.kids[k]=cloneNode(v));destDir.kids[destName]=nd;return 0}}
  if(destDir===src||(sabs!=='/'&&(dabs+'/').startsWith(sabs+'/')&&src.t==='d')){ctx.err(`${label}: cannot copy a directory, '${srcPath}', into itself, '${dstPath}'\n`);return 1}
  if(!can(destDir,USER,2)){ctx.err(`${label}: cannot create regular file '${dstPath}': Permission denied\n`);return 1}
  const exist=destDir.kids[destName];
  if(exist&&f.n)return 0;
  if(exist&&f.i&&!(await confirm(ctx,`${label}: overwrite '${dstPath}${dr.node&&dr.node.t==='d'?'/'+destName:''}'? `)))return 0;
  if(exist&&exist.t==='d'&&src.t!=='d'){ctx.err(`${label}: cannot overwrite directory with non-directory\n`);return 1}
  if(move){const sp=parentOf(host,sabs);if(!can(sp.dir,USER,2)){ctx.err(`mv: cannot move '${srcPath}': Permission denied\n`);return 1}delete sp.dir.kids[sp.name];destDir.kids[destName]=src;return 0}
  const c=cloneNode(src);if(!f.a&&!f.p)c.mt=Date.now();destDir.kids[destName]=c;if(f.v)ctx.out(`'${srcPath}' -> '${dstPath}'\n`);return 0;
}
C.cp=async ctx=>{const {f,rest}=opt(ctx,'rRainpPvuf',{recursive:'r',archive:'a',interactive:'i','no-clobber':'n',verbose:'v'});
  if(rest.length<2)return fail(ctx,rest.length?`cp: missing destination file operand after '${rest[0]}'`:'cp: missing file operand');
  const dst=rest.pop();if(rest.length>1){const d=walk(ctx.host,absPath(ctx.sess,dst));if(!d.node||d.node.t!=='d')return fail(ctx,`cp: target '${dst}' is not a directory`)}
  let code=0;for(const s of rest)code=Math.max(code,await copyInto(ctx,s,dst,f,'cp'));return code};
C.mv=async ctx=>{const {f,rest}=opt(ctx,'invf',{interactive:'i','no-clobber':'n'});
  if(rest.length<2)return fail(ctx,'mv: missing file operand');
  const dst=rest.pop();let code=0;for(const s of rest)code=Math.max(code,await copyInto(ctx,s,dst,f,'mv',true));return code};
C.rm=async ctx=>{const {f,rest}=opt(ctx,'rRfivd',{recursive:'r',force:'f',interactive:'i'});
  if(!rest.length)return f.f?0:fail(ctx,'rm: missing operand');let code=0;
  for(const t of rest){
    if(t==='/'||t==='/*'){ctx.err("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n");code=1;continue}
    if(/(^|\/)\.\.?$/.test(t)){ctx.err(`rm: refusing to remove '.' or '..' directory: skipping '${t}'\n`);code=1;continue}
    const abs=absPath(ctx.sess,t);const r=walk(ctx.host,abs,false);
    if(r.err){if(!f.f){ctx.err(`rm: cannot remove '${t}': ${ERR[r.err]}\n`);code=1}continue}
    if(r.node.t==='d'&&!(f.r||f.R)){ctx.err(`rm: cannot remove '${t}': Is a directory\n`);code=1;continue}
    const p=parentOf(ctx.host,abs);
    if(!can(p.dir,USER,2)){ctx.err(`rm: cannot remove '${t}': Permission denied\n`);code=1;continue}
    if(f.i&&!(await confirm(ctx,`rm: remove ${r.node.t==='d'?'directory':'regular file'} '${t}'? `)))continue;
    if(!f.f&&!f.i&&r.node.t==='f'&&!can(r.node,USER,2)&&!(await confirm(ctx,`rm: remove write-protected regular file '${t}'? `)))continue;
    delete p.dir.kids[p.name];if(f.v)ctx.out(`removed '${t}'\n`)}
  return code};
C.ln=ctx=>{const {f,rest}=opt(ctx,'sfnv',{symbolic:'s',force:'f'});if(rest.length<1)return fail(ctx,'ln: missing file operand');
  const [target,link=basename(target)]=rest;const abs=absPath(ctx.sess,link);
  let dr=walk(ctx.host,abs,!f.n);let dir,name;
  if(dr.node&&dr.node.t==='d'&&!(f.n&&walk(ctx.host,abs,false).node?.t==='l')){dir=dr.node;name=basename(target)}else{const p=parentOf(ctx.host,abs);if(p.err)return fail(ctx,`ln: failed to create symbolic link '${link}': ${ERR[p.err]}`);dir=p.dir;name=p.name}
  if(dir.kids[name]&&!f.f)return fail(ctx,`ln: failed to create ${f.s?'symbolic ':'hard '}link '${link}': File exists`);
  if(f.s){dir.kids[name]=Object.assign(lnode(target),{mt:Date.now()});return 0}
  const t=walk(ctx.host,absPath(ctx.sess,target));if(t.err)return fail(ctx,`ln: failed to access '${target}': ${ERR[t.err]}`);if(t.node.t==='d')return fail(ctx,`ln: ${target}: hard link not allowed for directory`);dir.kids[name]=t.node;return 0};
function applyMode(m,spec,isDir){
  if(/^[0-7]{3,4}$/.test(spec))return parseInt(spec,8)|(m&0o170000&0);
  let mode=m;
  for(const clause of spec.split(',')){const mm=clause.match(/^([ugoa]*)([+\-=])([rwxXst]*)$/);if(!mm)return null;
    const who=mm[1]||'a';let bits=0;
    for(const c of mm[3]){if(c==='r')bits|=4;if(c==='w')bits|=2;if(c==='x'||(c==='X'&&(isDir||(m&0o111))))bits|=1}
    let mask=0;for(const w of who.replace('a','ugo')){const sh=w==='u'?6:w==='g'?3:0;mask|=bits<<sh;if(mm[2]==='='){mode&=~(7<<sh)}}
    if(mm[3].includes('s')&&who.includes('g'))mask|=0o2000;
    if(mm[2]==='-')mode&=~mask;else mode|=mask}
  return mode;
}
C.chmod=ctx=>{const args=ctx.args.slice();const R=args[0]==='-R'?(args.shift(),true):false;const spec=args.shift();
  if(!spec||!args.length)return fail(ctx,`chmod: missing operand${spec?" after '"+spec+"'":''}`);let code=0;
  const doit=(n,label)=>{if(n.u!==USER){ctx.err(`chmod: changing permissions of '${label}': Operation not permitted\n`);code=1;return}const m=applyMode(n.m,spec,n.t==='d');if(m===null){ctx.err(`chmod: invalid mode: '${spec}'\n`);code=1;return}n.m=m;if(R&&n.t==='d')for(const [k,v] of Object.entries(n.kids))if(v.t!=='l')doit(v,label+'/'+k)};
  for(const t of args){const r=walk(ctx.host,absPath(ctx.sess,t));if(r.err){ctx.err(`chmod: cannot access '${t}': ${ERR[r.err]}\n`);code=1;continue}doit(r.node,t)}
  SIM.emit&&SIM.emit({type:'chmod'});return code};
C.chgrp=ctx=>{const args=ctx.args.filter(a=>a!=='-R');const [g,...ts]=args;if(!GROUPS.includes(g))return fail(ctx,`chgrp: changing group of '${ts[0]}': Operation not permitted`);
  for(const t of ts){const r=walk(ctx.host,absPath(ctx.sess,t));if(r.err)return fail(ctx,`chgrp: cannot access '${t}': ${ERR[r.err]}`);const set=n=>{n.g=g;if(ctx.args.includes('-R')&&n.t==='d')Object.values(n.kids).forEach(set)};set(r.node)}};
C.chown=ctx=>fail(ctx,`chown: changing ownership of '${ctx.args[ctx.args.length-1]}': Operation not permitted (only root can change the owner)`);
C.cat=ctx=>{const {f,rest}=opt(ctx,'AnEvTbs',{'show-all':'A',number:'n'});const {list,bad}=inputs(ctx,rest);
  let all=list.map(x=>x.text).join('');
  if(f.A||f.E||f.v||f.T){if(f.A||f.T)all=all.replace(/\t/g,'^I');if(f.A||f.v)all=all.replace(/\r/g,'^M');if(f.A||f.E)all=all.replace(/\n/g,'$\n')}
  if(f.n){let k=0;all=all.split('\n').map((l,i,a)=>i===a.length-1&&l===''?l:String(++k).padStart(6)+'\t'+l).join('\n')}
  ctx.out(all);return bad?1:0};
C.tac=ctx=>{const {list}=inputs(ctx,ctx.args);ctx.out(joinLines(linesOf(list.map(x=>x.text).join('')).reverse()))};
function headTail(ctx,isHead){
  const args=ctx.args.map(a=>/^-\d+$/.test(a)?'-n'+a.slice(1):a);ctx=Object.assign({},ctx,{args});
  const {f,rest}=opt(ctx,'n:c:fqvF',{lines:'n',bytes:'c',follow:'f'});
  let n=f.n??'10';const plus=String(n).startsWith('+');const num=parseInt(String(n).replace('+',''),10);
  if(isNaN(num))return fail(ctx,`${ctx.name}: invalid number of lines: '${n}'`);
  const {list,bad}=inputs(ctx,rest);
  list.forEach((x,i)=>{if(list.length>1)ctx.out(`${i?'\n':''}==> ${x.name} <==\n`);
    if(f.c){const c=parseInt(f.c,10);ctx.out(isHead?x.text.slice(0,c):x.text.slice(-c));return}
    const ls=linesOf(x.text);let sel;
    if(isHead)sel=num<0?ls.slice(0,num):ls.slice(0,num);else sel=plus?ls.slice(Math.max(0,num-1)):ls.slice(Math.max(0,ls.length-num));
    ctx.out(joinLines(sel))});
  return {bad,f,list};
}
C.head=ctx=>headTail(ctx,true).bad?1:0;
C.tail=async ctx=>{const r=headTail(ctx,false);if(!r.f||!r.f.f||r.bad)return r.bad?1:0;
  const node=r.list[0]?.node;if(!node)return 0;let seen=node.c.length;
  for(;;){await tick(ctx,400);if(node.c.length>seen){ctx.out(node.c.slice(seen));seen=node.c.length}}};
C.wc=ctx=>{const {f,rest}=opt(ctx,'lwcm',{lines:'l',words:'w',bytes:'c',chars:'m'});const {list,bad}=inputs(ctx,rest);const all=!f.l&&!f.w&&!f.c&&!f.m;
  const row=(t,name)=>{const v=[];if(all||f.l)v.push((t.match(/\n/g)||[]).length);if(all||f.w)v.push((t.match(/\S+/g)||[]).length);if(all||f.c||f.m)v.push(t.length);
    const w=v.length>1||list.length>1?Math.max(...v.map(x=>String(x).length),list.length>1?3:1)+(rest.length?1:0):0;return v.map(x=>String(x).padStart(w)).join(' ')+(name?' '+name:'')};
  let tot='';list.forEach(x=>{ctx.out(row(x.text,rest.length?x.name:'')+'\n');tot+=x.text});if(list.length>1)ctx.out(row(tot,'total')+'\n');return bad?1:0};
C.file=ctx=>{for(const t of ctx.args){const r=walk(ctx.host,absPath(ctx.sess,t),false);if(r.err){ctx.out(`${t}: cannot open \`${t}' (${ERR[r.err]})\n`);continue}
  const n=r.node;let d;
  if(n.t==='d')d='directory';else if(n.t==='l')d='symbolic link to '+n.target;
  else if(n.gz)d=`gzip compressed data, was "${n.was||basename(t).replace(/\.(gz|tgz)$/,'')}", last modified: ${new Date(n.mt).toUTCString().slice(0,25)}, from Unix, original size modulo 2^32 ${n.c.length}`;
  else if(n.tar)d='POSIX tar archive (GNU)';else if(n.exe)d='ELF 64-bit LSB executable, x86-64, dynamically linked, for GNU/Linux';
  else if(n.bin)d='data';else if(!n.c)d='empty';else if(n.c.startsWith('%PDF'))d='PDF document, version 1.4';
  else if(/^#!.*(ba)?sh/.test(n.c))d='Bourne-Again shell script, ASCII text executable';else if(/^#!.*python/.test(n.c))d='Python script, ASCII text executable';
  else if(/\.csv$/.test(t))d='CSV ASCII text';else if(n.c.includes('\r'))d='ASCII text, with CRLF line terminators';else d='ASCII text';
  ctx.out(`${t}: ${d}\n`)}};
C.stat=ctx=>{for(const t of ctx.args){const r=walk(ctx.host,absPath(ctx.sess,t),false);if(r.err){ctx.err(`stat: cannot statx '${t}': ${ERR[r.err]}\n`);continue}const n=r.node;const d=new Date(n.mt).toISOString().replace('T',' ').slice(0,19);
  ctx.out(`  File: ${t}${n.t==='l'?' -> '+n.target:''}\n  Size: ${nsize(n)}\tBlocks: ${Math.ceil(nsize(n)/512)}\tIO Block: 4096   ${n.t==='d'?'directory':n.t==='l'?'symbolic link':nsize(n)?'regular file':'regular empty file'}\nDevice: 0,52\tInode: ${(nsize(n)*7919+t.length*131)%9000000+1000000}  Links: 1\nAccess: (0${(n.m&0o7777).toString(8)}/${modeStr(n)})  Uid: (${n.u==='root'?0:UID}/${n.u.padStart(8)})   Gid: (${n.g==='root'?0:UID}/${n.g.padStart(8)})\nModify: ${d}.000000000 -0500\n`)}};
function esc_e(s){return s.replace(/\\(n|t|r|\\|e|a|0\d*)/g,(m,c)=>c==='n'?'\n':c==='t'?'\t':c==='r'?'\r':c==='\\'?'\\':c==='e'?'\x1b':c==='a'?'':String.fromCharCode(parseInt(c,8)||0))}
C.echo=ctx=>{let a=ctx.args.slice(),nl=true,e=false;while(a.length&&/^-[neE]+$/.test(a[0])){const o=a.shift();if(o.includes('n'))nl=false;if(o.includes('e'))e=true}let s=a.join(' ');if(e)s=esc_e(s);ctx.out(s+(nl?'\n':''))};
function cfmt(fmt,args){let i=0;const o=fmt.replace(/%([-+ 0]*)(\d*)(?:\.(\d+))?([sdifgx%])/g,(m,fl,w,p,c)=>{if(c==='%')return '%';let v=args[i++]??'';
  if(c==='d'||c==='i')v=String(Math.trunc(+v||0));else if(c==='f')v=(+v||0).toFixed(p??6);else if(c==='g'){v=String(+(+v||0).toPrecision(p?+p:6))}else if(c==='x')v=(Math.trunc(+v)||0).toString(16);else if(p!=null)v=String(v).slice(0,+p);
  v=String(v);if(w)v=fl.includes('-')?v.padEnd(+w):v.padStart(+w,fl.includes('0')&&c!=='s'?'0':' ');return v});return {o,used:i}}
C.printf=ctx=>{const [fmt,...a]=ctx.args;if(fmt===undefined)return fail(ctx,'printf: usage: printf format [arguments]',2);let rest=a,out='';
  do{const r=cfmt(esc_e(fmt),rest);out+=r.o;rest=rest.slice(r.used||rest.length)}while(rest.length);ctx.out(out)};
C.less=C.more=C.view=ctx=>{const {f,rest}=opt(ctx,'SNiR',{});const {list,bad}=inputs(ctx,rest);let t=list.map(x=>x.text).join('');
  if(f.N)t=joinLines(linesOf(t).map((l,i)=>String(i+1).padStart(7)+' '+l));ctx.out(t);if(ctx.tty)ctx.err('(simulator: less prints the whole file. In real less: space = next page, b = back, /word = search, q = quit)\n');return bad?1:0};
C.zless=C.zmore=ctx=>{const {list}=inputs(ctx,ctx.args.filter(a=>!a.startsWith('-')),true);ctx.out(list.map(x=>x.text).join(''))};
C.whoami=ctx=>ctx.out(USER+'\n');
C.id=ctx=>ctx.out(`uid=${UID}(${USER}) gid=${UID}(${USER}) groups=${UID}(${USER}),5100(csds)\n`);
C.groups=ctx=>ctx.out(GROUPS.join(' ')+'\n');
C.hostname=ctx=>ctx.out((ctx.sess.node||(ctx.args.includes('-f')?ctx.host.fqdn:ctx.host.name))+'\n');
C.uname=ctx=>{const h=hostLabel(ctx.sess);ctx.out(ctx.args.some(a=>/a/.test(a))?(ctx.host.id==='laptop'?`Linux ${h} 6.8.0-49-generic #49-Ubuntu SMP x86_64 GNU/Linux\n`:`Linux ${h} 4.18.0-553.el8_10.x86_64 #1 SMP x86_64 x86_64 x86_64 GNU/Linux\n`):'Linux\n')};
C.date=ctx=>{const d=new Date();const a=ctx.args[0];if(a&&a.startsWith('+')){ctx.out(a.slice(1).replace(/%([YmdHMSFT])/g,(m,c)=>({Y:d.getFullYear(),m:p2(d.getMonth()+1),d:p2(d.getDate()),H:p2(d.getHours()),M:p2(d.getMinutes()),S:p2(d.getSeconds()),F:d.toISOString().slice(0,10),T:d.toTimeString().slice(0,8)}[c]))+'\n');return}
  ctx.out(d.toDateString().replace(/^(\w+) (\w+) (\d+) (\d+)$/,(m,w,mo,dd,y)=>`${w} ${mo} ${String(+dd).padStart(2)} ${d.toTimeString().slice(0,8)} ${ctx.host.id==='laptop'?'EST':'CST'} ${y}`)+'\n')};
C.clear=ctx=>{SIM.term&&SIM.term.clear()};
C.history=ctx=>{if(ctx.args[0]==='-c'){SIM.history.length=0;return}const n=parseInt(ctx.args[0],10);const h=SIM.history;const st=isNaN(n)?0:Math.max(0,h.length-n);ctx.out(h.slice(st).map((l,i)=>String(st+i+1).padStart(5)+'  '+l).join('\n')+(h.length?'\n':''))};
C.export=ctx=>{for(const a of ctx.args){const m=a.match(/^(\w+)=(.*)$/s);if(m)ctx.sess.vars[m[1]]=m[2]}};
C.unset=ctx=>{ctx.args.forEach(a=>delete ctx.sess.vars[a])};
C.env=C.printenv=ctx=>{const s=ctx.sess;const base={HOME:s.host.home,USER,SHELL:'/bin/bash',PWD:s.cwd,HOSTNAME:hostLabel(s),PATH:getVar(s,'PATH'),...s.vars};if(ctx.args[0]){const v=getVar(s,ctx.args[0]);if(v===undefined)return 1;ctx.out(v+'\n');return}ctx.out(Object.entries(base).map(([k,v])=>k+'='+v).join('\n')+'\n')};
C.alias=ctx=>{if(!ctx.args.length){ctx.out(Object.entries(ctx.sess.aliases).map(([k,v])=>`alias ${k}='${v}'`).join('\n')+'\n');return}for(const a of ctx.args){const m=a.match(/^([\w.-]+)=(.*)$/s);if(m)ctx.sess.aliases[m[1]]=m[2];else if(ctx.sess.aliases[a])ctx.out(`alias ${a}='${ctx.sess.aliases[a]}'\n`);else return fail(ctx,`bash: alias: ${a}: not found`)}};
C.unalias=ctx=>{ctx.args.forEach(a=>delete ctx.sess.aliases[a])};
C.true=()=>0;C.false=()=>1;C[':']=()=>0;
C.seq=ctx=>{const a=ctx.args.map(Number);let [s,st,e]=a.length===1?[1,1,a[0]]:a.length===2?[a[0],1,a[1]]:a;const o=[];for(let x=s;st>0?x<=e:x>=e;x+=st)o.push(x);ctx.out(joinLines(o.map(String)))};
C.basename=ctx=>{let b=basename(ctx.args[0]||'');if(ctx.args[1]&&b.endsWith(ctx.args[1]))b=b.slice(0,-ctx.args[1].length);ctx.out(b+'\n')};
C.dirname=ctx=>ctx.out((ctx.args[0]?.includes('/')?dirname(ctx.args[0])||'/':'.')+'\n');
C.sleep=async ctx=>{const s=parseFloat(ctx.args[0]);if(isNaN(s))return fail(ctx,`sleep: invalid time interval '${ctx.args[0]??''}'`);await simSleep(ctx,s)};
async function simSleep(ctx,sec){
  const b=ctx.sess.batch;let remain=sec*1000;
  while(remain>0){await tick(ctx,b?100:Math.min(100,remain));remain-=b?1000:100;if(b){b.elapsed+=1;if(b.elapsed>=b.limit){b.timeout=true;throw new Interrupt(143)}}}
}
C.set=ctx=>{const a=ctx.args;const o=ctx.sess.opt;
  if(!a.length){ctx.out(Object.entries(ctx.sess.vars).map(([k,v])=>`${k}=${v}`).join('\n')+'\n');return}
  for(let i=0;i<a.length;i++){const x=a[i];const on=x[0]==='-';
    if(x==='-o'||x==='+o'){const nm=a[++i];if(nm==='pipefail')o.pipefail=on;else if(nm==='errexit')o.e=on;else if(nm==='nounset')o.u=on;continue}
    for(const c of x.slice(1)){if(c==='e')o.e=on;else if(c==='u')o.u=on;else if(c==='o'){const nm=a[++i];if(nm==='pipefail')o.pipefail=on}else if(c==='x'){}}}};
C.source=C['.']=async ctx=>{const p=ctx.args[0];if(!p)return fail(ctx,'bash: source: filename argument required',2);const n=readFileNode(ctx,p,'bash');if(!n)return 1;return runScriptText(ctx.sess,n.c,{io:{out:ctx.out,err:ctx.err},sig:ctx.sig})};
C.bash=C.sh=async ctx=>{const a=ctx.args.filter(x=>x!=='-x'&&x!=='-e');if(!a.length)return fail(ctx,'(simulator: a nested interactive shell is not simulated. Run "bash script.sh" instead.)',0);
  if(a[0]==='-c')return execLine(Object.assign({},ctx.sess,{interactive:false}),a[1]||'',{io:{out:ctx.out,err:ctx.err},sig:ctx.sig});
  if(ctx.name==='sh'&&a[0]==='-c')return 0;return runScript(ctx,a[0],false,a.slice(1))};
C.exit=C.logout=ctx=>{const c=parseInt(ctx.args[0]||ctx.sess.last,10)||0;if(!ctx.sess.interactive)throw new ExitScript(c);throw new SessionExit(c)};
C.type=ctx=>{const all=ctx.args.includes('-a');let code=0;for(const a of ctx.args.filter(x=>x[0]!=='-')){
  const builtin=['cd','pwd','echo','export','alias','history','type','help','source','set','exit','jobs','fg','bg','kill','printf','true','false','unset','.'].includes(a);
  if(ctx.sess.aliases[a])ctx.out(`${a} is aliased to \`${ctx.sess.aliases[a]}'\n`);
  if(builtin){ctx.out(`${a} is a shell builtin\n`);if(!all)continue}
  if(CMDS[a]&&(!CMDS[a].where||CMDS[a].where(ctx.sess))){if(!builtin||all){ctx.out(`${a} is ${binPath(ctx.sess,a)}\n`);if(all&&a.startsWith('python'))ctx.out(`${a} is /bin/${a}\n`)}}
  else if(!builtin&&!ctx.sess.aliases[a]){ctx.err(`bash: type: ${a}: not found\n`);code=1}}return code};
const binPath=(s,a)=>s.modules.find(m=>m.startsWith(a+'/'))?`/opt/apps/${s.modules.find(m=>m.startsWith(a+'/'))}/bin/${a}`:'/usr/bin/'+a;
C.which=ctx=>{let code=0;for(const a of ctx.args.filter(x=>x[0]!=='-')){if(CMDS[a]&&(!CMDS[a].where||CMDS[a].where(ctx.sess))&&!['cd','export','alias','history','set','source','jobs','fg','bg'].includes(a)){ctx.out(binPath(ctx.sess,a)+'\n');if(ctx.args.includes('-a')&&a.startsWith('python'))ctx.out(`/bin/${a}\n`)}else{ctx.err(`which: no ${a} in (${getVar(ctx.sess,'PATH')})\n`);code=1}}return code};
C.dos2unix=ctx=>{for(const t of ctx.args){const n=readFileNode(ctx,t);if(!n)return 1;n.c=n.c.replace(/\r\n/g,'\n').replace(/\r/g,'\n');ctx.err(`dos2unix: converting file ${t} to Unix format...\n`)}};
C.tee=ctx=>{const {f,rest}=opt(ctx,'a',{append:'a'});const s=ctx.stdin??'';for(const t of rest){try{const n=openWrite(ctx.sess,t,!!f.a);n.c+=s}catch(e){ctx.err(e.message.replace('bash','tee')+'\n')}}ctx.out(s)};
C.xargs=async ctx=>{const a=ctx.args.slice();let zero=false,n=0,repl=null;while(a.length&&a[0].startsWith('-')){const o=a.shift();if(o==='-0')zero=true;else if(o==='-n')n=+a.shift();else if(o==='-I')repl=a.shift();}
  const items=(ctx.stdin||'').split(zero?'\0':/\s+/).filter(Boolean);const cmd=a.length?a:['echo'];const quote=x=>"'"+x.replace(/'/g,"'\\''")+"'";
  const groups=repl?items.map(x=>[x]):n?Array.from({length:Math.ceil(items.length/n)},(_,i)=>items.slice(i*n,i*n+n)):[items];let code=0;
  for(const g of groups){const line=repl?cmd.map(c=>c.split(repl).join(g[0])).map(quote).join(' '):[...cmd.map(quote),...g.map(quote)].join(' ');code=await execLine(Object.assign({},ctx.sess,{interactive:false}),line,{io:{out:ctx.out,err:ctx.err},sig:ctx.sig})||code}return code};

/* ---------- find ---------- */
C.find=ctx=>{
  const a=ctx.args.slice();const roots=[];while(a.length&&!a[0].startsWith('-')&&a[0]!=='!'&&a[0]!=='(')roots.push(a.shift());if(!roots.length)roots.push('.');
  const tests=[];let maxd=Infinity,mind=0,action=null,neg=false;
  const sizeTest=v=>{const m=v.match(/^([+-]?)(\d+)([ckMG]?)$/);if(!m)throw new ShellError(`find: invalid -size argument \`${v}'`);const mult={c:1,k:1024,M:1048576,G:1073741824,'':512}[m[3]];const lim=+m[2]*mult;
    return n=>{const s=n.t==='d'?4096:nsize(n);const units=Math.ceil(s/mult);return m[1]==='+'?units>+m[2]:m[1]==='-'?units<+m[2]:units===+m[2]}};
  while(a.length){const t=a.shift();let fn=null;
    switch(t){
      case '!':case '-not':neg=!neg;continue;
      case '-name':{const re=globRe(a.shift());fn=(n,nm)=>re.test(nm);break}
      case '-iname':{const re=new RegExp(globRe(a.shift().toLowerCase()).source);fn=(n,nm)=>re.test(nm.toLowerCase());break}
      case '-path':{const re=new RegExp(globRe(a.shift()).source.replace(/\[\^\/\]\*/g,'.*'));fn=(n,nm,p)=>re.test(p);break}
      case '-type':{const ty=a.shift();fn=(n,nm,p,ln)=>ty==='l'?ln.t==='l':ty==='d'?n.t==='d'&&ln.t!=='l':ty==='f'?n.t==='f'&&ln.t!=='l':false;break}
      case '-xtype':{a.shift();fn=(n,nm,p,ln,broken)=>broken;break}
      case '-size':fn=sizeTest(a.shift());break;
      case '-empty':fn=n=>n.t==='d'?!Object.keys(n.kids).length:nsize(n)===0;break;
      case '-mtime':{const v=a.shift();const d=+v.replace(/^[+-]/,'');fn=n=>{const age=(Date.now()-n.mt)/864e5;return v[0]==='-'?age<d:v[0]==='+'?age>d+1:Math.floor(age)===d};break}
      case '-mmin':{const v=a.shift();const d=+v.replace(/^[+-]/,'');fn=n=>{const age=(Date.now()-n.mt)/6e4;return v[0]==='-'?age<d:age>d};break}
      case '-newermt':{const ts=Date.parse(a.shift());fn=n=>n.mt>ts;break}
      case '-perm':{const p=parseInt(a.shift().replace(/^[-/]/,''),8);fn=n=>(n.m&0o777)===p;break}
      case '-user':{const u=a.shift();fn=n=>n.u===u;break}
      case '-maxdepth':maxd=+a.shift();continue;case '-mindepth':mind=+a.shift();continue;
      case '-print':continue;case '-print0':action={type:'print0'};continue;
      case '-ls':action={type:'ls'};continue;case '-delete':action={type:'delete'};continue;
      case '-exec':{const cmd=[];while(a.length&&a[0]!==';'&&a[0]!=='+')cmd.push(a.shift());const term=a.shift();if(!term)throw new ShellError("find: missing argument to `-exec'");action={type:'exec',cmd,plus:term==='+'};continue}
      case '-o':case '-a':case '(':case ')':continue;
      default:throw new ShellError(t.startsWith('-')?`find: unknown predicate \`${t}'`:`find: paths must precede expression: \`${t}'`);
    }
    const f=fn,ng=neg;tests.push((...x)=>ng?!f(...x):f(...x));neg=false;
  }
  const hits=[];let code=0;
  for(const root of roots){const r=walk(ctx.host,absPath(ctx.sess,root));if(r.err){ctx.err(`find: '${root}': ${ERR[r.err]}\n`);code=1;continue}
    const visit=(n,p,depth,ln,broken)=>{
      if(depth>=mind&&tests.every(t=>t(n,basename(p)||p,p,ln||n,broken)))hits.push({p,n,ln:ln||n});
      if(n.t==='d'&&(ln||n).t!=='l'&&depth<maxd){if(!can(n,USER,4)||!can(n,USER,1)){ctx.err(`find: '${p}': Permission denied\n`);code=1;return}
        for(const k of Object.keys(n.kids)){const kid=n.kids[k];let real=kid,br=false;if(kid.t==='l'){const w=walk(ctx.host,absPath(ctx.sess,p+'/'+k));if(w.node)real=w.node;else br=true}visit(real,(p==='/'?'':p)+'/'+k,depth+1,kid,br)}}};
    visit(r.node,root.replace(/\/+$/,'')||'/',0,null,false)}
  if(!action){ctx.out(hits.map(h=>h.p+'\n').join(''));return code}
  if(action.type==='print0'){ctx.out(hits.map(h=>h.p+'\0').join(''));return code}
  if(action.type==='ls'){ctx.out(hits.map(h=>lsLong(h.ln,h.p,{})+'\n').join(''));return code}
  if(action.type==='delete'){for(const h of hits.reverse()){const p=parentOf(ctx.host,absPath(ctx.sess,h.p));if(h.n.t==='d'&&Object.keys(h.n.kids).length){ctx.err(`find: cannot delete '${h.p}': Directory not empty\n`);code=1;continue}delete p.dir.kids[p.name]}return code}
  const q=x=>"'"+x.replace(/'/g,"'\\''")+"'";const run=async line=>execLine(Object.assign({},ctx.sess,{interactive:false}),line,{io:{out:ctx.out,err:ctx.err},sig:ctx.sig});
  return (async()=>{if(action.plus){if(hits.length)await run(action.cmd.map(c=>c==='{}'?hits.map(h=>q(h.p)).join(' '):q(c)).join(' '))}else for(const h of hits)await run(action.cmd.map(c=>q(c==='{}'?h.p:c)).join(' '));return code})();
};

/* ---------- disk ---------- */
const blocks=n=>n.t==='d'?4+Object.values(n.kids).reduce((a,k)=>a+blocks(k),0):n.t==='l'?0:Math.ceil(nsize(n)/4096)*4;
const kb=k=>{if(k<1024)return k+'K';const m=k/1024;if(m<1024)return (m<10?m.toFixed(1):Math.round(m))+'M';const g=m/1024;return (g<10?g.toFixed(1):Math.round(g))+'G'};
C.du=ctx=>{const args=ctx.args.map(a=>a.startsWith('--max-depth=')?'-d'+a.split('=')[1]:a);const {f,rest}=getoptSafe(ctx,args,'shad:c',{summarize:'s','human-readable':'h',all:'a'});
  const fmt=k=>(f.h?kb(k):String(k));const maxd=f.s?0:f.d!==undefined?+f.d:Infinity;let code=0;const out=[];let tot=0;
  for(const t of rest.length?rest:['.']){const r=walk(ctx.host,absPath(ctx.sess,t));if(r.err){ctx.err(`du: cannot access '${t}': ${ERR[r.err]}\n`);code=1;continue}
    const rec=(n,p,d)=>{const b=blocks(n);if(n.t==='d'){if(!can(n,USER,4)){ctx.err(`du: cannot read directory '${p}': Permission denied\n`);code=1}else Object.entries(n.kids).forEach(([k,v])=>{if(v.t==='d'||f.a)rec(v,p.replace(/\/$/,'')+'/'+k,d+1);})}
      if(d<=maxd&&(n.t==='d'||f.a||d===0))out.push(fmt(b)+'\t'+p);};
    rec(r.node,t,0);tot+=blocks(r.node)}
  if(f.c)out.push(fmt(tot)+'\ttotal');ctx.out(joinLines(out));return code};
function getoptSafe(ctx,args,spec,longs){try{return getopt(args,spec,longs)}catch(e){throw new ShellError(`${ctx.name}: ${e.message}`)}}
C.df=ctx=>{const h=ctx.args.some(a=>a.includes('h'));const home=kb(blocks(ctx.host.root));
  const rows=ctx.host.id==='laptop'?[['/dev/nvme0n1p2','468G','112G','333G','26%','/'],['tmpfs','7.8G','2.1M','7.8G','1%','/run']]:[['/dev/mapper/rl-root','70G','21G','50G','30%','/'],['nfs01:/export/home','20T','16T','4.1T','80%','/home'],['lustre:/scratch','1.2P','780T','420T','65%','/scratch'],['nfs02:/export/project','200T','151T','49T','76%','/project'],['tmpfs','94G','12K','94G','1%','/dev/shm']];
  ctx.out(`Filesystem${' '.repeat(h?14:14)}${h?'Size  Used Avail Use%':'1K-blocks      Used Available Use%'} Mounted on\n`+rows.map(r=>r[0].padEnd(24)+(h?r.slice(1,5).map((x,i)=>x.padStart(i===3?4:5)).join(' '):r.slice(1,5).map(x=>x.padStart(10)).join(' '))+' '+r[5]).join('\n')+'\n')};
C.quota=ctx=>{if(ctx.host.id==='laptop')return fail(ctx,'quota: Cannot open quotafile //aquota.user: No such file or directory\n(simulator: your laptop has no quota. ssh to herschel or babbage and try again.)');
  const used=blocks(walk(ctx.host,ctx.host.home).node);const s=ctx.args.includes('-s');const lim=ctx.host.id==='babbage'?52428800:10485760;
  const fmtq=k=>s?kb(k):String(k);ctx.out(`Disk quotas for user ${USER} (uid ${UID}): \n     Filesystem   space   quota   limit   grace   files   quota   limit   grace\n${('nfs01:/export/home').padStart(19)}\n${fmtq(used).padStart(24)}  ${fmtq(lim).padStart(6)}  ${fmtq(lim*1.1|0).padStart(6)}           ${String(countFiles(walk(ctx.host,ctx.host.home).node)).padStart(5)}  100000  110000\n`)};
const countFiles=n=>n.t==='d'?1+Object.values(n.kids).reduce((a,k)=>a+countFiles(k),0):1;

/* ---------- archives ---------- */
function serialize(host,abs,rel,excl,out){const r=walk(host,abs,false);if(r.err)return false;const n=r.node;if(excl.some(re=>re.test(basename(rel))||re.test(rel)))return true;
  out.push({p:rel+(n.t==='d'?'/':''),n:n.t==='d'?{t:'d',m:n.m,u:n.u,g:n.g,mt:n.mt}:cloneNode(n)});if(n.t==='d')Object.keys(n.kids).forEach(k=>serialize(host,abs+'/'+k,rel.replace(/\/$/,'')+'/'+k,excl,out));return true}
C.tar=ctx=>{
  let args=ctx.args.slice();if(args[0]&&!args[0].startsWith('-')&&/^[ctxzjJvf]+$/.test(args[0]))args[0]='-'+args[0];
  const excl=[];let C_=null;args=args.filter((a,i)=>{if(a.startsWith('--exclude=')){excl.push(globRe(a.slice(10).replace(/^['"]|['"]$/g,'')));return false}return true});
  const {f,rest}=getoptSafe(ctx,args,'ctxzjJvf:C:',{create:'c',list:'t',extract:'x',gzip:'z',file:'f',directory:'C'});
  if(f.C)C_=f.C;const mode=f.c?'c':f.t?'t':f.x?'x':null;
  if(!mode)return fail(ctx,"tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options\nTry 'tar --help' or 'tar --usage' for more information.",2);
  if(!f.f)return fail(ctx,'tar: Refusing to read archive contents from terminal (missing -f option?)',2);
  if(mode==='c'){if(!rest.length)return fail(ctx,'tar: Cowardly refusing to create an empty archive',2);const entries=[];let code=0;
    for(const t of rest){if(t.startsWith('/'))ctx.err("tar: Removing leading `/' from member names\n");if(!serialize(ctx.host,absPath(ctx.sess,t),t.replace(/^\/+/,'').replace(/\/+$/,''),excl,entries)){ctx.err(`tar: ${t}: Cannot stat: No such file or directory\n`);code=2}}
    if(f.v)ctx.out(entries.map(e=>e.p).join('\n')+'\n');
    try{const n=openWrite(ctx.sess,f.f,false);n.c=JSON.stringify(entries);n.tar=true;n.gz=!!(f.z||f.j||f.J);n.sz=Math.max(512,Math.ceil(entries.reduce((a,e)=>a+(e.n.c?e.n.c.length:64),0)*(n.gz?0.18:1.05)/512)*512);n.was=basename(f.f).replace(/\.t?gz$/,'.tar')}catch(e){return fail(ctx,e.message.replace('bash','tar'),2)}
    if(code)ctx.err('tar: Exiting with failure status due to previous errors\n');return code}
  const an=readFileNode(ctx,f.f,'tar');if(!an)return 2;if(!an.tar)return fail(ctx,'tar: This does not look like a tar archive\ntar: Exiting with failure status due to previous errors',2);
  if(an.gz&&!(f.z||f.j||f.J)&&false)return 2;
  const entries=JSON.parse(an.c);const want=rest.map(x=>x.replace(/\/$/,''));const sel=entries.filter(e=>!want.length||want.some(w=>e.p.replace(/\/$/,'')===w||e.p.startsWith(w+'/')));
  if(mode==='t'){ctx.out(sel.map(e=>f.v?`${modeStr(e.n)} ${USER}/${USER} ${String(e.n.c?e.n.c.length:0).padStart(8)} ${new Date(e.n.mt).toISOString().slice(0,16).replace('T',' ')} ${e.p}`:e.p).join('\n')+'\n');return 0}
  const base=C_?absPath(ctx.sess,C_):ctx.sess.cwd;const br=walk(ctx.host,base);if(br.err)return fail(ctx,`tar: ${C_}: Cannot open: ${ERR[br.err]}`,2);
  for(const e of sel){const abs=normPath(base+'/'+e.p);if(e.n.t==='d'){const d=ensureDir(ctx.host,abs);d.m=e.n.m}else{const d=ensureDir(ctx.host,dirname(abs));d.kids[basename(abs)]=cloneNode(e.n)}if(f.v)ctx.out(e.p+'\n')}
  SIM.emit&&SIM.emit({type:'untar'});return 0};
C.gzip=ctx=>{const {f,rest}=opt(ctx,'dkc9123456789',{decompress:'d',keep:'k',stdout:'c'});if(f.d)return C.gunzip(Object.assign({},ctx,{args:rest}));let code=0;
  for(const t of rest){const abs=absPath(ctx.sess,t);const n=readFileNode(ctx,t,'gzip');if(!n){code=1;continue}if(n.gz){ctx.err(`gzip: ${t} already has .gz suffix -- unchanged\n`);continue}
    const p=parentOf(ctx.host,abs);const z=Object.assign(cloneNode(n),{gz:true,was:basename(t),mt:Date.now()});p.dir.kids[p.name+'.gz']=z;if(!f.k)delete p.dir.kids[p.name]}return code};
C.gunzip=ctx=>{const {f,rest}=opt(ctx,'kfc',{keep:'k'});let code=0;for(const t of rest){const abs=absPath(ctx.sess,t);const n=readFileNode(ctx,t,'gzip');if(!n){code=1;continue}
  if(!n.gz){ctx.err(`gzip: ${t}: not in gzip format\n`);code=1;continue}if(f.c){ctx.out(n.c);continue}
  const p=parentOf(ctx.host,abs);const nm=p.name.replace(/\.gz$/,'').replace(/\.tgz$/,'.tar');p.dir.kids[nm]=Object.assign(cloneNode(n),{gz:false});if(!f.k)delete p.dir.kids[p.name]}return code};
C.zcat=ctx=>{let code=0;for(const t of ctx.args.filter(a=>!a.startsWith('-'))){const n=readFileNode(ctx,t,'gzip');if(!n){code=1;continue}if(!n.gz){ctx.err(`gzip: ${t}: not in gzip format\n`);code=1;continue}ctx.out(n.tar?'(tar archive bytes: use tar -tzf to list it)\n':n.c)}if(!ctx.args.length)ctx.out(ctx.stdin||'');return code};

/* ---------- editor, python, compilers ---------- */
C.vim=C.vi=C.nano=C.emacs=async ctx=>{const t=ctx.args.filter(a=>!a.startsWith('+'))[0];if(!t)return fail(ctx,`${ctx.name}: please give a filename (e.g. ${ctx.name} job.slurm)`);
  const abs=absPath(ctx.sess,t);const r=walk(ctx.host,abs);
  if(r.node&&r.node.t==='d')return fail(ctx,`"${t}" is a directory`);
  if(r.node&&!can(r.node,USER,4))return fail(ctx,`"${t}" [Permission Denied]`);
  if(!r.node){const p=parentOf(ctx.host,abs);if(p.err)return fail(ctx,`"${t}" E212: Can't open file for writing (${ERR[p.err]})`)}
  if(!SIM.term?.edit)return 0;
  await SIM.term.edit(t,r.node?textOf(r.node):'',ctx.name,text=>{
    try{const n=openWrite(ctx.sess,t,false);n.c=text.endsWith('\n')||!text?text:text+'\n';n.mt=Date.now()}catch(e){return `"${t}" E212: Can't open file for writing`}
    SIM.emit&&SIM.emit({type:'saved',path:abs,host:ctx.host.id});return null});
  return 0};
C.python=C.python3=async ctx=>{const a=ctx.args.filter(x=>x!=='-u');
  if(!a.length){ctx.out('Python 3.12.3 (simulator)\n(The interactive Python prompt is not simulated here. Practise Python in the Python topics of the arcade.)\n');return 0}
  if(a[0]==='--version'||a[0]==='-V'){ctx.out('Python 3.12.3\n');return}
  if(a[0]==='-c'){const m=(a[1]||'').match(/print\((['"])(.*)\1\)/);ctx.out((m?m[2]:'(simulator: python -c runs only print("...") examples)')+'\n');return}
  if(a[0]==='-m')return fail(ctx,`(simulator: python -m ${a[1]} is not simulated)`,1);
  const n=readFileNode(ctx,a[0],'python3');if(!n)return 2;
  const sim=Object.fromEntries([...n.c.matchAll(/#\s*sim:\s*(\w+)=(\S+)/g)].map(m=>[m[1],m[2]]));
  if(ctx.sess.batch&&sim.mem){const need=parseMem(sim.mem);ctx.sess.batch.maxRSS=Math.max(ctx.sess.batch.maxRSS||0,need);if(need>ctx.sess.batch.memLimit){ctx.err(`slurmstepd: error: Detected 1 oom_kill event in StepId=${ctx.sess.batch.id}.batch. Some of the step tasks have been OOM Killed.\n`);ctx.sess.batch.oom=true;throw new Interrupt(137)}}
  if(!ctx.sess.batch&&ctx.host.id==='babbage'&&!ctx.sess.node&&sim.heavy)ctx.err(`\n*** babbage login node: "${a[0]}" is a heavy computation. Please submit it with sbatch instead of running it here. ***\n\n`);
  for(const m of n.c.matchAll(/^\s*print\((f?)(['"])(.*?)\2\)/gm))ctx.out(m[3].replace(/\{[^}]*\}/g,'…')+'\n');
  if(sim.runtime){await simSleep(ctx,+sim.runtime)}
  if(sim.fail){ctx.err(`Traceback (most recent call last):\n  File "${a[0]}", line 7, in <module>\n${sim.fail.replace(/_/g,' ')}\n`);return 1}
  if(sim.writes){try{const o=openWrite(ctx.sess,sim.writes,false);o.c='result,value\nmean,16.85\nsd,4.14\n'}catch(e){}}
  return 0};
const parseMem=s=>{const m=String(s).match(/^(\d+(?:\.\d+)?)([KMGT]?)B?$/i);if(!m)return NaN;return +m[1]*({K:1/1024,M:1,G:1024,T:1048576}[(m[2]||'M').toUpperCase()])};
C.gcc=C.gfortran=C['g++']=C.cc=ctx=>{const {f,rest}=getoptSafe(ctx,ctx.args.filter(a=>!/^-(O\d|g|Wall|pg|std=.*|fopenmp)$/.test(a)),'o:c',{});
  const src=rest[0];if(!src)return fail(ctx,`${ctx.name}: fatal error: no input files\ncompilation terminated.`);const n=readFileNode(ctx,src,ctx.name);if(!n)return 1;
  if(f.c){const o=openWrite(ctx.sess,src.replace(/\.\w+$/,'.o'),false);o.bin=true;o.c=n.c;return 0}
  const outName=f.o||'a.out';const lits=[...n.c.matchAll(/(?:print\s*\*\s*,\s*|printf\s*\(\s*|cout\s*<<\s*)(['"])(.*?)\1/g)].map(m=>m[2].replace(/\\n/g,''));
  const o=openWrite(ctx.sess,outName,false);o.c='\x7fELF';o.exe=(lits.length?lits.join('\n'):'(program ran)')+'\n';o.m=0o755;return 0};
C.make=ctx=>{const r=walk(ctx.host,absPath(ctx.sess,'Makefile'));if(r.err)return fail(ctx,'make: *** No targets specified and no makefile found.  Stop.',2);ctx.out("make: Nothing to be done for 'all'.\n")};
C.git=ctx=>fail(ctx,'(simulator: git is not simulated here. Use the "Code, compilers & tools" topic to practise git commands.)',1);
C.man=ctx=>{const t=ctx.args[ctx.args.length-1];if(!t)return fail(ctx,'What manual page do you want?\nFor example, try \'man man\'.');const d=MAN[t];
  if(!d)return fail(ctx,`No manual entry for ${t}`,16);ctx.out(`${t.toUpperCase()}(1)                 User Commands                ${t.toUpperCase()}(1)\n\nNAME\n       ${t} - ${d[0]}\n\nSYNOPSIS\n       ${d[1]}\n\nCOMMON OPTIONS\n${d[2].split('|').map(x=>'       '+x.trim()).join('\n')}\n\n(simulator: a short manual. Real man pages open in less: q quits, /word searches.)\n`)};
C.apropos=ctx=>{const k=(ctx.args[0]||'').toLowerCase();const hits=Object.entries(MAN).filter(([n,d])=>(n+d[0]).toLowerCase().includes(k));if(!hits.length)return fail(ctx,`${k}: nothing appropriate.`);ctx.out(hits.map(([n,d])=>`${n.padEnd(14)} (1)  - ${d[0]}`).join('\n')+'\n')};
C.help=ctx=>{if(ctx.args[0]){const b={cd:'cd: cd [dir]\n    Change the shell working directory. "cd -" returns to the previous directory, "cd" alone goes home.',jobs:'jobs: jobs [-l]\n    Display status of jobs.',export:'export: export NAME=value\n    Set an environment variable.',history:'history: history [n]\n    Display the command history list.',fg:'fg: fg [%job]\n    Move job to the foreground.',bg:'bg: bg [%job]\n    Move job to the background.'}[ctx.args[0]];return b?ctx.out(b+'\n'):fail(ctx,`bash: help: no help topics match \`${ctx.args[0]}'.`)}
  ctx.out(`Linux Lab simulator. Everything below works like the real commands from your slides.

 navigate  pwd cd ls mkdir rmdir touch cp mv rm ln tree
 inspect   cat head tail wc file stat less zcat zless cat -A
 find      find du df quota
 perms     chmod chgrp id umask
 archive   tar gzip gunzip
 text      echo printf grep zgrep sort uniq cut paste tr sed awk join tee xargs seq dos2unix
 shell     history alias export set source bash type which man apropos clear
           pipes |  redirects > >> 2> 2>&1 &> <  chaining && || ;  for loops  $(...) {a,b} globs
 process   sleep &  jobs fg bg kill killall ps top   keys: Ctrl-C Ctrl-Z Ctrl-L Tab ↑ ↓
 remote    ssh scp sftp tmux exit         (tmux keys: Ctrl-b then d)
 cluster   module sinfo squeue sbatch scancel sacct scontrol srun nvidia-smi   (on babbage)
 editors   vim nano      run code: python3 file.py  bash script.sh  ./script.sh  gcc gfortran

 Hosts: mf9i@herschel-nfs.cs.mtsu.edu   mf9i@babbage.mtsu.edu   (any password works here)
 Click "Missions" above for guided tasks.
`)};
C.tree=ctx=>{const t=ctx.args.find(a=>!a.startsWith('-'))||'.';const r=walk(ctx.host,absPath(ctx.sess,t));if(r.err)return fail(ctx,`${t} [error opening dir]`);let d=0,fl=0;const out=[t];
  const rec=(n,pre)=>{const ks=Object.keys(n.kids).filter(k=>k[0]!=='.').sort();ks.forEach((k,i)=>{const last=i===ks.length-1;const kid=n.kids[k];out.push(pre+(last?'└── ':'├── ')+k+(kid.t==='l'?' -> '+kid.target:''));if(kid.t==='d'){d++;if(can(kid,USER,4))rec(kid,pre+(last?'    ':'│   '))}else fl++})};
  rec(r.node,'');ctx.out(out.join('\n')+`\n\n${d} directories, ${fl} files\n`)};
C.umask=ctx=>ctx.out((ctx.args[0]?'':'0022\n'));
C.watch=async ctx=>{const a=ctx.args.slice();let n=2;while(a.length&&a[0].startsWith('-')){const o=a.shift();if(o==='-n')n=+a.shift();else if(o.startsWith('-n'))n=+o.slice(2)}
  const line=a.join(' ');if(!line)return fail(ctx,'watch: no command given');
  for(;;){SIM.term&&SIM.term.clear(true);ctx.out(`Every ${n.toFixed(1)}s: ${line}${' '.repeat(6)}${hostLabel(ctx.sess)}: ${new Date().toTimeString().slice(0,8)}\n\n`);
    await execLine(Object.assign({},ctx.sess,{interactive:false}),line,{io:{out:ctx.out,err:ctx.err},sig:ctx.sig});ctx.out('\n(press Ctrl-C to stop watching)\n');
    for(let k=0;k<n*10;k++)await tick(ctx,100)}};

const MAN={ls:['list directory contents','ls [OPTION]... [FILE]...','-l long listing | -a include hidden | -h human sizes | -t sort by time | -r reverse | -S sort by size | -d list dirs themselves | -R recursive'],
cd:['change directory (shell builtin: use help cd)','cd [dir]','cd - previous dir | cd alone = home'],
cp:['copy files and directories','cp [OPTION]... SOURCE DEST','-r recursive | -a archive (keep times, modes) | -i ask before overwrite | -n never overwrite'],
mv:['move (rename) files','mv [OPTION]... SOURCE DEST','-i ask | -n never overwrite'],rm:['remove files or directories','rm [OPTION]... FILE...','-r recursive | -f force | -i ask each time'],
mkdir:['make directories','mkdir [OPTION]... DIRECTORY...','-p make parents, no error if existing'],chmod:['change file mode bits','chmod [-R] MODE FILE...','octal 755 644 600 | symbolic u+x go-w a+r | -R recursive | X = x on directories only'],
grep:['print lines that match patterns','grep [OPTION]... PATTERN [FILE]...','-i ignore case | -v invert | -c count | -n line numbers | -l file names | -r recursive | -w word | -o only match | -E extended regex | -F fixed | -q quiet | -A/-B/-C context'],
sed:['stream editor for filtering and transforming text','sed [OPTION]... SCRIPT [FILE]...','-n no auto print | -i[SUF] in place | -E extended regex | s/a/b/g substitute | 1d delete | /re/p print'],
awk:['pattern scanning and processing language','awk [-F fs] [-v var=val] \'program\' [file]...','$0 line | $1 field | NF fields | NR record | BEGIN{} END{} | -F, separator | OFS'],
sort:['sort lines of text files','sort [OPTION]... [FILE]...','-n numeric | -r reverse | -u unique | -h human | -g general | -t SEP | -k2,2 key'],uniq:['report or omit repeated lines','uniq [OPTION]... [INPUT]','-c count | -d duplicates only | -u unique only (input must be sorted)'],
cut:['remove sections from each line','cut OPTION... [FILE]...','-d DELIM | -f LIST | -c LIST'],tr:['translate or delete characters','tr [OPTION]... SET1 [SET2]','-d delete | -s squeeze | -c complement (reads stdin only)'],
find:['search for files in a directory hierarchy','find [path] [expression]','-name -iname -type f/d -size +1M -mtime -2 -empty -newermt -maxdepth -exec cmd {} + -delete'],
tar:['an archiving utility','tar [OPTION...] [FILE]...','-c create | -t list | -x extract | -z gzip | -f FILE (last!) | -C DIR | --exclude=PAT'],
head:['output the first part of files','head [-n N] [FILE]...','-n N lines | -c N bytes'],tail:['output the last part of files','tail [-n N] [FILE]...','-n N | -n +N from line N | -f follow'],
wc:['print newline, word, and byte counts','wc [OPTION]... [FILE]...','-l lines | -w words | -c bytes'],du:['estimate file space usage','du [OPTION]... [FILE]...','-s summarize | -h human | -d N depth'],
ssh:['OpenSSH remote login client','ssh [-p port] user@host [command]','exit or Ctrl-D to log out'],scp:['OpenSSH secure file copy','scp [-r] [-P port] source ... target','user@host:path for remote paths | -r directories'],
sftp:['OpenSSH secure file transfer','sftp user@host','get put ls lls cd lcd pwd lpwd exit'],tmux:['terminal multiplexer','tmux [new -s NAME | ls | attach -t NAME | kill-session -t NAME]','Ctrl-b d detach'],
ps:['report a snapshot of current processes','ps [options]','-u USER | -ef | aux | -alt | -p PID'],kill:['send a signal to a process','kill [-s sig | -9] pid...','default SIGTERM | -9 SIGKILL'],top:['display Linux processes','top','P sort CPU | M sort memory | q quit'],
sbatch:['submit a batch script to Slurm','sbatch [options] script','--array=1-100%10 | --job-name | --mem | --time | --cpus-per-task | --partition'],squeue:['view jobs in the Slurm queue','squeue [-u user] [-j id]','ST: PD pending, R running, CG completing'],
sacct:['displays accounting data for jobs','sacct -j JOBID [--format=...]','--format=JobID,JobName,State,ExitCode,Elapsed,MaxRSS,ReqMem'],scancel:['cancel Slurm jobs','scancel JOBID | JOBID_TASK | --name=N | -u USER','-u $USER cancels ALL your jobs'],
sinfo:['view Slurm partitions and nodes','sinfo [-o format]',''],srun:['run parallel jobs / interactive shells','srun [options] --pty bash','--cpus-per-task --mem --time --partition --gpus'],scontrol:['view or modify Slurm state','scontrol show job JOBID','shows Reason= for pending jobs'],
module:['environment modules','module avail|spider|load|unload|list|purge','load a specific version: module load bwa/0.7.17'],vim:['Vi IMproved, a text editor','vim [+N] file','i insert | Esc normal | :w save | :q quit | :wq | :q!'],
cat:['concatenate files and print','cat [OPTION]... [FILE]...','-A show all invisibles | -n number lines'],file:['determine file type','file FILE...','reads magic bytes, ignores the extension'],
echo:['display a line of text','echo [-n] [-e] [STRING]...','-n no newline | -e interpret \\t \\n'],less:['pager','less [-S] [-N] file','space next | b back | /pat search | q quit'],
ln:['make links between files','ln [-s] TARGET LINK_NAME','-s symbolic | -f force | -n no-dereference'],history:['show command history (builtin)','history [n]','!! last | !$ last arg | !ls last ls'],
gzip:['compress files','gzip [-k] FILE...','replaces FILE with FILE.gz | -d decompress | -k keep'],zcat:['print a gzip file uncompressed','zcat FILE.gz',''],
df:['report file system space usage','df [-h]',''],quota:['display disk usage and limits','quota [-s]','-s human-readable'],jobs:['list shell jobs (builtin)','jobs','fg %1 | bg %1'],
paste:['merge lines of files side by side','paste [-d DELIM] FILE...',''],join:['join lines of two sorted files on a common field','join [-t SEP] [-1 F] [-2 F] [-a 1] [-v 1] FILE1 FILE2','both inputs must be sorted on the key'],
tee:['read stdin, write to stdout and files','tee [-a] FILE...','-a append'],xargs:['build command lines from stdin','xargs [-0] [-n N] command','find . -print0 | xargs -0 cmd'],
pwd:['print name of current directory','pwd',''],touch:['change file timestamps / create empty file','touch FILE...',''],stat:['display file status','stat FILE',''],
'nvidia-smi':['NVIDIA System Management Interface','nvidia-smi','only on GPU nodes'],python3:['Python interpreter','python3 script.py','(simulated: prints the print("...") lines)'],man:['an interface to the system reference manuals','man [section] page','1 commands | 3 library | 5 file formats | 8 admin']};
