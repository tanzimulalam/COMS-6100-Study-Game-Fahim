/* ================= LINUX LAB: PROCESSES, REMOTE, CLUSTER ================= */
const onBabbage=s=>s.host.id==='babbage';
const slurmMissing=s=>`${'$'}: command not found`;
/* ---------- processes & jobs ---------- */
const fmtCpuTime=ms=>{const s=Math.floor(ms/1000);return `${p2(Math.floor(s/3600))}:${p2(Math.floor(s/60)%60)}:${p2(s%60)}`};
function procList(host){return host.procs.filter(p=>!p.gone)}
C.ps=ctx=>{const a=ctx.args.join(' ');const host=ctx.host;const all=procList(host);
  const mine=all.filter(p=>p.user===USER);let rows;
  const pm=a.match(/-p\s*(\d+)/);
  const cmdOf=p=>p.cmd;
  if(/(^|\s)(-ef|-e|aux|ax|-A)(\s|$)/.test(a)){
    if(/aux/.test(a)){ctx.out('USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n'+all.map(p=>`${p.user.padEnd(8)} ${String(p.pid).padStart(7)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${String(p.vsz||22412).padStart(6)} ${String(p.rss||5120).padStart(5)} ${(p.tty||'?').padEnd(8)} ${p.stat.padEnd(4)} ${new Date(p.start).toTimeString().slice(0,5)}   ${fmtCpuTime(p.cpu*(Date.now()-p.start)/100).slice(3)} ${cmdOf(p)}`).join('\n')+'\n');return}
    ctx.out('UID          PID    PPID  C STIME TTY          TIME CMD\n'+all.map(p=>`${p.user.padEnd(8)} ${String(p.pid).padStart(7)} ${String(p.ppid||1).padStart(7)} ${String(Math.round(p.cpu)).padStart(2)} ${new Date(p.start).toTimeString().slice(0,5)} ${(p.tty||'?').padEnd(8)} ${fmtCpuTime(p.cpu*(Date.now()-p.start)/100)} ${cmdOf(p)}`).join('\n')+'\n');return}
  if(pm){rows=all.filter(p=>p.pid===+pm[1]);ctx.out('    PID TTY          TIME CMD\n'+rows.map(p=>`${String(p.pid).padStart(7)} ${(p.tty||'?').padEnd(8)} ${fmtCpuTime(p.cpu*(Date.now()-p.start)/100)} ${cmdOf(p).split(' ')[0]}`).join('\n')+(rows.length?'\n':''));return rows.length?0:1}
  if(/-[a-z]*l/.test(a)){rows=/-a/.test(a)?mine.filter(p=>p.tty):mine;ctx.out('F S   UID     PID    PPID  C PRI  NI ADDR SZ WCHAN  TTY          TIME CMD\n'+rows.map(p=>`0 ${p.stat[0]} ${String(UID).padStart(5)} ${String(p.pid).padStart(7)} ${String(p.ppid||4021).padStart(7)} ${String(Math.round(p.cpu)).padStart(2)}  80   0 -  ${String(p.sz||5521).padStart(5)} ${p.stat[0]==='R'?'-     ':'do_wai'} ${(p.tty||'?').padEnd(8)} ${fmtCpuTime(p.cpu*(Date.now()-p.start)/100)} ${cmdOf(p).split(' ')[0]}`).join('\n')+'\n');return}
  rows=/-u/.test(a)?(()=>{const u=(a.match(/-u\s*(\S+)/)||[])[1];return all.filter(p=>p.user===(u||USER))})():mine.filter(p=>p.tty==='pts/0');
  if(!/-u/.test(a))rows=[...rows,{pid:SIM.nextPid,tty:'pts/0',cpu:0,start:Date.now(),cmd:'ps'}];
  ctx.out('    PID TTY          TIME CMD\n'+rows.map(p=>`${String(p.pid).padStart(7)} ${(p.tty||'?').padEnd(8)} ${fmtCpuTime(p.cpu*(Date.now()-p.start)/100)} ${cmdOf(p).split(' ')[0].split('/').pop()}`).join('\n')+'\n')};
C.top=ctx=>{const all=procList(ctx.host).slice().sort((a,b)=>b.cpu-a.cpu||b.mem-a.mem);const up=Math.floor((Date.now()-T0)/60000)+37;
  const run=all.filter(p=>p.stat[0]==='R').length;
  ctx.out(`top - ${new Date().toTimeString().slice(0,8)} up 12 days,  ${Math.floor(up/60)}:${p2(up%60)},  ${ctx.host.id==='laptop'?1:23} users,  load average: ${ctx.host.id==='babbage'?'7.81, 7.42, 6.95':'0.92, 0.71, 0.58'}
Tasks: ${all.length+180} total,   ${run+1} running, ${all.length+179-run} sleeping,   ${all.filter(p=>p.stat[0]==='T').length} stopped,   0 zombie
%Cpu(s): 12.4 us,  2.1 sy,  0.0 ni, 85.1 id,  0.3 wa,  0.0 hi,  0.1 si,  0.0 st
MiB Mem :  ${ctx.host.id==='laptop'?'15842.3':'257614.7'} total,   ${ctx.host.id==='laptop'?'6211.0':'98120.4'} free,   ${ctx.host.id==='laptop'?'5120.8':'101234.9'} used,   4510.5 buff/cache

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
${all.map(p=>`${String(p.pid).padStart(7)} ${p.user.padEnd(9)} 20   0 ${String(p.vsz||224120).padStart(7)} ${String(p.rss||5120).padStart(6)} ${String(3200).padStart(6)} ${p.stat[0]} ${p.cpu.toFixed(1).padStart(5)} ${p.mem.toFixed(1).padStart(5)} ${fmtCpuTime(p.cpu*(Date.now()-p.start)/100).slice(1).padStart(9)} ${p.cmd.split(' ')[0].split('/').pop()}`).join('\n')}
`);if(ctx.tty)ctx.err('(simulator: one snapshot. Real top updates live: P sorts by CPU, M by memory, q quits.)\n')};
C.htop=C.top;
function jobSpec(spec){if(!spec)return SIM.jobs.filter(j=>j.state!=='Done').slice(-1)[0];const n=+String(spec).replace('%','');return SIM.jobs.find(j=>j.n===n&&j.state!=='Done')}
C.jobs=ctx=>{const live=SIM.jobs.filter(j=>j.state!=='Done'&&j.host===ctx.host);const lastJ=live[live.length-1];
  ctx.out(live.map(j=>`[${j.n}]${j===lastJ?'+':' '}  ${(j.state==='Stopped'?'Stopped':'Running').padEnd(24)}${j.cmd}${j.state==='Running'?' &':''}${ctx.args.includes('-l')?'  (pid '+j.pid+')':''}`).join('\n')+(live.length?'\n':''))};
C.bg=ctx=>{const j=jobSpec(ctx.args[0]);if(!j)return fail(ctx,`bash: bg: ${ctx.args[0]||'current'}: no such job`);if(j.state==='Running')return fail(ctx,`bash: bg: job ${j.n} already in background`,0);
  j.state='Running';j.proc&&(j.proc.stat='S');setSig(j.sig,'run');ctx.out(`[${j.n}]+ ${j.cmd} &\n`);SIM.emit&&SIM.emit({type:'bg-resume'})};
C.fg=async ctx=>{const j=jobSpec(ctx.args[0]);if(!j)return fail(ctx,`bash: fg: ${ctx.args[0]||'current'}: no such job`);
  ctx.out(j.cmd+'\n');j.state='Running';j.proc&&(j.proc.stat='S+');setSig(j.sig,'run');SIM.fgJob=j;
  try{const r=await Promise.race([j.promise.then(c=>({c})),whenSig(j.sig,'stop').then(()=>({stop:true}))]);
    if(r.stop){j.state='Stopped';j.proc&&(j.proc.stat='T');ctx.out(`\n[${j.n}]+  Stopped                 ${j.cmd}\n`);return 148}
    SIM.notices=SIM.notices.filter(n=>!n.startsWith(`[${j.n}]+`));return r.c}finally{SIM.fgJob=null}};
