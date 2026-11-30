/* ============ DATA: LINUX + HPC ============ */
const TOPICS=[];
TOPICS.push({id:'shell',name:'Shell basics',short:'shell',unit:'linux-hpc',icon:'terminal',
notes:`## What happens when you press Enter
1. **Split** the line into words on whitespace
2. **Expand** each word: braces \`{}\`, then \`~\`, then \`$variables\`, then \`$(commands)\`, then wildcards
3. **Find** the program: builtin, function, alias, else search \`PATH\`
4. **Fork and run** it with the expanded argument list
5. **Wait** and collect the exit status
> The program never sees what you typed, only the expanded result. Put \`echo\` in front of a glob to see what a command will receive.
## The layers
| Layer | What it is |
|---|---|
| Terminal emulator | The window. Draws characters, knows nothing about Linux |
| Shell | bash, zsh, dash. Reads your line, expands it, runs it |
| Utilities | ls, grep, python: ordinary programs in directories on PATH |
| Kernel | Allocates CPU, memory, files. You never talk to it directly |
- \`echo $SHELL\` is your login shell. \`echo $0\` is the shell running this line. \`cat /etc/shells\` lists installed shells.
- bash is the default on HPC. \`sh\` (dash) has **no brace expansion**: \`sh -c 'echo run{01..03}'\` prints the braces literally.
## Command shape
\`ls -l -h --sort=size /scratch/raw\` = command, short options (stackable: \`-lh\`), long option with a value, argument.
- An option that takes a value goes **last** in a stack: \`tar -czf a.tgz d/\` is right, \`tar -cfz\` is wrong because -f grabs "z".
- \`rm -- -weird.txt\` or \`rm ./-weird.txt\` deletes a file whose name starts with a dash.
## Help
| Command | Use |
|---|---|
| \`man ls\` | manual (q quits, / searches) |
| \`man 5 passwd\` | section 5 = file formats |
| \`ls --help\` | short usage |
| \`help cd\` | help for builtins (\`man cd\` fails) |
| \`type -a cd\` | builtin, alias, function or file? |
| \`which -a python3\` | which file runs (PATH order) |
| \`apropos compress\` | search manuals by keyword |
Man sections: **1** commands, **3** library calls, **5** file formats, **8** admin.
## Filesystem and paths
- One tree from \`/\`, no drive letters. \`/home\` users, \`/usr/bin\` programs, \`/etc\` config, \`/tmp\` scratch (wiped on reboot), \`/var\` logs, \`/proc\` kernel state.
- Cluster: \`/home\` small and backed up, \`/scratch\` huge, fast, **not backed up, purged**, \`/project\` shared group space, \`$TMPDIR\` node-local and deleted when the job ends.
- Absolute paths start with \`/\`. Relative paths start where you are. \`.\` = here, \`..\` = parent, \`~\` = home, \`~alice\` = alice's home.
## Navigate and list
\`\`\`
pwd          # where am I
cd /scratch  # absolute     cd raw    # relative
cd ..        # up one       cd        # home
cd -         # back to the PREVIOUS directory
ls -l   ls -lh   ls -la   ls -ltr (newest at BOTTOM)   ls -lS (largest first)   ls -d */   ls -R
\`\`\`
## Create, copy, move, delete
\`\`\`
mkdir -p exp08/{raw,processed,figures,logs}   # -p: parents, no error if exists
touch notes.md                                # create empty / update timestamp
cp a b       cp -r dir/ dest/   cp -a src/. dst/   cp -i (ask first)
mv old new   mv *.png figures/  mv -n (never overwrite)
rm f   rm -r dir   rm -f   rm -i   rmdir empty_dir
\`\`\`
- **cp trap:** if \`dest\` exists, \`cp -r template dest\` creates \`dest/template/\`. Use \`cp -a template/. dest/\` to copy contents.
- No trash can. \`rm -rf $DIR/*\` with DIR unset becomes \`rm -rf /*\`. Run \`ls\` with the same pattern first.
- Quote names with spaces: \`cp "my results.csv" exp09/\`.
## Globs (the shell expands them)
| Pattern | Matches |
|---|---|
| \`*\` | any characters, including none (not a leading dot) |
| \`?\` | exactly one character |
| \`[123]\` \`[0-9]\` | one char from the set |
| \`[!0-9]\` | NOT a digit |
| \`{a,b}\` \`{01..12}\` | brace expansion, makes text even if no file exists |
| \`**\` | recursive after \`shopt -s globstar\` |
- No match: bash passes the pattern through literally. \`echo *.qqq\` prints \`*.qqq\`.
- Globs match one directory level only, and they are **not** regexes.
## History and keys
\`history | grep sbatch\` · \`!!\` last command · \`!$\` last argument · \`!ls\` last command starting with ls
Tab complete · Ctrl-r search history · Ctrl-a / Ctrl-e start/end of line · Ctrl-u / Ctrl-k delete to start/end · Ctrl-w delete word · Ctrl-l clear · Alt-. last argument · Ctrl-c interrupt · Ctrl-d end input
## .bashrc
\`alias ll='ls -lhtr'\`, \`export HISTSIZE=100000\`, \`shopt -s globstar\`. Apply with \`source ~/.bashrc\`. Don't use aliases in scripts.`,
mcq:[
["In what order does the shell process `ls -l *.csv`?",["Run ls, then ls expands *.csv","Split into words, expand the glob, find ls, then run it","Find ls, run it, then the kernel expands *.csv","Expand only if ls asks for it"],1,"The program only ever sees the expanded result."],
["`cd` with no argument does what?",["Nothing","Goes to /","Goes to your home directory","Goes to the previous directory"],2,"`cd -` goes to the previous directory; plain `cd` goes home."],
["Which command shows the NEWEST file right above your prompt?",["ls -lt","ls -ltr","ls -lS","ls -la"],1,"-t sorts by time, -r reverses it, so the newest ends up at the bottom."],
["Why does `man cd` fail but `help cd` work?",["cd is an alias","cd is a shell builtin","cd is not installed","cd lives in /usr/bin"],1,"A separate program could not change your shell's directory, so cd is built in."],
["`mkdir sandbox/t2; cp -r template sandbox/t2` gives you…",["sandbox/t2 with template's contents","sandbox/t2/template/","an error","an empty sandbox/t2"],1,"When the destination already exists, cp -r puts the directory itself inside it."],
["`echo *.zzz` when no .zzz files exist prints…",["nothing","an error","*.zzz","all files"],2,"Unmatched globs are passed through literally."],
["What does `?` match in a glob?",["zero or one character","exactly one character","any characters","a literal ?"],1,"`run??.dat` needs exactly two characters there."],
["`tar -cfz a.tgz d/` is wrong because…",["tar needs -x","-f takes the next letter (z) as the filename","z must come first","there is no -c"],1,"An option that takes a value must be last in a stack: `tar -czf`."],
["Which directory is huge, fast, NOT backed up, and purged after 30–90 days?",["/home","/scratch","/etc","/usr/bin"],1,"Keep code in /home, working data in /scratch."],
["`!$` means…",["repeat the last command","last argument of the previous command","exit status","current PID"],1,"`mkdir -p a/b/c` then `cd !$`."],
["Running `sh -c 'echo run{01..03}.dat'` prints…",["run01.dat run02.dat run03.dat","run{01..03}.dat","an error","run01.dat"],1,"Brace expansion is a bash feature; plain sh passes the braces through."],
["`rm -rf $DIR/*` is dangerous because…",["it asks too many questions","if DIR is unset it becomes rm -rf /*","rm cannot delete directories","* skips hidden files"],1,"Use `set -u` in scripts so unset variables abort."],
["Man section 5 is for…",["commands","library calls","file formats","admin commands"],2,"1 commands, 3 library calls, 5 file formats, 8 admin."],
["Which matches `sample1.txt`, `sample2.txt`, `sample3.txt` only?",["sample*.txt","sample[123].txt","sample?.*","sample{1..9}.txt"],1,"[123] is one character from the set."]
],
type:[
["Print the directory you are in.",["pwd"]],
["Jump back to the directory you were in before the last cd.",["cd -"]],
["Go up one directory.",["cd .."]],
["List files in long format, with human-readable sizes, including hidden files.",["ls -lha","ls -lah","ls -alh","ls -la -h","ls -l -h -a","ls -hla","ls -hal","ls -ahl"],"three short options stacked: l, h, a"],
["List files sorted by time with the newest at the bottom.",["ls -ltr","ls -lrt","ls -tr","ls -rt","ls -trl","ls -rtl"]],
["Create `exp08/raw`, `exp08/processed`, `exp08/figures` and `exp08/logs` in ONE command, creating parents as needed.",["mkdir -p exp08/{raw,processed,figures,logs}"],"mkdir -p plus brace expansion"],
["Copy the CONTENTS of `template/` into existing `dest/` (not template itself), preserving times and modes.",["cp -a template/. dest/","cp -a template/. dest"],"the /. trick"],
["Copy the file `my results.csv` (with a space) into `exp09/`.",["cp \"my results.csv\" exp09/","cp \"my results.csv\" exp09","cp my\\ results.csv exp09/"],"quotes"],
["Delete the empty directory `old/` safely (fail if it isn't empty).",["rmdir old","rmdir old/"]],
["Find out whether `python3` is a builtin, alias, function, or file.",["type -a python3","type python3"]],
["Search your command history for every sbatch you ran.",["history | grep sbatch"]],
["Show the manual page for ls.",["man ls"]],
["Show which shells are installed on this machine.",["cat /etc/shells"]],
["List only sample010.txt to sample019.txt using a glob.",["ls sample01[0-9].txt","ls sample01?.txt"]],
["Reload your .bashrc without logging out.",["source ~/.bashrc",". ~/.bashrc"]]
],
pairs:[["pwd","print working directory"],["cd -","go to the previous directory"],["ls -ltr","sort by time, newest at the bottom"],["mkdir -p","make parent dirs, no error if it exists"],["cp -a","copy and preserve times, links, modes"],["rmdir","remove an EMPTY directory only"],["!!","repeat the last command"],["!$","last argument of the previous command"],["Ctrl-r","reverse-search your history"],["type -a","is it a builtin, alias, function or file?"],["apropos","search manual descriptions by keyword"],["[!0-9]","glob: one character that is NOT a digit"],["/scratch","huge, fast, not backed up, purged"],["Tab","complete a name, and check you're where you think"]]
});

