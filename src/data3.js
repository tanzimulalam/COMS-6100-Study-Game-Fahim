/* ============ DATA: ARCADE LEVELS ============ */
/* FORGE lines: [rank, text, after?]. rank 0 shebang (first), 1 #SBATCH (before everything else), 2 set -euo (after #SBATCH, before body), 3 body.
   after = indexes of lines that must appear earlier; body lines without them can go anywhere in the body. */
const FORGE=[
{title:'Hello, Slurm',level:'warm-up',req:['Job name `hello`','stdout to `hello_%j.out`, stderr to `hello_%j.err`','5 minutes, 1 task, 1 CPU, 1 GB per CPU','Partition `research-cpu`','Print the job ID and the node, run `date`, sleep 10 s, then print "Job finished"'],
 lines:[[0,'#!/bin/bash'],[1,'#SBATCH --job-name=hello'],[1,'#SBATCH --output=hello_%j.out'],[1,'#SBATCH --error=hello_%j.err'],[1,'#SBATCH --time=00:05:00'],[1,'#SBATCH --ntasks=1'],[1,'#SBATCH --cpus-per-task=1'],[1,'#SBATCH --mem-per-cpu=1G'],[1,'#SBATCH --partition=research-cpu'],[3,'echo "Job ID: $SLURM_JOB_ID"'],[3,'echo "Node: $(hostname)"'],[3,'date'],[3,'sleep 10',[9,10,11]],[3,'echo "Job finished"',[12]]],
 bad:[['#SBATCH --mem-per-cpu=1M','`1M` is one megabyte. The requirement is 1 GB: `1G`.'],['#SBATCH --output=hello.out','The requirement includes the job ID: `%j` keeps runs from overwriting each other.'],['#SBATCH --partition=research-gpu','Nothing here needs a GPU. Use `research-cpu`.'],['srun --pty bash','`srun --pty bash` starts an interactive session. It does not belong inside a batch script.']],
 done:'Submit with `sbatch hello_slurm.sh`, then `squeue -u $USER`.'},
{title:'Practice 1: basic job',level:'easy',req:['Request 2 CPUs and 4 GB RAM','10-minute limit','Print the job ID, the hostname and the date','Sleep 30 seconds'],
 lines:[[0,'#!/bin/bash'],[1,'#SBATCH --job-name=practice'],[1,'#SBATCH --cpus-per-task=2'],[1,'#SBATCH --mem=4G'],[1,'#SBATCH --time=00:10:00'],[1,'#SBATCH --output=practice_%j.out'],[3,'echo "Job ID: $SLURM_JOB_ID"'],[3,'hostname'],[3,'date'],[3,'sleep 30',[6,7,8]]],
 bad:[['#SBATCH --time=10:00:00','That is 10 HOURS. Ten minutes is `00:10:00`.'],['#SBATCH --mem=4M','4 megabytes. You want `4G`.'],['#SBATCH --cpus-per-task=4','The requirement is 2 CPUs.'],['sbatch practice.slurm','You run sbatch on the login node to submit the script. It is not a line inside the script.']],
 done:'Prove success afterwards: `sacct -j JOBID --format=JobID,State,ExitCode,Elapsed,MaxRSS` should show COMPLETED and 0:0.'},
{title:'BWA mapping job',level:'medium',req:['Job name `bwa_map`, logs in `logs/` named by job name and ID','16 CPUs, 64 GB, 8 hours','Fail fast on errors, unset variables and pipe failures','Clean module environment, then load bwa and samtools','Run bwa with exactly as many threads as CPUs requested'],
 lines:[[0,'#!/bin/bash'],[1,'#SBATCH --job-name=bwa_map'],[1,'#SBATCH --cpus-per-task=16'],[1,'#SBATCH --mem=64G'],[1,'#SBATCH --time=08:00:00'],[1,'#SBATCH --output=logs/%x_%j.out'],[1,'#SBATCH --error=logs/%x_%j.err'],[2,'set -euo pipefail'],[3,'module purge'],[3,'module load bwa',[8]],[3,'module load samtools',[8]],[3,'bwa mem -t $SLURM_CPUS_PER_TASK reference.fa R1.fastq.gz R2.fastq.gz > sample.sam',[9]]],
 bad:[['bwa mem -t 32 reference.fa R1.fastq.gz R2.fastq.gz > sample.sam','32 threads on 16 CPUs. Never ask for more threads than CPUs: use `$SLURM_CPUS_PER_TASK`.'],['#SBATCH --gpus=1','bwa is CPU software, so a GPU request just makes the job wait longer in the queue.'],['#SBATCH --mem=64','No unit means megabytes. Write `64G`.'],['set -e','Only `-e`. The requirement also wants `-u` and `pipefail`.']],
 done:'Remember `mkdir -p logs` before submitting. Slurm will not create the folder.'},
{title:'GPU training job',level:'medium',req:['Partition `research-gpu`, 1 GPU','8 CPUs, 64 GB, 4 hours','Load CUDA','Print the GPU status, then run `python train_model.py`'],
 lines:[[0,'#!/bin/bash'],[1,'#SBATCH --job-name=ml_training'],[1,'#SBATCH --partition=research-gpu'],[1,'#SBATCH --gpus=1'],[1,'#SBATCH --cpus-per-task=8'],[1,'#SBATCH --mem=64G'],[1,'#SBATCH --time=04:00:00'],[3,'module purge'],[3,'module load cuda',[7]],[3,'nvidia-smi',[8]],[3,'python train_model.py',[8,9]]],
 bad:[['#SBATCH --partition=research-cpu','CPU nodes have no GPU.'],['#SBATCH --gpus=8','The requirement is 1 GPU. Over-asking delays the job.'],['module load bwa','Not needed for training.'],['#SBATCH --time=04:00','`04:00` is read as 4 minutes (MM:SS). Write `04:00:00`.']],
 done:'Partition names and GPU options vary by cluster: check `sinfo` first.'},
{title:'Job array with a sample list',level:'hard',req:['1000 tasks, at most 3 running at once','8 CPUs, 32 GB, 4 hours each','Separate log per task: master ID and task ID','Fail fast','Each task reads its own line of `samples.txt` into SAMPLE, prints the task ID and SAMPLE, then runs `./process_sample.sh "$SAMPLE"` with samtools loaded'],
 lines:[[0,'#!/bin/bash'],[1,'#SBATCH --job-name=sample'],[1,'#SBATCH --cpus-per-task=8'],[1,'#SBATCH --mem=32G'],[1,'#SBATCH --time=04:00:00'],[1,'#SBATCH --output=logs/%A_%a.out'],[1,'#SBATCH --error=logs/%A_%a.err'],[1,'#SBATCH --array=1-1000%3'],[2,'set -euo pipefail'],[3,'SAMPLE=$(sed -n "${SLURM_ARRAY_TASK_ID}p" samples.txt)'],[3,'echo "Task ID: $SLURM_ARRAY_TASK_ID"'],[3,'echo "Sample: $SAMPLE"',[9]],[3,'module purge'],[3,'module load samtools',[12]],[3,'./process_sample.sh "$SAMPLE"',[9,13]]],
 bad:[['#SBATCH --array=1-1000','No concurrency limit: all 1000 tasks could start at once. Add `%3`.'],['#SBATCH --output=logs/sample.out','All 1000 tasks would write into one file. Use `%A_%a`.'],['SAMPLE=$(head -n 1 samples.txt)','Every task would get the first sample. Use sed with `$SLURM_ARRAY_TASK_ID`.'],['SAMPLE=$(sed -n "$SLURM_JOB_IDp" samples.txt)','The job ID is not the line number. You need `${SLURM_ARRAY_TASK_ID}`.']],
 done:'This matches the lecture\'s array example. Cancel one task with `scancel JOBID_17`.'},
{title:'Final challenge: 100 samples',level:'exam',req:['100 samples, max 10 running at once','8 CPUs, 32 GB, 2 hours per sample, partition `research-cpu`','Separate .out and .err per sample','Fail fast, clean modules, load bwa and samtools','Pick this task\'s SAMPLE and set REF to `/project/genomics/reference/reference.fa`','Map, sort to `${SAMPLE}.sorted.bam`, index it, validate it with quickcheck, then print "Completed $SAMPLE"'],
 lines:[[0,'#!/bin/bash'],[1,'#SBATCH --job-name=bwa_map'],[1,'#SBATCH --cpus-per-task=8'],[1,'#SBATCH --mem=32G'],[1,'#SBATCH --time=02:00:00'],[1,'#SBATCH --partition=research-cpu'],[1,'#SBATCH --output=logs/%A_%a.out'],[1,'#SBATCH --error=logs/%A_%a.err'],[1,'#SBATCH --array=1-100%10'],[2,'set -euo pipefail'],[3,'module purge'],[3,'module load bwa',[10]],[3,'module load samtools',[10]],[3,'SAMPLE=$(sed -n "${SLURM_ARRAY_TASK_ID}p" samples.txt)'],[3,'REF=/project/genomics/reference/reference.fa'],[3,'bwa mem -t "$SLURM_CPUS_PER_TASK" "$REF" "${SAMPLE}_R1.fastq.gz" "${SAMPLE}_R2.fastq.gz" | samtools sort -@ "$SLURM_CPUS_PER_TASK" -o "${SAMPLE}.sorted.bam"',[11,12,13,14]],[3,'samtools index "${SAMPLE}.sorted.bam"',[15]],[3,'samtools quickcheck "${SAMPLE}.sorted.bam"',[16]],[3,'echo "Completed $SAMPLE"',[17]]],
 bad:[['#SBATCH --array=1-100%100','That allows all 100 at once. The limit is 10.'],['#SBATCH --time=02:00','Read as 2 minutes. Write `02:00:00`.'],['#SBATCH --mem=32G --gpus=1','No GPU is needed for mapping.'],['samtools index sample.sorted.bam','Hard-coded name: every task would index the same file. Use `"${SAMPLE}.sorted.bam"`.']],
 done:'Then: `sbatch map_samples.slurm`, `squeue -u $USER`, `sacct -j ID --format=JobID,State,ExitCode,Elapsed,MaxRSS`, and resubmit only the failed IDs with `sbatch --array=17,42 map_samples.slurm`.'}
];

