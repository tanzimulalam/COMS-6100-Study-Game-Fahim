/* ================= LINUX LAB: TERMINAL UI + MISSIONS ================= */
(function(){
const $=s=>document.querySelector(s);
const panel=$('#lab'),screenWrap=$('#lab-screen'),fab=$('#lab-fab');
const escH=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
let mainScr,activeScr,inputRow,inp,promptEl,reading=null,history=[],hIdx=0,prefixB=false,lastTab=0;
const LSK='coms6100-lab-v1';const lsGet=k=>{try{return JSON.parse(localStorage.getItem(LSK+k)||'null')}catch(e){return null}};const lsSet=(k,v)=>{try{localStorage.setItem(LSK+k,JSON.stringify(v))}catch(e){}};

/* ---------- screens ---------- */
function mkScreen(){const d=document.createElement('div');d.className='scr';const o=document.createElement('div');o.className='out';d.appendChild(o);d.out=o;screenWrap.appendChild(d);return d}
function show(scr){const had=document.activeElement===inp;[...screenWrap.children].forEach(c=>c.hidden=c!==scr);activeScr=scr;scr.appendChild(inputRow);scrollEnd();if(had||panel.contains(document.activeElement)||document.activeElement===document.body)focusIn()}
function scrollEnd(){screenWrap.scrollTop=screenWrap.scrollHeight}
function printTo(scr,s,cls){if(!s)return;const o=scr.out;const last=o.lastChild;
  if(last&&last.dataset.c===(cls||'')&&last.textContent.length<20000)last.textContent+=s;else{const sp=document.createElement('span');sp.dataset.c=cls||'';if(cls)sp.className=cls;sp.textContent=s;o.appendChild(sp)}
  while(o.childNodes.length>1500)o.removeChild(o.firstChild);
  if(scr===activeScr)scrollEnd()}
function printHTML(scr,html){const sp=document.createElement('span');sp.innerHTML=html;scr.out.appendChild(sp);if(scr===activeScr)scrollEnd()}
const mkIO=scr=>({tty:true,out:s=>printTo(scr,s),err:s=>printTo(scr,s,'t-err')});
function promptHTML(s){const h=hostLabel(s);let p=s.cwd===s.host.home?'~':s.cwd.startsWith(s.host.home+'/')?'~'+s.cwd.slice(s.host.home.length):s.cwd;
  if(s.host.style==='rhel'){const b=p==='~'?'~':p==='/'?'/':basename(s.cwd);return `[<span class="t-user">${USER}@${escH(h)}</span> <span class="t-path">${escH(b)}</span>]$ `}
  return `<span class="t-user">${USER}@${escH(h)}</span>:<span class="t-path">${escH(p)}</span>$ `}

/* ---------- reading input ---------- */
function readLine(promptHtml,{mask=false,hist=true}={}){
  return new Promise(res=>{promptEl.innerHTML=promptHtml;inp.type=mask?'password':'text';if(mask)inp.value='';inputRow.classList.remove('busy');
    reading={res,mask,hist,promptHtml};hIdx=history.length;activeScr.appendChild(inputRow);scrollEnd();focusIn();
    if(!mask&&typeahead.length){const v=typeahead.shift();setTimeout(()=>{if(reading&&reading.res===res)finishRead(v)},0)}})}
const typeahead=[];
function finishRead(val){if(!reading)return;const r=reading;reading=null;
  printHTML(activeScr,r.promptHtml+(r.mask?'':escH(val))+'\n');inp.value='';inp.type='text';promptEl.innerHTML='';inputRow.classList.add('busy');r.res(val)}
function focusIn(){if(panel.hidden)return;try{inp.focus({preventScroll:true})}catch(e){}}

/* ---------- terminal API for the simulator ---------- */
let askReject=null;
SIM.term={
  print:(s,c)=>printTo(activeScr,s,c==='err'?'t-err':c),
  clear:(soft)=>{activeScr.out.innerHTML=''},
  cols:()=>Math.max(40,Math.floor((screenWrap.clientWidth-24)/7.83)),
  ask:(q,o={})=>new Promise((res,rej)=>{askReject=rej;readLine(escH(q),{mask:!!o.mask,hist:!!o.history}).then(v=>{askReject=null;if(v===null)rej(new Interrupt(130));else res(v)})}),
  edit:openEditor,
  tmuxEnter:(t,isNew)=>{if(!t.screen)t.screen=mkScreen();show(t.screen);tmuxBar(t)},
  tmuxDetach:()=>tmuxDetach(true),
  resumeTmuxFg:async t=>{const f=t.fg;if(!f)return;if(!('done' in f))f.promise.then(()=>{f.done=true});await wait(0);if(f.done){t.fg=null;return}SIM.fgJob={sig:f.sig};if(f.dropped){emit({type:'tmux-survived'})}
    const r=await Promise.race([f.promise.then(()=>'done'),new Promise(res=>SIM.detachWaiters.push(()=>res('detach'))),whenSig(f.sig,'stop').then(()=>'stop')]);SIM.fgJob=null;if(r==='done')t.fg=null}
};
SIM.detachWaiters=[];
SIM.pushSession=(s,keepScreen)=>{const top=cur();SIM.stack.push(s);if(!keepScreen&&!s.tmux&&!(top&&top.tmux))show(mainScr);hostChip()};
function tmuxBar(t){const b=$('#lab-tmux');if(!t){b.hidden=true;return}b.hidden=false;b.textContent=`[${t.name}] 0:bash*`;b.dataset.right=`"${hostLabel(cur())}" ${new Date().toTimeString().slice(0,5)}`}
function tmuxDetach(fromCmd){const s=cur();if(!s||!s.tmux)return false;const t=s.host.tmux[s.tmux];
  if(SIM.fg&&SIM.fg.sess===s&&!fromCmd&&t){const f={promise:SIM.fg.p,sig:SIM.fg.sig,line:SIM.fg.line};t.fg=f;f.promise.then(()=>{f.done=true})}
  SIM.detachWaiters.splice(0).forEach(f=>f());
  SIM.stack.pop();show(mainScr);tmuxBar(null);printTo(mainScr,`[detached (from session ${s.tmux})]\n`);hostChip();emit({type:'tmux-detach'});
  if(reading&&!fromCmd){const r=reading;reading=null;inputRow.classList.add('busy');r.res(DETACHED)}return true}
const DETACHED=Symbol('detached');
function hostChip(){const s=cur();$('#lab-host').textContent=s?(s.node?s.node+' (compute)':s.host.fqdn)+(s.tmux?' · tmux:'+s.tmux:''):''}

/* ---------- main loop ---------- */
function histExpand(line){if(!/!/.test(line)||/^\s*(echo|printf)\s+'/.test(line))return line;const last=history[history.length-1]||'';
  let changed=false;let out=line.replace(/!!/g,()=>{changed=true;return last}).replace(/!\$/g,()=>{changed=true;const w=last.trim().split(/\s+/);return w[w.length-1]||''});
  out=out.replace(/(^|\s)!([A-Za-z][\w.-]*)/g,(m,sp,pre)=>{const h=[...history].reverse().find(x=>x.startsWith(pre));if(!h)return m;changed=true;return sp+h});
  return changed?out:line}
async function loop(){
  for(;;){
    if(SIM.notices.length){printTo(activeScr,SIM.notices.splice(0).join('\n')+'\n')}
    const s=cur();if(s.tmux)tmuxBar(s.host.tmux[s.tmux]);hostChip();
    const raw=await readLine(promptHTML(s));
    if(raw===null||raw===DETACHED)continue;
    if(!raw.trim())continue;
    let line=histExpand(raw);if(line!==raw)printTo(activeScr,line+'\n');
    if(history[history.length-1]!==line)history.push(line);if(history.length>500)history.shift();lsSet('hist',history.slice(-200));SIM.history=history;
    await runInteractive(s,line);
  }
}
async function runInteractive(s,line){
  const sig=mkSig();const scr=activeScr;const io=mkIO(scr);
  const p=execLine(s,line,{io,sig}).then(c=>({c}),e=>({e}));
  SIM.fg={sig,line,sess:s,p:p.then(r=>r.c??(r.e&&r.e.code)??1)};
  const r=await Promise.race([p,whenSig(sig,'stop').then(()=>({stop:true})),new Promise(res=>SIM.detachWaiters.push(()=>res({detach:true})))]);
  const fg=SIM.fg;SIM.fg=null;
  if(r.e){const e=r.e;if(e instanceof SessionExit)sessionExit(s,e.code);else if(e instanceof ExitScript){}else{printTo(scr,'simulator error: '+(e&&e.message)+'\n','t-err');console.error(e)}}
  else if(r.stop){const proc=addProc(s.host,line,{stat:'T'});const job={n:newJobNum(),pid:proc.pid,cmd:line,state:'Stopped',sig,proc,host:s.host,tmux:s.tmux,promise:fg.p};proc.job=job;SIM.jobs.push(job);
    job.promise.then(c=>{job.state='Done';rmProc(s.host,proc);if(!job.silent)SIM.notices.push(`[${job.n}]+  ${c===0?'Done':c===130?'Interrupt':c>=128?'Killed':'Exit '+c}                    ${job.cmd}`)});
    printTo(scr,`\n[${job.n}]+  Stopped                 ${line}\n`);emit({type:'stopped'})}
  emit({type:'cmd',line,host:s.host.id,node:s.node,code:r.c,argv:SIM.lastArgv||[],cwd:s.cwd});
}
function sessionExit(s,code){
  if(SIM.stack.length<=1){printTo(activeScr,"(you're on your own laptop. There's nothing to log out of here; close the panel with ✕.)\n");return}
  if(cur()!==s)return;SIM.stack.pop();
  if(s.tmux){delete s.host.tmux[s.tmux];show(mainScr);tmuxBar(null);printTo(mainScr,'[exited]\n')}
  else if(s.kind==='srun'){s.onExit&&s.onExit(code);printTo(mainScr,'exit\n')}
  else printTo(mainScr,`logout\nConnection to ${s.host.fqdn} closed.\n`);
  hostChip();emit({type:'logout',host:s.host.id});
}
function dropWifi(){
  if(SIM.stack.length<=1&&!SIM.fg){ARC_toast('Nothing to drop: you are only on your laptop.');return}
  const fg=SIM.fg;
  if(fg&&fg.sess.tmux){const t=fg.sess.host.tmux[fg.sess.tmux];if(t){const f={promise:fg.p,sig:fg.sig,line:fg.line,dropped:true};t.fg=f;fg.p.then(()=>{f.done=true})}SIM.detachWaiters.splice(0).forEach(f=>f())}
  for(const h of Object.values(SIM.hosts))for(const t of Object.values(h.tmux))if(t.fg&&!t.fg.done)t.fg.dropped=true;
  else if(fg&&fg.sess.host.id!=='laptop'){setSig(fg.sig,'kill',129)}
  for(const j of SIM.jobs)if(j.state!=='Done'&&j.host.id!=='laptop'&&!j.tmux){setSig(j.sig,'kill',129);j.silent=true}
  const closed=[];while(SIM.stack.length>1){const s=SIM.stack.pop();if(s.kind==='srun'&&s.job){s.job.state='CANCELLED';s.job.exit='0:1';s.job.end=Date.now();s.job.elapsed=Math.round((s.job.end-s.job.start)/1000)}if(!s.tmux)closed.push(s.host.fqdn)}
  show(mainScr);tmuxBar(null);printTo(mainScr,`\nclient_loop: send disconnect: Broken pipe\n${[...new Set(closed)].map(h=>`Connection to ${h} closed by remote host.`).join('\n')}\n(Wi-Fi dropped. Programs running in a plain ssh shell were killed. tmux sessions keep running on the server.)\n`,'t-warn');
  if(reading){const r=reading;reading=null;inputRow.classList.add('busy');r.res(DETACHED)}
  hostChip();emit({type:'drop'});
}
const ARC_toast=t=>window.ARC?ARC.toast(t):0;

/* ---------- keyboard ---------- */
function completeWord(){
  const v=inp.value,c=inp.selectionStart??v.length;const before=v.slice(0,c);const m=before.match(/(\S*)$/);const word=m[1];const first=/^\s*\S*$/.test(before);
  const s=cur();let cands=[];
  if(reading&&!reading.hist&&!/\$/.test(reading.promptHtml)&&!reading.promptHtml.includes('sftp'))return;
  if(first&&!word.includes('/')){cands=[...new Set([...Object.keys(CMDS).filter(k=>!CMDS[k].where||CMDS[k].where(s)),...Object.keys(s.aliases)])].filter(k=>k.startsWith(word)).sort()}
  else{const i=word.lastIndexOf('/');const dirPart=i>=0?word.slice(0,i+1):'';const pre=i>=0?word.slice(i+1):word;
    const r=walk(s.host,absPath(s,(dirPart||'.').replace(/^~(?=\/|$)/,s.host.home)));if(r.node&&r.node.t==='d'&&can(r.node,USER,4))cands=Object.keys(r.node.kids).filter(k=>k.startsWith(pre)&&(pre.startsWith('.')||k[0]!=='.')).sort().map(k=>{const n=r.node.kids[k];const isD=n.t==='d'||(n.t==='l'&&walk(s.host,absPath(s,(dirPart||'')+k)).node?.t==='d');return dirPart+k+(isD?'/':'')})}
  if(!cands.length)return;
  if(cands.length===1){const add=cands[0]+(cands[0].endsWith('/')?'':' ');inp.value=before.slice(0,before.length-word.length)+add.replace(/ /g,(x,k)=>k<add.length-1?'\\ ':x)+v.slice(c);return}
  let cp=cands[0];for(const x of cands)while(!x.startsWith(cp))cp=cp.slice(0,-1);
  if(cp.length>word.length){inp.value=before.slice(0,before.length-word.length)+cp+v.slice(c);return}
  const now=Date.now();if(now-lastTab<700){printHTML(activeScr,(reading?reading.promptHtml:'')+escH(inp.value)+'\n');printTo(activeScr,cands.map(x=>x.split('/').filter(Boolean).pop()+(x.endsWith('/')?'/':'')).join('  ')+'\n')}lastTab=now;
}
function interrupt(){
  if(SIM.edOpen)return;
  if(reading){if(askReject){const rj=askReject;askReject=null;const r=reading;reading=null;printHTML(activeScr,r.promptHtml+'^C\n');inputRow.classList.add('busy');rj(new Interrupt(130));return}
    const r=reading;reading=null;printHTML(activeScr,r.promptHtml+escH(inp.value)+'^C\n');inp.value='';r.res(null);return}
  typeahead.length=0;inp.value='';
  const tgt=SIM.fgJob?SIM.fgJob.sig:SIM.fg?SIM.fg.sig:null;if(tgt){printTo(activeScr,'^C\n');setSig(tgt,'kill',130)}
}
function suspend(){if(reading)return;const tgt=SIM.fgJob?SIM.fgJob.sig:SIM.fg?SIM.fg.sig:null;if(tgt){printTo(activeScr,'^Z');setSig(tgt,'stop')}}
function onKey(e){
  if(SIM.edOpen)return;
  const k=e.key;
  if(prefixB){prefixB=false;$('#lab-tmux').classList.remove('pfx');e.preventDefault();if(k==='d'){if(!tmuxDetach(false))printTo(activeScr,'');}return}
  if(e.ctrlKey&&!e.altKey&&!e.metaKey){const l=k.toLowerCase();
    if(l==='c'&&!(inp.selectionEnd>inp.selectionStart)){e.preventDefault();interrupt();return}
    if(l==='z'){e.preventDefault();suspend();return}
    if(l==='l'){e.preventDefault();activeScr.out.innerHTML='';return}
    if(l==='b'){const s=cur();if(s&&s.tmux||(SIM.fg&&SIM.fg.sess.tmux)){e.preventDefault();prefixB=true;$('#lab-tmux').classList.add('pfx')}return}
    if(l==='d'&&reading&&!inp.value){e.preventDefault();if(reading.hist&&/\$/.test(reading.promptHtml)){finishRead('exit')}else if(askReject){interrupt()}return}
    if(l==='u'){e.preventDefault();inp.value=inp.value.slice(inp.selectionStart);inp.setSelectionRange(0,0);return}
    if(l==='a'){e.preventDefault();inp.setSelectionRange(0,0);return}
    if(l==='e'){e.preventDefault();inp.setSelectionRange(inp.value.length,inp.value.length);return}
    if(l==='w'){e.preventDefault();const c=inp.selectionStart;const b=inp.value.slice(0,c).replace(/\S+\s*$/,'');inp.value=b+inp.value.slice(c);inp.setSelectionRange(b.length,b.length);return}
  }
  if(!reading){if(k==='Enter'&&e.target===inp){e.preventDefault();typeahead.push(inp.value);inp.value=''}return}
  if(k==='Enter'){e.preventDefault();finishRead(inp.value);return}
  if(k==='Tab'){e.preventDefault();completeWord();return}
  if(reading.hist&&(k==='ArrowUp'||k==='ArrowDown')){e.preventDefault();if(k==='ArrowUp'&&hIdx>0)hIdx--;else if(k==='ArrowDown'&&hIdx<history.length)hIdx++;inp.value=history[hIdx]??'';requestAnimationFrame(()=>inp.setSelectionRange(inp.value.length,inp.value.length));return}
}

/* ---------- editor (vim / nano) ---------- */
function openEditor(name,content,prog,save){
  return new Promise(res=>{
    const ed=$('#lab-editor'),ta=$('#ed-text'),cmd=$('#ed-cmd'),st=$('#ed-status'),hd=$('#ed-head');
    const vim=prog!=='nano'&&prog!=='emacs';let mode=vim?'NORMAL':'INSERT',saved=content,last='',yank='';
    ta.value=content;ed.hidden=false;SIM.edOpen=true;ta.readOnly=vim;cmd.value='';cmd.hidden=true;
    hd.innerHTML=vim?`<b>vim</b> ${escH(name)} <span class="ed-help">i = insert · Esc = normal · :w save · :q quit · :wq save+quit · :q! quit without saving · dd yy p x u gg G</span>`:`<b>GNU nano</b> ${escH(name)} <span class="ed-help">^O save · ^X exit</span>`;
    const status=t=>{st.textContent=t||(vim?(mode==='INSERT'?'-- INSERT --':'')+`   "${name}" ${ta.value.split('\n').length}L`:'')};status(content?'':`"${name}" [New]`);
    const doSave=()=>{const err=save(ta.value);if(err){status(err);return false}saved=ta.value;status(`"${name}" ${ta.value.split('\n').length}L, ${ta.value.length}B written`);return true};
    const close=()=>{ed.hidden=true;SIM.edOpen=false;ta.onkeydown=null;cmd.onkeydown=null;res();focusIn()};
    const lineBounds=()=>{const v=ta.value,p=ta.selectionStart;const a=v.lastIndexOf('\n',p-1)+1;let b=v.indexOf('\n',p);if(b<0)b=v.length;return [a,b]};
    const setMode=m=>{mode=m;ta.readOnly=m!=='INSERT';status()};
    const runCmd=c=>{c=c.trim();
      if(c==='w'||c==='w!'){doSave();return}
      if(c==='wq'||c==='x'||c==='wq!'){if(doSave())close();return}
      if(c==='q'){if(ta.value!==saved){status('E37: No write since last change (add ! to override)');return}close();return}
      if(c==='q!'){close();return}
      if(/^\d+$/.test(c)){const ls=ta.value.split('\n');const n=Math.min(+c,ls.length);const pos=ls.slice(0,n-1).join('\n').length+(n>1?1:0);ta.setSelectionRange(pos,pos);ta.blur();ta.focus();return}
      const sm=c.match(/^(%|\d+,\d+)?s\/((?:\\\/|[^/])*)\/((?:\\\/|[^/])*)\/([gci]*)$/);
      if(sm){try{const re=new RegExp(toJsRe(sm[2].replace(/\\\//g,'/'),false),sm[4].includes('g')?'g':'');const rep=sm[3].replace(/\\\//g,'/').replace(/&/g,'$&').replace(/\\(\d)/g,'$$$1');let ls=ta.value.split('\n');
        let [a,b]=sm[1]==='%'?[1,ls.length]:sm[1]?sm[1].split(',').map(Number):(()=>{const p=ta.value.slice(0,ta.selectionStart).split('\n').length;return [p,p]})();let n=0;
        ls=ls.map((l,i)=>i+1>=a&&i+1<=b?l.replace(re,(...m)=>{n++;return m[0].replace(new RegExp(re.source),rep)}):l);ta.value=ls.join('\n');status(n?`${n} substitution${n>1?'s':''}`:`E486: Pattern not found: ${sm[2]}`)}catch(e){status('E486: bad pattern')}return}
      const gm=c.match(/^(g|v|g!)\/(.*)\/d$/);if(gm){const re=new RegExp(toJsRe(gm[2],false));ta.value=ta.value.split('\n').filter(l=>gm[1]==='g'?!re.test(l):re.test(l)).join('\n');status();return}
      if(/^set\s/.test(c)){status();return}
      status(`E492: Not an editor command: ${c}`)};
    ta.onkeydown=e=>{
      if(!vim){if(e.ctrlKey&&e.key.toLowerCase()==='o'){e.preventDefault();doSave();return}
        if(e.ctrlKey&&e.key.toLowerCase()==='x'){e.preventDefault();if(ta.value===saved){close();return}status('Save modified buffer?  Y Yes   N No');ta.readOnly=true;
          const once=ev=>{ev.preventDefault();const k=ev.key.toLowerCase();if(k==='y'){ta.removeEventListener('keydown',once,true);if(doSave())close()}else if(k==='n'){ta.removeEventListener('keydown',once,true);close()}else if(ev.ctrlKey&&k==='c'){ta.removeEventListener('keydown',once,true);ta.readOnly=false;status('')}};ta.addEventListener('keydown',once,true)}
        return}
      if(e.key==='Escape'){e.preventDefault();setMode('NORMAL');return}
      if(mode==='INSERT'){if(e.key==='Tab'){e.preventDefault();ta.setRangeText('    ',ta.selectionStart,ta.selectionEnd,'end')}return}
      if(e.ctrlKey||e.metaKey)return;
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(e.key))return;
      e.preventDefault();const k=e.key;const v=ta.value;const p=ta.selectionStart;
      if(k===':'||(k===';'&&e.shiftKey)){cmd.hidden=false;cmd.value='';cmd.focus();return}
      if(k==='i'){setMode('INSERT');return}
      if(k==='a'){ta.setSelectionRange(p+1,p+1);setMode('INSERT');return}
      if(k==='A'){const [,b]=lineBounds();ta.setSelectionRange(b,b);setMode('INSERT');return}
      if(k==='I'){const [a]=lineBounds();ta.setSelectionRange(a,a);setMode('INSERT');return}
      if(k==='o'||k==='O'){const [a,b]=lineBounds();ta.readOnly=false;if(k==='o'){ta.setRangeText('\n',b,b,'end')}else{ta.setRangeText('\n',a,a,'start');ta.setSelectionRange(a,a)}setMode('INSERT');return}
      if(k==='x'){ta.readOnly=false;ta.setRangeText('',p,p+1,'start');ta.readOnly=true;return}
      if(k==='h'){ta.setSelectionRange(Math.max(0,p-1),Math.max(0,p-1));return}if(k==='l'){ta.setSelectionRange(p+1,p+1);return}
      if(k==='j'||k==='k'){const [a,b]=lineBounds();const col=p-a;let np;if(k==='j'){if(b>=v.length)return;const nb=v.indexOf('\n',b+1);np=Math.min(b+1+col,nb<0?v.length:nb)}else{if(a===0)return;const pa=v.lastIndexOf('\n',a-2)+1;np=Math.min(pa+col,a-1)}ta.setSelectionRange(np,np);return}
      if(k==='0'){const [a]=lineBounds();ta.setSelectionRange(a,a);return}if(k==='$'){const [,b]=lineBounds();ta.setSelectionRange(b,b);return}
      if(k==='G'){ta.setSelectionRange(v.length,v.length);return}
      if(k==='g'&&last==='g'){ta.setSelectionRange(0,0);last='';return}
      if(k==='d'&&last==='d'){const [a,b]=lineBounds();yank=v.slice(a,b)+'\n';ta.value=v.slice(0,a)+v.slice(Math.min(v.length,b+1));ta.setSelectionRange(a,a);last='';status();return}
      if(k==='y'&&last==='y'){const [a,b]=lineBounds();yank=v.slice(a,b)+'\n';last='';status('1 line yanked');return}
      if(k==='p'&&yank){const [,b]=lineBounds();ta.value=v.slice(0,b)+'\n'+yank.replace(/\n$/,'')+v.slice(b);ta.setSelectionRange(b+1,b+1);return}
      if(k==='u'){status('(simulator: undo is not available in this mini vim)');return}
      last=k;};
    cmd.onkeydown=e=>{if(e.key==='Escape'){cmd.hidden=true;ta.focus();return}if(e.key==='Enter'){e.preventDefault();const c=cmd.value.replace(/^:/,'');cmd.hidden=true;if(!ed.hidden)ta.focus();runCmd(c)}};
    const btns=$('#ed-btns');btns.innerHTML=vim?['i','Esc',':w',':wq',':q!'].map(b=>`<button data-b="${b}">${b}</button>`).join(''):['^O Save','^X Exit'].map(b=>`<button data-b="${b}">${b}</button>`).join('');
    btns.onclick=e=>{const b=e.target.closest('button')?.dataset.b;if(!b)return;
      if(b==='i'){setMode('INSERT');ta.focus();return}if(b==='Esc'){setMode('NORMAL');ta.focus();return}
      if(b.startsWith(':')){runCmd(b.slice(1));if(!ed.hidden)ta.focus();return}
      if(b==='^O Save'){doSave();ta.focus();return}if(b==='^X Exit'){ta.dispatchEvent(new KeyboardEvent('keydown',{key:'x',ctrlKey:true,bubbles:true}));return}};
    setTimeout(()=>{ta.focus();ta.setSelectionRange(0,0)},30);
  });
}

/* ---------- missions ---------- */
const MS={};const msState=lsGet('ms')||{};const flags={};const saved=new Set();
const flagsOf=line=>(line.match(/(?:^|\s)-([a-zA-Z]+)/g)||[]).join('');
const MISSIONS=[
 ['Warm-up on your laptop',[
  ['pwd','Print the directory you are in','pwd',e=>e.type==='cmd'&&/^\s*pwd\s*$/.test(e.line)],
  ['ltr','Show linux-lab/exp07/raw/instrument_a with the newest file at the bottom','ls -ltr linux-lab/exp07/raw/instrument_a',e=>e.type==='cmd'&&/^\s*ls\b/.test(e.line)&&['l','t','r'].every(c=>flagsOf(e.line).includes(c))&&!e.code],
  ['cdback','Jump back to the previous directory','cd -',e=>e.type==='cmd'&&/^\s*cd\s+-\s*$/.test(e.line)],
  ['brace','Make raw, processed, figures and logs folders in ONE mkdir command','mkdir -p linux-lab/sandbox/exp10/{raw,processed,figures,logs}',e=>e.type==='cmd'&&/mkdir\s+-p\s+\S*\{[^}]*,[^}]*\}/.test(e.line)&&!e.code],
  ['quote','Copy the file "my results.csv" (it has a space) into another folder','cp "linux-lab/sandbox/my results.csv" linux-lab/sandbox/exp10/',e=>e.type==='cmd'&&/^\s*cp\b/.test(e.line)&&/(["'][^"']*my results\.csv|my\\ results\.csv)/.test(e.line)&&!e.code],
  ['glob','Preview a wildcard with echo before using it (e.g. in linux-lab/globlab)','echo sample01[0-9].txt',e=>e.type==='cmd'&&/^\s*echo\s+[^|>]*[*?[]/.test(e.line)]]],
 ['Files & permissions',[
  ['wc','Count the lines of linux-lab/inspect/measurements.csv (how many data rows?)','wc -l linux-lab/inspect/measurements.csv',e=>e.type==='cmd'&&/\bwc\s+-l\b[^|]*measurements\.csv/.test(e.line)&&!e.code],
  ['file','Find out what linux-lab/inspect/unknown_blob really is','file linux-lab/inspect/unknown_blob',e=>e.type==='cmd'&&/\bfile\b.*unknown_blob/.test(e.line)],
  ['crlf','Reveal the hidden ^M characters in windows_export.csv','cat -A linux-lab/inspect/windows_export.csv',e=>e.type==='cmd'&&/\bcat\s+-A\b.*windows/.test(e.line)],
  ['runsh','Make linux-lab/permlab/analyse.sh executable, then run it with ./','chmod u+x analyse.sh   then   ./analyse.sh',e=>e.type==='cmd'&&/(^|[;&|]\s*)\s*\S*\/analyse\.sh\b/.test(e.line)&&!/^\s*(chmod|ls|cat|bash|sh)\b/.test(e.line)&&!e.code],
  ['key600','Give permlab/id_demo the permissions SSH demands for a private key','chmod 600 linux-lab/permlab/id_demo',()=>{const r=walk(SIM.hosts.laptop,SIM.hosts.laptop.home+'/linux-lab/permlab/id_demo');return r.node&&(r.node.m&0o777)===0o600}],
  ['find','Find every .log file under linux-lab/findlab (quote the pattern!)','find linux-lab/findlab -name "*.log"',e=>e.type==='cmd'&&/\bfind\b.*-i?name\s+["']\*\.log["']/.test(e.line)&&!e.code],
  ['du','Rank the folders in linux-lab/findlab by size','du -sh linux-lab/findlab/* | sort -h',e=>e.type==='cmd'&&/\bdu\b.*\|\s*sort\s+-\w*h/.test(e.line)],
  ['tar','Create a .tar.gz of a folder, then list it without extracting','tar -czf exp07.tar.gz exp07/   then   tar -tzf exp07.tar.gz',e=>{if(e.type==='cmd'&&/\btar\s+-?\w*c\w*z|\btar\s+-?\w*z\w*c/.test(e.line)&&!e.code)flags.tarc=1;return e.type==='cmd'&&flags.tarc&&/\btar\s+-?\w*t/.test(e.line)&&!e.code}]]],
 ['Text processing',[
  ['redir','Send stdout AND stderr of a command into one file','ls nosuch . > all.txt 2>&1',e=>e.type==='cmd'&&(/>\s*\S+\s+2>&1/.test(e.line)||/&>\s*\S/.test(e.line))],
  ['grepc','Count matching lines with grep -c (no pipe needed)','grep -c ERROR linux-lab/exp07/logs/job.log',e=>e.type==='cmd'&&/\bgrep\b/.test(e.line)&&/(^|\s)-\w*c/.test(e.line)&&!/\|/.test(e.line)&&e.code!==2],
  ['freq','Build the universal frequency counter: sort | uniq -c | sort -rn','cut -d, -f6 linux-lab2/measurements.csv | sort | uniq -c | sort -rn',e=>e.type==='cmd'&&/sort[^|]*\|\s*uniq\s+-c\s*\|\s*sort\s+-(rn|nr)/.test(e.line)&&!e.code],
  ['awkmean','Compute a column mean with awk using an END block','awk -F, \'NR>1 {s+=$5; n++} END {print s/n}\' linux-lab2/measurements.csv',e=>e.type==='cmd'&&/\bawk\b.*END\s*\{/.test(e.line)&&!e.code],
  ['sedn','Print only lines 2 to 4 of a file with sed','sed -n \'2,4p\' linux-lab2/measurements.csv',e=>e.type==='cmd'&&/\bsed\s+-n\s+["']?\d+,\d+p/.test(e.line)&&!e.code],
  ['cut','Pull two columns out of a CSV with cut','cut -d, -f2,5 linux-lab2/measurements.csv | head',e=>e.type==='cmd'&&/\bcut\b.*-d.*-f|\bcut\b.*-f.*-d/.test(e.line)&&!e.code]]],
 ['Processes',[
  ['bg','Start sleep 120 in the background with &, then list your jobs','sleep 120 &   then   jobs',e=>{if(e.type==='bg'&&/sleep/.test(e.cmd))flags.bg=1;return e.type==='cmd'&&flags.bg&&/^\s*jobs\b/.test(e.line)}],
  ['ctrlz','Pause a running sleep 300 with Ctrl-Z, then continue it with bg','sleep 300   (Ctrl-Z)   bg',e=>{if(e.type==='stopped')flags.z=1;return e.type==='bg-resume'&&flags.z}],
  ['kill9','A runaway python3 is eating 99% CPU on your laptop. Find its PID and stop it (plain kill is ignored)','ps -u mf9i   then   kill PID   then   kill -9 PID',e=>e.type==='kill'&&e.stubborn&&e.sig===9]]],
 ['Remote: herschel',[
  ['sshH','SSH into herschel-nfs (any password works here)','ssh mf9i@herschel-nfs.cs.mtsu.edu',e=>e.type==='login'&&e.host==='herschel'],
  ['quota','On herschel, check your quota','quota -s',e=>e.type==='cmd'&&e.host==='herschel'&&/\bquota\b/.test(e.line)&&!e.code],
  ['tmux','Start a named tmux session, detach with Ctrl-b d, then reattach','tmux new -s analysis   (Ctrl-b d)   tmux attach -t analysis',e=>{if(e.type==='tmux-detach')flags.td=1;return e.type==='tmux-attach'&&flags.td}],
  ['wifi','Inside tmux on herschel, run project/analysis.py, press "Drop Wi-Fi", reconnect and attach: it is still running','tmux new -s run → python3 project/analysis.py → Drop Wi-Fi → ssh … → tmux attach',e=>e.type==='tmux-survived'],
  ['scpUp','From your laptop, scp a file to your home on babbage','echo "Hello" > hello.txt; scp hello.txt mf9i@babbage.mtsu.edu:~/',e=>e.type==='copy'&&e.via==='scp'&&e.from==='laptop'&&e.to!=='laptop'],
  ['scpDown','From your laptop, scp a file or folder from herschel down to the laptop','scp -r mf9i@herschel-nfs.cs.mtsu.edu:~/data .',e=>e.type==='copy'&&e.via==='scp'&&e.from!=='laptop'&&e.to==='laptop'],
  ['sftp','Use sftp to put or get a file','sftp mf9i@babbage.mtsu.edu   then   put hello.txt',e=>e.type==='sftp']]],
 ['Cluster: babbage',[
  ['sshB','SSH into babbage','ssh mf9i@babbage.mtsu.edu',e=>e.type==='login'&&e.host==='babbage'],
  ['sinfo','List the partitions with sinfo','sinfo',e=>e.type==='sinfo'],
  ['module','Find bwa with module avail, then load it','module avail 2>&1 | grep -i bwa   then   module load bwa',e=>e.type==='module-load'],
  ['submit','Write a job script with vim or nano, then submit it with sbatch','vim hello.slurm   (i … Esc :wq)   sbatch hello.slurm',e=>{if(e.type==='saved'&&e.host==='babbage')saved.add(e.path);return e.type==='sbatch'&&saved.has(e.scriptPath)}],
  ['squeue','Watch your own jobs in the queue','squeue -u $USER',e=>e.type==='squeue'&&e.u===USER],
  ['sacct','Prove a job worked: sacct showing State and ExitCode for a COMPLETED job','sacct -j JOBID --format=JobID,State,ExitCode,Elapsed,MaxRSS',e=>e.type==='sacct'&&e.fmt&&e.states.includes('COMPLETED')],
  ['array','Submit a job array with a concurrency limit, e.g. --array=1-10%3','sbatch --array=1-10%3 process.slurm',e=>e.type==='sbatch'&&e.array&&isFinite(e.limit)],
  ['scancel','Cancel one of your jobs','sbatch scripts/slow.slurm   then   scancel JOBID',e=>e.type==='scancel'&&e.n>0],
  ['timeout','Run scripts/slow.slurm (cd scripts first) and see it end in TIMEOUT','cd scripts; sbatch slow.slurm   …   sacct -j JOBID',e=>e.type==='jobdone'&&e.job.state==='TIMEOUT'],
  ['oom','Run scripts/oom_test.slurm (cd scripts first), see OUT_OF_MEMORY, raise --mem and get COMPLETED','cd scripts; sbatch oom_test.slurm … vim oom_test.slurm (--mem=8G) … sbatch again',e=>{if(e.type==='jobdone'&&e.job.state==='OUT_OF_MEMORY')flags.oom=1;return e.type==='jobdone'&&flags.oom&&e.job.state==='COMPLETED'&&/big_matrix/.test(e.job.script)}],
  ['srun','Get an interactive shell on a compute node','srun --cpus-per-task=4 --mem=16G --time=01:00:00 --pty bash',e=>e.type==='srun'],
  ['gpu','Get onto a GPU node and run nvidia-smi','srun --partition=research-gpu --gpus=1 --time=01:00:00 --pty bash   then   nvidia-smi',e=>e.type==='cmd'&&/nvidia-smi/.test(e.line)&&e.code===0]]]
];
const ALL=MISSIONS.flatMap(([,ms])=>ms);
function emit(ev){
  SIM.events.push(ev);if(SIM.events.length>200)SIM.events.shift();
  for(const [id,txt,,test] of ALL){if(msState[id])continue;let ok=false;try{ok=!!test(ev)}catch(e){}
    if(ok){msState[id]=Date.now();lsSet('ms',msState);if(window.ARC){ARC.gain(20,true);ARC.toast('Mission complete: '+txt.split('(')[0].slice(0,48))}renderMissions()}}
}
SIM.emit=emit;
function renderMissions(){const box=$('#lab-missions');const done=ALL.filter(m=>msState[m[0]]).length;$('#lab-mis-n').textContent=`${done}/${ALL.length}`;
  box.innerHTML=`<div class="ms-top"><b>Missions</b><span>${done} of ${ALL.length} done · they check themselves as you type</span></div>`+MISSIONS.map(([g,ms])=>`<div class="ms-g"><div class="ms-gh">${escH(g)}</div>${ms.map(([id,t,h])=>`<div class="ms ${msState[id]?'ok':''}"><span class="ms-dot" aria-hidden="true">${msState[id]?'✓':''}</span><div><div>${escH(t)}</div><button class="ms-h" data-h="${escH(h)}">hint</button><code class="ms-code" hidden>${escH(h)}</code></div></div>`).join('')}</div>`).join('');
  box.querySelectorAll('.ms-h').forEach(b=>b.onclick=()=>{const c=b.nextElementSibling;c.hidden=!c.hidden;b.textContent=c.hidden?'hint':'hide'});
  box.querySelectorAll('.ms-code').forEach(c=>c.onclick=()=>{if(reading&&reading.hist){inp.value=c.textContent.split('   ')[0];focusIn()}})}

/* ---------- open / close / dock ---------- */
const wide=matchMedia('(min-width: 1560px)');
function setOpen(o,focus){panel.hidden=!o;fab.hidden=o;document.documentElement.classList.toggle('lab-open',o);lsSet('open',o);if(o){scrollEnd();if(focus)setTimeout(focusIn,40)}}
window.LAB_TYPE=t=>{setOpen(true,true);if(reading&&reading.hist){inp.value=t;setTimeout(()=>{focusIn();inp.setSelectionRange(t.length,t.length)},50)}else ARC_toast('The terminal is busy: finish or Ctrl-C the current command first')};
window.LAB_OPEN=f=>{setOpen(true,true);if(f&&!wide.matches)panel.scrollIntoView?.()};
function init(){
  seedWorld();
  inputRow=document.createElement('div');inputRow.className='ln busy';inputRow.innerHTML='<span class="ps"></span><input id="lab-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Terminal input">';
  promptEl=inputRow.querySelector('.ps');inp=inputRow.querySelector('input');
  mainScr=mkScreen();show(mainScr);
  printTo(mainScr,`Linux Lab · a simulated Linux terminal for COMS 6100\nYour laptop, herschel-nfs and babbage are simulated in your browser. Nothing here touches a real server.\nAny password works for ssh/scp/sftp. Never type your real password into a practice tool.\nType help for commands, or open Missions above.\n\n`,'t-dim');
  history=lsGet('hist')||[];SIM.history=history;
  panel.addEventListener('keydown',onKey);
  screenWrap.addEventListener('mouseup',()=>{if(!window.getSelection().toString())focusIn()});
  $('#lab-close').onclick=()=>setOpen(false);fab.onclick=()=>setOpen(true,true);
  $('#lab-mis').onclick=()=>{const b=$('#lab-missions');b.hidden=!b.hidden;$('#lab-mis').setAttribute('aria-pressed',!b.hidden)};
  $('#lab-drop').onclick=()=>{dropWifi();focusIn()};
  const rs=$('#lab-reset');rs.onclick=()=>{if(!rs.dataset.arm){rs.dataset.arm=1;rs.textContent='Click again to reset files';setTimeout(()=>{delete rs.dataset.arm;rs.textContent='Reset'},3000);return}
    delete rs.dataset.arm;rs.textContent='Reset';if(SIM.fg)setSig(SIM.fg.sig,'kill');seedWorld();screenWrap.innerHTML='';mainScr=mkScreen();show(mainScr);tmuxBar(null);printTo(mainScr,'(lab reset: all three machines are back to their starting files)\n','t-dim');if(reading){const r=reading;reading=null;r.res(DETACHED)}focusIn()};
  document.querySelectorAll('#lab-keys button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;focusIn();
    if(k==='tab')completeWord();else if(k==='up'||k==='down'){onKey(new KeyboardEvent('keydown',{key:k==='up'?'ArrowUp':'ArrowDown'}))}else if(k==='cc')interrupt();else if(k==='cz')suspend();else if(k==='bd'){tmuxDetach(false)}else if(k==='esc'){}});
  renderMissions();
  const o=lsGet('open');setOpen(o===null?wide.matches:o,false);
  loop();
}
init();
})();