const SIGS={HUP:1,INT:2,KILL:9,TERM:15,STOP:19,CONT:18,TSTP:20};
C.kill=ctx=>{const a=ctx.args.slice();if(a[0]==='-l'){ctx.out(' 1) SIGHUP\t 2) SIGINT\t 9) SIGKILL\t15) SIGTERM\t18) SIGCONT\t19) SIGSTOP\t20) SIGTSTP\n');return}
  let sig=15;if(a[0]==='-s'){a.shift();const n=a.shift().replace(/^SIG/,'');sig=SIGS[n]||+n}else if(a[0]&&a[0].startsWith('-')){const n=a.shift().slice(1).replace(/^SIG/,'');sig=/^\d+$/.test(n)?+n:SIGS[n];if(!sig)return fail(ctx,`bash: kill: ${n}: invalid signal specification`)}
  if(!a.length)return fail(ctx,'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]',2);let code=0;
  for(const t of a){let job=null,proc=null;
    if(t.startsWith('%')){job=jobSpec(t);if(!job){ctx.err(`bash: kill: ${t}: no such job\n`);code=1;continue}proc=job.proc}
    else{const pid=+t;if(isNaN(pid)){ctx.err(`bash: kill: ${t}: arguments must be process or job IDs\n`);code=1;continue}proc=procList(ctx.host).find(p=>p.pid===pid);if(!proc){ctx.err(`bash: kill: (${t}) - No such process\n`);code=1;continue}job=proc.job||null}
    if(proc&&proc.user!==USER){ctx.err(`bash: kill: (${proc.pid}) - Operation not permitted\n`);code=1;continue}
    if(proc&&proc.shell){if(sig===9||sig===1){ctx.err('(simulator: that is your login shell. Killing it would log you out; try exit instead.)\n')}continue}
    if(sig===19||sig===20){if(job){job.state='Stopped';setSig(job.sig,'stop');proc&&(proc.stat='T')}else if(proc)proc.stat='T';continue}
    if(sig===18){if(job&&job.state==='Stopped'){job.state='Running';setSig(job.sig,'run')}if(proc)proc.stat='S';continue}
    if(proc&&proc.stubborn&&sig!==9){SIM.emit&&SIM.emit({type:'kill-ignored',pid:proc.pid});continue}
    if(job){setSig(job.sig,'kill',128+sig)}
    if(proc&&!job){proc.gone=true;rmProc(ctx.host,proc);SIM.notices.push(`${sig===9?'Killed':'Terminated'}  ${proc.cmd}`)}
    SIM.emit&&SIM.emit({type:'kill',sig,pid:proc&&proc.pid,stubborn:proc&&proc.stubborn})}
  return code};
C.killall=ctx=>{const a=ctx.args.filter(x=>!x.startsWith('-'));const sig=ctx.args.includes('-9')?9:15;let n=0;
  for(const nm of a){const hits=procList(ctx.host).filter(p=>p.cmd.split(' ')[0].split('/').pop()===nm||p.cmd.split(' ')[1]===nm);
    if(!hits.length){ctx.err(`${nm}: no process found\n`);continue}
    for(const p of hits){if(p.user!==USER){ctx.err(`${nm}(${p.pid}): Operation not permitted\n`);continue}if(p.stubborn&&sig!==9)continue;n++;if(p.job)setSig(p.job.sig,'kill',128+sig);else{p.gone=true;rmProc(ctx.host,p)}}}
  return n?0:1};
C.pkill=C.killall;
C.nohup=async ctx=>{ctx.err("nohup: ignoring input and appending output to 'nohup.out'\n");return 0};

/* ---------- hosts / ssh ---------- */
const HOSTMAP={'herschel-nfs.cs.mtsu.edu':'herschel','herschel-nfs':'herschel','herschel.cs.mtsu.edu':'herschel','herschel':'herschel','babbage.mtsu.edu':'babbage','babbage':'babbage'};
const resolveHost=n=>SIM.hosts[HOSTMAP[String(n).toLowerCase()]];
async function ask(q,o){return SIM.term?.ask?SIM.term.ask(q,o):'yes'}
async function sshAuth(ctx,user,h,label='ssh'){
  const key=ctx.host.id+'>'+h.id;
  if(!SIM.known[key]){
    ctx.out(`The authenticity of host '${h.fqdn} (${h.ip})' can't be established.\nED25519 key fingerprint is SHA256:${h.fp}.\nThis key is not known by any other names.\n`);
    const a=(await ask('Are you sure you want to continue connecting (yes/no/[fingerprint])? ')).trim();
    if(!/^yes$/i.test(a)){ctx.err(a.toLowerCase()==='no'?'Host key verification failed.\n':"Please type 'yes', 'no' or the fingerprint.\nHost key verification failed.\n");return false}
    SIM.known[key]=1;ctx.err(`Warning: Permanently added '${h.fqdn}' (ED25519) to the list of known hosts.\n`);
    const kh=ensureDir(ctx.host,ctx.host.home+'/.ssh',0o700);kh.kids.known_hosts=kh.kids.known_hosts||fnode('',{m:0o644});kh.kids.known_hosts.c+=`${h.fqdn} ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI${h.fp.slice(0,30)}\n`}
  for(let t=0;t<3;t++){const pw=await ask(`${user}@${h.fqdn}'s password: `,{mask:true});
    if(user===USER&&pw.length)return true;ctx.err(pw.length?'Permission denied, please try again.\n':'Permission denied, please try again.\n')}
  ctx.err(`${user}@${h.fqdn}: Permission denied (publickey,gssapi-keyex,gssapi-with-mic,password).\n`);return false;
}
function parseTarget(ctx,t){const m=String(t).match(/^(?:([^@\s]+)@)?(.+)$/);return {user:m[1]||USER,host:m[2]}}
C.ssh=async ctx=>{const {f,rest}=getoptSafe(ctx,ctx.args,'p:XYvqtTl:i:o:',{});
  if(!rest.length)return fail(ctx,'usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-p port] destination [command [argument ...]]',255);
  const {user:u0,host:hn}=parseTarget(ctx,rest[0]);const user=f.l||u0;const h=resolveHost(hn);
  if(!h)return fail(ctx,`ssh: Could not resolve hostname ${hn}: Name or service not known`,255);
  if(f.p&&f.p!=='22')return fail(ctx,`ssh: connect to host ${h.fqdn} port ${f.p}: Connection refused`,255);
  if(ctx.sess.node)return fail(ctx,'(simulator: you are on a compute node. exit back to the login node first.)',255);
  if(!(await sshAuth(ctx,user,h)))return 255;
  if(rest.length>1){const s=mkSession(h,{interactive:false});return execLine(s,rest.slice(1).join(' '),{io:{out:ctx.out,err:ctx.err},sig:ctx.sig})}
  const s=mkSession(h,{kind:'ssh',from:ctx.host.id});
  ctx.out(`Last login: ${new Date(Date.now()-86400000*2.3).toDateString()} ${new Date(Date.now()-86400000*2.3).toTimeString().slice(0,8)} 2026 from 161.45.${ctx.host.id==='laptop'?'12.77':'2.18'}\n`+(h.motd||''));
  SIM.pushSession(s);SIM.emit&&SIM.emit({type:'login',host:h.id});return 0};
function specOf(ctx,s){const m=String(s).match(/^(?:([^@\/\s]+)@)?([A-Za-z][\w.-]*):(.*)$/s);
  if(!m)return {sess:ctx.sess,path:s,label:s,local:true};
  const h=resolveHost(m[2]);if(!h)return {err:`ssh: Could not resolve hostname ${m[2]}: Name or service not known`};
  const rs=mkSession(h,{interactive:false});return {sess:rs,host:h,user:m[1]||USER,path:m[3]===''?'.':m[3],label:s,local:false}}
function xcopy(ctx,src,dst,rec,label,progress){ // cross-host copy, returns 0/1
  const sabs=absPath(src.sess,src.path);const sr=walk(src.sess.host,sabs);
  if(sr.err){ctx.err(`${label}: ${src.local?'':src.sess.host.fqdn+':'}${src.path}: ${ERR[sr.err]}\n`);return 1}
  if(sr.node.t==='d'&&!rec){ctx.err(`${label}: ${src.path}: not a regular file\n`);return 1}
  if(sr.node.t!=='d'&&!can(sr.node,USER,4)){ctx.err(`${label}: ${src.path}: Permission denied\n`);return 1}
  const dabs=absPath(dst.sess,dst.path);const dr=walk(dst.sess.host,dabs);let dir,name;
  if(dr.node&&dr.node.t==='d'){dir=dr.node;name=basename(sabs)}else{const p=parentOf(dst.sess.host,dabs);if(p.err){ctx.err(`${label}: dest open "${dst.path}": ${ERR[p.err]}\n${label}: failed to upload ${sr.node.t==='d'?'directory':'file'} ${src.path} to ${dst.path}\n`);return 1}dir=p.dir;name=p.name}
  if(!can(dir,USER,2)){ctx.err(`${label}: dest open "${dst.path}": Permission denied\n`);return 1}
  const c=cloneNode(sr.node);c.mt=Date.now();dir.kids[name]=c;
  const each=(n,nm)=>{if(n.t==='d')Object.entries(n.kids).forEach(([k,v])=>each(v,k));else if(progress){const sz=nsize(n);progress(`${nm.padEnd(42)} 100% ${(sz<1024?sz:human(sz)).toString().padStart(5)}${sz<1024?'':''}   ${(Math.random()*900+100).toFixed(1)}KB/s   00:00\n`)}};each(c,basename(sabs));
  SIM.emit&&SIM.emit({type:'copy',via:label,from:src.sess.host.id,to:dst.sess.host.id,name:basename(sabs),dir:c.t==='d'});
  return 0;
}
C.scp=async ctx=>{const {f,rest}=getoptSafe(ctx,ctx.args,'rP:vpqC',{});
  if(rest.length<2)return fail(ctx,'usage: scp [-346ABCOpqRrsTv] [-c cipher] [-D sftp_server_path] [-F ssh_config]\n           [-i identity_file] [-J destination] [-l limit] [-o ssh_option]\n           [-P port] [-S program] [-X sftp_option] source ... target',1);
  const specs=rest.map(s=>specOf(ctx,s));const bad=specs.find(s=>s.err);if(bad)return fail(ctx,bad.err+'\nlost connection',255);
  const remotes=[...new Map(specs.filter(s=>!s.local).map(s=>[s.host.id+s.user,s])).values()];
  for(const r of remotes){if(f.P&&f.P!=='22')return fail(ctx,`ssh: connect to host ${r.host.fqdn} port ${f.P}: Connection refused\nlost connection`,255);if(!(await sshAuth(ctx,r.user,r.host,'scp')))return fail(ctx,'lost connection',255)}
  const dst=specs.pop();let code=0;
  if(specs.length>1){const d=walk(dst.sess.host,absPath(dst.sess,dst.path));if(!d.node||d.node.t!=='d')return fail(ctx,`scp: target ${dst.label}: Not a directory`)}
  for(const s of specs){await wait(250);code=Math.max(code,xcopy(ctx,s,dst,!!f.r,'scp',f.q?null:ctx.out))}
  return code};