TOPICS.push({id:'files',name:'Files, find & permissions',short:'files',unit:'linux-hpc',icon:'folder',
notes:`## Inspect before you load
\`\`\`
file data.bin      # real type from magic bytes (ignores extension)
wc -l big.csv      # lines (header counts!)   wc -c bytes   wc -w words
head -n 3 f        # first 3 lines         head -c 200 f  first 200 bytes
tail -n 20 f       # last 20               tail -n +2 f   everything EXCEPT line 1
tail -f job.log    # follow a growing file (Ctrl-c to stop)
less -S f          # page, no line wrap    less -N  line numbers
zcat f.gz | head   # read gzip without unzipping   zless f.gz
cat -A f           # show invisibles: ^M = Windows CR, ^I = tab, $ = end of line
stat f             # inode, times, permissions, size
\`\`\`
- 4001 lines means 4000 data rows. Always check \`tail\` too, because files get truncated.
- \`^M\` at line ends: fix with \`dos2unix f\` or \`sed -i 's/\\r$//' f\`.
- Never \`cat\` or \`vim\` a 40 GB file on a login node.
## find: search by properties
\`\`\`
find . -name "*.log"       # quote the pattern!
find . -iname "*.LOG"      # case-insensitive
find . -type f             # files (-type d dirs)
find . -size +1M           # bigger than 1 MB
find . -mtime -2           # modified in last 2 days
find . -newermt 2025-01-01 # after a date   ! -newermt  = before
find . -type d -empty      # empty dirs (-type f -empty for files)
find . -name "*.tmp" -delete
find . -name "*.csv" -exec wc -l {} +
find . -xtype l            # broken symlinks
\`\`\`
- Unquoted \`find . -name *.log\` lets the shell expand *.log first.
## Disk space
\`du -sh dir\` total · \`du -sh * | sort -h\` · \`du -h --max-depth=1 .\` (or \`-d 1\`) · \`df -h\` whole filesystem · \`quota -s\` your allocation. \`sort -h\` understands 4K < 3M < 1G.
## Reading ls -l
\`-rwxr-x--- 1 mgc csds 4.2M Mar 14 09:31 run.sh\` = type, user rwx, group r-x, other ---, links, owner, group, size, mtime, name. Type: \`-\` file, \`d\` dir, \`l\` symlink.
## Permission bits
| bit | value | on a file | on a directory |
|---|---|---|---|
| r | 4 | read contents | list names |
| w | 2 | modify | create/delete entries |
| x | 1 | run it | **enter / traverse** |
- Octal digits are user, group, other: 7 rwx, 6 rw-, 5 r-x, 4 r--, 0 ---.
- You get the **first** class that applies to you, not the most generous.
- Deleting a file needs **w on the directory**, not on the file.
## chmod
\`\`\`
chmod u+x analyse.sh   # fixes "Permission denied" on your own script
chmod go-w f    chmod a+r f
chmod 755 script.sh    # rwxr-xr-x
chmod 644 notes.md     # rw-r--r--  normal file
chmod 600 ~/.ssh/id_ed25519   # rw-------  SSH keys
chmod -R g+rX project/ # capital X = x on directories only
chmod a-w raw/         # protect raw data
\`\`\`
## Groups
\`id\` who am I · \`chgrp csds project/\` · \`chmod g+s project/\` setgid, so new files inherit the group · \`umask 007\` new files give nothing to others.
## Links
\`ln -s target linkname\` symbolic link (a pointer, shows as \`l\`). \`ln -sfn new latest\` repoints a symlink. \`ln target name\` hard link (same inode).
## tar
\`\`\`
tar -czf exp.tar.gz exp/     # c create, z gzip, f filename LAST
tar -tzf exp.tar.gz          # t list: ALWAYS before extracting
tar -xzf exp.tar.gz -C /dst  # x extract into another dir
tar -xzf exp.tar.gz exp/README.md   # one member
tar -czf a.tgz --exclude='*.log' exp/
gzip -9 f   gunzip f.gz   zstd -19 f
\`\`\`
z = gzip, j = bzip2, J = xz. Archive from the parent directory with relative paths.
## Project layout
\`data/raw\` (immutable, read-only), \`data/interim\`, \`data/processed\`, \`src/\`, \`scripts/\`, \`results/2026-03-14/\`, README. ISO dates, no spaces, zero-pad (\`run007\`), never overwrite results.`,
mcq:[
["`chmod 750 dir` gives…",["rwxr-x---","rwxrw----","rw-r-x---","rwxr-xr--"],0,"7 = rwx, 5 = r-x, 0 = ---."],
["A directory is `drw-------`. You can…",["cd into it","read files inside","list the names but not open anything","nothing at all"],2,"r lists names; x is needed to enter or read inside."],
["To delete a read-only file you need…",["w on the file","w on the directory","x on the file","root"],1,"Deleting removes a directory entry."],
["Which permission does SSH demand for a private key?",["644","755","600","700"],2,"rw------- for the owner only."],
["`chmod -R g+rX shared/` — what does capital X do?",["Adds x to everything","Adds x to directories only (and files already executable)","Removes x","Sets setgid"],1,"So CSVs don't become executable."],
["`wc -l measurements.csv` says 4001. How many data rows?",["4001","4000","4002","Can't tell"],1,"The header is one line."],
["`cat -A file` shows `^M$` at line ends. That means…",["tabs","Windows line endings (carriage returns)","binary data","the file is empty"],1,"Fix with dos2unix or sed 's/\\r$//'."],
["`tail -n +2 file` prints…",["the last 2 lines","the first 2 lines","everything except the first line","line 2 only"],2,"+2 means start at line 2."],
["What does `file` use to identify a file's type?",["the extension","the magic bytes at the start","the size","the permissions"],1,"Extensions are just for humans."],
["What's the FIRST thing to run on a tarball someone sent you?",["tar -xzf x.tgz","tar -tzf x.tgz | head","rm x.tgz","gunzip x.tgz"],1,"Check it has a top-level folder before extracting."],
["`du` vs `df`:",["same thing","du walks a directory tree; df asks the filesystem","du is for files, df for dirs","df counts files"],1,"Both are right, they answer different questions."],
["`chmod g+s project/` does what?",["makes it secret","new files inherit the directory's group","gives group sudo","sticky bit"],1,"setgid keeps shared lab directories working."],
["`find . -name *.log` (unquoted) is risky because…",["find ignores *","the shell may expand *.log before find sees it","it deletes files","it's case-insensitive"],1,"Always quote find patterns."],
["`ls -l` starts with `l`. The entry is…",["a large file","a symbolic link","locked","a log"],1,"- file, d directory, l symlink."]
],
type:[
["Make `analyse.sh` executable for its owner only (symbolic mode).",["chmod u+x analyse.sh"]],
["Set `run.sh` to rwxr-xr-x using octal.",["chmod 755 run.sh"]],
["Set your SSH key `~/.ssh/id_ed25519` to the permission SSH requires.",["chmod 600 ~/.ssh/id_ed25519"]],
["Remove write permission for everyone on `raw/`.",["chmod a-w raw/","chmod a-w raw","chmod -R a-w raw/","chmod -R a-w raw","chmod ugo-w raw/","chmod ugo-w raw"]],
["Find all files ending in .log under the current directory.",["find . -name \"*.log\"","find . -type f -name \"*.log\"","find . -name *.log"]],
["Find files larger than 1 MB under `findlab`.",["find findlab -type f -size +1M","find findlab -size +1M"]],
["Find all empty directories under the current directory.",["find . -type d -empty"]],
["Count lines in every .csv under the current directory with one find command.",["find . -name \"*.csv\" -exec wc -l {} +","find . -name \"*.csv\" -exec wc -l {} \\;"]],
["Show each item in the current directory with its size, smallest to largest.",["du -sh * | sort -h"]],
["Show free space on the filesystems in human-readable units.",["df -h"]],
["Show the first 3 lines of the gzip file `m.csv.gz` without decompressing it to disk.",["zcat m.csv.gz | head -3","zcat m.csv.gz | head -n 3","gunzip -c m.csv.gz | head -3","gunzip -c m.csv.gz | head -n 3"]],
["Print `data.csv` without its header line, using tail.",["tail -n +2 data.csv"]],
["Follow `job.log` live as it grows.",["tail -f job.log"]],
["Create `exp07.tar.gz` from the directory `exp07/`.",["tar -czf exp07.tar.gz exp07/","tar -czf exp07.tar.gz exp07","tar czf exp07.tar.gz exp07/","tar czf exp07.tar.gz exp07"]],
["List the contents of `exp07.tar.gz` without extracting.",["tar -tzf exp07.tar.gz","tar tzf exp07.tar.gz","tar -tf exp07.tar.gz"]],
["Extract `exp07.tar.gz` into `/scratch/mgc/`.",["tar -xzf exp07.tar.gz -C /scratch/mgc/","tar -xzf exp07.tar.gz -C /scratch/mgc","tar xzf exp07.tar.gz -C /scratch/mgc/"]],
["Make a symbolic link called `latest` pointing to `run_2026_03_14`.",["ln -s run_2026_03_14 latest"]],
["Reveal hidden characters (like ^M) in `windows.csv`.",["cat -A windows.csv"]]
],
pairs:[["file","identify type from content"],["wc -l","count lines"],["tail -n +2","skip the header line"],["tail -f","follow a growing log"],["less -S","page without wrapping long lines"],["cat -A","show ^M, tabs and line ends"],["du -sh","total size of one directory"],["df -h","free space on the filesystem"],["chmod 644","rw-r--r-- (normal file)"],["chmod 755","rwxr-xr-x (scripts, dirs)"],["chmod 600","rw------- (SSH keys)"],["x on a directory","permission to enter it"],["tar -tzf","list an archive's contents"],["ln -s","make a symbolic link"],["chmod g+s","new files inherit the group"]]
});

