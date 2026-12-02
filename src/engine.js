/* ============ ENGINE ============ */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const view=$('#view');
const KEY='coms6100-arcade-v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}};
const S=Object.assign({xp:0,right:{},missed:{},streak:0,best:0,sound:true,solved:{}},load()||{});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

/* ---------- helpers ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const inl=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(a,n)=>shuffle(a).slice(0,n);
function md(src){
  const out=[];const parts=src.split(/^```.*$/m);
  parts.forEach((p,i)=>{
    if(i%2){out.push('<pre class="code"><code>'+esc(p.replace(/^\n+|\n+$/g,''))+'</code></pre>');return}
    let list=null,table=null,para=[],ol=false;
    const flush=()=>{
      if(para.length){out.push('<p>'+para.map(inl).join(' ')+'</p>');para=[]}
      if(list){const t=ol?'ol':'ul';out.push(`<${t}>`+list.map(x=>'<li>'+inl(x)+'</li>').join('')+`</${t}>`);list=null}
      if(table){const [hd,...rows]=table;out.push('<div class="tbl"><table><thead><tr>'+hd.map(c=>'<th>'+inl(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+inl(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');table=null}
    };
    for(const raw of p.split('\n')){
      const l=raw.trim();
      if(!l){flush();continue}
      if(l.startsWith('## ')){flush();out.push('<h3>'+inl(l.slice(3))+'</h3>');continue}
      if(l.startsWith('> ')){flush();out.push('<div class="tip">'+inl(l.slice(2))+'</div>');continue}
      const li=l.match(/^(- |\d+\. )(.*)$/);
      if(li){const o=li[1]!=='- ';if(para.length||table||(list&&ol!==o))flush();ol=o;(list=list||[]).push(li[2]);continue}
      if(l.startsWith('|')){
        const cells=l.replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'));
        if(cells.every(c=>/^:?-+:?$/.test(c)))continue;
        if(!table){flush();table=[]}table.push(cells);continue}
      if(list||table)flush();para.push(l);
    }
    flush();
  });
  return out.join('');
}
const norm=s=>String(s).trim().replace(/^\$\s+/,'').replace(/^>>>\s*/,'').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/'/g,'"')
  .replace(/\s+/g,' ').replace(/\s*;\s*$/,'').replace(/\s*([|=,()\[\]{}:+<>&])\s*/g,'$1');

/* ---------- icons ---------- */
const P='fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const I={
 terminal:`<svg viewBox="0 0 24 24" ${P}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 9 3 3-3 3M12 15h6"/></svg>`,
 folder:`<svg viewBox="0 0 24 24" ${P}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v4M10 13h4"/></svg>`,
 lock:`<svg viewBox="0 0 24 24" ${P}><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.3"/></svg>`,
 pipe:`<svg viewBox="0 0 24 24" ${P}><path d="M3 6h5v12H3zM16 6h5v12h-5zM8 12h8"/><path d="m13 9 3 3-3 3"/></svg>`,
 scissors:`<svg viewBox="0 0 24 24" ${P}><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>`,
 plug:`<svg viewBox="0 0 24 24" ${P}><path d="M5 12h4M15 12h4M9 8h6v8H9z"/><path d="M12 4v4M12 16v4"/></svg>`,
 server:`<svg viewBox="0 0 24 24" ${P}><rect x="3" y="3" width="18" height="7" rx="1.5"/><rect x="3" y="14" width="18" height="7" rx="1.5"/><path d="M7 6.5h.01M7 17.5h.01M11 6.5h6M11 17.5h6"/></svg>`,
 keyboard:`<svg viewBox="0 0 24 24" ${P}><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>`,
 doc:`<svg viewBox="0 0 24 24" ${P}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>`,
 wrench:`<svg viewBox="0 0 24 24" ${P}><path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L4.3 12.3a4 4 0 0 1 5-5z" transform="scale(.9) translate(1 1)"/></svg>`,
 code:`<svg viewBox="0 0 24 24" ${P}><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>`,
 grid:`<svg viewBox="0 0 24 24" ${P}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>`,
 chart:`<svg viewBox="0 0 24 24" ${P}><path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/></svg>`,
 fit:`<svg viewBox="0 0 24 24" ${P}><path d="M3 21 21 4"/><circle cx="6" cy="15" r="1.2"/><circle cx="10" cy="10" r="1.2"/><circle cx="14" cy="11" r="1.2"/><circle cx="17" cy="5" r="1.2"/><circle cx="8" cy="17" r="1.2"/></svg>`,
 table:`<svg viewBox="0 0 24 24" ${P}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/></svg>`,
 dice:`<svg viewBox="0 0 24 24" ${P}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></svg>`,
 forge:`<svg viewBox="0 0 24 24" ${P}><path d="M4 18h16M6 18v-3h12v3M8 15V9h8v6M12 9V4M9 6l3-2 3 2"/></svg>`,
 pen:`<svg viewBox="0 0 24 24" ${P}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`,
 target:`<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>`,
 skull:`<svg viewBox="0 0 24 24" ${P}><path d="M12 3a8 8 0 0 0-5 14.2V20h10v-2.8A8 8 0 0 0 12 3z"/><circle cx="9" cy="11" r="1.5"/><circle cx="15" cy="11" r="1.5"/><path d="M10 20v-2M14 20v-2"/></svg>`,
 redo:`<svg viewBox="0 0 24 24" ${P}><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
 book:`<svg viewBox="0 0 24 24" ${P}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>`,
 cards:`<svg viewBox="0 0 24 24" ${P}><rect x="6" y="3" width="14" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/></svg>`,
 check:`<svg viewBox="0 0 24 24" ${P}><path d="m5 12 5 5L20 7"/></svg>`,
 link:`<svg viewBox="0 0 24 24" ${P}><path d="M9 15 15 9"/><path d="M11 6l1-1a4 4 0 0 1 6 6l-1 1M13 18l-1 1a4 4 0 0 1-6-6l1-1"/></svg>`,
 flame:`<svg viewBox="0 0 24 24" ${P}><path d="M12 22c4 0 7-2.7 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4.3 3 7 7 7z"/></svg>`,
 bolt:`<svg viewBox="0 0 24 24" ${P}><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`,
 sound:`<svg viewBox="0 0 24 24" ${P}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>`,
 mute:`<svg viewBox="0 0 24 24" ${P}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 5M21 9l-5 5"/></svg>`,
 heart:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21z"/></svg>`,
 back:`<svg viewBox="0 0 24 24" ${P} width="18" height="18"><path d="M15 18l-6-6 6-6"/></svg>`,
 arrow:`<svg viewBox="0 0 24 24" ${P}><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
 eye:`<svg viewBox="0 0 24 24" ${P}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`,
 bulb:`<svg viewBox="0 0 24 24" ${P}><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z"/></svg>`
};

/* ---------- sound + confetti + toast ---------- */
let AC=null;
function beep(ok){ if(!S.sound)return; try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  const notes=ok?[660,880]:[220,165];notes.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ok?'triangle':'square';o.frequency.value=f;
  g.gain.setValueAtTime(.0001,AC.currentTime+i*.09);g.gain.exponentialRampToValueAtTime(ok?.12:.05,AC.currentTime+i*.09+.01);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+i*.09+.16);
  o.connect(g).connect(AC.destination);o.start(AC.currentTime+i*.09);o.stop(AC.currentTime+i*.09+.18)})}catch(e){} }
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1700)}
function confetti(){ if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const c=$('#confetti'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;
  const cs=getComputedStyle(document.documentElement);const cols=['--amber','--teal','--ok','--bad'].map(v=>cs.getPropertyValue(v).trim());
  const ps=Array.from({length:120},()=>({x:innerWidth/2,y:innerHeight/3,vx:(Math.random()-.5)*14,vy:Math.random()*-12-3,r:Math.random()*6+3,c:cols[Math.random()*4|0],a:Math.random()*6}));
  let n=0;(function f(){x.clearRect(0,0,c.width,c.height);ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.a+=.2;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);x.restore()});
  if(++n<110)requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height)})() }