C.rsync=ctx=>fail(ctx,'(simulator: rsync is not simulated. Use scp -r instead.)',1);
C.sftp=async ctx=>{const t=ctx.args.filter(a=>!a.startsWith('-'))[0];if(!t)return fail(ctx,'usage: sftp [-P port] destination',1);
  const {user,host:hn}=parseTarget(ctx,t);const h=resolveHost(hn);if(!h)return fail(ctx,`ssh: Could not resolve hostname ${hn}: Name or service not known\nConnection closed.`,255);
  if(!(await sshAuth(ctx,user,h,'sftp')))return fail(ctx,'Connection closed.',255);
  ctx.out(`Connected to ${h.fqdn}.\n`);SIM.emit&&SIM.emit({type:'sftp-open'});
  const rs=mkSession(h,{interactive:false});const ls_=ctx.sess;
  const sub=(sess,name,args)=>CMDS[name](Object.assign({},ctx,{sess,host:sess.host,name,args}));
  for(;;){const line=(await ask('sftp> ',{history:true})).trim();if(!line)continue;
    const [c,...a]=line.split(/\s+/);
    try{switch(c){
      case 'exit':case 'quit':case 'bye':return 0;
      case 'pwd':ctx.out(`Remote working directory: ${rs.cwd}\n`);break;
      case 'lpwd':ctx.out(`Local working directory: ${ls_.cwd}\n`);break;
      case 'ls':await sub(rs,'ls',a);break;case 'lls':await sub(ls_,'ls',a);break;
      case 'cd':{const ab=absPath(rs,a[0]||'~');const r=walk(h,ab);if(r.err||r.node.t!=='d')ctx.err(`Couldn't change dir to "${a[0]}": ${r.err?ERR[r.err]:'Not a directory'}\n`);else rs.cwd=ab;break}
      case 'lcd':await sub(ls_,'cd',a.slice(0,1));break;
      case 'mkdir':await sub(rs,'mkdir',a);break;case 'lmkdir':await sub(ls_,'mkdir',a);break;case 'rm':await sub(rs,'rm',a);break;
      case 'get':case 'put':{const rec=a[0]==='-r';const ops=a.filter(x=>x!=='-r');if(!ops.length){ctx.err(`You must specify at least one path after a ${c} command.\n`);break}
        const from=c==='get'?rs:ls_,to=c==='get'?ls_:rs;const src={sess:from,path:ops[0],local:c==='put'},dst={sess:to,path:ops[1]||'.',local:c==='get'};
        ctx.out(c==='get'?`Fetching ${absPath(rs,ops[0])} to ${ops[1]||basename(ops[0])}\n`:`Uploading ${ops[0]} to ${absPath(rs,ops[1]||basename(ops[0]))}\n`);
        if(xcopy(ctx,src,dst,rec,c==='get'?'sftp get':'sftp put',ctx.out)===0)SIM.emit&&SIM.emit({type:'sftp',op:c});break}
      case 'help':case '?':ctx.out('Available commands:\nbye/exit/quit    Quit sftp\ncd path          Change remote directory\nlcd path         Change local directory\nget [-r] remote [local]   Download\nput [-r] local [remote]   Upload\nls / lls         List remote / local directory\npwd / lpwd       Remote / local working directory\nmkdir path       Create remote directory\nrm path          Delete remote file\n');break;
      default:if(c.startsWith('!')){await execLine(ls_,line.slice(1),{io:{out:ctx.out,err:ctx.err},sig:ctx.sig});break}ctx.err(`Invalid command.\n`)}}
    catch(e){if(e instanceof ShellError)ctx.err(e.message+'\n');else throw e}}};

/* ---------- tmux ---------- */
C.tmux=async ctx=>{const a=ctx.args;const sub=a[0]||'new';const h=ctx.host;const named=(()=>{const i=a.indexOf('-s');const j=a.indexOf('-t');return i>=0?a[i+1]:j>=0?a[j+1]:null})();
  const inside=!!ctx.sess.tmux;
  if(['new','new-session'].includes(sub)||!a.length){
    if(inside)return fail(ctx,'sessions should be nested with care, unset $TMUX to force');
    const name=named||String(Object.keys(h.tmux).length);if(h.tmux[name])return fail(ctx,`duplicate session: ${name}`);
    const s=mkSession(h,{kind:'tmux',tmux:name,cwd:ctx.sess.cwd,node:ctx.sess.node,modules:ctx.sess.modules.slice()});
    h.tmux[name]={name,created:Date.now(),sess:s,screen:null};SIM.term.tmuxEnter(h.tmux[name],true);SIM.pushSession(s,true);SIM.emit&&SIM.emit({type:'tmux-new'});return 0}
  if(['ls','list-sessions'].includes(sub)){const ks=Object.values(h.tmux);if(!ks.length)return fail(ctx,`no server running on /tmp/tmux-${UID}/default`);
    ctx.out(ks.map(t=>`${t.name}: 1 windows (created ${new Date(t.created).toDateString()} ${new Date(t.created).toTimeString().slice(0,8)})${ctx.sess.tmux===t.name?' (attached)':''}`).join('\n')+'\n');return}
  if(['attach','a','attach-session','at'].includes(sub)){if(inside)return fail(ctx,'sessions should be nested with care, unset $TMUX to force');
    const ks=Object.values(h.tmux);if(!ks.length)return fail(ctx,'no sessions');const t=named?h.tmux[named]:ks[ks.length-1];if(!t)return fail(ctx,`can't find session: ${named}`);
    SIM.term.tmuxEnter(t,false);SIM.pushSession(t.sess,true);SIM.emit&&SIM.emit({type:'tmux-attach'});
    if(t.fg){await SIM.term.resumeTmuxFg(t)}return 0}
  if(['kill-session','kill-server'].includes(sub)){const t=named?h.tmux[named]:null;if(sub==='kill-server'){Object.keys(h.tmux).forEach(k=>delete h.tmux[k]);return}if(!t)return fail(ctx,`can't find session: ${named}`);if(t.fg)setSig(t.fg.sig,'kill',129);delete h.tmux[t.name];return}
  if(['detach','detach-client'].includes(sub)){if(!inside)return fail(ctx,'no current client');SIM.term.tmuxDetach();return}
  return fail(ctx,`unknown command: ${sub}`)};