TOPICS.push({id:'streams',name:'Streams, grep & regex',short:'grep',unit:'linux-hpc',icon:'pipe',
notes:`## Three streams
**stdin = 0**, **stdout = 1**, **stderr = 2**. stderr is separate so errors don't pollute your data. A program that reads stdin and writes stdout is a **filter**.
## Redirection
\`\`\`
cmd > out.txt        # stdout to file (TRUNCATES before cmd runs)
cmd >> out.txt       # append
cmd 2> err.txt       # stderr only
cmd > out.txt 2>&1   # both into one file   (bash: cmd &> all.txt)
cmd 2>/dev/null      # throw errors away
sort < in.txt        # stdin from a file
cmd | tee bad.csv | wc -l   # save a copy AND keep piping (tee -a appends)
\`\`\`
- \`2>&1\` means "make 2 point where 1 points **right now**". So \`cmd 2>&1 > out\` still sends errors to the terminal.
- \`sort f > f\` empties f before sort reads it, so you lose the data.
## Pipes
\`A | B\` connects A's stdout to B's stdin. Every stage runs **concurrently** with bounded memory (about 64 KB per pipe). stderr is **not** piped. \`| head\` is safe on anything, because head exits and SIGPIPE stops the upstream.
- Build pipelines one stage at a time with \`| head\` on the end.
- No useless cat: \`grep x file\`, not \`cat file | grep x\`. \`grep -c x f\` instead of \`grep x f | wc -l\`.
## Exit codes
**0 = success**, anything else = failure. \`echo $?\` (overwritten by the next command). \`A && B\` runs B only on success · \`A || B\` runs B only on failure · \`A ; B\` always both. \`set -o pipefail\` makes a pipeline fail if any stage fails. \`\${PIPESTATUS[@]}\`.
## grep
| flag | meaning |
|---|---|
| \`-i\` | ignore case |
| \`-v\` | invert: lines that DON'T match |
| \`-c\` | count matching **lines** |
| \`-n\` | line numbers |
| \`-l\` | only filenames that match |
| \`-r\` | recurse into directories |
| \`-w\` | whole word |
| \`-o\` | print only the matched text |
| \`-q\` | quiet, only sets exit code |
| \`-E\` | extended regex |
| \`-F\` | fixed string, no regex |
| \`-A 3 -B 3 -C 3\` | lines after / before / around |
\`grep -vE "^#|^$" params.conf\` drops comments and blank lines. \`zgrep -c ERROR logs/*.gz\` searches gzip directly. \`grep -o pat f | wc -l\` counts occurrences (not lines).
## Regex (use grep -E and always quote)
| pattern | means |
|---|---|
| \`.\` | any single character |
| \`^\` / \`$\` | start / end of line |
| \`[abc]\` \`[^abc]\` \`[0-9]\` | one of / none of / range |
| \`*\` | 0 or more of the previous |
| \`+\` | 1 or more (ERE) |
| \`?\` | 0 or 1 (ERE) |
| \`{2,4}\` | 2 to 4 repetitions |
| \`(a\\|b)\` | alternation |
| \`\\b\` | word boundary |
Example: \`grep -cE "^[0-9]+,site0[13]," measurements.csv\`. Glob \`*\` ≠ regex \`*\`. Regex can't parse nested JSON/XML or quoted CSV.
## Columns: cut, paste, tr
\`\`\`
cut -d, -f1-3 f.csv   # comma, fields 1-3      cut -f 2,5 f.tsv  (tab default)
cut -c 1-10 f         # by character position
paste a.txt b.txt     # glue side by side
tr ',' '\\t' < in.csv  # translate chars (tr reads ONLY stdin)
tr -d '\\r'            # delete CRs     tr -s ' '   squeeze spaces
tr 'a-z' 'A-Z'        # uppercase      tr -cs 'A-Za-z' '\\n'  one word per line
\`\`\`
- \`cut\` **cannot reorder** columns (\`-f 3,1\` still prints 1 then 3) and breaks on quoted CSV like \`"Smith, John"\`. Use awk to reorder.`,
mcq:[
["Which sends BOTH stdout and stderr to log.txt?",["cmd 2>&1 > log.txt","cmd > log.txt 2>&1","cmd | log.txt","cmd 2> log.txt"],1,"Redirections apply left to right; 2>&1 copies where 1 points right now."],
["Exit code 0 means…",["failure","success","still running","killed"],1,"Backwards from most languages."],
["`./try.sh || ./fallback.sh` runs fallback when…",["try.sh succeeds","try.sh fails","always","never"],1,"|| runs the right side only on failure."],
["`grep -c` counts…",["matches","matching lines","files","characters"],1,"A line with 3 hits counts once. Use grep -o | wc -l for occurrences."],
["Which grep flag prints only the matched text?",["-v","-l","-o","-w"],2,"-o turns grep into an extractor."],
["What does `sort data.txt > data.txt` do?",["sorts in place","empties data.txt","errors","appends sorted copy"],1,"> truncates before sort reads it."],
["`cut -d, -f3,1 f.csv` prints…",["field 3 then 1","field 1 then 3","an error","only field 3"],1,"cut keeps file order. awk '{print $3,$1}' can reorder."],
["Is stderr sent through a pipe `|`?",["Yes","No","Only with -E","Only in zsh"],1,"Use 2>&1 | to pipe both."],
["In regex, `colou?r` matches…",["colour only","color and colour","colouur","any word"],1,"? = zero or one of the previous."],
["Which matches a line that STARTS with chr?",["chr$","^chr","[chr]","chr*"],1,"^ anchors the start."],
["`grep -q pattern file` is best used…",["to print matches","inside an if / with && to test existence","to count","to replace"],1,"It prints nothing, just sets $?."],
["`tr` takes input from…",["a filename argument","stdin only","both","the clipboard"],1,"tr has no filename argument: `tr ... < file`."],
["Why is `| head` safe at the end of a huge pipeline?",["head buffers everything","head exits early and SIGPIPE stops upstream","it isn't","it compresses data"],1,"Pipes are concurrent; downstream can stop upstream."],
["Which regex matches exactly 4 digits?",["[0-9]4","[0-9]{4}","\\d*4","[0-4]"],1,"{4} repetition (ERE)."]
],
type:[
["Run `python model.py` sending stdout to out.txt and stderr to err.txt.",["python model.py > out.txt 2> err.txt","python model.py 2> err.txt > out.txt"]],
["Run `python model.py` capturing BOTH streams into all.txt (portable form).",["python model.py > all.txt 2>&1"],"> file then 2>&1"],
["Run `python model.py`, discarding error messages entirely.",["python model.py 2>/dev/null","python model.py 2> /dev/null"]],
["Append the output of `date` to log.txt.",["date >> log.txt"]],
["Count lines containing ERROR in job.log WITHOUT using a pipe.",["grep -c ERROR job.log","grep -c \"ERROR\" job.log"]],
["Print params.conf without comment lines (starting with #) and without blank lines, using one grep.",["grep -vE \"^#|^$\" params.conf","grep -Ev \"^#|^$\" params.conf","grep -v -E \"^#|^$\" params.conf"]],
["Case-insensitive search for error in job.log.",["grep -i error job.log","grep -i \"error\" job.log"]],
["Show line numbers of every TODO in src/*.py.",["grep -n TODO src/*.py","grep -n \"TODO\" src/*.py"]],
["Recursively search src/ for 'import torch'.",["grep -r \"import torch\" src/","grep -r \"import torch\" src","grep -rn \"import torch\" src/"]],
["Show every match of Traceback in job.log with 3 lines before and after.",["grep -C 3 Traceback job.log","grep -A 3 -B 3 Traceback job.log","grep -C 3 \"Traceback\" job.log","grep -B 3 -A 3 Traceback job.log","grep -A 3 -B 3 \"Traceback\" job.log"]],
["Count ERROR lines in each gzip log logs/*.log.gz without decompressing to disk (no pipe).",["zgrep -c ERROR logs/*.log.gz","zgrep -c \"ERROR\" logs/*.log.gz"]],
["Print fields 2 and 5 of the comma-separated measurements.csv.",["cut -d, -f2,5 measurements.csv","cut -d, -f 2,5 measurements.csv","cut -d \",\" -f2,5 measurements.csv","cut -f2,5 -d, measurements.csv"]],
["Convert in.csv to tab-separated out.tsv using tr.",["tr \",\" \"\\t\" < in.csv > out.tsv"]],
["Strip carriage returns from windows.csv into clean.csv using tr.",["tr -d \"\\r\" < windows.csv > clean.csv"]],
["Show the exit status of the last command.",["echo $?"]],
["Run `make`, and only if it succeeds run `./run_analysis.sh`.",["make && ./run_analysis.sh"]],
["Count rows in measurements.csv whose site field is site01 or site03 (id,site,... format), anchored.",["grep -cE \"^[0-9]+,site0[13],\" measurements.csv","grep -Ec \"^[0-9]+,site0[13],\" measurements.csv"]]
],
pairs:[["0 / 1 / 2","stdin / stdout / stderr"],[">","redirect stdout, overwrite"],[">>","redirect stdout, append"],["2>&1","send stderr where stdout points"],["/dev/null","bit bucket"],["tee","write to a file and keep piping"],["&&","run next only if previous succeeded"],["||","run next only if previous failed"],["grep -v","invert match"],["grep -w","whole word only"],["grep -l","list matching filenames"],["grep -F","fixed string, no regex"],["^ and $","start and end of line"],["+","one or more (ERE)"],["cut","pick columns, can't reorder"],["tr -s","squeeze repeated characters"]]
});