/* ---------- ranks (job states) ---------- */
const RANKS=[[0,'PENDING','PD'],[250,'CONFIGURING','CF'],[700,'RUNNING','R'],[1400,'COMPLETING','CG'],[2400,'COMPLETED','CD']];
const rankOf=xp=>{let r=RANKS[0];for(const k of RANKS)if(xp>=k[0])r=k;return r};
function hud(){
  const r=rankOf(S.xp),nx=RANKS.find(k=>k[0]>S.xp);
  $('#hud').innerHTML=`<span class="pill state" title="Your rank is a Slurm job state">${r[1]}</span>
  <span class="pill" title="XP${nx?` — ${nx[0]-S.xp} to ${nx[1]}`:''}">${I.bolt}<b>${S.xp}</b><span class="lbl">&nbsp;XP</span></span>
  <span class="pill" title="Current streak (best ${S.best})">${I.flame}<b>${S.streak}</b><span class="lbl">&nbsp;streak</span></span>
  <button class="iconbtn" id="snd" aria-label="${S.sound?'Mute sounds':'Turn sounds on'}">${S.sound?I.sound:I.mute}</button>`;
  $('#snd').onclick=()=>{S.sound=!S.sound;save();hud()};
}
function gain(pts,ok=true){
  const before=rankOf(S.xp)[1];
  if(ok){S.xp+=pts;S.streak++;S.best=Math.max(S.best,S.streak);if(S.streak>0&&S.streak%10===0)toast(`${S.streak} in a row!`)}else S.streak=0;
  const after=rankOf(S.xp)[1];if(after!==before){toast(`Job state: ${after}`);confetti()}
  save();hud();beep(ok);
}

/* ---------- question index ---------- */
const QI={};
TOPICS.forEach(t=>{(t.mcq||[]).forEach((d,i)=>QI[`${t.id}|m|${i}`]={kind:'mcq',topic:t,data:d,key:`${t.id}|m|${i}`});
  (t.type||[]).forEach((d,i)=>QI[`${t.id}|t|${i}`]={kind:'type',topic:t,data:d,key:`${t.id}|t|${i}`})});
const items=(t,kind)=>Object.values(QI).filter(q=>q.topic===t&&(!kind||q.kind===kind));
const mastery=t=>{const all=items(t);return all.length?all.filter(q=>S.right[q.key]).length/all.length:0};
Object.keys(S.missed).forEach(k=>{if(!QI[k])delete S.missed[k]});

/* ---------- router ---------- */
let cleanup=null;
function go(fn,...a){if(cleanup){cleanup();cleanup=null}window.scrollTo(0,0);fn(...a)}
$('#home-btn').onclick=()=>go(home);
const backBtn=(label,fn)=>`<button class="back" data-back>${I.back}${esc(label)}</button>`;
function wireBack(fn){$$('[data-back]').forEach(b=>b.onclick=()=>go(fn))}