/* ---------- modules ---------- */
const MODS={R:['4.3.2'],bwa:['0.7.17'],cuda:['11.8','12.2'],gcc:['12.2.0','13.1.0'],openmpi:['4.1.5'],python:['3.10','3.11','3.12'],samtools:['1.17','1.19'],matlab:['R2024a']};
const MOD_DESC={R:'R statistical computing',bwa:'Burrows-Wheeler Aligner for short reads',cuda:'NVIDIA CUDA toolkit',gcc:'GNU compiler collection',openmpi:'Open MPI',python:'Python language',samtools:'SAM/BAM utilities',matlab:'MATLAB'};
const modOnCluster=s=>s.host.id==='babbage';
C.module=C.ml=ctx=>{const [sub='list',...a]=ctx.args;const s=ctx.sess;const name=x=>x.split('/')[0];const full=x=>x.includes('/')?x:x+'/'+MODS[x]?.[MODS[x].length-1];
  switch(sub){
    case 'avail':case 'av':{const all=Object.entries(MODS).flatMap(([k,vs])=>vs.map((v,i)=>({t:`${k}/${v}`+(vs.length>1&&i===vs.length-1?' (D)':''),k}))).filter(x=>!a[0]||x.t.toLowerCase().includes(a[0].toLowerCase()));
      const cells=all.map(x=>x.t.padEnd(20));const rows=[];for(let i=0;i<cells.length;i+=3)rows.push('   '+cells.slice(i,i+3).join(' '));
      ctx.err(`\n----------------------------- /opt/apps/modulefiles -----------------------------\n${rows.join('\n')}\n\n  Where:\n   D:  Default Module\n\nUse "module spider" to find all possible modules and extensions.\n\n`);return}
    case 'spider':{const k=Object.keys(MODS).find(m=>m.toLowerCase()===(a[0]||'').split('/')[0].toLowerCase());
      if(!a[0]){ctx.out(Object.keys(MODS).map(m=>`  ${m}: ${MODS[m].map(v=>m+'/'+v).join(', ')}`).join('\n')+'\n');return}
      if(!k)return fail(ctx,`Lmod has detected the following error: Unable to find: "${a[0]}".`);
      ctx.out(`\n----------------------------------------------------------------------------\n  ${k}:\n----------------------------------------------------------------------------\n    Description:\n      ${MOD_DESC[k]}\n\n     Versions:\n${MODS[k].map(v=>`        ${k}/${v}`).join('\n')}\n\n  To load: module load ${k}/${MODS[k][MODS[k].length-1]}\n\n`);return}
    case 'load':case 'add':{if(!a.length)return fail(ctx,'module load: missing module name');for(const m of a){const k=name(m);const v=m.includes('/')?m.split('/')[1]:null;
        if(!MODS[k]||(v&&!MODS[k].includes(v)))return fail(ctx,`Lmod has detected the following error:  The following module(s) are unknown: "${m}"\n\nPlease check the spelling or version number. Also try "module spider ..."\nIt is also possible your cache file is out-of-date; it may help to try:\n  $ module --ignore_cache load "${m}"`);
        s.modules=s.modules.filter(x=>name(x)!==k);s.modules.push(full(m));SIM.emit&&SIM.emit({type:'module-load',name:k})}return}
    case 'unload':case 'rm':for(const m of a)s.modules=s.modules.filter(x=>name(x)!==name(m));return;
    case 'purge':s.modules=[];return;
    case 'list':ctx.err(s.modules.length?`\nCurrently Loaded Modules:\n${s.modules.map((m,i)=>`  ${i+1}) ${m}`).join('   ')}\n\n`:'No modules loaded\n');return;
    case 'show':case 'help':case 'whatis':ctx.err(`${a[0]}: ${MOD_DESC[name(a[0]||'')]||'no description'}\n`);return;
    default:return fail(ctx,`module: unknown subcommand "${sub}"`)}};
C.module.where=C.ml.where=modOnCluster;C.module.missing=s=>`module: command not found\n(simulator: environment modules exist on babbage. ssh mf9i@babbage.mtsu.edu first.)`;
const needMod=m=>s=>s.modules.some(x=>x.startsWith(m+'/'));
C.bwa=async ctx=>{const [sub,...a]=ctx.args;if(!sub){ctx.err('\nProgram: bwa (alignment via Burrows-Wheeler transformation)\nVersion: 0.7.17-r1188\n\nUsage:   bwa <command> [options]\n\nCommand: index         index sequences in the FASTA format\n         mem           BWA-MEM algorithm\n\n');return 1}
  if(sub==='index'){ctx.err(`[bwa_index] Pack FASTA... 0.02 sec\n[main] Version: 0.7.17-r1188\n[main] CMD: bwa index ${a.join(' ')}\n`);return}
  if(sub!=='mem')return fail(ctx,`[main] unrecognized command '${sub}'`);
  const {f,rest}=getoptSafe(ctx,a,'t:R:M',{});const [ref,r1,r2]=rest;
  if(!ref)return fail(ctx,'Usage: bwa mem [options] <idxbase> <in1.fq> [in2.fq]',1);
  if(walk(ctx.host,absPath(ctx.sess,ref)).err)return fail(ctx,`[E::bwa_idx_load_from_disk] fail to locate the index files`,1);
  for(const r of [r1,r2].filter(Boolean))if(walk(ctx.host,absPath(ctx.sess,r)).err)return fail(ctx,`[E::main_mem] fail to open file \`${r}'.`,1);
  if(!ctx.sess.batch&&!ctx.sess.node&&ctx.host.id==='babbage')ctx.err('\n*** babbage login node: bwa mem is heavy computation. Submit it with sbatch (or use srun) instead. ***\n\n');
  const th=+(f.t||1);const cpus=+(ctx.sess.vars.SLURM_CPUS_PER_TASK||0);
  if(cpus&&th>cpus)ctx.err(`[W::simulator] ${th} threads requested but the job only has ${cpus} CPUs: the threads will compete for cores.\n`);
  ctx.err(`[M::bwa_idx_load_from_disk] read 0 ALT contigs\n[M::process] read 20000 sequences (3000000 bp)...\n`);
  await simSleep(ctx,ctx.sess.batch?Math.max(20,Math.round(240/Math.max(1,Math.min(th,cpus||th)))):2);
  const smp=basename(r1||'reads').replace(/_R1.*$/,'');
  ctx.out(`@HD\tVN:1.6\tSO:unsorted\n@SQ\tSN:chr1\tLN:248956422\n@SQ\tSN:chr11\tLN:135086622\n@PG\tID:bwa\tPN:bwa\tVN:0.7.17-r1188\tCL:bwa mem -t ${th} ${rest.join(' ')}\n`+Array.from({length:6},(_,i)=>`${smp}.r${i+1}\t${i%2?83:99}\tchr${i%3?1:11}\t${84749826+i*137}\t60\t150M\t=\t${84750026+i*137}\t350\tACGTTGCAAC...\tFFFFFFFFFF...`).join('\n')+'\n');
  ctx.err(`[main] Version: 0.7.17-r1188\n[main] CMD: bwa mem -t ${th} ${rest.join(' ')}\n[main] Real time: ${(Math.random()*4+2).toFixed(3)} sec; CPU: ${(Math.random()*20+8).toFixed(3)} sec\n`)};
C.bwa.where=needMod('bwa');C.bwa.missing=s=>'bwa: command not found'+(s.host.id==='babbage'?'':'')+(s.host.id==='babbage'?'\n(hint: module load bwa)':'');
C.samtools=async ctx=>{const [sub,...a]=ctx.args;
  if(!sub||sub==='--version'){ctx.out('samtools 1.19\nUsing htslib 1.19\n');return}
  if(sub==='sort'){const {f,rest}=getoptSafe(ctx,a,'@:o:O:m:',{});const src=rest[0];let text=ctx.stdin||'';if(src&&src!=='-'){const n=readFileNode(ctx,src,'samtools sort');if(!n)return 1;text=n.c}
    if(!text.trim())return fail(ctx,'[E::hts_open_format] fail to open file \'-\'\nsamtools sort: failed to read header from "-"',1);
    await simSleep(ctx,ctx.sess.batch?15:1);
    if(f.o){const o=openWrite(ctx.sess,f.o,false);o.c=text.replace('SO:unsorted','SO:coordinate');o.bin=true;o.bam=true;o.sz=48213504+Math.round(Math.random()*9e6)}else ctx.out('\x1fBAM\x01(binary)\n');return}
  if(sub==='index'){const t=a[0];const n=readFileNode(ctx,t,'samtools index');if(!n)return 1;if(!n.bam)return fail(ctx,`[E::hts_idx_push] NO_COOR reads not in a single block at the end\nsamtools index: failed to create index for "${t}"`,1);const o=openWrite(ctx.sess,t+'.bai',false);o.bin=true;o.c='BAI';o.sz=1543210;return}
  if(sub==='quickcheck'){let code=0;for(const t of a.filter(x=>!x.startsWith('-'))){const r=walk(ctx.host,absPath(ctx.sess,t));if(r.err||!r.node.bam){if(a.includes('-v'))ctx.out(t+'\n');code=1}}return code}
  if(sub==='view'){const t=a.filter(x=>!x.startsWith('-'))[0];const n=t?readFileNode(ctx,t,'samtools view'):null;if(!n)return 1;ctx.out(linesOf(n.c).filter(l=>a.includes('-h')||!l.startsWith('@')).join('\n')+'\n');return}
  if(sub==='flagstat'){ctx.out('20000 + 0 in total (QC-passed reads + QC-failed reads)\n19873 + 0 mapped (99.37% : N/A)\n');return}
  return fail(ctx,`[main] unrecognized command '${sub}'`)};
