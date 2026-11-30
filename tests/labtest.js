const fs=require('fs');const dir=__dirname;
const src=['lab-core.js','lab-cmds.js','lab-text.js','lab-remote.js','lab-seed.js'].map(f=>fs.readFileSync(dir+'/../src/'+f,'utf8')).join('\n');
const harness=`
let OUT='';const answers=[];
SIM.term={print:(s,c)=>{OUT+=(c==='err'?s.split('\\n').map(l=>l?'!'+l:l).join('\\n'):s)},clear(){},ask:async q=>{OUT+=q;const a=answers.shift()??'';OUT+=(q.includes('password')?'****':a)+'\\n';return a},tmuxEnter(){},edit:async()=>null};
SIM.pushSession=s=>SIM.stack.push(s);
seedWorld();
async function run(line,...ans){answers.push(...ans);OUT='';const s=cur();
  try{await execLine(s,line,{io:{out:x=>OUT+=x,err:x=>OUT+=x.split('\\n').map(l=>l?'!'+l:l).join('\\n')},sig:mkSig()})}
  catch(e){if(e instanceof SessionExit){SIM.stack.pop();OUT+='[logout]\\n'}else{OUT+='EXC '+e.stack}}
  return OUT}
module.exports={run,SIM,SL,cur,schedTick};
`;
const m={exports:{}};new Function('module','require','setTimeout','setInterval','clearInterval',src+harness)(m,require,setTimeout,setInterval,clearInterval);
const {run,SIM:S,SL:SLM}=m.exports;
const tests=[
 'pwd','cd linux-lab && ls','ls -ltr exp07/raw/instrument_a','cd -','cd linux-lab; ls -a exp07 | wc -l',
 'echo sample00[1-3].txt','cd globlab; ls sample*7.txt | wc -l; echo *.qqq; ls *.qqq; cd ..',
 'mkdir -p sandbox/exp09/{raw,processed,figures,logs} && ls sandbox/exp09','cp -a template/. sandbox/exp09/ && ls sandbox/exp09',
 'cp sandbox/my results.csv sandbox/exp09/','cp "sandbox/my results.csv" sandbox/exp09/ && ls sandbox/exp09',
 'mkdir sandbox/t2; cp -r template sandbox/t2; ls sandbox/t2',
 'wc -l inspect/measurements.csv','file inspect/mystery.dat inspect/measurements.csv.gz inspect/unknown_blob inspect/windows_export.csv',
 'zcat inspect/measurements.csv.gz | head -3','cat -A inspect/windows_export.csv | head -2','tail -n +2 inspect/measurements.csv | head -2',
 'find findlab -name "*.log" | wc -l','find findlab -type f -size +1M','find findlab -type d -empty','du -sh findlab/* | sort -h',
 'find findlab -name "*.csv" -exec wc -l {} +',
 './permlab/analyse.sh','chmod u+x permlab/analyse.sh; ls -l permlab/analyse.sh; ./permlab/analyse.sh',
 'ls permlab/locked; cat permlab/locked/treasure.txt; chmod u+x permlab/locked; cat permlab/locked/treasure.txt',
 'chmod 600 permlab/id_demo; ls -l permlab/id_demo','chmod -R g+rX permlab/shared; ls -l permlab/shared',
 'cd archivelab; tar -czf exp07.tar.gz exp07/ && ls -lh exp07.tar.gz; tar -tzf exp07.tar.gz | head -3; tar -cfz a.tgz exp07; cd ..',
 'cd ~/linux-lab2; grep -c site01 measurements.csv; grep -cE "^[0-9]+,site0[13]," measurements.csv',
 'awk -F, \'NR>1 {print $6}\' measurements.csv | sort | uniq -c | sort -rn',
 'awk -F, \'NR>1 {s+=$5; ss+=$5*$5; n++} END {m=s/n; printf "n=%d mean=%.4f sd=%.4f\\n", n, m, sqrt(ss/n - m*m)}\' measurements.csv',
 'awk -F, \'$5 > max {max=$5; row=$0} END {print row}\' measurements.csv','awk -F, \'NR<=2 {print NR, NF, $2, $NF}\' measurements.csv',
 'awk -F, \'NR>1 {c[$2]++} END {for (k in c) print k, c[k]}\' measurements.csv | sort',
 'zcat logs/*.log.gz | grep ERROR | awk \'{print $2}\' | sort | uniq -c | sort -rn','zgrep -c ERROR logs/*.log.gz',
 'grep -vE "^#|^$" messy/params.conf','sed -n \'2,4p\' measurements.csv','sed \'/^#/d\' messy/params.conf | sed \'/^$/d\'','head -3 measurements.csv | sed \'s/site0/station0/g\'',
 'cut -d, -f2,5 measurements.csv | head -3','cut -d, -f2 messy/quoted.csv','tr -cs \'A-Za-z\' \'\\n\' < text/abstract.txt | tr \'A-Z\' \'a-z\' | grep -vwFf text/stopwords.txt | sort | uniq -c | sort -rn | head -4',
 'printf "9\\n10\\n100\\n2\\n" | sort; printf "9\\n10\\n100\\n2\\n" | sort -n','sort -t, -k5,5nr measurements.csv | head -3',
 'ls nosuch measurements.csv > found.txt 2> missing.txt; cat found.txt missing.txt','ls nosuch measurements.csv > both.txt 2>&1; cat both.txt','ls nosuch 2>&1 > x.txt',
 'grep -q site01 measurements.csv; echo $?; grep -q site99 measurements.csv; echo $?','false && echo no || echo yes',
 'cd ~/bio; sed -E \'s/([^,]*), (.*)/\\2 \\1/\' names.txt','awk \'NR>1 && $2=="chr11" && $5=="INV" && ($4-$3)>=5000 {print $2,$3,$4,$4-$3,$6}\' SV.tsv',
 'sed \'1d\' SV.tsv | awk -F\'\\t\' \'$2=="chr11" && $5=="INV" && ($4-$3)>=5000 {print $2,$3,$4,$4-$3,$6}\' | sort -k2,2n',
 'awk -F\'\\t\' \'!/^#/ && $6>=30 {print $1,$2}\' example.vcf','awk -F\'\\t\' \'$3=="gene" {print $9}\' annotation.gff | sed \'s/.*Name=//\'',
 'awk \'BEGIN{OFS="\\t"} {print $0,$3-$2}\' variants.bed','for f in *.bed *.tsv; do wc -l $f; done',
 'echo $(( 3 + 4 * 2 )); X=hello; echo "$X world ${X}"; echo \'$X\'','echo ~ ; cd ~; pwd',
 'ps','kill 4242; ps -u mf9i | grep stuck; kill -9 4242; ps -u mf9i | grep stuck',
 'ssh mf9i@babbage.mtsu.edu',
];
(async()=>{
 for(const t of tests){const o=await run(t);console.log('$ '+t+'\n'+o.replace(/\n$/,'').split('\n').slice(0,14).join('\n'))}
 console.log('$ ssh (auth)\n'+await run('ssh mf9i@babbage.mtsu.edu','yes','pw'));
 for(const t of ['hostname','pwd; ls','sbatch scripts/oom_test.slurm','module avail 2>&1 | grep bwa','bwa','module load bwa samtools; module list','sinfo','squeue -u $USER']) console.log('$ '+t+'\n'+await run(t));
 // write a job
 await run('mkdir -p logs');
 const B=S.hosts.babbage;const put2=(p,c)=>{const d=B.root.kids.home.kids.mf9i;d.kids[p]={t:'f',m:0o644,u:'mf9i',g:'mf9i',mt:Date.now(),c}};
 put2('hello.slurm','#!/bin/bash\n#SBATCH --job-name=hello\n#SBATCH --output=hello_%j.out\n#SBATCH --error=hello_%j.err\n#SBATCH --time=00:05:00\n#SBATCH --cpus-per-task=1\n#SBATCH --mem-per-cpu=1G\n#SBATCH --partition=research-cpu\necho "Job ID: $SLURM_JOB_ID"\necho "Node: $(hostname)"\ndate\nsleep 10\necho "Job finished"\n');
 put2('arr.slurm','#!/bin/bash\n#SBATCH --job-name=sample\n#SBATCH --cpus-per-task=8\n#SBATCH --mem=32G\n#SBATCH --time=04:00:00\n#SBATCH --output=logs/%A_%a.out\n#SBATCH --error=logs/%A_%a.err\n#SBATCH --array=1-4%2\nset -euo pipefail\nSAMPLE=$(sed -n "${SLURM_ARRAY_TASK_ID}p" samples.txt)\necho "Task $SLURM_ARRAY_TASK_ID sample $SAMPLE"\nmodule purge\nmodule load bwa samtools\nbwa mem -t $SLURM_CPUS_PER_TASK reference.fa ${SAMPLE}_R1.fastq.gz ${SAMPLE}_R2.fastq.gz | samtools sort -@ 8 -o ${SAMPLE}.sorted.bam\nsamtools index ${SAMPLE}.sorted.bam\nsamtools quickcheck ${SAMPLE}.sorted.bam && echo OK\n');
 put2('bad.slurm','#!/bin/bash\n#SBATCH --cpu=2\necho hi\n');
 put2('late.slurm','#!/bin/bash\necho hi\n#SBATCH --mem=4G\n');
 for(const t of ['sbatch hello.slurm','sbatch arr.slurm','sbatch bad.slurm','sbatch late.slurm','cd scripts; sbatch oom_test.slurm; cd ..','squeue -u mf9i'])console.log('$ '+t+'\n'+await run(t));
 await new Promise(r=>setTimeout(r,26000));
 for(const t of ['squeue -u mf9i','sacct --format=JobID,JobName,State,ExitCode,Elapsed,MaxRSS,ReqMem','ls logs; cat logs/*_1.out logs/*_1.err | head -12','cat hello_*.out','ls *.bam*','cat scripts/oom_*.out','scontrol show job '+SLM.jobs[0].id])console.log('$ '+t+'\n'+await run(t));
 console.log('$ exit\n'+await run('exit'));
 console.log('$ scp\n'+await run('cd; echo "Hello from my computer" > hello.txt; scp hello.txt mf9i@babbage.mtsu.edu:~/','pw'));
 console.log(await run('ssh mf9i@babbage.mtsu.edu "ls hello.txt; cat hello.txt"','pw'));
 console.log(await run('scp -r mf9i@herschel-nfs.cs.mtsu.edu:~/data .','yes','pw'));console.log(await run('ls data'));
 process.exit(0);
})();