/* ---------- HOME ---------- */
const GAMES=[
 {id:'final',name:'Final-Final',icon:'flame',sub:'Every real quiz from class, question by question, with the checked answer underneath',run:()=>finalFinal()},
 {id:'prep',name:'Exam Day Prep',icon:'book',sub:'Every command from every chapter, each with a one-line explanation',run:()=>prep()},
 {id:'forge',name:'Slurm Forge',icon:'forge',sub:'Drag #SBATCH lines into a working job script',run:()=>forgeMenu()},
 {id:'studio',name:'Script Studio',icon:'pen',sub:'Write a full Slurm script from scratch, auto-graded',run:()=>studioMenu()},
 {id:'pipes',name:'Pipe Dream',icon:'pipe',sub:'Drag commands into the right pipeline order',run:()=>pipeMenu()},
 {id:'regex',name:'Regex Range',icon:'target',sub:'Write a pattern that hits exactly the right lines',run:()=>regexMenu()},
 {id:'chmod',name:'chmod Lock',icon:'lock',sub:'Crack permission locks with rwx and octal',run:()=>chmodGame()},
 {id:'lab',name:'Linux Lab',icon:'terminal',sub:'Simulated terminal: your laptop, herschel and babbage, with ssh, scp, tmux and Slurm',run:()=>{window.LAB_OPEN&&window.LAB_OPEN(true);home()}},
 {id:'boss',name:'Boss Fight',icon:'skull',sub:'20 mixed exam questions, 3 lives',run:()=>bossSetup()},
 {id:'review',name:'Review Pile',icon:'redo',sub:'Questions you missed, until you get them right',run:()=>review()},
];
function home(){
  const tot=Object.keys(QI).length,done=Object.keys(S.right).filter(k=>QI[k]).length;
  const queue=TOPICS.slice(0,6).map((t,i)=>{const m=mastery(t);const st=m>=.8?['CD','cd']:m>0?['R','r']:['PD','pd'];
    return `${String(582400+i).padEnd(8)}${t.unit.padEnd(10)}${t.short.padEnd(11)}<span class="${st[1]}">${st[0].padEnd(3)}</span>${String(Math.round(m*100)+'%').padStart(4)}`}).join('\n');
  const units=[...new Set(TOPICS.map(t=>t.unit))];
  view.innerHTML=`
  <section class="hero">
    <div>
      <div class="eyebrow">COMS 6100 · Fundamentals of Computational Science</div>
      <h1>Study for the final like you're <em>submitting jobs</em>.</h1>
      <p class="muted">Every topic from your slides: Linux, regex, sed and awk, SSH and processes, Slurm, Vim, LaTeX, then Python, NumPy, Matplotlib and pandas. Read the notes, then drill with quizzes, typed commands, drag-and-drop scripts and a boss fight.</p>
      <div class="actions"><button class="btn bad" id="cta-final">${I.flame}Final-Final</button><button class="btn" id="cta-prep">${I.book}Exam Day Prep</button><button class="btn amber" id="cta-boss">${I.skull}Start a Boss Fight</button><button class="btn ghost" id="cta-first">${I.book}Begin with Shell basics</button></div>
    </div>
    <div class="queue" aria-label="Your progress shown as a job queue"><pre><span class="hd">$ squeue -u $USER</span>
<span class="hd">JOBID   PARTITION NAME       ST  DONE</span>
${queue}
<span class="hd">… ${done}/${tot} questions mastered</span></pre></div>
  </section>
  <div class="section-h"><h2>Arcade</h2><span class="muted">Hands-on games for the long questions</span></div>
  <div class="grid">${GAMES.map(g=>`<button class="card game" data-game="${g.id}"><div class="row"><span class="ico">${I[g.icon]}</span><h3>${g.name}</h3></div><div class="sub">${g.sub}${g.id==='review'?` · <b>${Object.keys(S.missed).length}</b> waiting`:''}</div></button>`).join('')}</div>
  <div class="section-h"><h2>Partitions</h2><span class="muted">Topics in course order, Python last</span></div>
  ${units.map(u=>`<div class="unit"><div class="unit-label">#SBATCH --partition=${esc(u)}</div><div class="grid">${TOPICS.filter(t=>t.unit===u).map(t=>{const m=mastery(t);return `<button class="card" data-topic="${t.id}"><div class="row"><span class="ico">${I[t.icon]}</span><div><h3>${esc(t.name)}</h3><div class="sub">${items(t,'mcq').length} quiz · ${items(t,'type').length} type · ${(t.pairs||[]).length} cards</div></div></div><div class="bar" title="${Math.round(m*100)}% mastered"><i style="width:${m*100}%"></i></div></button>`}).join('')}</div></div>`).join('')}
  <p class="legend">Progress is saved in this browser only.  <button class="btn ghost" id="reset" style="padding:3px 10px;font-size:.8rem">Reset progress</button></p>`;
  $$('[data-topic]').forEach(b=>b.onclick=()=>go(topic,TOPICS.find(t=>t.id===b.dataset.topic)));
  $$('[data-game]').forEach(b=>b.onclick=()=>go(GAMES.find(g=>g.id===b.dataset.game).run));
  $('#cta-boss').onclick=()=>go(bossSetup);$('#cta-prep').onclick=()=>go(prep);$('#cta-final').onclick=()=>go(finalFinal);$('#cta-first').onclick=()=>go(topic,TOPICS[0]);
  const rs=$('#reset');rs.onclick=()=>{if(rs.dataset.arm){Object.assign(S,{xp:0,right:{},missed:{},streak:0,best:0,solved:{}});save();hud();go(home)}else{rs.dataset.arm=1;rs.textContent='Click again to erase everything'}};
}

/* ---------- TOPIC ---------- */
const TABS=[['learn','Learn','book'],['cards','Flashcards','cards'],['quiz','Quiz','check'],['type','Terminal','terminal'],['match','Match','link']];
function topic(t,tab='learn'){
  view.innerHTML=`${backBtn('All topics')}
  <div class="tophead"><span class="ico">${I[t.icon]}</span><div><div class="eyebrow">${esc(t.unit)}</div><h1>${esc(t.name)}</h1></div></div>
  <div class="tabs" role="tablist">${TABS.map(([id,l,ic])=>`<button class="tab" role="tab" aria-selected="${id===tab}" data-tab="${id}">${I[ic]}${l}</button>`).join('')}</div>
  <div id="tabbody"></div>`;
  wireBack(home);
  $$('[data-tab]').forEach(b=>b.onclick=()=>go(topic,t,b.dataset.tab));
  const body=$('#tabbody');
  if(tab==='learn'){body.innerHTML=`<div class="panel notes">${md(t.notes)}</div><div class="actions"><button class="btn" id="toquiz">${I.check}Quiz me on this</button><button class="btn ghost" id="totype">${I.terminal}Type the commands</button></div>`;
    $('#toquiz').onclick=()=>go(topic,t,'quiz');$('#totype').onclick=()=>go(topic,t,'type')}
  if(tab==='cards')flashcards(body,t);
  if(tab==='quiz')runSession(body,{items:sample(items(t,'mcq'),10),title:t.name+' quiz',again:()=>go(topic,t,'quiz'),exit:()=>go(topic,t,'learn')});
  if(tab==='type')runSession(body,{items:sample(items(t,'type'),10),title:t.name+' terminal',again:()=>go(topic,t,'type'),exit:()=>go(topic,t,'learn')});
  if(tab==='match')matchGame(body,t);
}

/* ---------- SESSION (mcq + type) ---------- */
function runSession(root,cfg){
  const st={i:0,score:0,earned:0,hearts:cfg.hearts||0,wrong:[]};
  let kh=null;const setKey=f=>{if(kh)document.removeEventListener('keydown',kh);kh=f;if(f)document.addEventListener('keydown',f)};
  const prevClean=cleanup;cleanup=()=>{setKey(null);prevClean&&prevClean()};
  if(!cfg.items.length){root.innerHTML=`<div class="panel">Nothing here yet.</div>`;return}
  const next=()=>{st.i++;(st.i>=cfg.items.length||(cfg.hearts&&st.hearts<=0))?finish():show()};
  const head=()=>`<div class="qhead"><span class="chip">${st.i+1} / ${cfg.items.length}</span><div class="progress bar"><i style="width:${st.i/cfg.items.length*100}%"></i></div>
    ${cfg.hearts?`<span class="hearts" aria-label="${st.hearts} lives left">${Array.from({length:cfg.hearts},(_,k)=>`<span class="${k<st.hearts?'':'off'}">${I.heart}</span>`).join('')}</span>`:''}<span class="chip amber">${st.score} correct</span></div>`;
  function mark(q,ok,pts){
    if(ok){st.score++;st.earned+=pts;S.right[q.key]=1;delete S.missed[q.key]}else{S.missed[q.key]=1;st.wrong.push(q);if(cfg.hearts)st.hearts--}
    gain(pts,ok);
  }
  function show(){
    const q=cfg.items[st.i];
    root.innerHTML=`<div class="panel">${head()}<div class="chip" style="margin-bottom:4px">${I[q.topic.icon].replace('<svg','<svg width="13" height="13"')}${esc(q.topic.name)}</div><div id="qbody"></div></div>`;
    (q.kind==='mcq'?mcq:typeQ)($('#qbody'),q);
  }
  function mcq(el,q){
    const [text,opts,ans,why]=q.data;const order=shuffle(opts.map((_,i)=>i));let done=false;
    el.innerHTML=`<div class="question">${inl(text)}</div><div class="opts">${order.map((o,k)=>`<button class="opt" data-o="${o}"><span class="k">${k+1}</span><span>${inl(opts[o])}</span></button>`).join('')}</div>
      <div class="feedback" id="fb"></div><div class="actions"><button class="btn" id="nx" hidden>Next ${I.arrow}</button><span class="kbd">keys 1–${opts.length}, Enter</span></div>`;
    const pick=b=>{if(done)return;done=true;const ok=+b.dataset.o===ans;
      $$('.opt',el).forEach(x=>{x.disabled=true;if(+x.dataset.o===ans)x.classList.add('right')});if(!ok)b.classList.add('wrong');
      const fb=$('#fb');fb.className='feedback show '+(ok?'ok':'no');fb.innerHTML=`<b>${ok?'Correct.':'Not quite.'}</b> ${why?inl(why):''}`;
      mark(q,ok,10);$('#nx').hidden=false;$('#nx').focus()};
    $$('.opt',el).forEach(b=>b.onclick=()=>pick(b));$('#nx').onclick=next;
    setKey(e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;const n=+e.key;if(n>=1&&n<=opts.length&&!done)pick($$('.opt',el)[n-1]);else if(e.key==='Enter'&&done&&e.target.tagName!=='BUTTON'){e.preventDefault();next()}});
  }
  function typeQ(el,q){
    const [text,answers,hint,ps='$']=q.data;let tries=0,used=false,done=false;
    el.innerHTML=`<div class="question">${inl(text)}</div>
      <div class="term" id="tm"><div class="bar3"><i></i><i></i><i></i><span>${{'>>>':'python3',':':'vim · command-line','NORMAL':'vim · normal mode','tex':'main.tex','#':'vim job.slurm','sftp>':'sftp · babbage'}[ps]||'bash · babbage'}</span></div>
      <div class="line"><span class="ps">${esc({'$':'you@babbage:~$','tex':'¶','#':'›','NORMAL':'-- NORMAL --'}[ps]||ps)}</span><input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer"></div><div class="out" id="out"></div></div>
      <div class="actions" id="acts"><button class="btn" id="chk">Run ${I.arrow}</button><button class="btn ghost" id="hint">${I.bulb}Hint</button><button class="btn ghost" id="show">${I.eye}Show answer</button></div>`;
    const inp=$('#ans'),out=$('#out');setTimeout(()=>inp.focus(),30);
    const reveal=(ok,msg)=>{done=true;inp.disabled=true;out.className='out '+(ok?'ok':'no');
      out.textContent=(ok?'✓ ':'✗ ')+msg+(answers.length>1?`\n  also accepted: ${answers.slice(ok?0:1).filter(a=>norm(a)!==norm(inp.value)).slice(0,2).join('   ')}`:'');
      $('#acts').innerHTML=`${!ok&&inp.value.trim()?`<button class="btn ghost" id="mine">My answer works too</button>`:''}<button class="btn" id="nx">Next ${I.arrow}</button>`;
      $('#nx').onclick=next;$('#nx').focus();
      const m=$('#mine');if(m)m.onclick=()=>{st.wrong.pop();if(cfg.hearts)st.hearts++;delete S.missed[q.key];S.right[q.key]=1;st.score++;st.earned+=8;gain(8,true);m.remove();out.className='out ok';out.textContent='✓ Counted. Good to know more than one way.'}};
    const check=()=>{if(done)return;const v=inp.value;if(!v.trim()){$('#tm').classList.remove('shake');void $('#tm').offsetWidth;$('#tm').classList.add('shake');return}
      const cmp=x=>norm(ps===':'?String(x).replace(/^\s*:/,''):x);
      if(answers.some(a=>cmp(a)===cmp(v))){mark(q,true,used?7:15);reveal(true,(ps===':'?':':'')+answers[0])}
      else if(++tries<2){$('#tm').classList.remove('shake');void $('#tm').offsetWidth;$('#tm').classList.add('shake');out.className='out no';out.textContent='✗ Not what I expected. One more try'+(used?'':' (or take a hint)')+'.';beep(false)}
      else{mark(q,false,0);reveal(false,'expected: '+(ps===':'?':':'')+answers[0])}};
    $('#chk').onclick=check;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();done?next():check()}};
    $('#hint').onclick=()=>{used=true;out.className='out';out.textContent='hint: '+(hint||('starts with "'+answers[0].slice(0,Math.ceil(answers[0].length/3))+'…"'));inp.focus()};
    $('#show').onclick=()=>{if(done)return;mark(q,false,0);reveal(false,'answer: '+answers[0])};
    setKey(e=>{if(e.key==='Enter'&&done&&e.target.tagName!=='INPUT'&&e.target.tagName!=='BUTTON'){e.preventDefault();next()}});
  }
  function finish(){
    setKey(null);
    const n=cfg.items.length,pct=Math.round(st.score/Math.max(1,Math.min(n,st.i))*100);
    const dead=cfg.hearts&&st.hearts<=0;
    if(!dead&&pct>=80)confetti();
    if(cfg.onFinish)cfg.onFinish(st);
    root.innerHTML=`<div class="panel result"><div class="eyebrow">${dead?'Job state: FAILED (out of lives)':pct>=80?'Job state: COMPLETED':'Job state: COMPLETED with warnings'}</div>
      <div class="big">${st.score}/${Math.min(n,st.i)}</div><h2>${dead?'The boss got you. Rerun the job.':pct===100?'Flawless run.':pct>=80?'Strong. Ready for the exam.':pct>=50?'Getting there. Review the misses.':'Read the Learn tab, then rerun.'}</h2>
      <p class="muted">+${st.earned} XP this run</p>
      ${st.wrong.length?`<div class="panel" style="text-align:left;margin-top:14px"><b>Missed this run</b><ul>${st.wrong.map(q=>`<li>${inl(q.data[0])}<br><span class="muted">Answer:</span> ${q.kind==='mcq'?inl(q.data[1][q.data[2]]):'<code>'+esc(q.data[1][0])+'</code>'}</li>`).join('')}</ul></div>`:''}
      <div class="actions" style="justify-content:center"><button class="btn amber" id="again">${I.redo}Run again</button><button class="btn ghost" id="exit">Back</button></div></div>`;
    $('#again').onclick=cfg.again;$('#exit').onclick=cfg.exit;
  }
  show();
}

/* ---------- FLASHCARDS ---------- */
function flashcards(root,t){
  let deck=(t.pairs||[]).slice(),i=0;
  if(!deck.length){root.innerHTML='<div class="panel">No cards.</div>';return}
  const draw=()=>{const [a,b]=deck[i];root.innerHTML=`<div class="flash"><button class="fcard" id="fc" aria-label="Flip card"><div class="face front"><small>Term ${i+1}/${deck.length}</small><div>${esc(a)}</div></div><div class="face backf"><small>Meaning</small><div>${inl(b)}</div></div></button>
    <div class="actions" style="justify-content:center"><button class="btn ghost" id="pv">Previous</button><button class="btn" id="fl">Flip <span class="kbd">space</span></button><button class="btn ghost" id="nx">Next</button><button class="btn ghost" id="sh">${I.dice}Shuffle</button></div>
    <p class="legend" style="text-align:center">Click the card or press space to flip. Arrow keys move between cards.</p></div>`;
    const fc=$('#fc');fc.onclick=()=>fc.classList.toggle('flip');$('#fl').onclick=()=>fc.classList.toggle('flip');
    $('#nx').onclick=()=>{i=(i+1)%deck.length;draw()};$('#pv').onclick=()=>{i=(i-1+deck.length)%deck.length;draw()};$('#sh').onclick=()=>{deck=shuffle(deck);i=0;draw()}};
  const kh=e=>{if(e.target.closest&&e.target.closest('input,textarea,#lab'))return;if(e.target.tagName==='BUTTON'&&e.target.id!=='fc'&&(e.key===' '||e.key==='Enter'))return;if(e.target.id==='fc'&&e.key===' '){e.preventDefault();e.target.classList.toggle('flip');return}if(e.key===' '){e.preventDefault();$('#fc')&&$('#fc').classList.toggle('flip')}if(e.key==='ArrowRight'){i=(i+1)%deck.length;draw()}if(e.key==='ArrowLeft'){i=(i-1+deck.length)%deck.length;draw()}};
  document.addEventListener('keydown',kh);cleanup=()=>document.removeEventListener('keydown',kh);draw();
}

/* ---------- DRAG ENGINE (pointer events: mouse + touch) ---------- */
function dragify(root,{item,zone,onDrop,onTap}){
  let sel=null;
  const down=e=>{
    const it=e.target.closest(item);if(!it||!root.contains(it)||it.classList.contains('locked')||e.target.closest('.mv'))return;
    if(e.button!==undefined&&e.button!==0)return;
    const r=it.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top,sx=e.clientX,sy=e.clientY;let moved=false,ghost=null,hot=null;
    const move=ev=>{
      if(!moved&&Math.abs(ev.clientX-sx)+Math.abs(ev.clientY-sy)>6){moved=true;ghost=it.cloneNode(true);ghost.classList.add('dragghost');ghost.classList.remove('sel');ghost.style.width=r.width+'px';document.body.appendChild(ghost);it.classList.add('dragging')}
      if(!moved)return;ev.preventDefault();ghost.style.left=(ev.clientX-dx)+'px';ghost.style.top=(ev.clientY-dy)+'px';
      ghost.style.display='none';const z=document.elementFromPoint(ev.clientX,ev.clientY)?.closest(zone);ghost.style.display='';
      if(hot!==z){hot&&hot.classList.remove('hot');hot=z&&root.contains(z)?z:null;hot&&hot.classList.add('hot')}
      const edge=60;if(ev.clientY<edge)scrollBy(0,-12);else if(ev.clientY>innerHeight-edge)scrollBy(0,12);
    };
    const up=ev=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
      hot&&hot.classList.remove('hot');it.classList.remove('dragging');
      if(!moved){tap(it);return}
      ghost.style.display='none';const z=document.elementFromPoint(ev.clientX,ev.clientY)?.closest(zone);ghost.remove();
      if(sel){sel.classList.remove('sel');sel=null}
      if(z&&root.contains(z))onDrop(it,z,ev);
    };
    addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',up);
  };
  const tap=it=>{if(onTap){onTap(it,sel,s=>{if(sel)sel.classList.remove('sel');sel=s;s&&s.classList.add('sel')})}};
  root.addEventListener('pointerdown',down);
  root.addEventListener('keydown',e=>{const it=e.target.closest(item);if(it&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tap(it)}});
  return {get sel(){return sel},clear(){if(sel)sel.classList.remove('sel');sel=null}};
}
const insertIdx=(zone,y)=>{const kids=$$('.tile:not(.dragging)',zone);for(const k of kids){const r=k.getBoundingClientRect();if(y<r.top+r.height/2)return k}return null};

/* ---------- MATCH ---------- */
function matchGame(root,t){
  const pairs=sample((t.pairs||[]).map((p,i)=>[...p,i]),5);let miss=0,placed=0;
  root.innerHTML=`<div class="panel"><div class="qhead"><span class="chip">Match ${pairs.length} pairs</span><span class="chip amber" id="ms">0 misses</span></div>
    <p class="muted" style="margin-top:0">Drag each term onto its meaning. On a phone, tap a term, then tap its meaning.</p>
    <div class="match"><div class="chips bank" id="bank">${shuffle(pairs).map(p=>`<button class="tile" data-i="${p[2]}"><span class="tx">${esc(p[0])}</span></button>`).join('')}</div>
    <div class="slots">${shuffle(pairs).map(p=>`<div class="slot" data-i="${p[2]}" role="button" tabindex="0"><div>${inl(p[1])}</div><div class="drop"></div></div>`).join('')}</div></div>
    <div class="actions" id="mact"></div></div>`;
  const tryPlace=(it,slot)=>{
    if(!slot||slot.classList.contains('done'))return;
    if(it.dataset.i===slot.dataset.i){it.classList.add('locked','good');it.classList.remove('sel');$('.drop',slot).appendChild(it);slot.classList.add('done');placed++;beep(true);
      if(placed===pairs.length){const pts=Math.max(0,(pairs.length-miss))*6;if(pts)gain(pts,true);if(!miss)confetti();
        $('#mact').innerHTML=`<b>${miss?`Done with ${miss} miss${miss>1?'es':''}.`:'Perfect match!'}</b> +${pts} XP <button class="btn amber" id="mnext">${I.redo}New round</button>`;$('#mnext').onclick=()=>go(topic,t,'match')}}
    else{miss++;$('#ms').textContent=miss+' misses';slot.classList.remove('miss');void slot.offsetWidth;slot.classList.add('miss');beep(false);S.streak=0;save();hud()}
  };
  const D=dragify(root,{item:'.tile',zone:'.slot',onDrop:(it,z)=>tryPlace(it,z),onTap:(it,sel,set)=>set(sel===it?null:it)});
  $$('.slot',root).forEach(s=>{const act=()=>{if(D.sel){const it=D.sel;D.clear();tryPlace(it,s)}};s.addEventListener('click',e=>{if(!e.target.closest('.tile'))act()});s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act()}})});
}

/* ---------- BUILDER (Slurm Forge + Pipe Dream) ---------- */
function builder(root,cfg){
  // cfg: {title,brief(html),tiles:[{t,id}],check(ids)->{ok,msg,bad:Set},joiner,scriptLabel,onSolved,reveal()->ids, next}
  root.innerHTML=`<div class="panel"><div class="brief">${cfg.brief}</div>
   <div class="dz-wrap"><div><div class="eyebrow" style="margin-bottom:6px">Tile bank</div><div class="bank" id="bank"></div></div>
   <div><div class="eyebrow" style="margin-bottom:6px">${esc(cfg.scriptLabel)}</div><div class="dropzone script" id="script"><div class="empty-hint">Drag tiles here, or tap a tile to move it. Use ▲ ▼ to reorder.</div></div></div></div>
   ${cfg.joiner!=='\n'?`<div class="preview" id="pv"></div>`:''}
   <div class="feedback" id="fb"></div>
   <div class="actions"><button class="btn" id="chk">${I.check}Check</button><button class="btn ghost" id="rst">Reset</button><button class="btn ghost" id="rev">${I.eye}Reveal answer</button>${cfg.next?`<button class="btn amber" id="nxt" hidden>Next challenge ${I.arrow}</button>`:''}</div></div>`;
  const bank=$('#bank'),script=$('#script');
  const tileHTML=t=>`<div class="tile" tabindex="0" data-id="${t.id}"><span class="grip">⋮⋮</span><span class="tx">${esc(t.t)}</span><span class="mv"><button data-mv="-1" aria-label="Move up">▲</button><button data-mv="1" aria-label="Move down">▼</button></span></div>`;
  const fill=()=>{bank.innerHTML=shuffle(cfg.tiles).map(tileHTML).join('');$$('.tile',script).forEach(x=>x.remove());upd()};
  const ids=()=>$$('.tile',script).map(x=>x.dataset.id);
  const upd=()=>{$('.empty-hint',script).hidden=!!$('.tile',script);const pv=$('#pv');if(pv)pv.textContent='$ '+(ids().map(i=>cfg.tiles.find(t=>t.id===i).t).join(cfg.joiner)||'…');
    $$('.tile').forEach(x=>x.classList.remove('good','badl'));$('#fb').className='feedback'};
  dragify(root,{item:'.tile',zone:'.bank,.dropzone',
    onDrop:(it,z,ev)=>{if(z===script){script.insertBefore(it,insertIdx(script,ev.clientY))}else bank.appendChild(it);upd()},
    onTap:(it)=>{if(it.parentElement===bank)script.appendChild(it);else bank.appendChild(it);upd()}});
  script.addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(!b)return;const it=b.closest('.tile');
    if(b.dataset.mv==='-1'&&it.previousElementSibling?.classList.contains('tile'))script.insertBefore(it,it.previousElementSibling);
    else if(b.dataset.mv==='1'&&it.nextElementSibling)script.insertBefore(it.nextElementSibling,it);upd()});
  $('#rst').onclick=fill;
  $('#rev').onclick=()=>{const r=cfg.reveal();fill();r.forEach(id=>{const el=$(`.tile[data-id="${id}"]`,bank);el&&script.appendChild(el)});upd();const fb=$('#fb');fb.className='feedback show no';fb.innerHTML='<b>Here is one correct answer.</b> Study it, press Reset, and build it yourself for XP.';cfg.revealed=true};
  $('#chk').onclick=()=>{const r=cfg.check(ids());$$('.tile',script).forEach(x=>{if(r.bad&&r.bad.has(x.dataset.id))x.classList.add('badl');else if(r.ok)x.classList.add('good')});
    const fb=$('#fb');fb.className='feedback show '+(r.ok?'ok':'no');fb.innerHTML=r.msg;
    if(r.ok){if(!cfg.revealed){gain(30,true);confetti();cfg.onSolved&&cfg.onSolved()}const n=$('#nxt');if(n){n.hidden=false;n.onclick=cfg.next}}else beep(false)};
  fill();
}

/* ---------- SLURM FORGE ---------- */
function forgeMenu(){menu('Slurm Forge','forge','Drag the right lines into a job script. Distractor tiles are hidden in the bank: wrong options, wrong values, things that belong on the login node.',FORGE,'forge',i=>go(forge,i),forgeMenu)}
function forge(i){
  const sc=FORGE[i];
  view.innerHTML=`${backBtn('Slurm Forge')}<div class="tophead"><span class="ico">${I.forge}</span><div><div class="eyebrow">Slurm Forge · ${i+1}/${FORGE.length}</div><h1>${esc(sc.title)}</h1></div></div><div id="b"></div>`;
  wireBack(forgeMenu);
  const tiles=[...sc.lines.map((l,k)=>({t:l[1],id:'L'+k,r:l[0],after:(l[2]||[]).map(j=>'L'+j)})),...sc.bad.map((b,k)=>({t:b[0],id:'X'+k,why:b[1]}))];
  const T=id=>tiles.find(t=>t.id===id);
  builder($('#b'),{brief:`<b>Requirements</b><ul>${sc.req.map(r=>`<li>${inl(r)}</li>`).join('')}</ul>`,tiles,joiner:'\n',scriptLabel:'job.slurm',
    check:ids=>{const bad=new Set(),msgs=[];const need=sc.lines.map((_,k)=>'L'+k);
      ids.filter(id=>id[0]==='X').forEach(id=>{bad.add(id);msgs.push(T(id).why)});
      const missing=need.filter(id=>!ids.includes(id));
      const good=ids.filter(id=>id[0]==='L');
      if(good.length&&T(good[0]).r!==0&&ids.includes('L0')){bad.add('L0');msgs.push('The shebang `#!/bin/bash` must be the very first line.')}
      let maxCat=-1;good.forEach(id=>{const c=Math.min(T(id).r,3);if(c<maxCat){bad.add(id);msgs.push(c===1?`\`${T(id).t}\` comes after a command. Slurm ignores #SBATCH lines after the first command.`:`\`${T(id).t}\` is out of order.`)}else maxCat=c});
      good.forEach((id,pos)=>T(id).after.forEach(dep=>{const dp=good.indexOf(dep);if(dp>pos){bad.add(id);msgs.push(`\`${T(id).t}\` must come after \`${T(dep).t}\`.`)}}));
      if(missing.length)msgs.push(`${missing.length} required line${missing.length>1?'s are':' is'} still in the bank.`);
      const ok=!bad.size&&!missing.length;
      return {ok,bad,msg:ok?`<b>Job script accepted.</b> ${inl(sc.done||'Submit it with `sbatch job.slurm`.')}`:`<b>sbatch: error</b><ul>${[...new Set(msgs)].map(m=>`<li>${inl(m)}</li>`).join('')}</ul><span class="muted">Order rules: shebang first, then every #SBATCH line, then <code>set -euo pipefail</code>, then the body. In the body, anything that depends on another line must come after it.</span>`}},
    reveal:()=>sc.lines.map((_,k)=>'L'+k),onSolved:()=>{S.solved['forge'+i]=1;save()},next:i+1<FORGE.length?()=>go(forge,i+1):null});
}