C.samtools.where=needMod('samtools');C.samtools.missing=s=>'samtools: command not found'+(s.host.id==='babbage'?'\n(hint: module load samtools)':'');
C.nvcc=ctx=>{ctx.out('nvcc: NVIDIA (R) Cuda compiler driver\nCuda compilation tools, release 12.2, V12.2.140\n')};C.nvcc.where=needMod('cuda');
C['nvidia-smi']=ctx=>{if(!(ctx.sess.node||'').startsWith('gpu'))return fail(ctx,"NVIDIA-SMI has failed because it couldn't communicate with the NVIDIA driver. Make sure that the latest NVIDIA driver is installed and running.\n(simulator: this node has no GPU. Request one with srun/sbatch --partition=research-gpu --gpus=1.)",9);
  const n=+(ctx.sess.vars.SLURM_GPUS||1);ctx.out(`${new Date().toDateString()} ${new Date().toTimeString().slice(0,8)}
+-----------------------------------------------------------------------------------------+
| NVIDIA-SMI 550.54.15              Driver Version: 550.54.15      CUDA Version: 12.4     |
|-----------------------------------------+------------------------+----------------------+
| GPU  Name                 Persistence-M | Bus-Id          Disp.A | Volatile Uncorr. ECC |
| Fan  Temp   Perf          Pwr:Usage/Cap |           Memory-Usage | GPU-Util  Compute M. |
|=========================================+========================+======================|
${Array.from({length:n},(_,i)=>`|   ${i}  NVIDIA A100-SXM4-80GB          On  |   00000000:${p2(i*16+7)}:00.0 Off |                    0 |
| N/A   34C    P0             61W /  400W |       4MiB /  81920MiB |      0%      Default |`).join('\n')}
+-----------------------------------------+------------------------+----------------------+
| Processes:                                                                              |
|  GPU   GI   CI        PID   Type   Process name                              GPU Memory |
|=========================================================================================|
|  No running processes found                                                             |
+-----------------------------------------------------------------------------------------+
`)};C['nvidia-smi'].where=s=>s.host.id!=='laptop';

/* ---------- Slurm ---------- */
const PARTS={'research-cpu':{nodes:'node',n:40,cpus:64,mem:256000,limit:7*86400,gpus:0,def:true},'research-gpu':{nodes:'gpu',n:8,cpus:32,mem:512000,limit:2*86400,gpus:4},'research-dual-gpu':{nodes:'dgpu',n:4,cpus:64,mem:1024000,limit:2*86400,gpus:2},'big-memory':{nodes:'bigmem',n:2,cpus:96,mem:1536000,limit:3*86400,gpus:0},'interactive-cpu':{nodes:'inode',n:4,cpus:32,mem:128000,limit:8*3600,gpus:0}};
const SL={jobs:[],next:582300+Math.floor(Math.random()*40),timer:null,others:[]};
function slurmTime(t){if(t==null)return null;let d=0,s=String(t).trim(),m;if((m=s.match(/^(\d+)-(.*)$/))){d=+m[1];const p=m[2].split(':').map(Number);if(p.some(isNaN))return NaN;return d*86400+(p[0]||0)*3600+(p[1]||0)*60+(p[2]||0)}
  const p=s.split(':').map(Number);if(!s||p.some(isNaN))return NaN;if(p.length===1)return p[0]*60;if(p.length===2)return p[0]*60+p[1];return p[0]*3600+p[1]*60+p[2]}
const fmtDur=sec=>{sec=Math.max(0,Math.round(sec));const d=Math.floor(sec/86400),h=Math.floor(sec/3600)%24,m=Math.floor(sec/60)%60,s=sec%60;return (d?d+'-':'')+`${p2(h)}:${p2(m)}:${p2(s)}`};
const fmtQ=sec=>{sec=Math.max(0,Math.round(sec));const h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60;return h?`${h}:${p2(m)}:${p2(s)}`:`${m}:${p2(s)}`};
const fmtMemMB=mb=>mb%1024===0?(mb/1024)+'G':mb+'M';
const isoT=ms=>ms?new Date(ms).toISOString().slice(0,19):'Unknown';
const SB_OPTS={'job-name':'name',J:'name',output:'out',o:'out',error:'err',e:'err',time:'time',t:'time',ntasks:'ntasks',n:'ntasks',nodes:'nodes',N:'nodes','cpus-per-task':'cpus',c:'cpus',mem:'mem','mem-per-cpu':'memPerCpu',partition:'part',p:'part',gpus:'gpus',G:'gpus',gres:'gres',array:'array',a:'array','mail-type':'mail','mail-user':'mail',dependency:'dep',d:'dep',wrap:'wrap',account:'acct',A:'acct',qos:'qos',chdir:'chdir',D:'chdir',exclusive:'excl','ntasks-per-node':'ntasks',pty:'pty',export:'export'};
function parseSbArgs(list,o,label){
  for(let i=0;i<list.length;i++){let a=list[i];let k,v;
    if(a.startsWith('--')){[k,v]=a.slice(2).split(/=(.*)/s);if(!(k in SB_OPTS))throw new ShellError(`${label}: unrecognized option '--${k}'\nTry "${label} --help" for more information`,1);if(v===undefined&&!['exclusive','pty'].includes(k))v=list[++i]}
    else if(/^-[A-Za-z]/.test(a)){k=a[1];v=a.length>2?a.slice(2):list[++i];if(!(k in SB_OPTS))throw new ShellError(`${label}: invalid option -- '${k}'\nTry "${label} --help" for more information`,1)}
    else return list.slice(i);
    o[SB_OPTS[k]]=v??true}
  return [];
}
function parseArraySpec(s){const m=String(s).match(/^([\d,\-:]+)(?:%(\d+))?$/);if(!m)return null;const ids=[];
  for(const part of m[1].split(',')){const r=part.match(/^(\d+)(?:-(\d+))?(?::(\d+))?$/);if(!r)return null;const a=+r[1],b=r[2]?+r[2]:a,st=+(r[3]||1);for(let x=a;x<=b;x+=st)ids.push(x)}
  return {ids,limit:m[2]?+m[2]:Infinity}}