TOPICS.push({id:'textproc',name:'sort, sed & awk',short:'sed-awk',unit:'linux-hpc',icon:'scissors',
notes:`## sort and uniq
\`\`\`
sort f            # lexicographic: 100 sorts before 2!
sort -n  numeric    sort -g  1.2e-5 style    sort -h  2K < 3M < 1G
sort -r  reverse    sort -u  sort + dedupe   sort -s  stable
sort -t, -k5,5n f.csv          # by field 5 numerically, comma-separated
sort -t, -k2,2 -k5,5nr f.csv   # site ascending, then value descending
\`\`\`
- \`-k2\` alone means "field 2 **to end of line**". Write \`-k2,2\`.
- \`uniq\` only collapses **adjacent** duplicates, so sort first. \`uniq -c\` counts, \`-d\` only duplicated, \`-u\` only unique.
> The universal frequency counter: \`... | sort | uniq -c | sort -rn | head\`
## join (relational join on a key)
Both files must be **sorted on the key**. \`join -t, a.csv b.csv\` inner join on field 1. \`-1 2 -2 3\` picks key fields. \`-a 1\` keep unmatched left rows. \`-v 1\` / \`-v 2\` show ONLY the unmatched rows. \`-e NA -o auto\` fill blanks. Always check \`-v1\` and \`-v2\` to see what the join dropped.
## sed = stream editor (prints result, original file unchanged)
\`\`\`
sed 's/old/new/' f       # FIRST match on each line
sed 's/old/new/g' f      # all matches     /2 = only the 2nd    /gi = case-insensitive (GNU)
sed -n '5,10p' f         # print only lines 5-10 (-n stops auto-print, p prints)
sed -n '/INV/p' f        # only lines containing INV
sed '1d' f   sed '$d' f   sed '3d' f   sed '5,10d' f   # delete lines
sed '/^#/d' f            # delete comment lines      sed '/^$/d'  blank lines
sed 's/^chr//'  remove prefix    sed 's/^/chr/'  add prefix    sed 's/$/;/'  add at end
sed 's/^ *//; s/ *$//'   # trim both ends
sed 's|/old/path|/new/path|g'   # any delimiter works
sed -E 's/([^,]*), (.*)/\\2 \\1/' names.txt   # "Smith, John" -> "John Smith"
sed -i.bak 's/a/b/g' f   # in place, keep f.bak    (macOS needs sed -i '' ...)
\`\`\`
A sed command = optional **address** (5, 2,50, $, /regex/) + **action** (s, d, p).
## awk = pattern-scanning language
\`awk 'BEGIN{...} pattern {action} END{...}' file\` — read a line, split into fields, if pattern is true run action; END runs after all input.
| var | meaning |
|---|---|
| \`$0\` | whole line |
| \`$1, $2\` | fields |
| \`$NF\` | last field |
| \`NF\` | number of fields |
| \`NR\` | current line (record) number |
| \`-F,\` / \`FS\` | input separator |
| \`OFS\` | output separator |
\`\`\`
awk -F, 'NR>1 {print $5, $2}' f.csv        # skip header, REORDER columns
awk -F, '$5 > 20' f.csv                    # filter (no action = print line)
awk -F, '$6=="bad"' f.csv                  # string compare
awk -F, '$6!="ok" && $5>25' f.csv          # && || !
awk -F, '$2 ~ /^site0[13]$/' f.csv         # regex match   !~ = not match
awk '/INV/'   awk '!/INV/'                 # like grep / grep -v
awk -F, 'NR>1 {s+=$5; n++} END {print s/n}' f.csv   # mean
awk '{sum += $2} END {print sum}'          # sum
awk 'NR==1 || $2>max {max=$2} END {print max}'      # max
awk -F, '{c[$2]++} END {for (k in c) print k, c[k]}' f.csv   # count per group
awk 'BEGIN{OFS="\\t"} {print $1,$2,$3}'     # TSV output
awk '{print $3-$2}' f.bed                  # length = END - START
awk -F, 'NF != 6 {print NR}' f.csv         # find malformed rows
awk 'END {print NR}'                       # count lines
\`\`\`
- \`awk {print $1} f\` is wrong (needs quotes). \`awk '{print 1}'\` prints the number 1.
- Variables need no declaration and start at 0. Array output order isn't guaranteed, so pipe to sort.
- **sed modifies text, awk analyses structured text.** grep FIND, cut EXTRACT, sed MODIFY, awk ANALYZE, sort SORT, uniq COUNT.
## xargs
\`find . -name "*.csv" -print0 | xargs -0 wc -l\` runs a command on many files.`,
mcq:[
["`printf '9\\n10\\n100\\n2\\n' | sort` gives…",["2 9 10 100","10 100 2 9","100 10 9 2","9 10 100 2"],1,"Default sort is character by character. Use -n."],
["Why must you `sort` before `uniq -c`?",["uniq is slow","uniq only collapses ADJACENT duplicates","sort adds counts","you don't need to"],1,""],
["`sort -t, -k2 data.csv` sorts by…",["field 2 only","field 2 to the END of the line","the 2nd character","2 columns"],1,"Use -k2,2 for field 2 only."],
["`sed 's/apple/orange/'` on `apple apple banana` gives…",["orange orange banana","orange apple banana","apple orange banana","nothing"],1,"Without g only the first match per line."],
["Why do `-n` and `p` usually appear together in sed?",["-n means number","-n turns off automatic printing, p prints chosen lines","p means pipe","they don't"],1,""],
["In awk, `NR` is…",["number of fields","current record (line) number","last field","new row"],1,"NF = number of fields, $NF = last field."],
["`awk -F, '$5 > 20' f.csv` with no action prints…",["nothing","the whole matching line","only $5","20"],1,"Default action is print $0."],
["Which awk block runs once after all input?",["BEGIN","END","main","FINAL"],1,""],
["Which tool can REORDER columns?",["cut","awk","tr","paste"],1,"awk '{print $3, $1}'."],
["`join` silently drops rows because…",["inputs unsorted or keys don't match","it's an outer join","of -t","it never drops rows"],0,"Check with -v1 and -v2."],
["`sed -i 's/x/y/' data.csv` is dangerous because…",["it's slow","it rewrites the file with no undo","it only prints","it needs root"],1,"Use -i.bak or test without -i first."],
["`awk '{print 1}' f` prints…",["column 1","the number 1 on every line","an error","line 1"],1,"$1 is a field; 1 is a literal."],
["Rule of thumb from the lecture:",["sed analyses, awk modifies","sed modifies text, awk analyses structured text","both identical","use cut for math"],1,""],
["`uniq -d` shows…",["deleted lines","only duplicated groups","only unique lines","counts"],1,"-u shows only unique ones."]
],
type:[
["Sort values.txt numerically.",["sort -n values.txt"]],
["Sort data.csv (comma-separated) by field 5 numerically.",["sort -t, -k5,5n data.csv","sort -t, -k5,5 -n data.csv","sort -k5,5n -t, data.csv","sort -n -t, -k5,5 data.csv"]],
["Count how often each line appears in flags.txt, most frequent first.",["sort flags.txt | uniq -c | sort -rn","sort flags.txt | uniq -c | sort -nr"]],
["Replace every occurrence of foo with bar in f.txt, printing to screen.",["sed \"s/foo/bar/g\" f.txt"]],
["Edit f.txt in place replacing all foo with bar, keeping a backup f.txt.bak.",["sed -i.bak \"s/foo/bar/g\" f.txt"]],
["Print only lines 10 to 20 of f.txt with sed.",["sed -n \"10,20p\" f.txt"]],
["Delete the header (first line) of data.csv with sed.",["sed \"1d\" data.csv"]],
["Delete comment lines starting with # in params.conf with sed.",["sed \"/^#/d\" params.conf"]],
["Delete blank lines from f.txt with sed.",["sed \"/^$/d\" f.txt"]],
["Remove the chr prefix at the start of each line of variants.bed.",["sed \"s/^chr//\" variants.bed"]],
["Print the first column of every line of file.txt with awk.",["awk \"{print $1}\" file.txt"]],
["Print fields 5 and 2 (in that order) of comma-separated measurements.csv, skipping the header.",["awk -F, \"NR>1 {print $5, $2}\" measurements.csv","awk -F\",\" \"NR>1 {print $5, $2}\" measurements.csv","awk -F, \"NR>1{print $5,$2}\" measurements.csv"]],
["Print rows of f.csv (comma) whose 6th field equals bad.",["awk -F, \"$6==\\\"bad\\\"\" f.csv"],"awk -F, '$6==\"bad\"' f.csv"],
["Sum column 2 of nums.txt with awk.",["awk \"{sum += $2} END {print sum}\" nums.txt","awk \"{s+=$2} END {print s}\" nums.txt","awk \"{sum+=$2} END{print sum}\" nums.txt"]],
["Mean of column 2 of nums.txt with awk.",["awk \"{sum += $2; n++} END {print sum/n}\" nums.txt","awk \"{s+=$2; n++} END {print s/n}\" nums.txt","awk \"{s+=$2;n++} END{print s/n}\" nums.txt","awk \"{sum+=$2;n++} END{print sum/n}\" nums.txt"]],
["Count lines in f.txt using only awk.",["awk \"END {print NR}\" f.txt","awk \"END{print NR}\" f.txt"]],
["Print the line number of every row in f.csv that does NOT have exactly 6 comma-separated fields.",["awk -F, \"NF != 6 {print NR}\" f.csv","awk -F, \"NF!=6 {print NR}\" f.csv"]],
["Print the length (column 3 minus column 2) of each line of f.bed.",["awk \"{print $3-$2}\" f.bed","awk \"{print $3 - $2}\" f.bed"]]
],
pairs:[["sort -n","numeric sort"],["sort -h","human sizes: 2K < 3M < 1G"],["sort -u","sort and remove duplicates"],["uniq -c","prefix each group with its count"],["join -v 1","only unmatched rows from file 1"],["s/old/new/g","substitute every match on each line"],["sed -n '5,10p'","print only lines 5 to 10"],["sed '1d'","delete the header line"],["sed -i.bak","edit in place, keep a backup"],["\\1 \\2","backreferences to captured groups"],["$NF","last field"],["NF","number of fields"],["NR","current record number"],["OFS","output field separator"],["END{}","runs once after all input"],["~","awk: matches regex"]]
});