/* ---------- PIPE DREAM ---------- */
function pipeMenu(){menu('Pipe Dream','pipe','Drag commands into a pipeline. The preview shows the command you are building. Leave the decoys in the bank.',PIPES,'pipe',i=>go(pipe,i),pipeMenu)}
function pipe(i){
  const p=PIPES[i];
  view.innerHTML=`${backBtn('Pipe Dream')}<div class="tophead"><span class="ico">${I.pipe}</span><div><div class="eyebrow">Pipe Dream · ${i+1}/${PIPES.length}</div><h1>${esc(p.title)}</h1></div></div><div id="b"></div>`;
  wireBack(pipeMenu);
  const all=[...new Set([...p.ans.flat(),...p.bad])];const tiles=all.map((t,k)=>({t,id:'P'+k}));const idOf=t=>tiles.find(x=>x.t===t).id;
  builder($('#b'),{brief:`<b>Task</b><p style="margin:.3em 0 0">${inl(p.task)}</p>`,tiles,joiner:' | ',scriptLabel:'pipeline (left → right = top → bottom)',
    check:ids=>{const txt=ids.map(id=>tiles.find(t=>t.id===id).t);const ok=p.ans.some(a=>a.length===txt.length&&a.every((x,k)=>x===txt[k]));
      const bad=new Set();if(!ok){const best=p.ans[0];ids.forEach((id,k)=>{if(best[k]!==tiles.find(t=>t.id===id).t)bad.add(id)})}
      return {ok,bad,msg:ok?`<b>Pipeline runs.</b> ${inl(p.why)}`:`<b>Output looks wrong.</b> Red stages are missing, extra or in the wrong spot. ${p.hint?inl('Hint: '+p.hint):''}`}},
    reveal:()=>p.ans[0].map(idOf),onSolved:()=>{S.solved['pipe'+i]=1;save()},next:i+1<PIPES.length?()=>go(pipe,i+1):null});
}

