/* ================= LINUX LAB: SEED WORLD ================= */
function rngSeed(s){return ()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}
const DAY=864e5;
function seedWorld(){
  SIM.hosts={};SIM.stack=[];SIM.jobs=[];SIM.notices=[];SIM.known={};SL.jobs=[];
  const R=rngSeed(6100);const gauss=()=>{let u=R()||1e-9,v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
  /* ---------- laptop ---------- */
  const L=mkHost('laptop','mf9i-laptop','mf9i-laptop','ubuntu');const H=L.home;
  const P=(p,c,o)=>put(L,H+'/'+p,c,o);const D=p=>ensureDir(L,H+'/'+p);
  P('README-start.txt',`Welcome to the Linux Lab (simulated).

You are on your laptop. Try:
  ls -la                  cd linux-lab && ls
  ssh mf9i@herschel-nfs.cs.mtsu.edu     ssh mf9i@babbage.mtsu.edu
  help                    (list of commands)   man ls

Open "Missions" at the top of this panel for guided practice.
`);
  // ---- linux-lab (day 1) ----
  const LL='linux-lab/';
  P(LL+'README-lab.md','# linux-lab\nOne directory per activity. Everything is fake data. Break anything.\n');
  const days=[9,14,11,10,13];for(let i=1;i<=5;i++)P(LL+`exp07/raw/instrument_a/run0${i}.dat`,`${(R()*10).toFixed(3)}\n`,{mt:Date.parse(`2026-03-${p2(days[i-1])}T${p2(8+i)}:${p2(15+i*7)}:00`)});
  for(let i=1;i<=3;i++)P(LL+`exp07/raw/instrument_b/run0${i}.dat`,`${(R()*10).toFixed(3)}\n`);
  P(LL+'exp07/processed/summary.csv','run,mean\nrun01,4.21\nrun02,5.03\n');P(LL+'exp07/logs/job.log','[INFO] start\n[INFO] step 1 ok\n[ERROR] step 2 diverged\n[INFO] done\n');
  P(LL+'exp07/README.md','# exp07 diffusion runs\n');P(LL+'exp07/.hidden_notes','secret\n');D(LL+'exp07/figures');
  for(let i=1;i<=120;i++)P(LL+`globlab/sample${String(i).padStart(3,'0')}.txt`,`sample ${i}\n`);
  for(let i=1;i<=12;i++)P(LL+`globlab/run${p2(i)}.dat`,`${i}\n`);
  P(LL+'globlab/notes.md','notes\n');P(LL+'globlab/sample999.txt.bak','backup\n');P(LL+'globlab/subdir/sample050.txt','in subdir\n');
  let meas='id,site,instrument,date,value,flag\n';for(let i=1;i<=4000;i++){const s=1+((i-1)%8);meas+=`${i},site0${s},inst${1+i%3},2025-${p2(1+i%12)}-${p2(1+i%28)},${(12+s*1.5+gauss()*2).toFixed(3)},${R()<0.02?'bad':R()<0.03?'suspect':'ok'}\n`}
  P(LL+'inspect/measurements.csv',meas);P(LL+'inspect/measurements.csv.gz',meas,{gz:true,was:'measurements.csv'});
  P(LL+'inspect/mystery.dat','\x00\x13\x88binary',{bin:true,sz:2048});P(LL+'inspect/unknown_blob','%PDF-1.4\n% fake pdf\n',{sz:18342});
  P(LL+'inspect/windows_export.csv','id,site,value\r\n1,site01,1.5\r\n2,site02,2.25\r\n3,site03,3.0\r\n');
  P(LL+'findlab/project_a/data/medium.bin','',{bin:true,sz:3200000});P(LL+'findlab/project_a/data/small.csv','a,b\n1,2\n');
  P(LL+'findlab/project_b/data/big_matrix.bin','',{bin:true,sz:13100000});D(LL+'findlab/project_c/scratch');P(LL+'findlab/project_c/empty.txt','');
  ['project_a','project_b','project_c'].forEach((pr,k)=>{for(let i=1;i<=3;i++)P(LL+`findlab/${pr}/logs/run${i}.log`,`log ${i}\n`,{mt:Date.parse(i===1?'2024-06-01':'2025-0'+(i+k)+'-10')})});
  P(LL+'findlab/project_b/results.csv','x,y\n1,2\n3,4\n');
  P(LL+'permlab/analyse.sh','#!/usr/bin/env bash\necho "the script ran"\n',{m:0o644});
  P(LL+'permlab/id_demo','-----BEGIN OPENSSH PRIVATE KEY----- (demo)\n',{m:0o644});
  ensureDir(L,H+'/'+LL+'permlab/locked').m=0o600;put(L,H+'/'+LL+'permlab/locked/treasure.txt','You found it!\n');
  for(let i=1;i<=3;i++)P(LL+`permlab/raw/measurement0${i}.dat`,`${i}.0\n`);P(LL+'permlab/shared/a.csv','x\n1\n');P(LL+'permlab/shared/b.csv','x\n2\n');
  P(LL+'linklab/run_2026_03_12/out.txt','old run\n');P(LL+'linklab/run_2026_03_14/out.txt','new run\n');ensureDir(L,H+'/'+LL+'linklab').kids.latest=lnode('run_2026_03_12');
  ensureDir(L,H+'/'+LL+'linklab').kids.broken=lnode('does_not_exist');
  D(LL+'sandbox');P(LL+'sandbox/my results.csv','id,score\n1,0.91\n');
  P(LL+'template/README.md','# template\n');P(LL+'template/config/params.yaml','seed: 42\n');P(LL+'template/src/main.py','print("hello")\n');
  for(const s of ['README.md','logs/a.log','logs/b.log','data/x.csv','figures/f1.png']) P(LL+'archivelab/exp07/'+s,s.endsWith('.png')?'':'content '+s+'\n',s.endsWith('.png')?{bin:true,sz:204800}:{});
  // ---- linux-lab2 (day 2) ----
  const L2='linux-lab2/';let m2='id,site,instrument,date,value,flag\n';
  for(let i=1;i<=2000;i++){const s=1+((i*7)%8);const yr=R()<0.4?2024:2025;m2+=`${i},site0${s},inst${1+(i%3)},${yr}-${p2(1+(i*5)%12)}-${p2(1+(i*3)%28)},${(9+s*1.6+gauss()*3).toFixed(3)},${R()<0.0025*4?'bad':R()<0.012?'suspect':'ok'}\n`}
  P(L2+'measurements.csv',m2);
  P(L2+'metadata.csv','site,region,elevation\nsite03,north,412\nsite01,north,655\nsite07,south,88\nsite02,north,509\nsite05,east,240\nsite04,east,301\nsite06,south,120\nsite09,west,330\n');
  const mods=['solver','io','mesh','solver','io','solver','mpi','mesh'];
  for(let r=1;r<=5;r++){let lg='';for(let i=1;i<=60;i++){const er=R()<0.18;lg+=`[${er?'ERROR':R()<0.2?'WARN':'INFO'}] ${mods[(i*r)%8]} step ${i} ${er?'failed':'completed'}\n`}P(L2+`logs/run_0${r}.log.gz`,lg,{gz:true,was:`run_0${r}.log`})}
  P(L2+'text/abstract.txt','We present a fast solver for the sparse problem. The solver converges for every problem we tried, and the method scales to large solutions. Our method finds solutions where the classic solver fails.\n');
  P(L2+'text/stopwords.txt','a\nan\nand\nfor\nthe\nwe\nour\nwhere\nevery\nto\nof\nfinds\npresent\ntried\n');
  P(L2+'messy/params.conf','# solver parameters\ntolerance = 1e-8\n\n# iteration limit\nmax_iter = 500\nverbose = true\n\noutdir = results/\n');
  P(L2+'messy/windows.csv','id,site,value\r\n1,site01,1.5\r\n2,site02,2.25\r\n');
  P(L2+'messy/quoted.csv','id,name,affiliation,score\n1,"Smith, John",MIT,0.91\n2,"Lee, Ann",MTSU,0.88\n');
  P(L2+'messy/regions.bed','chr1 100 200\nchr10 300 400\nchr1 500 600\nCHRX 1 2\nchr11 7 8\nchr2 900 950\n');
  // ---- awk/sed lecture data ----
  P('bio/variants.bed','chr1\t1000\t15000\tINV\nchr11\t84749826\t84758351\tINV\nchr2\t500\t900\tDEL\nchr11\t100\t9000\tDUP\nchr1\t20000\t35000\tINV\n');
  P('bio/SV.tsv','sample\tchr\tstart\tend\ttype\tscore\nS1\tchr11\t1000\t4000\tINV\t55\nS2\tchr11\t5000\t12000\tINV\t71\nS3\tchr1\t20000\t35000\tINV\t64\nS4\tchr11\t30000\t41000\tINV\t80\nS5\tchr11\t100\t9000\tDEL\t40\n');
  P('bio/names.txt','Smith, John\nLee, Ann\nGarcia, Maria\n');
  P('bio/example.vcf','##fileformat=VCFv4.2\n##source=sim\n#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\nchr11\t84700100\t.\tA\tG\t45\tPASS\t.\nchr11\t84900000\t.\tC\tT\t12\tLowQual\t.\nchr1\t5000\t.\tG\tA\t60\tPASS\t.\n');
  P('bio/annotation.gff','chr1\tsim\tgene\t1000\t5000\t.\t+\t.\tID=gene1;Name=abc1\nchr1\tsim\texon\t1000\t1500\t.\t+\t.\tParent=gene1\nchr11\tsim\tgene\t84700000\t84760000\t.\t-\t.\tID=gene2;Name=dlg2\n');
  P('code/hello.f90','program hello\n  implicit none\n  print *, "Hello from Fortran"\nend program hello\n');
  P('code/hello.c','#include <stdio.h>\nint main(void){ printf("Hello from C\\n"); return 0; }\n');
  P('code/analysis.py','# sim: runtime=8\nprint("loading data")\nprint("mean = 16.85")\n');
  P('.ssh/id_ed25519','-----BEGIN OPENSSH PRIVATE KEY----- (demo)\n',{m:0o600});ensureDir(L,H+'/.ssh').m=0o700;
  L.ip='127.0.0.1';
  L.procs.push({pid:1,user:'root',cmd:'/sbin/init splash',tty:'?',stat:'Ss',cpu:0,mem:0.1,start:T0-9e6},{pid:812,user:'root',cmd:'/usr/sbin/sshd -D',tty:'?',stat:'Ss',cpu:0,mem:0.1,start:T0-9e6},
    {pid:2210,user:USER,cmd:'/usr/bin/gnome-shell',tty:'tty2',stat:'Sl',cpu:3.1,mem:2.4,start:T0-8e6},{pid:3051,user:USER,cmd:'/usr/lib/firefox/firefox',tty:'tty2',stat:'Sl',cpu:6.2,mem:5.8,start:T0-7e6},
    {pid:4021,user:USER,cmd:'-bash',tty:'pts/0',stat:'Ss',cpu:0,mem:0.1,start:T0-1e5,shell:true},
    {pid:4242,user:USER,cmd:'python3 stuck_solver.py',tty:'pts/0',stat:'R',cpu:99.3,mem:3.2,start:T0-3.6e6,stubborn:true});
  /* ---------- herschel ---------- */
  const Hs=mkHost('herschel','herschel-nfs','herschel-nfs.cs.mtsu.edu','ubuntu');Hs.ip='161.45.162.71';Hs.fp='u1Qv8pHr2kM3bZ9sYw4E0xLq7c5TtJfN6aRgD2hVy0o';
  Hs.motd=`Welcome to Ubuntu 22.04.4 LTS (GNU/Linux 5.15.0-112-generic x86_64)\n\n  herschel-nfs.cs.mtsu.edu  ·  MTSU Computer Science\n  Please keep large data out of your home directory.\n\n`;
  const hp=(p,c,o)=>put(Hs,Hs.home+'/'+p,c,o);
  hp('README.txt','herschel-nfs home directory.\nPractise: pwd, du -sh, quota -s, tmux, ps, top, kill, scp.\n');
  hp('data/results.txt','run,mean,sd\n1,16.85,4.14\n2,16.75,3.62\n');hp('data/big_run.bin','',{bin:true,sz:2.6e9});hp('data/raw/reads1.fq','',{bin:true,sz:9.5e8});
  hp('project/analysis.py','# sim: runtime=300\n# sim: writes=results/summary.csv\nprint("starting long analysis (about 5 minutes)")\nprint("finished")\n');ensureDir(Hs,Hs.home+'/project/results');
  hp('project/notes.md','# project notes\n');hp('software/tool.tar.gz','x',{gz:true,tar:false,sz:4.2e8});
  Hs.procs.push({pid:1,user:'root',cmd:'/sbin/init',tty:'?',stat:'Ss',cpu:0,mem:0.1,start:T0-5e8},{pid:1532,user:'jsmith',cmd:'python3 train_big.py',tty:'pts/3',stat:'R',cpu:97.8,mem:11.2,start:T0-7e6},
    {pid:1610,user:'akheder',cmd:'vim thesis.tex',tty:'pts/4',stat:'S+',cpu:0,mem:0.1,start:T0-3e6},{pid:2077,user:'rtobasei',cmd:'Rscript model.R',tty:'pts/1',stat:'R',cpu:45.0,mem:4.1,start:T0-2e6},
    {pid:5120,user:USER,cmd:'-bash',tty:'pts/0',stat:'Ss',cpu:0,mem:0.1,start:T0,shell:true});
  /* ---------- babbage ---------- */
  const B=mkHost('babbage','babbage','babbage.mtsu.edu','rhel');B.ip='161.45.48.20';B.fp='Zx3n0Pq8LkR2vW7sYb5cT1mH9dJ4fG6aE0uKoNi2Qyc';
  B.motd=`\n  ===================================================================\n   babbage.mtsu.edu  ·  MTSU research computing cluster\n   Login nodes are for editing, compiling and submitting jobs.\n   Run computations with sbatch or srun, NOT on the login node.\n   Partitions: research-cpu (default), research-gpu, research-dual-gpu,\n               big-memory, interactive-cpu        (sinfo for details)\n  ===================================================================\n\n`;
  const bp=(p,c,o)=>put(B,B.home+'/'+p,c,o);
  const samples=Array.from({length:10},(_,i)=>`sample${p2(i+1)}`);bp('samples.txt',samples.join('\n')+'\n');
  for(const s of samples){bp(`${s}_R1.fastq.gz`,`@${s}.r1\nACGT\n+\nFFFF\n`,{gz:true,sz:1.8e8+Math.round(R()*4e7)});bp(`${s}_R2.fastq.gz`,`@${s}.r1\nTGCA\n+\nFFFF\n`,{gz:true,sz:1.8e8+Math.round(R()*4e7)})}
  bp('reference.fa','>chr1\nACGTACGTACGT\n>chr11\nGGCCTTAA\n');
  put(B,'/project/genomics/reference/reference.fa','>chr1\nACGTACGTACGT\n>chr11\nGGCCTTAA\n',{u:'root',g:'csds'});
  bp('scripts/big_matrix.py','# sim: mem=6G\n# sim: runtime=40\nprint("allocating a 6 GB matrix")\nprint("done")\n');
  bp('scripts/oom_test.slurm','#!/bin/bash\n#SBATCH --job-name=oom_test\n#SBATCH --cpus-per-task=2\n#SBATCH --mem=1G\n#SBATCH --time=00:10:00\n#SBATCH --output=oom_%j.out\n\npython3 big_matrix.py\n');
  bp('scripts/slow.slurm','#!/bin/bash\n#SBATCH --job-name=slow\n#SBATCH --time=00:01:00\n#SBATCH --output=slow_%j.out\n\necho "starting"\nsleep 300\necho "finished"\n');
  bp('README_babbage.txt',`Practice files for the Slurm lecture:
  samples.txt              10 sample names (one per line)
  sample01_R1.fastq.gz ... paired reads for each sample
  /project/genomics/reference/reference.fa   reference genome
  scripts/oom_test.slurm   a job that runs out of memory (fix it!)
  scripts/slow.slurm       a job that hits its time limit
Remember: mkdir -p logs before using --output=logs/...
`);
  B.procs.push({pid:1,user:'root',cmd:'/usr/lib/systemd/systemd',tty:'?',stat:'Ss',cpu:0,mem:0.1,start:T0-9e8},{pid:2201,user:'root',cmd:'/usr/sbin/slurmctld',tty:'?',stat:'Ssl',cpu:1.2,mem:0.6,start:T0-9e8},
    {pid:7310,user:'jsmith',cmd:'scp -r results/ laptop:',tty:'pts/2',stat:'S',cpu:2.3,mem:0.1,start:T0-6e5},{pid:9001,user:USER,cmd:'-bash',tty:'pts/0',stat:'Ss',cpu:0,mem:0.1,start:T0,shell:true});
  SL.others=[{jid:'581977',id:581977,user:'jsmith',name:'train_rn',part:'research-gpu',state:'RUNNING',start:T0-5.4e6,base:0,node:'gpu03',cpus:16,mem:131072,limit:172800},
    {jid:'582044',id:582044,user:'akheder',name:'assembly',part:'big-memory',state:'RUNNING',start:T0-9.9e6,base:0,node:'bigmem01',cpus:64,mem:1024000,limit:259200},
    {jid:'582101',id:582101,user:'rtobasei',name:'pangenom',part:'research-cpu',state:'PENDING',reason:'Resources',cpus:64,mem:250000,limit:604800},
    {jid:'582118',id:582118,user:'lchen',name:'vcall_22',part:'research-cpu',state:'RUNNING',start:T0-1.2e6,base:0,node:'node017',cpus:8,mem:32768,limit:28800}];
  SIM.stack=[mkSession(L,{kind:'local'})];
}