TOPICS.push({id:'remote',name:'SSH, tmux & processes',short:'remote',unit:'linux-hpc',icon:'plug',
notes:`## SSH: secure shell
\`ssh username@babbage.mtsu.edu\` opens an encrypted terminal on the server. First connection asks to trust the host key: answer \`yes\` only if the hostname is right.
- Check where you are: \`hostname\`, \`whoami\`, \`pwd\`, \`uname -a\`.
- Run one remote command: \`ssh user@babbage.mtsu.edu "pwd; hostname; whoami"\`.
- Leave with \`exit\` or Ctrl-D. Never put passwords in scripts or history.
## scp: secure copy (one-shot copying)
\`\`\`
scp data.txt user@babbage.mtsu.edu:~/data/       # local -> remote
scp user@babbage.mtsu.edu:~/data/results.txt .   # remote -> here (. = current dir)
scp -r project/ user@babbage.mtsu.edu:~/projects/   # directory: -r
scp -P 2222 f user@server:~/     # port is CAPITAL -P     scp -v  verbose
\`\`\`
## sftp: interactive transfer
\`sftp user@babbage.mtsu.edu\` then \`pwd\` (remote) vs \`lpwd\` (local), \`ls\` / \`lls\`, \`cd\` / \`lcd\`, \`get file\` downloads, \`put file\` uploads, \`get -r dir\`, \`put -r dir\`, \`exit\`.
| | scp | sftp |
|---|---|---|
| purpose | copy files | interactive transfer |
| shell-like session | no | yes |
| best for | one quick copy | browsing and many transfers |
## tmux: survive disconnects
\`\`\`
tmux new -s analysis       # named session
Ctrl-b d                   # DETACH (programs keep running)
tmux ls                    # list sessions
tmux attach -t analysis    # reattach   (plain: tmux attach)
tmux kill-session -t analysis
\`\`\`
The tmux session lives **on the server**, so it survives Wi-Fi drops and laptop sleep.
## Disk: du vs quota
\`du -sh project/\` (s = summary, h = human) · \`du -h -d 2 . | sort -h | tail\` · \`quota -s\`. du = how big is this directory; quota = how much of MY allocation is used.
## Processes
A process is a running program with a **PID**.
- \`top\` is a live monitor: P sorts by CPU, M by memory, q quits. Columns: PID, %CPU, %MEM, TIME+, COMMAND.
- \`ps\` is a snapshot. \`ps -u "$USER"\` shows your processes, \`ps -alt\` is detailed, \`ps -p 12345\` checks one PID.
## Job control
\`\`\`
python analysis.py > analysis.log 2>&1 &   # & = run in background
jobs            # list shell jobs
Ctrl-Z          # STOP (pause) the foreground job
bg %1           # continue job 1 in the background
fg %1           # bring job 1 to the foreground
Ctrl-C          # interrupt the foreground job
\`\`\`
> Background (&) does NOT protect a job from SSH disconnect. Use tmux, or better, Slurm.
## kill
\`kill 12345\` sends SIGTERM (polite, allows cleanup). \`kill -9 12345\` sends SIGKILL (forced, can't be caught, no cleanup). Try plain kill first. \`killall name\` kills every process with that name. Never kill other users' processes.`,
mcq:[
["`scp user@babbage.mtsu.edu:~/r.txt .` — the `.` means…",["the remote home","the current LOCAL directory","hidden file","root"],1,""],
["Which scp flag copies a whole directory?",["-d","-r","-a","-R only"],1,"scp -r dir/ user@host:~/"],
["Which scp flag sets the port?",["-p","-P","--port","-o"],1,"Capital P for scp (lowercase -p preserves times)."],
["Inside sftp, `lpwd` shows…",["remote directory","local directory","last password","log path"],1,"l-prefixed commands act locally."],
["Inside sftp, which DOWNLOADS a file?",["put","get","pull","fetch"],1,"put uploads."],
["How do you detach from tmux without stopping programs?",["exit","Ctrl-b d","Ctrl-c","tmux kill"],1,""],
["Where does a tmux session live?",["on your laptop","on the server","in the cloud","in .bashrc"],1,"That's why it survives disconnects."],
["`kill PID` sends…",["SIGKILL","SIGTERM","SIGSTOP","SIGHUP"],1,"kill -9 sends SIGKILL."],
["Why not use `kill -9` first?",["It's slower","The program can't clean up","It kills other users","It doesn't work"],1,"SIGKILL can't be caught or handled."],
["You pressed Ctrl-Z on `sleep 300`. The process is…",["killed","stopped (paused)","in the background running","detached"],1,"Use bg to continue it in background, fg to resume."],
["Does `python run.py &` survive closing your SSH session?",["Always","Not necessarily","Only with sudo","Only on babbage"],1,"Use tmux or a scheduler."],
["du vs quota:",["identical","du: size of a dir; quota: use vs your allocation","quota counts files only","du needs root"],1,""],
["In `top`, which key sorts by memory?",["P","M","q","k"],1,"P = CPU, M = memory, q = quit."],
["`killall myprogram` is riskier than `kill PID` because…",["it's slower","it can hit several processes with that name","it needs root","it uses SIGKILL always"],1,""]
],
type:[
["SSH into babbage.mtsu.edu as user `jdoe`.",["ssh jdoe@babbage.mtsu.edu"]],
["Copy local data.txt into ~/data/ on babbage as jdoe.",["scp data.txt jdoe@babbage.mtsu.edu:~/data/","scp data.txt jdoe@babbage.mtsu.edu:~/data"]],
["Copy ~/data/results.txt from babbage (user jdoe) into your current local directory.",["scp jdoe@babbage.mtsu.edu:~/data/results.txt ."]],
["Copy the directory project/ to ~/projects/ on babbage as jdoe.",["scp -r project/ jdoe@babbage.mtsu.edu:~/projects/","scp -r project jdoe@babbage.mtsu.edu:~/projects/","scp -r project/ jdoe@babbage.mtsu.edu:~/projects"]],
["Start an interactive sftp session to babbage as jdoe.",["sftp jdoe@babbage.mtsu.edu"]],
["In sftp, upload analysis.py.",["put analysis.py"],"","sftp>"],
["In sftp, download the directory results/.",["get -r results/","get -r results"],"","sftp>"],
["Start a new tmux session named analysis.",["tmux new -s analysis","tmux new-session -s analysis"]],
["List tmux sessions.",["tmux ls","tmux list-sessions"]],
["Reattach to the tmux session named analysis.",["tmux attach -t analysis","tmux a -t analysis","tmux attach-session -t analysis"]],
["Show a human-readable total size of your home directory.",["du -sh $HOME","du -sh ~","du -sh \"$HOME\"","du -sh ~/"]],
["Show your storage quota in readable units.",["quota -s"]],
["List only your own processes.",["ps -u $USER","ps -u \"$USER\""]],
["Run analysis.py in the background with all output in analysis.log.",["python analysis.py > analysis.log 2>&1 &","python3 analysis.py > analysis.log 2>&1 &","python analysis.py &> analysis.log &"]],
["Continue stopped job 1 in the background.",["bg %1","bg 1"]],
["Bring job 1 to the foreground.",["fg %1","fg 1"]],
["Politely terminate process 12345.",["kill 12345","kill -15 12345","kill -TERM 12345"]],
["Force-kill process 12345.",["kill -9 12345","kill -KILL 12345"]],
["Run hostname, whoami and pwd on babbage (jdoe) in ONE ssh command without logging in interactively.",["ssh jdoe@babbage.mtsu.edu \"hostname; whoami; pwd\"","ssh jdoe@babbage.mtsu.edu \"hostname;whoami;pwd\""]]
],
pairs:[["ssh","secure remote login"],["scp","securely copy files/directories"],["sftp","interactive secure file transfer"],["tmux","persistent terminal session on the server"],["Ctrl-b d","detach from tmux"],["top","live process monitor"],["ps","process snapshot"],["&","run in background"],["Ctrl-Z","stop (pause) foreground job"],["bg","continue a stopped job in background"],["fg","bring a job to the foreground"],["kill","send SIGTERM to a PID"],["kill -9","SIGKILL, forced termination"],["quota -s","your storage allocation"],["lpwd","sftp: local working directory"]]
});