/* ---------- generic level menu ---------- */
function menu(title,icon,desc,list,key,open,self){
  view.innerHTML=`${backBtn('Home')}<div class="tophead"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">${I[icon]}</span><div><div class="eyebrow">Arcade</div><h1>${title}</h1></div></div>
  <p class="muted" style="max-width:65ch">${desc}</p><div class="grid">${list.map((x,i)=>`<button class="card game" data-i="${i}"><div class="row"><span class="ico">${S.solved[key+i]?I.check:`<b class="mono">${i+1}</b>`}</span><h3>${esc(x.title)}</h3></div><div class="sub">${S.solved[key+i]?'Solved':'Not solved yet'}${x.level?' · '+x.level:''}</div></button>`).join('')}</div>`;
  wireBack(home);$$('[data-i]').forEach(b=>b.onclick=()=>open(+b.dataset.i));
}

/* ---------- SCRIPT STUDIO ---------- */
function studioMenu(){menu('Script Studio','pen','The long-answer question. Read the requirements and write the whole script in the editor. A checklist grades it line by line as you type, and you can compare with a model answer.',STUDIO,'studio',i=>go(studio,i),studioMenu)}
function studio(i){
  const sc=STUDIO[i];
  view.innerHTML=`${backBtn('Script Studio')}<div class="tophead"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">${I.pen}</span><div><div class="eyebrow">Script Studio · ${i+1}/${STUDIO.length}</div><h1>${esc(sc.title)}</h1></div></div>
  <div class="panel"><div class="brief"><b>Requirements</b><ul>${sc.req.map(r=>`<li>${inl(r)}</li>`).join('')}</ul></div>
  <div class="dz-wrap"><div class="term"><div class="bar3"><i></i><i></i><i></i><span>vim ${esc(sc.file||'job.slurm')}</span></div><textarea id="ed" spellcheck="false" autocapitalize="off" aria-label="Script editor">${esc(sc.start||'#!/bin/bash\n')}</textarea></div>
  <div><div class="eyebrow">Grader checklist</div><ul class="checklist" id="cl"></ul><div class="feedback" id="fb"></div></div></div>
  <div class="actions"><button class="btn" id="sub">${I.check}Submit (sbatch)</button><button class="btn ghost" id="mdl">${I.eye}Show model answer</button>${i+1<STUDIO.length?`<button class="btn amber" id="nxt" hidden>Next ${I.arrow}</button>`:''}</div>
  <div id="model"></div></div>`;
  wireBack(studioMenu);
  const ed=$('#ed');
  const grade=()=>{const txt=ed.value;const res=sc.checks.map(([label,re])=>[label,typeof re==='function'?re(txt):re.test(txt)]);
    $('#cl').innerHTML=res.map(([l,ok])=>`<li class="${ok?'y':'n'}"><span class="m">${ok?'✓':''}</span><span>${inl(l)}</span></li>`).join('');return res};
  ed.addEventListener('input',grade);ed.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();const s=ed.selectionStart;ed.setRangeText('    ',s,ed.selectionEnd,'end');grade()}});grade();
  let peek=false;
  $('#mdl').onclick=()=>{peek=true;$('#model').innerHTML=`<div class="eyebrow" style="margin-top:14px">Model answer</div><pre class="code"><code>${esc(sc.model)}</code></pre>${sc.notes?`<div class="tip">${inl(sc.notes)}</div>`:''}`};
  $('#sub').onclick=()=>{const res=grade(),n=res.filter(r=>r[1]).length,ok=n===res.length;const fb=$('#fb');
    fb.className='feedback show '+(ok?'ok':'no');fb.innerHTML=ok?`<b>Submitted batch job ${582000+((Math.random()*999)|0)}.</b> Every requirement met${peek?' (you peeked, so no XP this time)':`. +60 XP`}.`:`<b>${n}/${res.length} requirements met.</b> Unchecked items above show what is missing.`;
    if(ok){if(!peek&&!S.solved['studio'+i]){gain(60,true);confetti()}else if(!peek)beep(true);S.solved['studio'+i]=1;save();const nx=$('#nxt');if(nx){nx.hidden=false;nx.onclick=()=>go(studio,i+1)}}else beep(false)};
}