function sbatchOpts(text){const lines=text.split('\n');const dirs=[];let late=0,seenCmd=false;
  for(let i=1;i<lines.length;i++){const l=lines[i].trim();if(!l)continue;
    if(/^#SBATCH\b/.test(l)){if(seenCmd){late++;continue}dirs.push(...(tokenize(l.replace(/^#SBATCH\s*/,'').replace(/\s#.*$/,'')).filter(t=>t.w).map(t=>t.w.map(p=>p.s).join(''))))}
    else if(!l.startsWith('#'))seenCmd=true}
  return {dirs,late}}
function validateJob(o,label){
  const part=o.part||'research-cpu';const P=PARTS[part];if(!P)throw new ShellError(`${label}: error: invalid partition specified: ${part}\n${label}: error: Batch job submission failed: Invalid partition name specified`,1);
  const time=o.time!=null?slurmTime(o.time):3600;if(isNaN(time))throw new ShellError(`${label}: error: Invalid --time specification`,1);
  if(time>P.limit)throw new ShellError(`${label}: error: Batch job submission failed: Requested time limit is invalid (missing or exceeds some limit)`,1);
  const cpus=+(o.cpus||1)*+(o.ntasks||1);const memPer=o.memPerCpu!=null?parseMem(o.memPerCpu):null;const mem=o.mem!=null?parseMem(o.mem):memPer!=null?memPer*cpus:4096;
  if(isNaN(mem))throw new ShellError(`${label}: error: invalid memory constraint ${o.mem??o.memPerCpu}`,1);
  const gpus=o.gpus!=null?+String(o.gpus).split(':').pop():o.gres?+String(o.gres).split(':').pop()||1:0;
  if(cpus>P.cpus||mem>P.mem||gpus>P.gpus)throw new ShellError(`${label}: error: Batch job submission failed: Requested node configuration is not available`,1);
  return {part,time,cpus:+(o.cpus||1),ntasks:+(o.ntasks||1),mem,gpus,memSpec:o.mem!=null?String(o.mem).replace(/B$/i,''):memPer!=null?String(o.memPerCpu)+'c':'4G'};
}
function slurmPat(p,j){return p.replace(/%j/g,j.jid).replace(/%x/g,j.name).replace(/%A/g,j.arrayId??j.jid).replace(/%a/g,j.task??'4294967294').replace(/%u/g,USER).replace(/%N/g,j.node||'node')}
C.sbatch=async ctx=>{
  const o={};let rest;try{rest=parseSbArgs(ctx.args,o,'sbatch')}catch(e){return fail(ctx,e.message,e.code)}
  let text,scriptName;
  if(o.wrap){text=`#!/bin/bash\n${o.wrap}\n`;scriptName='wrap'}
  else{scriptName=rest[0];if(!scriptName)return fail(ctx,'sbatch: error: Batch script is empty!\n(simulator: give a script file, e.g. sbatch job.slurm)',1);
    const r=walk(ctx.host,absPath(ctx.sess,scriptName));if(r.err)return fail(ctx,`sbatch: error: Unable to open file ${scriptName}`,1);if(r.node.t==='d')return fail(ctx,`sbatch: error: Unable to open file ${scriptName}`,1);text=r.node.c}
  if(!text.trim())return fail(ctx,'sbatch: error: Batch script is empty!',1);
  if(!text.startsWith('#!'))return fail(ctx,'sbatch: error: This does not look like a batch script.  The first\nsbatch: error: line must start with #! followed by the path to an interpreter.\nsbatch: error: For instance: #!/bin/sh',1);
  const {dirs,late}=sbatchOpts(text);const so={};
  try{parseSbArgs(dirs,so,'sbatch')}catch(e){return fail(ctx,e.message,e.code)}
  const opts=Object.assign(so,o);let v;try{v=validateJob(opts,'sbatch')}catch(e){return fail(ctx,e.message,e.code)}
  let arr=null;if(opts.array){arr=parseArraySpec(opts.array);if(!arr)return fail(ctx,'sbatch: error: Invalid job array specification',1)}
  const id=SL.next++;const name=opts.name||(o.wrap?'wrap':basename(scriptName));const now=Date.now();
  const big=v.cpus>32||v.mem>200000||v.gpus>1;
  const base={user:USER,name,part:v.part,cpus:v.cpus,ntasks:v.ntasks,mem:v.mem,memSpec:v.memSpec,limit:v.time,gpus:v.gpus,outP:opts.out||(arr?'slurm-%A_%a.out':'slurm-%j.out'),errP:opts.err||null,
    script:text,scriptPath:o.wrap?null:absPath(ctx.sess,scriptName),workdir:opts.chdir?absPath(ctx.sess,opts.chdir):ctx.sess.cwd,submit:now,state:'PENDING',reason:big?'Resources':'Priority',modules:ctx.sess.modules.slice(),limitArr:arr?arr.limit:null};
  const mk=(task)=>Object.assign({},base,{id,jid:task!=null?`${id}_${task}`:String(id),arrayId:task!=null?id:null,task,pendUntil:now+(big?9000:1800)+Math.random()*2200+(task!=null?task*120:0)});
  const jobs=arr?arr.ids.map(t=>mk(t)):[mk(null)];SL.jobs.push(...jobs);
  ctx.out(`Submitted batch job ${id}\n`);
  if(late)ctx.err(`(simulator hint: ${late} #SBATCH line${late>1?'s come':' comes'} after the first command, so Slurm ignored ${late>1?'them':'it'}. All #SBATCH lines must come before any command.)\n`);
  SIM.emit&&SIM.emit({type:'sbatch',id,array:!!arr,limit:arr?arr.limit:null,n:jobs.length,scriptPath:base.scriptPath});
  startScheduler();return 0};
function startScheduler(){if(SL.timer)return;SL.timer=setInterval(schedTick,700)}
function schedTick(){const now=Date.now();
  for(const j of SL.jobs){if(j.state!=='PENDING')continue;if(j.reason==='Dependency')continue;
    if(j.arrayId!=null&&isFinite(j.limitArr)){const running=SL.jobs.filter(x=>x.arrayId===j.arrayId&&(x.state==='RUNNING'||x.state==='COMPLETING')).length;if(running>=j.limitArr){j.reason='JobArrayTaskLimit';continue}}
    if(now<j.pendUntil)continue;startJob(j)}
  if(!SL.jobs.some(j=>['PENDING','RUNNING','COMPLETING'].includes(j.state))){clearInterval(SL.timer);SL.timer=null}}
function pickNode(j){const P=PARTS[j.part];return `${P.nodes}${String(1+Math.floor(Math.random()*P.n)).padStart(P.nodes==='node'?3:2,'0')}`}
async function startJob(j){
  j.state='RUNNING';j.start=Date.now();j.node=pickNode(j);j.reason='None';const h=SIM.hosts.babbage;
  const outPath=normPath(j.workdir+'/'+slurmPat(j.outP,j).replace(/^(?=[^/])/,''));const errPath=j.errP?normPath(j.workdir+'/'+slurmPat(j.errP,j)):null;
  const sOut=mkSession(h,{interactive:false,cwd:j.workdir});const absOut=j.outP.startsWith('/')?slurmPat(j.outP,j):outPath;const absErr=j.errP?(j.errP.startsWith('/')?slurmPat(j.errP,j):errPath):null;
  let outN,errN;
  try{outN=openWrite(sOut,absOut,false);errN=absErr?openWrite(sOut,absErr,false):outN}
  catch(e){j.state='FAILED';j.exit='0:53';j.end=Date.now()+200;j.elapsed=0;j.failNote=`could not open ${e.message.split(':')[1]?.trim()||'output file'}`;SIM.emit&&SIM.emit({type:'jobdone',job:j});return}
  j.outPath=absOut;j.errPath=absErr||absOut;
  const vars={SLURM_JOB_ID:j.jid.includes('_')?String(j.id+j.task*0):j.jid,SLURM_JOB_NAME:j.name,SLURM_CPUS_PER_TASK:String(j.cpus),SLURM_NTASKS:String(j.ntasks),SLURM_JOB_NODELIST:j.node,SLURM_NODELIST:j.node,SLURM_JOB_PARTITION:j.part,SLURM_JOB_USER:USER,SLURM_SUBMIT_DIR:j.workdir,SLURM_MEM_PER_NODE:String(j.mem),SLURM_GPUS:String(j.gpus||'')};
  if(j.arrayId!=null){vars.SLURM_ARRAY_JOB_ID=String(j.arrayId);vars.SLURM_ARRAY_TASK_ID=String(j.task);vars.SLURM_JOB_ID=String(j.arrayId+1000+j.task)}
  const batch={id:j.jid,elapsed:0,limit:j.limit,memLimit:j.mem,maxRSS:0};
  const s=mkSession(h,{interactive:false,cwd:j.workdir,node:j.node,vars,batch,modules:j.modules.slice(),pid:SIM.nextPid++});
  j.sig=mkSig();const t0=Date.now();let code=0;
  try{code=await runScriptText(s,j.script.split('\n').slice(1).join('\n'),{io:{out:x=>{outN.c+=x},err:x=>{errN.c+=x}},sig:j.sig})}
  catch(e){code=e.code??1}
  const minReal=2600;const dt=Date.now()-t0;if(dt<minReal&&!j.cancelled)await wait(minReal-dt);
  j.end=Date.now();j.elapsed=Math.max(1,batch.elapsed+Math.round(dt/1000));j.maxRSS=batch.maxRSS||Math.round(3+Math.random()*60);
  if(j.cancelled){j.state='CANCELLED';j.exit='0:15';errN.c+=`slurmstepd: error: *** JOB ${j.jid} ON ${j.node} CANCELLED AT ${isoT(j.end)} ***\n`}
  else if(batch.timeout){j.state='TIMEOUT';j.exit='0:0';j.elapsed=j.limit;errN.c+=`slurmstepd: error: *** JOB ${j.jid} ON ${j.node} CANCELLED AT ${isoT(j.end)} DUE TO TIME LIMIT ***\n`}
  else if(batch.oom){j.state='OUT_OF_MEMORY';j.exit='0:125'}
  else{j.state=code===0?'COMPLETED':'FAILED';j.exit=`${code}:0`}
  SIM.emit&&SIM.emit({type:'jobdone',job:j});
}
const STC={PENDING:'PD',RUNNING:'R',COMPLETING:'CG',COMPLETED:'CD',FAILED:'F',CANCELLED:'CA',TIMEOUT:'TO',OUT_OF_MEMORY:'OOM',CONFIGURING:'CF'};
function queueRows(){const now=Date.now();const rows=[];const done=new Set();
  for(const j of [...SL.others,...SL.jobs]){if(!['PENDING','RUNNING','COMPLETING'].includes(j.state)){continue}
    if(j.state==='PENDING'&&j.arrayId!=null){if(done.has(j.arrayId))continue;const pend=SL.jobs.filter(x=>x.arrayId===j.arrayId&&x.state==='PENDING').map(x=>x.task);done.add(j.arrayId);
      const rng=pend.length===1?String(pend[0]):(pend[pend.length-1]-pend[0]===pend.length-1?`${pend[0]}-${pend[pend.length-1]}`:pend.join(','));
      rows.push(Object.assign({},j,{jid:`${j.arrayId}_[${rng}${isFinite(j.limitArr)?'%'+j.limitArr:''}]`}));continue}
    rows.push(j)}
  return rows.map(j=>({j,i:j.jid,P:j.part,j_:j.name,u:j.user,t:STC[j.state]||j.state,M:j.state==='RUNNING'?fmtQ((now-j.start)/1000+(j.base||0)):'0:00',D:'1',R:j.state==='PENDING'?`(${j.reason})`:j.node,l:fmtDur(j.limit),C:String(j.cpus),m:fmtMemMB(j.mem)}))}
C.squeue=ctx=>{const a=ctx.args.slice();let u=null,ids=null,fmt=null,part=null,st=null;
  for(let i=0;i<a.length;i++){const x=a[i];if(x==='-u'||x==='--user')u=a[++i];else if(x.startsWith('--user='))u=x.split('=')[1];else if(x==='--me')u=USER;else if(x==='-j'||x==='--jobs')ids=a[++i].split(',');else if(x.startsWith('--jobs='))ids=x.split('=')[1].split(',');
    else if(x==='-o'||x==='--format')fmt=a[++i];else if(x.startsWith('--format='))fmt=x.slice(9);else if(x==='-p')part=a[++i];else if(x==='-t'||x==='--states')st=a[++i].toUpperCase();else if(x==='-l'||x==='-h'||x==='--long'){}else if(x.startsWith('-u'))u=x.slice(2);else return fail(ctx,`squeue: invalid option -- '${x.replace(/^-+/,'')}'`)}
  let rows=queueRows();if(u)rows=rows.filter(r=>r.u===u);if(ids)rows=rows.filter(r=>ids.some(id=>String(r.j.id)===id||r.i===id||r.i.startsWith(id+'_')));if(part)rows=rows.filter(r=>r.P===part);if(st)rows=rows.filter(r=>r.j.state.startsWith(st)||r.t===st);
  if(ids&&!rows.length&&ids.every(id=>!SL.jobs.some(j=>String(j.id)===id.split('_')[0]))&&!SL.others.some(j=>ids.includes(j.jid)))return fail(ctx,'slurm_load_jobs error: Invalid job id specified');
  fmt=fmt||'%.18i %.9P %.8j %.8u %.2t %.10M %.6D %R';
  const H={i:'JOBID',P:'PARTITION',j:'NAME',u:'USER',t:'ST',M:'TIME',D:'NODES',R:'NODELIST(REASON)',l:'TIME_LIMIT',C:'CPUS',m:'MIN_MEMORY',T:'STATE'};
  const val=(r,c)=>c==='j'?r.j_:c==='T'?r.j.state:r[c]??'';
  const render=row=>fmt.replace(/%(\.?)(-?\d*)([a-zA-Z])/g,(m,dot,w,c)=>{let s=String(row?val(row,c):H[c]||c);const n=Math.abs(+w||0);if(dot&&n)s=s.slice(0,n);if(!n)return s;return +w<0?s.padEnd(n):s.padStart(n)});
  ctx.out(render(null)+'\n'+rows.map(render).join('\n')+(rows.length?'\n':''));SIM.emit&&SIM.emit({type:'squeue',u})};
C.scancel=ctx=>{const a=ctx.args.slice();let name=null,u=null;const ids=[];for(let i=0;i<a.length;i++){const x=a[i];if(x==='-u'||x==='--user')u=a[++i];else if(x.startsWith('--name='))name=x.slice(7);else if(x==='-n'||x==='--name')name=a[++i];else if(x.startsWith('-'))continue;else ids.push(x)}
  if(!ids.length&&!name&&!u)return fail(ctx,'scancel: error: No job identification provided');
  if(u&&u!==USER)return fail(ctx,`scancel: error: Kill job error on job id ...: Access/permission denied (you can only cancel your own jobs)`);
  let targets=SL.jobs.filter(j=>['PENDING','RUNNING','COMPLETING'].includes(j.state));let code=0;
  if(name)targets=targets.filter(j=>j.name===name);
  if(ids.length){const sel=[];for(const id of ids){if(SL.others.some(o=>o.jid===id)){ctx.err(`scancel: error: Kill job error on job id ${id}: Access/permission denied\n`);code=1;continue}
      const hits=targets.filter(j=>j.jid===id||(String(j.id)===id));if(!hits.length){if(!SL.jobs.some(j=>j.jid===id||String(j.id)===id)){ctx.err(`scancel: error: Kill job error on job id ${id}: Invalid job id specified\n`);code=1}}sel.push(...hits)}targets=sel}
  for(const j of targets){j.cancelled=true;if(j.state==='PENDING'){j.state='CANCELLED';j.exit='0:0';j.end=Date.now();j.elapsed=0;SIM.emit&&SIM.emit({type:'jobdone',job:j})}else if(j.sig)setSig(j.sig,'kill',143)}
  SIM.emit&&SIM.emit({type:'scancel',n:targets.length});return code};
const SA_COLS={JobID:[j=>j.jid,12],JobName:[j=>j.name,10],Partition:[j=>j.part,12],Account:[j=>'coms6100',10],AllocCPUS:[j=>j.state==='PENDING'?'0':String(j.cpus*j.ntasks),10],State:[j=>j.state==='CANCELLED'?`CANCELLED by ${UID}`:j.state,20],ExitCode:[j=>j.exit||'0:0',8],
  Elapsed:[j=>fmtDur(j.state==='RUNNING'?(Date.now()-j.start)/1000:j.elapsed||0),10],MaxRSS:[j=>j.state==='RUNNING'||j.state==='PENDING'?'':j.maxRSS?Math.round(j.maxRSS*1024)+'K':'',10],ReqMem:[j=>j.memSpec,10],Timelimit:[j=>fmtDur(j.limit),10],NodeList:[j=>j.node||'None assigned',15],
  Start:[j=>isoT(j.start),19],End:[j=>j.state==='RUNNING'?'Unknown':isoT(j.end),19],Submit:[j=>isoT(j.submit),19],User:[j=>j.user,9],ReqCPUS:[j=>String(j.cpus),8],NCPUS:[j=>String(j.cpus),8],CPUTime:[j=>fmtDur((j.elapsed||0)*j.cpus),10],AllocTRES:[j=>`cpu=${j.cpus},mem=${fmtMemMB(j.mem)}${j.gpus?',gres/gpu='+j.gpus:''}`,30],TotalCPU:[j=>fmtDur((j.elapsed||0)*0.7),10]};
C.sacct=ctx=>{const a=ctx.args.slice();let ids=null,fmt=null,X=false,u=null;
  for(let i=0;i<a.length;i++){const x=a[i];if(x==='-j'||x==='--jobs')ids=a[++i].split(',');else if(x.startsWith('--jobs='))ids=x.slice(7).split(',');else if(x.startsWith('-j')&&x.length>2)ids=x.slice(2).split(',');
    else if(x==='-o'||x==='--format')fmt=a[++i];else if(x.startsWith('--format='))fmt=x.slice(9);else if(x.startsWith('-o')&&x.length>2)fmt=x.slice(2);else if(x==='-X'||x==='--allocations')X=true;else if(x==='-u')u=a[++i];else if(['-S','-E','--starttime','--endtime','-s'].includes(x))i++;else if(x==='-l'||x==='-b'||x==='-n'){}else return fail(ctx,`sacct: unrecognized option '${x}'`)}
  let cols=(fmt||'JobID,JobName,Partition,Account,AllocCPUS,State,ExitCode').split(',').map(c=>{const [nm,w]=c.split('%');const key=Object.keys(SA_COLS).find(k=>k.toLowerCase()===nm.toLowerCase());if(!key)throw new ShellError(`sacct: error: Invalid field requested: "${nm}"`);return {key,w:w?+w:SA_COLS[key][1]}});
  let jobs=SL.jobs.slice();if(ids)jobs=jobs.filter(j=>ids.some(id=>j.jid===id||String(j.id)===id));
  const rows=[];for(const j of jobs){rows.push(cols.map(c=>SA_COLS[c.key][0](j)));
    if(!X&&j.start&&j.state!=='PENDING'){const step=Object.assign({},j,{jid:j.jid+'.batch',name:'batch',part:''});rows.push(cols.map(c=>c.key==='Timelimit'||c.key==='Partition'||c.key==='ReqMem'?'':c.key==='State'&&j.state==='CANCELLED'?'CANCELLED':c.key==='State'&&j.state==='TIMEOUT'?'CANCELLED':SA_COLS[c.key][0](step)))}}
  cols=cols.map((c,i)=>Object.assign(c,{w:fmt&&fmt.includes('%')?c.w:Math.max(c.w,...rows.map(r=>String(r[i]).length))}));
  const line=r=>cols.map((c,i)=>{let s=String(r[i]);if(s.length>c.w)s=s.slice(0,c.w-1)+'+';return c.key==='JobID'||c.key==='JobName'||c.key==='State'||c.key==='Partition'||c.key==='NodeList'||c.key==='Account'||c.key==='User'?s.padEnd(c.w):s.padStart(c.w)}).join(' ');
  ctx.out(line(cols.map(c=>c.key))+'\n'+cols.map(c=>'-'.repeat(c.w)).join(' ')+'\n'+rows.map(line).join('\n')+(rows.length?'\n':''));
  SIM.emit&&SIM.emit({type:'sacct',fmt:!!fmt,ids,states:jobs.map(j=>j.state)})};
C.scontrol=ctx=>{const [verb,what,id]=ctx.args;if(verb!=='show')return fail(ctx,`(simulator: only "scontrol show job JOBID" and "scontrol show partition" are simulated)`);
  if(what==='partition'){ctx.out(Object.entries(PARTS).map(([k,P])=>`PartitionName=${k}\n   ${P.def?'Default=YES ':''}MaxTime=${fmtDur(P.limit)} State=UP TotalNodes=${P.n} TotalCPUs=${P.n*P.cpus}\n   Nodes=${P.nodes}[${'1'.padStart(P.nodes==='node'?3:2,'0')}-${String(P.n).padStart(P.nodes==='node'?3:2,'0')}]\n`).join('\n'));return}
  if(what!=='job')return fail(ctx,`(simulator: try scontrol show job JOBID)`);
  const js=SL.jobs.filter(j=>j.jid===id||String(j.id)===id);if(!js.length)return fail(ctx,'slurm_load_jobs error: Invalid job id specified');
  ctx.out(js.map(j=>`JobId=${j.arrayId!=null?j.arrayId+1000+j.task:j.id} ${j.arrayId!=null?`ArrayJobId=${j.arrayId} ArrayTaskId=${j.task} `:''}JobName=${j.name}
   UserId=${USER}(${UID}) GroupId=${USER}(${UID}) MCS_label=N/A
   Priority=10042 Nice=0 Account=coms6100 QOS=normal
   JobState=${j.state} Reason=${j.state==='PENDING'?j.reason:'None'}${j.failNote?' ('+j.failNote+')':''} Dependency=(null)
   Requeue=1 Restarts=0 BatchFlag=1 Reboot=0 ExitCode=${j.exit||'0:0'}
   RunTime=${fmtDur(j.state==='RUNNING'?(Date.now()-j.start)/1000:j.elapsed||0)} TimeLimit=${fmtDur(j.limit)} TimeMin=N/A
   SubmitTime=${isoT(j.submit)} EligibleTime=${isoT(j.submit)}
   StartTime=${j.start?isoT(j.start):'Unknown'} EndTime=${j.end?isoT(j.end):'Unknown'} Deadline=N/A
   Partition=${j.part} AllocNode:Sid=babbage:${SIM.nextPid}
   NodeList=${j.node||'(null)'}
   NumNodes=1 NumCPUs=${j.cpus*j.ntasks} NumTasks=${j.ntasks} CPUs/Task=${j.cpus} ReqB:S:C:T=0:0:*:*
   ReqTRES=cpu=${j.cpus},mem=${fmtMemMB(j.mem)},node=1${j.gpus?',gres/gpu='+j.gpus:''}
   MinCPUsNode=${j.cpus} MinMemoryNode=${fmtMemMB(j.mem)} MinTmpDiskNode=0
   Command=${j.scriptPath||'(wrap)'}
   WorkDir=${j.workdir}
   StdErr=${j.errPath||normPath(j.workdir+'/'+slurmPat(j.errP||j.outP,j))}
   StdOut=${j.outPath||normPath(j.workdir+'/'+slurmPat(j.outP,j))}
`).join('\n'))};
C.sinfo=ctx=>{const a=ctx.args;let fmt=null;const i=a.indexOf('-o');if(i>=0)fmt=a[i+1];const fo=a.find(x=>x.startsWith('--format='));if(fo)fmt=fo.slice(9);
  const rows=[];for(const [k,P] of Object.entries(PARTS)){const w=P.nodes==='node'?3:2;const r=(x,y)=>`${P.nodes}[${String(x).padStart(w,'0')}-${String(y).padStart(w,'0')}]`;
    const split=P.n>=8?[[Math.round(P.n*0.3),'mix'],[Math.round(P.n*0.5),'alloc'],[P.n-Math.round(P.n*0.3)-Math.round(P.n*0.5),'idle']]:[[P.n-1,'mix'],[1,'idle']];let st=1;
    for(const [n,state] of split){if(!n)continue;rows.push({P:k+(P.def?'*':''),a:'up',l:fmtDur(P.limit).replace(/^(\d+)-/,'$1-'),D:String(n),t:state,N:r(st,st+n-1),c:String(P.cpus),m:String(P.mem),G:P.gpus?`gpu:a100:${P.gpus}`:'(null)'});st+=n}}
  if(fmt){const H={P:'PARTITION',a:'AVAIL',l:'TIMELIMIT',D:'NODES',t:'STATE',N:'NODELIST',c:'CPUS',m:'MEMORY',G:'GRES'};const seen=new Set();const rr=fmt.includes('%t')||fmt.includes('%N')?rows:rows.filter(r=>!seen.has(r.P)&&seen.add(r.P));
    const ren=row=>fmt.replace(/%(\.?)(-?\d*)([a-zA-Z])/g,(m,d,w,c)=>{const s=String(row?row[c]??'':H[c]||c);return w?(+w<0?s.padEnd(-w):s.padStart(+w)):s});ctx.out([ren(null),...rr.map(ren)].join('\n')+'\n');return}
  ctx.out('PARTITION         AVAIL  TIMELIMIT  NODES  STATE NODELIST\n'+rows.map(r=>`${r.P.padEnd(17)} ${r.a.padStart(5)} ${r.l.padStart(10)} ${r.D.padStart(6)} ${r.t.padStart(6)} ${r.N}`).join('\n')+'\n');SIM.emit&&SIM.emit({type:'sinfo'})};
C.srun=async ctx=>{const o={};let rest;try{rest=parseSbArgs(ctx.args,o,'srun')}catch(e){return fail(ctx,e.message,e.code)}
  if(ctx.sess.node)return fail(ctx,'(simulator: you are already on a compute node. exit first.)');
  let v;try{v=validateJob(Object.assign({part:o.part||'research-cpu'},o),'srun')}catch(e){return fail(ctx,e.message,e.code)}
  if(!rest.length)return fail(ctx,'srun: fatal: No command given to execute.');
  const id=SL.next++;const j={id,jid:String(id),arrayId:null,user:USER,name:rest[0],part:v.part,cpus:v.cpus,ntasks:v.ntasks,mem:v.mem,memSpec:v.memSpec,limit:v.time,gpus:v.gpus,submit:Date.now(),state:'PENDING',reason:'Priority',modules:ctx.sess.modules.slice(),workdir:ctx.sess.cwd,outP:'',script:''};
  SL.jobs.push(j);ctx.err(`srun: job ${id} queued and waiting for resources\n`);await wait(1200+Math.random()*1200);
  j.state='RUNNING';j.start=Date.now();j.node=pickNode(j);ctx.err(`srun: job ${id} has been allocated resources\n`);
  const vars={SLURM_JOB_ID:String(id),SLURM_JOB_NAME:j.name,SLURM_CPUS_PER_TASK:String(j.cpus),SLURM_JOB_NODELIST:j.node,SLURM_JOB_PARTITION:j.part,SLURM_GPUS:String(j.gpus||'')};
  const finish=c=>{j.state=c===0?'COMPLETED':'FAILED';j.exit=`${c}:0`;j.end=Date.now();j.elapsed=Math.round((j.end-j.start)/1000);j.maxRSS=12};
  if(o.pty&&/^(bash|sh)$/.test(rest[0])){const s=mkSession(ctx.host,{kind:'srun',cwd:ctx.sess.cwd,node:j.node,vars,modules:ctx.sess.modules.slice(),job:j,onExit:finish});SIM.pushSession(s);SIM.emit&&SIM.emit({type:'srun',gpu:!!j.gpus});return 0}
  if(o.pty)ctx.err('(simulator: use --pty bash for an interactive shell)\n');
  const s=mkSession(ctx.host,{interactive:false,cwd:ctx.sess.cwd,node:j.node,vars,modules:ctx.sess.modules.slice()});
  const c=await execLine(s,rest.map(x=>/\s/.test(x)?`'${x}'`:x).join(' '),{io:{out:ctx.out,err:ctx.err},sig:ctx.sig});finish(c);return c};
for(const k of ['sbatch','squeue','scancel','sacct','scontrol','sinfo','srun']){C[k].where=onBabbage;C[k].missing=s=>`${k}: command not found\n(simulator: Slurm lives on the cluster. ssh mf9i@babbage.mtsu.edu first.)`}