TOPICS.push({id:'slurm',name:'Clusters & Slurm',short:'slurm',unit:'linux-hpc',icon:'server',
notes:`## The cluster mental model
Login node → write script + load modules → \`sbatch\` → Slurm scheduler → compute node runs it → \`squeue\` / \`sacct\` → validate the scientific result.
- **Login / head node**: ssh in, edit, manage files, load modules, submit and monitor. Shared by everyone, so no heavy work (no \`bwa mem\` or model training here).
- **Compute nodes** run the jobs Slurm assigns. **GPU nodes** for CUDA and machine learning.
- A **partition** is a group of compute resources (e.g. \`research-cpu\`, \`research-gpu\`). Check with \`sinfo\`.
- CPU = general purpose, fewer powerful cores. GPU = many units for repetitive parallel math; only helps if the software uses it.
## Modules
\`\`\`
module avail                 module spider bwa    # find software
module load bwa/0.7.17       module list          # what's loaded
module unload bwa            module purge         # remove ALL
\`\`\`
In a job script: \`module purge\` then load explicitly, so the job doesn't depend on your login session.
## Core commands
| command | does |
|---|---|
| \`sinfo\` | partitions and node info |
| \`squeue -u $USER\` | your queued and running jobs |
| \`sbatch job.slurm\` | submit a batch job |
| \`srun ... --pty bash\` | interactive job |
| \`scancel JOBID\` | cancel a job |
| \`scontrol show job JOBID\` | full details, pending Reason |
| \`sacct -j JOBID\` | accounting / history after it finishes |
## A batch script
\`\`\`
#!/bin/bash
#SBATCH --job-name=analysis
#SBATCH --partition=research-cpu
#SBATCH --cpus-per-task=16
#SBATCH --mem=64G
#SBATCH --time=12:00:00
#SBATCH --output=logs/%x_%j.out
#SBATCH --error=logs/%x_%j.err

set -euo pipefail
echo "Job ID: $SLURM_JOB_ID on $(hostname)"
module purge
module load bwa
bwa mem -t $SLURM_CPUS_PER_TASK ref.fa R1.fq.gz R2.fq.gz > sample.sam
\`\`\`
- \`--time\` is HH:MM:SS wall clock. \`--mem=32G\` per node, or \`--mem-per-cpu=1G\`. \`--ntasks=1\`, \`--nodes=1\`.
- GPU: \`#SBATCH --gpus=1\` or \`--gres=gpu:1\`, then \`module load cuda\`, check with \`nvidia-smi\`.
- Match threads to CPUs: \`-t $SLURM_CPUS_PER_TASK\`. Don't ask for 4 CPUs and run 32 threads.
- \`%x\` = job name, \`%j\` = job ID. Create the folder first: \`mkdir -p logs\`.
- \`set -euo pipefail\`: **-e** exit on error, **-u** unset variables are errors, **pipefail** catch failures inside pipes.
## Interactive jobs
\`srun --nodes=1 --cpus-per-task=4 --mem=16G --time=01:00:00 --partition=research-cpu --pty bash\` (add \`--gpus=1\` for a GPU). \`exit\` when done. Test small interactively before submitting big jobs.
## Monitor and cancel
\`squeue -j 582314\` · \`watch -n 5 "squeue -u $USER"\` · \`tail -f hello_582314.out\` · \`scancel 582314\` · \`scancel --name=hello\` · \`scancel -u $USER\` (ALL your jobs!).
| ST | state |
|---|---|
| PD | pending (accepted, waiting) |
| R | running |
| CG | completing |
| CF | configuring |
| CD | completed |
| F | failed |
| CA | cancelled |
| TO | timeout |
Also OUT_OF_MEMORY, NODE_FAIL, PREEMPTED. Pending reasons: resources unavailable, partition busy, limits, dependency. \`scontrol show job\` shows \`Reason=Resources\`.
## Did it work?
\`sacct -j 582314 --format=JobID,JobName,State,ExitCode,Elapsed,MaxRSS\`. You want **COMPLETED**, **ExitCode=0:0**, output files present, no errors in the logs. Scheduler success ≠ scientific correctness. Leaving squeue ≠ success.
- OOM: compare MaxRSS with ReqMem, then raise \`--mem\` sensibly. TIMEOUT: compare Elapsed with Timelimit. "command not found": \`module load\`. Wrong path: check with \`ls -lh\`. Full disk: \`df -h\`, \`du -sh\`, \`quota -s\`.
## Job arrays
\`\`\`
sbatch --array=1-100 job.slurm       # or #SBATCH --array=1-1000
sbatch --array=1-1000%20 job.slurm   # at most 20 running at once
sbatch --array=1,3,5,7 job.slurm     # specific tasks
sbatch --array=1-100:2 job.slurm     # every 2nd: 1,3,5..99
sbatch --array=1-100:2%8 job.slurm   # step + concurrency
SAMPLE=$(sed -n "\${SLURM_ARRAY_TASK_ID}p" samples.txt)   # line N of the list
#SBATCH --output=logs/%A_%a.out     # %A master array ID, %a task ID
scancel 582400        # whole array      scancel 582400_17   one task
\`\`\`
Variables: \`$SLURM_JOB_ID\`, \`$SLURM_JOB_NAME\`, \`$SLURM_CPUS_PER_TASK\`, \`$SLURM_JOB_NODELIST\`, \`$SLURM_ARRAY_JOB_ID\`, \`$SLURM_ARRAY_TASK_ID\`.
> Final-challenge pattern (100 samples, 8 CPUs, 32 GB, 2 h, max 10 at once): samples.txt + array script with sed line-picking + \`sbatch --array=1-100%10 map.slurm\` + \`squeue -u $USER\` + \`sacct -j ID --format=JobID,State,ExitCode\` + rerun failed task IDs with \`--array=17,42\`.`,
mcq:[
["Where should you run `bwa mem` on 50 GB of reads?",["the login node","a compute node via sbatch","your laptop","inside tmux on the login node"],1,"Login node = prepare and manage, compute node = compute."],
["Which command SUBMITS a batch script?",["srun","sbatch","squeue","sinfo"],1,""],
["In squeue, ST = PD means…",["running","pending","completed","failed"],1,"Accepted but waiting for resources."],
["`#SBATCH --array=1-1000%20` means…",["20 tasks total","1000 tasks, at most 20 running at once","task IDs multiplied by 20","every 20th task"],1,""],
["In `--output=logs/%A_%a.out`, `%a` is…",["account","array task ID","master job ID","job name"],1,"%A = master array job ID, %x = job name, %j = job ID."],
["A job vanished from squeue. Did it succeed?",["Yes, always","Not necessarily: check sacct State and ExitCode","Only if R was shown","Yes if no .err file"],1,""],
["Which shows the state and exit code of a FINISHED job?",["squeue","sacct -j JOBID","sinfo","scancel"],1,""],
["`set -euo pipefail`: what does -u do?",["unbuffered output","treat unset variables as errors","update modules","user mode"],1,"-e exit on failure, pipefail catches pipeline failures."],
["Why put `module purge` before `module load` in a job script?",["It's faster","So the job doesn't depend on whatever was loaded in your login session","It's required syntax","To free memory"],1,""],
["Your job shows OUT_OF_MEMORY. First step?",["Request 500G","Compare MaxRSS vs ReqMem in sacct, then raise --mem reasonably","Use more CPUs","Run on the login node"],1,"Don't blindly request huge memory."],
["Which variable holds the number of CPUs you requested?",["$NCPUS","$SLURM_CPUS_PER_TASK","$CPUS","$SLURM_NTASKS_CPU"],1,"Use it for -t threads."],
["How do you get line N of samples.txt for array task N?",["head -N samples.txt","sed -n \"${SLURM_ARRAY_TASK_ID}p\" samples.txt","cat samples.txt[N]","grep N samples.txt"],1,""],
["`sbatch --array=1-100:2` runs tasks…",["1-100 two at a time","1,3,5,…,99","2,4,6,…,100","1 and 100"],1,":2 is a step; %N limits concurrency."],
["`scancel 582400` on an array cancels…",["only task 1","the whole array","nothing","the last task"],1,"scancel 582400_17 cancels one task."],
["Which requests a GPU?",["#SBATCH --gpus=1","#SBATCH --cuda","#SBATCH --gpu-mem","#SBATCH --nodes=gpu"],0,"Also --gres=gpu:1. Check with nvidia-smi."],
["Requesting 64 CPUs, 500 GB, 7 days for a 2-hour job will…",["make it faster","make it harder to schedule (longer queue)","be ignored","get it priority"],1,"Request realistic resources."],
["Which command explains WHY a job is pending (Reason=…)?",["sinfo","scontrol show job JOBID","sacct","module list"],1,""]
],
type:[
["Submit the batch script hello_slurm.sh.",["sbatch hello_slurm.sh"]],
["Show only your jobs in the queue.",["squeue -u $USER","squeue -u \"$USER\"","squeue --me"]],
["Show partition / node information for the cluster.",["sinfo"]],
["Cancel job 582314.",["scancel 582314"]],
["Cancel only task 17 of array job 582400.",["scancel 582400_17"]],
["Show detailed info (including pending reason) for job 582314.",["scontrol show job 582314"]],
["Show accounting for job 582314 with JobID, State, ExitCode, Elapsed and MaxRSS columns.",["sacct -j 582314 --format=JobID,State,ExitCode,Elapsed,MaxRSS"]],
["Submit process.slurm as an array of 1000 tasks with at most 20 running at once.",["sbatch --array=1-1000%20 process.slurm"]],
["Submit process.slurm for array tasks 1, 3, 5, 7 and 9 only.",["sbatch --array=1,3,5,7,9 process.slurm"]],
["Inside an array job, set SAMPLE to the line of samples.txt matching this task's ID.",["SAMPLE=$(sed -n \"${SLURM_ARRAY_TASK_ID}p\" samples.txt)"],"SAMPLE=$(sed -n \"...p\" samples.txt)"],
["Write the #SBATCH line requesting 8 CPUs per task.",["#SBATCH --cpus-per-task=8"],"","#"],
["Write the #SBATCH line requesting 32 GB memory.",["#SBATCH --mem=32G"],"","#"],
["Write the #SBATCH line for a 4-hour time limit.",["#SBATCH --time=04:00:00","#SBATCH --time=4:00:00","#SBATCH -t 04:00:00"],"","#"],
["Write the #SBATCH line sending stdout to logs/ named by job name and job ID.",["#SBATCH --output=logs/%x_%j.out"],"","#"],
["Write the #SBATCH output line for an array job: logs/ named by master ID and task ID.",["#SBATCH --output=logs/%A_%a.out"],"","#"],
["Write the strict-mode line many production scripts start with after the shebang.",["set -euo pipefail"]],
["Start an interactive bash on a compute node with 4 CPUs, 16G memory, 1 hour.",["srun --cpus-per-task=4 --mem=16G --time=01:00:00 --pty bash","srun --nodes=1 --cpus-per-task=4 --mem=16G --time=01:00:00 --pty bash"]],
["Remove all loaded modules.",["module purge"]],
["Load version 0.7.17 of bwa.",["module load bwa/0.7.17"]],
["List available modules.",["module avail"]],
["Check GPU model, memory and usage on a GPU node.",["nvidia-smi"]],
["Refresh your job list every 5 seconds.",["watch -n 5 \"squeue -u $USER\"","watch -n 5 squeue -u $USER"]]
],
pairs:[["sbatch","submit a batch job"],["srun --pty bash","interactive job"],["squeue","jobs in the queue"],["scancel","cancel a job"],["sacct","accounting after the job ends"],["sinfo","partitions and nodes"],["scontrol show job","full details incl. pending reason"],["PD","pending"],["R","running"],["CD","completed"],["TO","timeout"],["%j","job ID"],["%x","job name"],["%A / %a","array master ID / task ID"],["--array=1-100%10","100 tasks, max 10 at once"],["module purge","unload everything"],["partition","a group of compute resources"],["login node","edit, submit, monitor; no heavy compute"]]
});