/* ---------- REGEX RANGE ---------- */
function regexMenu(){menu('Regex Range','target','Type an extended regex (the kind grep -E uses). Lines marked HIT must match, lines marked MISS must not. Each line updates as you type.',REGEX,'rx',i=>go(regex,i),regexMenu)}
function regex(i){
  const r=REGEX[i];let won=false;
  view.innerHTML=`${backBtn('Regex Range')}<div class="tophead"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">${I.target}</span><div><div class="eyebrow">Regex Range · ${i+1}/${REGEX.length}</div><h1>${esc(r.title)}</h1></div></div>
  <div class="panel"><div class="brief">${inl(r.task)}</div>
  <div class="term"><div class="line"><span class="ps">grep -E "</span><input id="rx" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Regular expression"><span class="ps">" ${esc(r.file||'data.txt')}</span></div></div>
  <div class="err" id="er"></div><div class="rx-lines" id="ls"></div><div class="feedback" id="fb"></div>
  <div class="actions"><button class="btn ghost" id="hint">${I.bulb}Hint</button><button class="btn ghost" id="sol">${I.eye}Show a solution</button>${i+1<REGEX.length?`<button class="btn amber" id="nxt" hidden>Next ${I.arrow}</button>`:''}</div>
  <p class="legend">Patterns run as JavaScript regex, which behaves like grep -E for everything used here.</p></div>`;
  wireBack(regexMenu);
  const inp=$('#rx');let peek=false;
  const run=()=>{let re=null;$('#er').textContent='';
    if(inp.value){try{re=new RegExp(inp.value,r.flags||'')}catch(e){$('#er').textContent='Invalid pattern: '+e.message}}
    let all=true;
    $('#ls').innerHTML=r.lines.map(([s,want])=>{let hit=false,html=s===''?'<span class="muted">(blank line)</span>':esc(s);
      if(re){const m=s.match(re);hit=!!m;if(m&&m[0].length){const k=m.index;html=esc(s.slice(0,k))+'<mark>'+esc(m[0])+'</mark>'+esc(s.slice(k+m[0].length))}}
      const good=re&&hit===want;if(!good)all=false;
      return `<div class="rx-line ${re?(good?'good':'bad'):''}"><span class="exp ${want?'y':'n'}">${want?'HIT':'MISS'}</span><span class="s">${html}</span><span class="st">${re?(good?'✓':'✗'):''}</span></div>`}).join('');
    if(all&&re&&!won){won=true;const fb=$('#fb');fb.className='feedback show ok';fb.innerHTML=`<b>Bullseye.</b> ${inl(r.why||'')}${peek?' (solution shown, no XP)':' +30 XP'}`;if(!peek){gain(30,true);confetti()}S.solved['rx'+i]=1;save();const n=$('#nxt');if(n){n.hidden=false;n.onclick=()=>go(regex,i+1)}}
    if(!all){won=false;$('#fb').className='feedback'}};
  inp.oninput=run;run();setTimeout(()=>inp.focus(),30);
  $('#hint').onclick=()=>{$('#er').textContent='Hint: '+r.hint};
  $('#sol').onclick=()=>{peek=true;inp.value=r.sol;run()};
}