const sbatchFirst=t=>{let cmd=false,any=false;for(const raw of t.split('\n')){const l=raw.trim();if(!l)continue;if(/^#SBATCH/.test(l)){any=true;if(cmd)return false}else if(!l.startsWith('#'))cmd=true}return any};
const shebang=/^\s*#!\s*(\/bin\/bash|\/usr\/bin\/env\s+bash)\b/;
const sb=(opt)=>new RegExp('^\\s*#SBATCH\\s+'+opt,'m');
const STUDIO=[
{title:'Practice 1 from the lecture',level:'easy',file:'practice.slurm',req:['Request 2 CPUs and 4 GB RAM','10-minute wall time','Print the job ID, the hostname and the current date','Sleep for 30 seconds'],
 checks:[['Shebang `#!/bin/bash` on line 1',shebang],['2 CPUs (`--cpus-per-task=2`)',sb('(--cpus-per-task=2|-c\\s*2)\\s*$')],['4 GB (`--mem=4G`)',sb('--mem=(4G|4GB|4096M)\\s*$')],['10 minutes (`--time=00:10:00`)',sb('(--time=|-t\\s*)(00:10:00|0:10:00|10:00|10)\\s*$')],['Prints `$SLURM_JOB_ID`',/\$\{?SLURM_JOB_ID\}?/],['Runs `hostname`',/\bhostname\b/],['Runs `date`',/\bdate\b/],['`sleep 30`',/^\s*sleep\s+30\s*$/m],['All #SBATCH lines come before the first command',sbatchFirst]],
 model:`#!/bin/bash
#SBATCH --job-name=practice
#SBATCH --cpus-per-task=2
#SBATCH --mem=4G
#SBATCH --time=00:10:00
#SBATCH --output=practice_%j.out

echo "Job ID: $SLURM_JOB_ID"
hostname
date
sleep 30`,notes:'Submit with `sbatch practice.slurm`. Verify with `sacct -j JOBID --format=JobID,State,ExitCode,Elapsed,MaxRSS`: COMPLETED and ExitCode 0:0.'},
{title:'Hello job with logs',level:'easy',file:'hello_slurm.sh',req:['Job name `hello`','stdout `hello_%j.out` and stderr `hello_%j.err`','5 minutes, 1 task, 1 CPU, 1 GB per CPU, partition `research-cpu`','Print the job ID and the node name, then the date'],
 checks:[['Shebang',shebang],['Job name hello',sb('(--job-name=|-J\\s*)hello\\s*$')],['stdout hello_%j.out',sb('(--output=|-o\\s*)hello_%j\\.out\\s*$')],['stderr hello_%j.err',sb('(--error=|-e\\s*)hello_%j\\.err\\s*$')],['5 minutes',sb('(--time=|-t\\s*)(00:05:00|0:05:00|05:00|5:00|5)\\s*$')],['1 task',sb('(--ntasks=1|-n\\s*1)\\s*$')],['1 CPU per task',sb('(--cpus-per-task=1|-c\\s*1)\\s*$')],['1 GB per CPU',sb('--mem-per-cpu=(1G|1GB|1024M)\\s*$')],['Partition research-cpu',sb('(--partition=|-p\\s*)research-cpu\\s*$')],['Prints the job ID',/\$\{?SLURM_JOB_ID/],['Prints the node (hostname)',/hostname/],['Runs date',/\bdate\b/],['#SBATCH lines before commands',sbatchFirst]],
 model:`#!/bin/bash
#SBATCH --job-name=hello
#SBATCH --output=hello_%j.out
#SBATCH --error=hello_%j.err
#SBATCH --time=00:05:00
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=1
#SBATCH --mem-per-cpu=1G
#SBATCH --partition=research-cpu

echo "Job ID: $SLURM_JOB_ID"
echo "Node: $(hostname)"
date
sleep 10
echo "Job finished"`,notes:'Lecture steps: create it, `scp` it to babbage, `chmod 755 hello_slurm.sh`, then `sbatch hello_slurm.sh`.'},
{title:'GPU job',level:'medium',file:'train.slurm',req:['Partition `research-gpu` with 1 GPU','8 CPUs, 64 GB, 4 hours','Fail fast','Clean modules and load cuda','Print the GPU status, then run `python train_model.py`'],
 checks:[['Shebang',shebang],['GPU partition',sb('(--partition=|-p\\s*)research-gpu\\s*$')],['1 GPU (`--gpus=1` or `--gres=gpu:1`)',sb('(--gpus=1|--gres=gpu:1|-G\\s*1)\\s*$')],['8 CPUs',sb('(--cpus-per-task=8|-c\\s*8)\\s*$')],['64 GB',sb('--mem=(64G|64GB)\\s*$')],['4 hours',sb('(--time=|-t\\s*)(04:00:00|4:00:00)\\s*$')],['`set -euo pipefail`',/^\s*set\s+-euo\s+pipefail\s*$/m],['`module purge`',/^\s*module\s+purge\s*$/m],['`module load cuda`',/^\s*module\s+load\s+cuda\S*\s*$/m],['`nvidia-smi`',/^\s*nvidia-smi\b/m],['`python train_model.py`',/^\s*python3?\s+train_model\.py/m],['#SBATCH lines before commands',sbatchFirst]],
 model:`#!/bin/bash
#SBATCH --job-name=ml_training
#SBATCH --partition=research-gpu
#SBATCH --gpus=1
#SBATCH --cpus-per-task=8
#SBATCH --mem=64G
#SBATCH --time=04:00:00
#SBATCH --output=logs/%x_%j.out
#SBATCH --error=logs/%x_%j.err

set -euo pipefail
module purge
module load cuda
nvidia-smi
python train_model.py`},
{title:'Practice 2: array of 10 samples',level:'medium',file:'process.slurm',req:['Array of 10 tasks, at most 3 at a time','A separate output file per task','Print the array task ID','Read this task\'s sample name from line N of `samples.txt` into SAMPLE','Print the sample name'],
 checks:[['Shebang',shebang],['`--array=1-10%3`',sb('(--array=|-a\\s*)1-10%3\\s*$')],['Per-task output with %A_%a',sb('(--output=|-o\\s*)\\S*%A_%a\\S*\\s*$')],['Prints $SLURM_ARRAY_TASK_ID',/echo.*\$\{?SLURM_ARRAY_TASK_ID/],['SAMPLE from sed -n "${SLURM_ARRAY_TASK_ID}p" samples.txt',/SAMPLE=\$\(\s*sed\s+-n\s+["']?\$\{SLURM_ARRAY_TASK_ID\}p["']?\s+samples\.txt\s*\)/],['Prints $SAMPLE',/echo.*\$\{?SAMPLE/],['#SBATCH lines before commands',sbatchFirst]],
 model:`#!/bin/bash
#SBATCH --job-name=practice2
#SBATCH --cpus-per-task=1
#SBATCH --mem=1G
#SBATCH --time=00:10:00
#SBATCH --output=logs/%A_%a.out
#SBATCH --error=logs/%A_%a.err
#SBATCH --array=1-10%3

set -euo pipefail
SAMPLE=$(sed -n "\${SLURM_ARRAY_TASK_ID}p" samples.txt)
echo "Task ID: $SLURM_ARRAY_TASK_ID"
echo "Sample: $SAMPLE"`,notes:'Why %3? It caps concurrency so a big array does not take over the cluster. You could also submit with `sbatch --array=1-10%3 process.slurm`.'},
{title:'Final challenge: 100-sample workflow',level:'exam',file:'map_samples.slurm',req:['100 samples, at most 10 running at once','8 CPUs, 32 GB, ~2 hours each','Separate .out and .err per sample','Fail fast, clean modules, load bwa and samtools','SAMPLE from samples.txt by task ID','bwa mem using the CPU count variable for threads','Sort and index a `${SAMPLE}.sorted.bam`'],
 checks:[['Shebang',shebang],['`--array=1-100%10`',sb('(--array=|-a\\s*)1-100%10\\s*$')],['8 CPUs',sb('(--cpus-per-task=8|-c\\s*8)\\s*$')],['32 GB',sb('--mem=(32G|32GB)\\s*$')],['2 hours (02:00:00)',sb('(--time=|-t\\s*)(02:00:00|2:00:00)\\s*$')],['.out with %A_%a',sb('(--output=|-o\\s*)\\S*%A_%a\\S*\\.out\\s*$')],['.err with %A_%a',sb('(--error=|-e\\s*)\\S*%A_%a\\S*\\.err\\s*$')],['`set -euo pipefail`',/^\s*set\s+-euo\s+pipefail\s*$/m],['`module purge`',/^\s*module\s+purge\s*$/m],['`module load bwa`',/^\s*module\s+load\s+bwa\S*\s*$/m],['`module load samtools`',/^\s*module\s+load\s+samtools\S*\s*$/m],['SAMPLE via sed and SLURM_ARRAY_TASK_ID',/SAMPLE=\$\(\s*sed\s+-n\s+["']?\$\{SLURM_ARRAY_TASK_ID\}p["']?\s+samples\.txt\s*\)/],['bwa mem -t "$SLURM_CPUS_PER_TASK"',/bwa\s+mem\s+-t\s+["']?\$\{?SLURM_CPUS_PER_TASK\}?/],['samtools sort to ${SAMPLE}.sorted.bam',/samtools\s+sort\b[^\n]*-o\s+["']?\$\{SAMPLE\}\.sorted\.bam/],['samtools index the BAM',/samtools\s+index\s+["']?\$\{SAMPLE\}\.sorted\.bam/],['#SBATCH lines before commands',sbatchFirst]],
 model:`#!/bin/bash
#SBATCH --job-name=bwa_map
#SBATCH --partition=research-cpu
#SBATCH --cpus-per-task=8
#SBATCH --mem=32G
#SBATCH --time=02:00:00
#SBATCH --output=logs/%A_%a.out
#SBATCH --error=logs/%A_%a.err
#SBATCH --array=1-100%10

set -euo pipefail
module purge
module load bwa
module load samtools

SAMPLE=$(sed -n "\${SLURM_ARRAY_TASK_ID}p" samples.txt)
REF=/project/genomics/reference/reference.fa

bwa mem -t "$SLURM_CPUS_PER_TASK" "$REF" \\
    "\${SAMPLE}_R1.fastq.gz" "\${SAMPLE}_R2.fastq.gz" |
  samtools sort -@ "$SLURM_CPUS_PER_TASK" -o "\${SAMPLE}.sorted.bam"
samtools index "\${SAMPLE}.sorted.bam"
samtools quickcheck "\${SAMPLE}.sorted.bam"
echo "Completed $SAMPLE"`,notes:'Full answer = samples.txt (one name per line) + this script + `mkdir -p logs` + `sbatch map_samples.slurm` + monitor with `squeue -u $USER` + check with `sacct -j ID --format=JobID,State,ExitCode,Elapsed,MaxRSS` + find failures with `grep -il error logs/*.err` or the sacct State column + resubmit only the failed IDs: `sbatch --array=17,42 map_samples.slurm`.'}
];

const PIPES=[
{title:'Top flag values',level:'easy',task:'Show the 5 most common values of the flag column (field 6) of comma-separated `measurements.csv`, with counts, skipping the header.',ans:[["awk -F, 'NR>1 {print $6}' measurements.csv","sort","uniq -c","sort -rn","head -5"],["cut -d, -f6 measurements.csv","tail -n +2","sort","uniq -c","sort -rn","head -5"]],bad:["uniq","sort -n","head -n 1"],why:'Extract, sort so duplicates touch, count, rank, trim. The universal frequency counter.',hint:'uniq only merges ADJACENT lines.'},
{title:'Errors in compressed logs',level:'easy',task:'Count all ERROR lines across `logs/*.log.gz` without decompressing anything to disk.',ans:[["zcat logs/*.log.gz","grep ERROR","wc -l"],["zcat logs/*.log.gz","grep -c ERROR"]],bad:["cat logs/*.log.gz","grep -v ERROR","sort"],why:'zcat streams the decompressed text. Or skip the pipe entirely with `zgrep -c ERROR logs/*.log.gz` (that counts per file).',hint:'cat would feed binary gzip bytes to grep.'},
{title:'Which modules fail most?',level:'medium',task:'Log lines look like `[ERROR] solver step 12 failed`. Rank the modules (2nd word) by how many ERROR lines they produce.',ans:[["zcat logs/*.log.gz","grep ERROR","awk '{print $2}'","sort","uniq -c","sort -rn"]],bad:["awk '{print $1}'","sort -n","cut -d, -f2"],why:'From Day 2a: filter, extract a field, then count and rank.',hint:'$1 would be "[ERROR]" itself.'},
{title:'Word frequency',level:'hard',task:'Top 4 non-stop-words in `text/abstract.txt`: one word per line, lowercase, drop words in `text/stopwords.txt`, then count and rank.',ans:[["tr -cs 'A-Za-z' '\\n' < text/abstract.txt","tr 'A-Z' 'a-z'","grep -vwFf text/stopwords.txt","sort","uniq -c","sort -rn","head -4"]],bad:["tr 'a-z' 'A-Z'","sort -u","uniq"],why:'-c complements, -s squeezes; -v invert, -w whole word, -F fixed, -f read patterns from a file.',hint:'Lowercase BEFORE removing stop words so "The" matches "the".'},
{title:'Save and count bad rows',level:'easy',task:'Keep only data rows whose 6th field is exactly `bad`, save them to `bad.csv`, AND print how many there are, in one pipeline.',ans:[["awk -F, 'NR>1 && $6==\"bad\"' measurements.csv","tee bad.csv","wc -l"]],bad:["grep bad measurements.csv","cat bad.csv","sort -u"],why:'tee writes a copy and passes the stream on. `grep bad` would also hit words like "badge" in other fields.',hint:'Which command writes to a file AND keeps piping?'},
{title:'Long chr11 inversions',level:'hard',task:'`SV.tsv` (tab-separated, header line; columns sample, chr, start, end, type, score). Remove the header, keep chr11 INV calls of length ≥ 5000, print chr, start, end, length, score, sorted by start numerically.',ans:[["sed '1d' SV.tsv","awk -F'\\t' '$2==\"chr11\" && $5==\"INV\" && ($4-$3)>=5000 {print $2,$3,$4,$4-$3,$6}'","sort -k2,2n"]],bad:["sort -k2","sed '$d' SV.tsv","cut -f2"],why:'This is the awk/sed lecture pipeline: remove the header, parse, filter, calculate, sort.',hint:'-k2 alone sorts from field 2 to the end of the line, and without n it sorts as text.'},
{title:'Where did my quota go?',level:'easy',task:'Show the 20 biggest directories (two levels deep) under your home, largest last.',ans:[["du -h -d 2 ~","sort -h","tail -20"]],bad:["sort -n","head -20","df -h"],why:'sort -h understands K/M/G. tail keeps the largest because they sort last.',hint:'sort -n would put 900K after 2G.'},
{title:'How many distinct sites?',level:'medium',task:'Count distinct values in field 2 of `measurements.csv`, excluding the header.',ans:[["cut -d, -f2 measurements.csv","tail -n +2","sort -u","wc -l"],["cut -d, -f2 measurements.csv","tail -n +2","sort","uniq","wc -l"]],bad:["uniq -c","head -5","sort -rn"],why:'sort -u = sort | uniq. Either way, sort before deduplicating.',hint:'Drop the header before counting.'},
{title:'Fix a Windows export',level:'easy',task:'`windows.csv` has CRLF endings. Strip the carriage returns, convert commas to tabs, and look at the first 2 lines.',ans:[["tr -d '\\r' < windows.csv","tr ',' '\\t'","head -2"]],bad:["cat -A","tr -s ' '","sed 's/,/;/g'"],why:'tr reads only stdin, which is why the first stage uses `<`.',hint:'cat -A shows the problem, it doesn\'t fix it.'},
{title:'Recover a forgotten command',level:'easy',task:'Show the last 5 sbatch commands you ran, from your shell history.',ans:[["history","grep sbatch","tail -5"]],bad:["head -5","grep -v sbatch","sort -u"],why:'Your history is a lab notebook you did not know you were keeping.',hint:'Most recent entries are at the bottom.'}
];

const REGEX=[
{title:'Lines that start with chr',level:'easy',task:'HIT lines whose FIRST characters are `chr`.',lines:[['chr1 100 200',true],['chr10 5 9',true],['scaffold_chr1 3 4',false],['#chr1 comment',false],['chrX 7 8',true]],sol:'^chr',hint:'Anchor to the start of the line.',why:'`^` anchors to the start.'},
{title:'Exactly chr1',level:'medium',task:'From `regions.bed`, HIT rows whose chromosome is exactly `chr1`. Not chr10, chr11 or CHRX.',lines:[['chr1 100 200',true],['chr10 300 400',false],['chr1 500 600',true],['CHRX 1 2',false],['chr11 7 8',false],['chr2 900 950',false]],sol:'^chr1\\b',hint:'What comes right after the 1? A word boundary or a space.',why:'`grep chr1` would also hit chr10 and chr11. Anchor and bound the pattern.'},
{title:'site01 or site03',level:'medium',task:'Rows look like `id,site,instrument,date,value,flag`. HIT rows from site01 or site03, and only when it is the site field.',file:'measurements.csv',lines:[['1,site01,inst1,2025-01-01,12.1,ok',true],['2,site03,inst3,2025-01-02,14.7,ok',true],['3,site02,inst2,2025-01-03,13.0,ok',false],['4,site13,inst1,2025-01-04,9.9,ok',false],['5,site04,inst1,2025-02-02,site01,ok',false]],sol:'^[0-9]+,site0[13],',hint:'Start of line, digits, a comma, then site0 and a 1 or a 3.',why:'This is the lecture pattern `^[0-9]+,site0[13],`.'},
{title:'Recorded in 2024',level:'hard',task:'HIT rows whose DATE (4th field) is in 2024. The number 2024 appears elsewhere as a trap.',file:'measurements.csv',lines:[['1,site01,inst1,2024-03-03,12.1,ok',true],['2,site02,inst2,2025-02-02,2024.5,ok',false],['3,site03,inst3,2024-11-30,9.9,bad',true],['2024,site04,inst4,2025-01-01,3.3,ok',false]],sol:'^[^,]+,[^,]+,[^,]+,2024-',hint:'[^,]+ means "a field": one or more non-commas.',why:'Skip three fields with `[^,]+,`, then require `2024-`.'},
{title:'One digit before the decimal',level:'hard',task:'HIT rows whose VALUE (5th field) has exactly one digit before the decimal point.',file:'measurements.csv',lines:[['1,site01,inst1,2025-01-01,9.123,ok',true],['2,site02,inst2,2025-01-02,12.100,ok',false],['3,site03,inst3,2025-01-03,0.5,suspect',true],['4,site04,inst4,2025-01-04,100.25,ok',false]],sol:'^([^,]*,){4}[0-9]\\.',hint:'{4} can repeat a whole group like ([^,]*,).',why:'Four fields then a single digit and a literal `\\.`.'},
{title:'Comments and blank lines',level:'easy',task:'HIT the lines you would DROP from a config file: comments starting with # and empty lines. (Then grep -vE would remove them.)',file:'params.conf',lines:[['# tolerance setting',true],['tolerance = 1e-8',false],['',true],['max_iter = 500',false],['#verbose = true',true],['outdir = results/ # trailing note',false]],sol:'^#|^$',hint:'Two alternatives joined with |.',why:'`grep -vE "^#|^$"` drops both kinds in one pass.'},
{title:'ERROR with a step number',level:'medium',task:'HIT ERROR log lines that mention a step number.',file:'run.log',lines:[['[ERROR] solver step 12 failed',true],['[INFO] solver step 3 completed',false],['[ERROR] io timeout',false],['[ERROR] mesh step 7 diverged',true]],sol:'ERROR.*step [0-9]+',hint:'.* bridges the gap between the two words.',why:'Add -o to extract just `step 12`: `grep -oE "step [0-9]+"`.'},
{title:'Email addresses',level:'medium',task:'HIT lines containing something shaped like user@domain.tld (from the Python re lecture).',lines:[['Contact: user@example.com',true],['no email here',false],['admin@mtsu.edu',true],['broken@nodot',false]],sol:'\\w+@\\w+\\.\\w+',hint:'\\w+ is a word, and the dot needs a backslash.',why:'This is the lecture pattern `(\\w+)@(\\w+)\\.(\\w+)` without the groups.'},
{title:'Five-letter words',level:'medium',task:'HIT lines containing a word of exactly five letters.',lines:[['Hello',true],['Python rules',true],['a cat sat',false],['abcdefgh',false],['is it ok',false]],sol:'\\b[a-zA-Z]{5}\\b',hint:'Word boundaries on both sides of {5}.',why:'Without \\b, "abcdefgh" would match too.'},
{title:'Optional letter',level:'easy',task:'HIT both spellings: color and colour. Nothing else.',lines:[['color',true],['colour',true],['colouur',false],['colr',false]],sol:'^colou?r$',hint:'? means zero or one of the previous character.',why:'`u?` makes the u optional.'},
{title:'Array task IDs',level:'easy',task:'HIT strings that are a Slurm array task ID like 582400_17, and nothing else.',lines:[['582400_17',true],['582400',false],['582400_',false],['job_17',false],['582401_1000',true]],sol:'^[0-9]+_[0-9]+$',hint:'Anchor both ends.',why:'`^...$` forces the whole string to match.'},
{title:'Paired FASTQ files',level:'medium',task:'HIT gzipped read-1 or read-2 FASTQ filenames.',lines:[['sample01_R1.fastq.gz',true],['sample01_R2.fastq.gz',true],['sample01.bam',false],['sample01_R1.fastq',false],['sample01_R3.fastq.gz',false]],sol:'_R[12]\\.fastq\\.gz$',hint:'Escape the dots, and anchor the end with $.',why:'An unescaped `.` matches any character.'}
];

const CHMOD_SCEN=[
['A script that **everyone** can run but **only you** can edit.','755','The standard mode for scripts and directories.'],
['A normal data file everyone can read and only you can write.','644','The usual default for files.'],
['Your SSH private key `~/.ssh/id_ed25519`.','600','SSH refuses keys other users can read.'],
['A shared lab directory: you and your group can do everything, others nothing.','770','Pair it with `chmod g+s` so new files keep the group.'],
['Results that you can edit, your group can read, and others cannot see.','640',''],
['A private directory only you can list and enter.','700','Directories need x to be entered.'],
['Raw data nobody should modify, including you, but everyone can read.','444','Also remove w on the directory so files cannot be deleted.']
];