/* ---------- CHMOD LOCK ---------- */
function chmodGame(){
  const W=['user','group','other'],B=['r','w','x'];let bits=[0,0,0,0,0,0,0,0,0],round=0,score=0;const total=10;
  const scen=shuffle(CHMOD_SCEN).slice(0,4);
  const rounds=Array.from({length:total},(_,k)=>{if(k%3===2&&scen.length){const s=scen.pop();return {kind:'grid',target:s[1],text:s[0],why:s[2]}}
    const o=[0,1,2].map(()=>[7,6,5,4,0,7,5,4][Math.random()*8|0]).join('');return k%2?{kind:'grid',target:o,text:`Set the lock to **${o}**`}:{kind:'type',target:o,text:`Type the octal for \`${sym(o)}\``}});
  function sym(o){return o.split('').map(d=>{d=+d;return (d&4?'r':'-')+(d&2?'w':'-')+(d&1?'x':'-')}).join('')}
  const oct=()=>[0,1,2].map(g=>bits[g*3]*4+bits[g*3+1]*2+bits[g*3+2]).join('');
  view.innerHTML=`${backBtn('Home')}<div class="tophead"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">${I.lock}</span><div><div class="eyebrow">Arcade</div><h1>chmod Lock</h1></div></div><div class="panel" id="cg"></div>`;
  wireBack(home);
  const draw=()=>{const R=rounds[round];const cg=$('#cg');
    cg.innerHTML=`<div class="qhead"><span class="chip">Lock ${round+1} / ${total}</span><div class="progress bar"><i style="width:${round/total*100}%"></i></div><span class="chip amber">${score} cracked</span></div>
    <div class="question">${inl(R.text)}</div>
    ${R.kind==='grid'?`<div class="perm"><span></span>${B.map(b=>`<span class="colh">${b} = ${b==='r'?4:b==='w'?2:1}</span>`).join('')}
      ${W.map((w,g)=>`<span class="lab">${w}</span>${B.map((b,k)=>`<button class="bit" aria-pressed="${!!bits[g*3+k]}" data-b="${g*3+k}" aria-label="${w} ${b}">${bits[g*3+k]?b:'-'}</button>`).join('')}`).join('')}</div>
      <div class="readout"><span class="box" id="sy">-${sym(oct())}</span><span class="box" id="oc">chmod ${oct()}</span></div>`
     :`<div class="term"><div class="line"><span class="ps">you@babbage:~$ chmod</span><input id="oi" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Octal mode"><span class="ps">file</span></div></div>`}
    <div class="feedback" id="fb"></div><div class="actions"><button class="btn" id="go">${I.check}Try the lock</button><button class="btn amber" id="nx" hidden>Next lock ${I.arrow}</button></div>`;
    $$('.bit',cg).forEach(b=>b.onclick=()=>{bits[+b.dataset.b]^=1;b.setAttribute('aria-pressed',!!bits[+b.dataset.b]);b.textContent=bits[+b.dataset.b]?B[+b.dataset.b%3]:'-';$('#sy').textContent='-'+sym(oct());$('#oc').textContent='chmod '+oct()});
    const oi=$('#oi');if(oi){oi.focus();oi.onkeydown=e=>{if(e.key==='Enter')$('#go').click()}}
    $('#go').onclick=()=>{const v=R.kind==='grid'?oct():(oi.value||'').trim();const ok=v===R.target;const fb=$('#fb');fb.className='feedback show '+(ok?'ok':'no');
      fb.innerHTML=ok?`<b>Click. Unlocked.</b> \`${R.target}\` = \`${sym(R.target)}\`. ${R.why?inl(R.why):''}`:`<b>Still locked.</b> ${inl(`You have \`${v||'nothing'}\`, the lock wants \`${R.target}\` = \`${sym(R.target)}\`. Each digit is r(4) + w(2) + x(1) for user, group, other.`)} ${R.why?inl(R.why):''}`;
      if(ok)score++;gain(ok?12:0,ok);$('#go').hidden=true;const nx=$('#nx');nx.hidden=false;nx.focus();
      nx.onclick=()=>{round++;bits=[0,0,0,0,0,0,0,0,0];if(round<total)draw();else{if(score>=8)confetti();cg.innerHTML=`<div class="result"><div class="big">${score}/${total}</div><h2>${score===total?'Master locksmith.':'Locks cracked.'}</h2><p class="muted">Remember: 755 for scripts, 644 for files, 600 for SSH keys.</p><div class="actions" style="justify-content:center"><button class="btn amber" id="ag">${I.redo}Play again</button></div></div>`;$('#ag').onclick=()=>go(chmodGame)}}}};
  draw();
}

/* ---------- EXAM DAY PREP ---------- */
const NOTRY=/^(Ctrl|Tab|\(|-[a-z]|r=4|0 \/|\$0|x on|& vs|why|login|compute|partition|CPU|cut on|sed vs|BEGIN|address|order|tar -cfz|sort f > f|cmd 2>&1 >|cat f \| grep x  )/;
function prep(){
  const units=[...new Set(PREP.map(p=>p[0]))];const total=PREP.reduce((a,p)=>a+p[3].length,0);
  const canTry=(p,c)=>p[2]&&!c.includes('\n')&&!c.includes('   ')&&!NOTRY.test(c)&&!/^[A-Z]/.test(c);
  view.innerHTML=`${backBtn('Home')}<div class="tophead"><span class="ico">${I.book}</span><div><div class="eyebrow">Read this the night before</div><h1>Exam Day Prep</h1></div></div>
  <p class="muted" style="max-width:70ch;margin-top:0">${total} commands and facts from every chapter, grouped the way the course was taught, Python last. Search for anything, or jump to a chapter.${window.LAB_TYPE?' Click ▶ to send a shell command to the Linux Lab terminal and try it.':''}</p>
  <div class="prep-tools"><input id="pq" type="search" placeholder="Search: chmod, awk, --array, groupby, :wq …" aria-label="Search the command list" autocomplete="off"><span class="muted" id="pcount"></span></div>
  <nav class="prep-nav" aria-label="Chapters">${units.map(u=>`<div class="pn-u"><b>${esc(u)}</b>${PREP.map((p,i)=>p[0]===u?`<a href="#" data-j="${i}">${esc(p[1])}</a>`:'').join('')}</div>`).join('')}</nav>
  ${units.map(u=>`<h2 class="prep-unit" data-u="${esc(u)}">${esc(u)}</h2>`+PREP.map((p,i)=>p[0]!==u?'':`<section class="prep-sec" id="ps-${i}"><h3>${esc(p[1])}</h3><div class="prep-list">${p[3].map(([c,e])=>`<div class="prep-row"><code class="pc">${esc(c)}</code><div class="pe">${inl(e)}</div>${canTry(p,c)?`<button class="ptry" data-cmd="${esc(c)}" aria-label="Try ${esc(c)} in the terminal" title="Try it in the Linux Lab">▶</button>`:'<span></span>'}</div>`).join('')}</div></section>`).join('')).join('')}
  <p class="legend" id="pnone" hidden>Nothing matches that search.</p>`;
  wireBack(home);
  $$('.pn-u a').forEach(a=>a.onclick=e=>{e.preventDefault();const s=$('#ps-'+a.dataset.j);if(s){s.hidden=false;s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}});
  $$('.ptry').forEach(b=>b.onclick=()=>{if(window.LAB_TYPE)window.LAB_TYPE(b.dataset.cmd)});
  const q=$('#pq'),cnt=$('#pcount');
  const filter=()=>{const t=q.value.trim().toLowerCase();let n=0;
    $$('.prep-sec').forEach(sec=>{const cat=sec.querySelector('h3').textContent.toLowerCase();let vis=0;
      sec.querySelectorAll('.prep-row').forEach(r=>{const show=!t||cat.includes(t)||r.textContent.toLowerCase().includes(t);r.hidden=!show;if(show)vis++});sec.hidden=!vis;n+=vis});
    $$('.prep-unit').forEach(h=>{let el=h.nextElementSibling,any=false;while(el&&el.classList.contains('prep-sec')){if(!el.hidden)any=true;el=el.nextElementSibling}h.hidden=!any});
    cnt.textContent=t?`${n} match${n===1?'':'es'}`:`${total} items`;$('#pnone').hidden=n>0};
  q.oninput=filter;filter();
}

/* ---------- FINAL-FINAL: the real class quizzes ---------- */
function finalFinal(){
  const total=FINAL.reduce((a,s)=>a+s.q.length,0);
  view.innerHTML=`${backBtn('Home')}<div class="tophead"><span class="ico" style="background:var(--bad-soft);color:var(--bad)">${I.flame}</span><div><div class="eyebrow">The quizzes from class</div><h1>Final-Final</h1></div></div>
  <p class="muted" style="max-width:72ch;margin-top:0">${total} questions from the ${FINAL.length} quizzes taken in class, each with the checked correct answer underneath. Where the photographed paper had a wrong answer, a red <b>On the paper</b> note says what went wrong, so you don't repeat it. Turn on <b>Hide answers</b> to test yourself, then tap <b>Answer</b> to check.</p>
  <div class="prep-tools"><input id="fq" type="search" placeholder="Search: scp, --array, ciw, itemize, sort -k …" aria-label="Search the quiz questions" autocomplete="off"><button class="btn ghost" id="fhide" aria-pressed="false" style="padding:7px 12px">Hide answers</button><span class="muted" id="fcount"></span></div>
  <nav class="prep-nav" aria-label="Quizzes"><div class="pn-u"><b>Quizzes</b>${FINAL.map((s,i)=>`<a href="#" data-j="${i}">${esc(s.t)} (${s.q.length})</a>`).join('')}</div></nav>
  ${FINAL.map((s,i)=>`<section class="prep-sec ff-sec" id="fs-${i}"><h3>${esc(s.t)}</h3><p class="ff-d">${inl(s.d)}</p>${s.q.map((q,k)=>`<article class="ff-q"><div class="ff-n">${k+1}</div><div class="ff-b"><p class="ff-t">${inl(q.q)}</p>${q.qc?`<pre class="code"><code>${esc(q.qc)}</code></pre>`:''}${q.o?`<ol class="ff-o" type="${/\([A-D]\)/.test(q.a)?'A':'a'}">${q.o.map(o=>`<li>${inl(o)}</li>`).join('')}</ol>`:''}<details class="ff-a" open><summary>Answer</summary><div class="ff-ans">${inl(q.a)}</div>${q.c?`<pre class="code"><code>${esc(q.c)}</code></pre>`:''}${q.w?`<p class="ff-w">${inl(q.w)}</p>`:''}${q.x?`<p class="ff-x"><b>On the paper:</b> ${inl(q.x)}</p>`:''}</details></div></article>`).join('')}</section>`).join('')}
  <p class="legend" id="fnone" hidden>Nothing matches that search.</p>`;
  wireBack(home);
  $$('.pn-u a').forEach(a=>a.onclick=e=>{e.preventDefault();const s=$('#fs-'+a.dataset.j);if(s){s.hidden=false;s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}});
  const hb=$('#fhide');hb.onclick=()=>{const hide=hb.getAttribute('aria-pressed')!=='true';hb.setAttribute('aria-pressed',hide);hb.textContent=hide?'Show answers':'Hide answers';$$('.ff-a').forEach(d=>d.open=!hide)};
  const q=$('#fq'),cnt=$('#fcount');
  const filter=()=>{const t=q.value.trim().toLowerCase();let n=0;
    $$('.ff-sec').forEach(sec=>{const head=sec.querySelector('h3').textContent.toLowerCase();let vis=0;
      sec.querySelectorAll('.ff-q').forEach(r=>{const show=!t||head.includes(t)||r.textContent.toLowerCase().includes(t);r.hidden=!show;if(show)vis++});sec.hidden=!vis;n+=vis});
    cnt.textContent=t?`${n} match${n===1?'':'es'}`:`${total} questions`;$('#fnone').hidden=n>0};
  q.oninput=filter;filter();
}

/* ---------- BOSS + REVIEW ---------- */
function bossSetup(){
  const units=[...new Set(TOPICS.map(t=>t.unit))];let pick=new Set(units);
  view.innerHTML=`${backBtn('Home')}<div class="tophead"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">${I.skull}</span><div><div class="eyebrow">Arcade</div><h1>Boss Fight</h1></div></div>
  <div class="panel"><p style="margin-top:0">20 random questions from the units you pick. Multiple choice and typed commands are mixed together, like the real exam. You have 3 lives.</p>
  <div class="eyebrow" style="margin:12px 0 6px">Units</div><div class="seg" id="seg">${units.map(u=>`<button aria-pressed="true" data-u="${esc(u)}">${esc(u)}</button>`).join('')}</div>
  <div class="eyebrow" style="margin:14px 0 6px">Topics included</div><p class="muted" id="incl" style="margin:0"></p>
  <div class="actions"><button class="btn amber" id="fight">${I.skull}Fight</button></div></div>`;
  wireBack(home);
  const upd=()=>{$('#incl').textContent=TOPICS.filter(t=>pick.has(t.unit)).map(t=>t.name).join(' · ')||'Pick at least one unit.';$('#fight').disabled=!pick.size};
  $$('#seg button').forEach(b=>b.onclick=()=>{const u=b.dataset.u;pick.has(u)?pick.delete(u):pick.add(u);b.setAttribute('aria-pressed',pick.has(u));upd()});upd();
  $('#fight').onclick=()=>go(boss,[...pick]);
}
function boss(units){
  view.innerHTML=`${backBtn('Leave the fight')}<div class="tophead"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">${I.skull}</span><div><div class="eyebrow">Boss Fight</div><h1>The Final Exam</h1></div></div><div id="b"></div>`;
  wireBack(bossSetup);
  const pool=Object.values(QI).filter(q=>units.includes(q.topic.unit));
  runSession($('#b'),{items:sample(pool,20),hearts:3,again:()=>go(boss,units),exit:()=>go(home),onFinish:st=>{if(st.hearts>0){gain(50,true);toast('Boss defeated: +50 XP')}}});
}
function review(){
  view.innerHTML=`${backBtn('Home')}<div class="tophead"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">${I.redo}</span><div><div class="eyebrow">Arcade</div><h1>Review Pile</h1></div></div><div id="b"></div>`;
  wireBack(home);
  const pool=Object.keys(S.missed).map(k=>QI[k]).filter(Boolean);
  if(!pool.length){$('#b').innerHTML=`<div class="panel result"><div class="big">0</div><h2>Nothing to review.</h2><p class="muted">Questions you miss anywhere land here. Get one right and it leaves the pile.</p></div>`;return}
  runSession($('#b'),{items:shuffle(pool).slice(0,15),again:()=>go(review),exit:()=>go(home)});
}

window.ARC={gain,toast,confetti,beep};
hud();home();
})();
