/* ============ DATA: TOOLS ============ */
TOPICS.push({id:'vim',name:'Vim',short:'vim',unit:'dev-tools',icon:'keyboard',
notes:`## Modes (Vim starts in Normal mode; when lost press Esc)
| mode | for | enter with |
|---|---|---|
| Normal | moving and editing commands | Esc |
| Insert | typing text | i a o I A O |
| Visual | selecting | v (chars) V (lines) Ctrl-v (block) |
| Command-line | commands starting with : | : |
| Replace | overwrite characters | R |
Vim = "Vi IMproved". Great over SSH on HPC: edit Slurm scripts directly on the server. \`vim +100 analysis.py\` opens at line 100.
## Save and quit
\`:w\` save · \`:q\` quit · \`:wq\` or \`ZZ\` save and quit · \`:q!\` quit **without** saving · \`:w!\` force save
## Moving
\`\`\`
h j k l        left down up right     3j = 3 lines down
0  ^  $        line start / first non-blank / line end
gg  G  500G    first line / last line / line 500   (:500 also works)
w  b  e        next word / back a word / end of word
{  }           paragraph back / forward
Ctrl-f Ctrl-b  page down / up         Ctrl-d Ctrl-u  half page
H M L          top / middle / bottom of screen
%              matching bracket       * #  next / previous same word
/pat  ?pat     search forward / backward,  n next,  N previous
fx Fx tx Tx    find char x in line,   ; repeat  , reverse
zz zt zb       cursor line to center / top / bottom
mX  'X         set mark X / jump to it    Ctrl-o Ctrl-i  jump back / forward
\`\`\`
## Editing
\`\`\`
i a I A        insert before / append after / line start / line end
o O            open new line below / above
x X            delete char under / before cursor
dd 3dd dw D d0 dG    delete line / 3 lines / word / to end / to start / to file end
r R            replace one char / Replace mode
cw cc C        change word / line / to end (delete + insert)
yy 3yy yw y$   yank (copy) line / 3 lines / word / to end
p P            paste after / before
u  Ctrl-r      undo / redo
>> <<          indent / unindent      gg=G  reindent whole file
ciw ci( ci" diw yiw   text objects: inside word / parens / quotes
\`\`\`
**Operator + motion:** \`d\`, \`c\`, \`y\` combine with motions: \`dw\`, \`d$\`, \`dG\`, \`c$\`, \`y$\`.
Visual block insert: Ctrl-v, select a column, \`I\`, type, Esc. The text appears on every line.
## Search and replace
\`\`\`
:s/old/new/       first on current line      :s/old/new/g   all on line
:%s/old/new/g     every match in the FILE    :%s/old/new/gc confirm each
:10,20s/old/new/g only lines 10-20
:set hlsearch  :noh  :set ignorecase smartcase  :set incsearch
/\\<word\\>        whole word only
\`\`\`
## Global commands
\`:g/TODO/d\` delete lines containing TODO · \`:v/TODO/d\` delete lines WITHOUT it (also \`:g!\`) · \`:g/error/#\` list with numbers · \`:g/baz/s/foo/bar/g\` replace only on lines with baz.
## Macros and registers
\`qq\` start recording into q, do the edits, \`q\` stop, \`@q\` play, \`@@\` repeat, \`10@q\` ten times. \`"x3yy\` yank 3 lines into register x, \`"xp\` paste it, \`"+\` system clipboard, \`:reg\` list registers.
## Buffers, tabs, splits, shell
\`:e file\` open · \`:ls\` buffers · \`:bn\` / \`:bp\` · \`:tabnew f\` · \`:tabn\` · \`:vsplit f\` · \`:split f\` · Ctrl-w h/j/k/l move between windows · \`:%!sort\` filter through a command · \`:!ls\` run a shell command · \`:r !date\` insert command output · \`:term\`.
## .vimrc
\`syntax on\`, \`set number\`, \`set relativenumber\`, \`set tabstop=4 shiftwidth=4 expandtab\`, \`set autoindent\`, \`set hlsearch incsearch ignorecase smartcase\`, \`set mouse=a\`, \`set spell spelllang=en_us\`.`,
mcq:[
["Vim starts in which mode?",["Insert","Normal","Visual","Command-line"],1,""],
["Quit WITHOUT saving changes:",[":wq",":q!","ZZ",":w!"],1,"ZZ and :wq save."],
["`dd` does what?",["delete a word","delete the current line","duplicate the line","go down"],1,"yy yanks (copies) a line."],
["Replace every 'foo' with 'bar' in the whole file:",[":s/foo/bar/",":%s/foo/bar/g",":g/foo/bar",":s/foo/bar/g"],1,"% = all lines, g = all matches on each line."],
["`G` moves to…",["the first line","the last line","the next word","the matching bracket"],1,"gg goes to the first line."],
["`o` in normal mode…",["opens a new line below and enters insert","opens a file","goes to line start","deletes"],0,"O opens above."],
["`u` and `Ctrl-r` are…",["up/down","undo/redo","yank/paste","upper/lower"],1,""],
["`cw` does what?",["copy word","change word: delete it and enter insert","count words","close window"],1,""],
["`:g/TODO/d` …",["deletes lines containing TODO","deletes lines without TODO","goes to TODO","lists TODO"],0,":v/TODO/d deletes the lines WITHOUT TODO."],
["How do you start recording a macro into register q?",["@q","qq","mq","\"q"],1,"Stop with q, play with @q."],
["`$` in normal mode moves to…",["the end of the line","the end of the file","a variable","the next paragraph"],0,"0 goes to the line start."],
["`p` vs `P`:",["paste after vs before","print vs Print","paragraph up/down","same"],0,""],
["Which enters Visual LINE mode?",["v","V","Ctrl-v","gv"],1,"Ctrl-v is block (column) mode."],
["`/pattern` then `n` …",["new file","jumps to the next match","numbers lines","no-op"],1,"N goes to the previous match."]
],
type:[
["Save and quit.",["wq","x"],"","':'"],
["Quit without saving.",["q!"],"","':'"],
["Replace all old with new in the entire file.",["%s/old/new/g"],"","':'"],
["Replace all old with new in the file, confirming each one.",["%s/old/new/gc"],"","':'"],
["Replace foo with bar on lines 10 to 20 only.",["10,20s/foo/bar/g"],"","':'"],
["Delete every line containing TODO.",["g/TODO/d"],"","':'"],
["Delete every line NOT containing TODO.",["v/TODO/d","g!/TODO/d"],"","':'"],
["Go to line 500 (command-line form).",["500"],"","':'"],
["Turn on line numbers.",["set number","set nu"],"","':'"],
["Sort all lines of the file using the shell's sort.",["%!sort"],"","':'"],
["Open notes.md in a vertical split.",["vsplit notes.md","vsp notes.md"],"","':'"],
["Normal mode: delete 3 lines.",["3dd"],"","NORMAL"],
["Normal mode: copy (yank) the current line.",["yy","Y"],"","NORMAL"],
["Normal mode: jump to the first line of the file.",["gg","1G"],"","NORMAL"],
["Normal mode: delete from the cursor to the end of the file.",["dG"],"","NORMAL"],
["Normal mode: change the text inside the parentheses.",["ci("],"","NORMAL"],
["Normal mode: play the macro stored in register q.",["@q"],"","NORMAL"],
["Normal mode: reindent the whole file.",["gg=G"],"","NORMAL"],
["Open analysis.py at line 100 from the shell.",["vim +100 analysis.py"]]
].map(q=>{if(q[3]==="':'")q[3]=':';return q}),
pairs:[["i","insert before the cursor"],["A","append at end of line"],["o","open a new line below"],["Esc","back to Normal mode"],[":wq","save and quit"],[":q!","quit without saving"],["dd","delete line"],["yy","yank (copy) line"],["p","paste after"],["u","undo"],["Ctrl-r","redo"],["gg / G","first / last line"],["/pat","search forward"],[":%s/a/b/g","replace all in file"],["V","visual line mode"],["Ctrl-v","visual block mode"],["qq … q","record a macro into q"],[":g/x/d","delete lines matching x"]]
});

TOPICS.push({id:'latex',name:'LaTeX',short:'latex',unit:'dev-tools',icon:'doc',
notes:`## What it is
LaTeX is a **typesetting system** (a document markup language for TeX), not a word processor. You write content; LaTeX handles layout. **TeX** was created by **Donald Knuth** (started 1977); **LaTeX** by **Leslie Lamport** (early 1980s). Analogy: you = author, LaTeX = book designer, TeX = typesetter.
## Minimal document
\`\`\`
\\documentclass{article}
\\usepackage{amsmath}      % packages go in the PREAMBLE (before \\begin{document})
\\usepackage{graphicx}
\\title{My Report}
\\author{Your Name}
\\date{\\today}
\\begin{document}
\\maketitle
\\section{Introduction}
Hello world!   % this is a comment
\\subsection{Materials}
\\end{document}
\`\`\`
## Document classes
\`\\documentclass[options]{class}\`: **article** (papers, short reports), **report** (chapters, theses), **book**, **letter**, **beamer** (presentations), **slides**, **IEEEtran** (IEEE journals).
## Sectioning
| command | level | note |
|---|---|---|
| \`\\part\` | -1 | |
| \`\\chapter\` | 0 | only book and report |
| \`\\section\` | 1 | not in letter |
| \`\\subsection\` | 2 | |
| \`\\subsubsection\` | 3 | |
| \`\\paragraph\` | 4 | |
| \`\\subparagraph\` | 5 | |
## Text
\`\\textbf{bold}\` (old: \`{\\bf ...}\`) · \`\\textit{italic}\` (old: \`{\\it ...}\`) · \`\\\\\` forced line break · blank line = new paragraph · whitespace collapses · \`%\` comment · quotes: two backticks to open and two single quotes to close · \`\\verb+code+\` · \`\\begin{verbatim}...\\end{verbatim}\`.
## Lists and centering
\`\`\`
\\begin{itemize}  \\item bullet  \\end{itemize}
\\begin{enumerate} \\item numbered \\end{enumerate}
\\begin{center} ... \\end{center}
\`\`\`
## Math (complex math: \\usepackage{amsmath})
- Inline: \`$E = mc^2$\`. Numbered display: \`\\begin{equation} ... \\end{equation}\`.
- \`x^2\` superscript, \`x_i\` subscript, \`\\frac{a}{b}\`, \`\\sqrt{x}\`, \`\\sum_{n=1}^{\\infty} 2^{-n} = 1\`, \`\\int_{0}^{t} x^2\\, dx\`, \`\\left( ... \\right)\` auto-sized brackets, Greek \`\\alpha \\beta \\pi\`.
- Lecture example: \`F = P \\left(1 + \\frac{r}{n}\\right)^{nt}\`
## Figures (\\usepackage{graphicx})
\`\`\`
\\begin{figure}
  \\centering
  \\includegraphics[width=0.8\\textwidth]{fig1_normal.png}
  \\caption{Normal distribution}
  \\label{fig:normal}
\\end{figure}
As shown in Figure~\\ref{fig:normal} ...
\`\`\`
\`\\label\` goes **after** \`\\caption\`. \`\\ref{}\` prints the number. (The slides use \`\\begin{center}\` and \`height=.4\\textheight\`.)
## Tables
\`\`\`
\\begin{tabular}{|c|c|}      % c centre, l left, r right, | vertical rule
\\hline
Student & Class \\\\       % & separates columns, \\\\ ends a row
\\hline
Student001 & Aug 25 \\\\ \\hline
\\end{tabular}
\`\`\`
Wrap it in \`\\begin{table}...\\caption{}...\\end{table}\` to float it with a caption.
## Compiling
- \`pdflatex file.tex\` → **file.pdf**
- \`latex file.tex\` → file.dvi, then \`dvips file.dvi\` → file.ps
- PDF advantages: bookmarks, hyperlinks to figures, tables and references. Run twice so \`\\ref\` numbers resolve. Bibliography: \`bibtex file\` between runs. Overleaf compiles online.`,
mcq:[
["LaTeX is best described as…",["a word processor","a typesetting / document markup system","a spreadsheet","a programming IDE"],1,""],
["Who created TeX?",["Leslie Lamport","Donald Knuth","Linus Torvalds","Guido van Rossum"],1,"Lamport wrote LaTeX on top of TeX."],
["Which package do you need for \\includegraphics?",["amsmath","graphicx","hyperref","geometry"],1,""],
["Which package for advanced math?",["amsmath","graphicx","tabular","math"],0,""],
["Inline math is written with…",["\\[ \\]","$ ... $","\\math{}","<math>"],1,"Numbered display: equation environment."],
["Which class supports \\chapter?",["article","letter","report","beamer"],2,"Chapters exist only in book and report."],
["In tabular, `&` means…",["and","column separator","new row","bold"],1,"\\\\ ends the row, \\hline draws a line."],
["`pdflatex lecture02.tex` produces…",["lecture02.dvi","lecture02.ps","lecture02.pdf","lecture02.log only"],2,"latex → .dvi, dvips → .ps."],
["Where do \\usepackage lines go?",["after \\begin{document}","in the preamble, before \\begin{document}","at the end","anywhere"],1,""],
["Correct order inside a figure:",["\\label then \\caption","\\caption then \\label","\\ref then \\label","order doesn't matter"],1,"Label after caption so \\ref gets the figure number."],
["`%` in LaTeX starts…",["a math block","a comment","a percent sign","a macro"],1,"Write \\% for a literal percent sign."],
["Which class is for presentations?",["slides only","beamer","report","IEEEtran"],1,"Beamer is German for projector."],
["`\\frac{a}{b}` renders…",["a/b as a stacked fraction","a times b","a to the b","nothing"],0,""],
["Bulleted list environment:",["enumerate","itemize","list","bullets"],1,"enumerate is numbered."]
],
type:[
["First line of a document using the article class.",["\\documentclass{article}"],"","tex"],
["Load the graphics package.",["\\usepackage{graphicx}"],"","tex"],
["Load the AMS math package.",["\\usepackage{amsmath}"],"","tex"],
["Start the document body.",["\\begin{document}"],"","tex"],
["Print the title block (after \\title/\\author/\\date).",["\\maketitle"],"","tex"],
["Start a section called Introduction.",["\\section{Introduction}"],"","tex"],
["Insert fig1.png at 80% of the text width.",["\\includegraphics[width=0.8\\textwidth]{fig1.png}","\\includegraphics[width=.8\\textwidth]{fig1.png}"],"","tex"],
["Give a figure the label fig:normal.",["\\label{fig:normal}"],"","tex"],
["Reference the figure labelled fig:normal.",["\\ref{fig:normal}","Figure~\\ref{fig:normal}"],"","tex"],
["Inline math for E equals m c squared.",["$E=mc^2$","$E = mc^2$","$E=m c^2$","$E = m c^2$"],"","tex"],
["Fraction a over b.",["\\frac{a}{b}","$\\frac{a}{b}$"],"","tex"],
["Begin a table with two centred columns and vertical rules on both sides and between.",["\\begin{tabular}{|c|c|}"],"","tex"],
["Begin a numbered list.",["\\begin{enumerate}"],"","tex"],
["Set today's date.",["\\date{\\today}"],"","tex"],
["Compile main.tex straight to PDF from the shell.",["pdflatex main.tex"]],
["Make the word Important bold.",["\\textbf{Important}","{\\bf Important}"],"","tex"]
],
pairs:[["\\documentclass","sets article/report/book/beamer"],["preamble","everything before \\begin{document}"],["\\usepackage{graphicx}","needed for \\includegraphics"],["\\usepackage{amsmath}","advanced math"],["$...$","inline math"],["equation","numbered display math"],["itemize","bulleted list"],["enumerate","numbered list"],["&","column separator in tabular"],["\\\\","end of row / line break"],["\\hline","horizontal rule"],["\\label + \\ref","cross-reference by number"],["pdflatex","compile .tex to .pdf"],["%","comment"],["beamer","presentation class"],["Knuth / Lamport","TeX / LaTeX"]]
});

TOPICS.push({id:'devtools',name:'Code, compilers & tools',short:'tools',unit:'dev-tools',icon:'wrench',
notes:`> Your slide folder has no deck for these syllabus items (revision control, compilers, debuggers, profilers, naming, modules, Fortran). This is standard course material. Check it against your own lecture notes.
## Writing effective code
- **Pseudocode first** (from your Python slides): language-independent, high level. Workflow: write pseudocode, check and refine it, code the routine, test.
- **Prototyping**: build a quick, small version (often in Python) to test the idea, then optimise or port the slow parts (to C/Fortran or NumPy).
- **Subroutines / functions**: one job each, a clear name, inputs as parameters, outputs as return values, no hidden globals. Fortran has \`SUBROUTINE\` (called with \`CALL\`, returns through arguments) and \`FUNCTION\` (returns a value).
- **Modules**: group related functions and data in a separate file you import. Python: \`import numpy as np\`, \`from math import sqrt\`. Fortran: \`MODULE ... END MODULE\` plus \`USE modname\`.
- **Naming conventions**: descriptive names (\`n_samples\`, not \`x2\`). Python style (PEP 8): \`snake_case\` for functions and variables, \`CamelCase\` for classes, \`UPPER_CASE\` for constants. Be consistent, avoid one-letter names except loop counters.
- Comments explain **why**. Book: *Code Complete* by Steve McConnell.
## Compiled vs interpreted
| | compiled (C, C++, Fortran) | interpreted (Python, bash) |
|---|---|---|
| runs | translated to machine code first | read line by line by an interpreter |
| speed | fast | slower (NumPy calls compiled code) |
| typing | static (declare types) | dynamic |
| workflow | edit, compile, link, run | edit, run |
\`\`\`
gcc -o hello hello.c          # compile C into executable 'hello'
gfortran -o sim sim.f90       # compile Fortran
gfortran -O2 -o sim sim.f90   # optimise
gfortran -g -Wall -o sim sim.f90   # debug symbols + all warnings
gfortran -c mod.f90           # compile only -> mod.o (object file)
gfortran -o prog main.o mod.o # LINK object files
./sim                         # run it
\`\`\`
Stages: preprocess, compile (source → object \`.o\`), link (objects + libraries → executable). A \`Makefile\` automates rebuilds: \`make\`.
## Fortran basics
\`\`\`
program hello
  implicit none          ! force every variable to be declared
  integer :: i
  real(8) :: x(10)       ! arrays are 1-indexed, column-major
  do i = 1, 10
     x(i) = i * 0.5d0
  end do
  print *, sum(x)
end program hello
\`\`\`
## Cross-language issues
- **Indexing**: Fortran starts at 1, Python and C at 0.
- **Array order**: Fortran is **column-major**, C and NumPy (default) are **row-major**. NumPy \`order='F'\` gives Fortran order.
- Type sizes (\`real(8)\` = float64 = C double), name mangling, and passing by reference (Fortran) vs by value (C). Python can call Fortran via **f2py** (ships with NumPy).
## Scripting languages
bash, Python, Perl, awk: glue programs together, automate pipelines, no compile step. Start scripts with a shebang: \`#!/usr/bin/env bash\` or \`#!/usr/bin/env python3\`, then \`chmod u+x\`.
## Revision control: git
\`\`\`
git init                     # new repo        git clone URL   copy a repo
git status                   # what changed
git add file.py              # stage           git add .
git commit -m "Fix bug"      # snapshot
git log --oneline            # history         git diff   unstaged changes
git branch feature           # new branch      git checkout feature  (git switch)
git merge feature            # bring it into the current branch
git push origin main         # upload          git pull   fetch + merge
git checkout -- file.py      # discard local edits (git restore file.py)
\`\`\`
\`.gitignore\` lists files git should not track (data, \`*.o\`, \`.venv/\`). Commit small, logical changes with clear messages. Why: history, undo, collaboration, reproducibility.
## Debuggers
- Compile with \`-g\`, then \`gdb ./sim\`: \`break 25\` (breakpoint), \`run\`, \`next\` (step over), \`step\` (step into), \`print x\`, \`backtrace\` (where it crashed), \`continue\`, \`quit\`.
- Python: \`python -m pdb script.py\` or \`breakpoint()\` in code. Commands: \`n\` next, \`s\` step, \`c\` continue, \`p x\` print, \`l\` list, \`q\` quit.
- print debugging is fine for quick checks. Segmentation fault = invalid memory access (often an out-of-bounds array index).
## Profilers (find WHERE time goes before optimising)
- \`time ./sim\` gives real (wall clock), user and sys time.
- C/Fortran: compile with \`-pg\`, run, then \`gprof ./sim gmon.out\`.
- Python: \`python -m cProfile -s cumtime script.py\`, \`%timeit\` in Jupyter, the \`timeit\` module.
- Rule: measure first; most time is in a few hot spots (often loops). Vectorise with NumPy. Your assignment found one \`np.random.normal(0,1,M)\` call far faster than a Python loop.
## Algorithms beat hardware (intro lecture)
Big-O describes growth rate. Bubble sort is O(n²); quicksort and the built-in sort are O(n log n). The FFT took the Fourier transform from O(n²) to O(n log n). An efficient algorithm matters more than a fast computer. FLOPS = floating-point operations per second. About 95% of the Top500 supercomputers run Linux.`,
mcq:[
["Which flag adds debug symbols for gdb?",["-O2","-g","-pg","-c"],1,"-pg is for gprof profiling, -c compiles without linking."],
["`gfortran -c mod.f90` produces…",["an executable","an object file mod.o","a library","nothing"],1,"Link later: gfortran -o prog main.o mod.o"],
["Fortran arrays are stored…",["row-major, 0-indexed","column-major, 1-indexed","row-major, 1-indexed","column-major, 0-indexed"],1,"C/NumPy are row-major and 0-indexed."],
["Which git command records a snapshot of staged changes?",["git add","git commit -m \"msg\"","git push","git status"],1,""],
["`git add` does what?",["uploads to GitHub","stages changes for the next commit","creates a repo","merges"],1,""],
["What is a profiler for?",["finding syntax errors","measuring where a program spends its time","formatting code","version control"],1,""],
["In gdb, `backtrace` shows…",["the call stack at the crash","the source file","variable types","git history"],0,""],
["Python's built-in profiler is…",["gprof","cProfile","valgrind","pdb"],1,"pdb is the debugger."],
["Which is a PEP 8 style function name?",["ComputeMean","compute_mean","COMPUTE_MEAN","computemean2"],1,"CamelCase for classes, UPPER_CASE for constants."],
["Interpreted languages typically…",["need a link step","run without a separate compile step","are always faster","have static types"],1,""],
["Bubble sort vs quicksort on 1,000,000 numbers:",["bubble faster","quicksort far faster (n log n vs n²)","the same","depends only on the CPU"],1,"Algorithm beats hardware."],
["`implicit none` in Fortran…",["disables output","forces every variable to be declared","makes it implicit","turns off optimisation"],1,""],
["What is pseudocode?",["Python without types","a language-independent, high-level plan written before coding","compiled bytecode","comments"],1,""],
[".gitignore is used to…",["delete files","list files git should not track","ignore merge conflicts","hide branches"],1,""]
],
type:[
["Compile hello.c into an executable named hello with gcc.",["gcc -o hello hello.c","gcc hello.c -o hello"]],
["Compile sim.f90 with gfortran into executable sim, with debug symbols.",["gfortran -g -o sim sim.f90","gfortran -g sim.f90 -o sim","gfortran -o sim -g sim.f90"]],
["Compile sim.f90 with optimisation level 2 into sim.",["gfortran -O2 -o sim sim.f90","gfortran -O2 sim.f90 -o sim","gfortran -o sim -O2 sim.f90"]],
["Compile mod.f90 to an object file only (no linking).",["gfortran -c mod.f90"]],
["Time how long ./sim takes to run.",["time ./sim"]],
["Profile script.py with Python's built-in profiler, sorted by cumulative time.",["python -m cProfile -s cumtime script.py","python3 -m cProfile -s cumtime script.py","python -m cProfile -s cumulative script.py"]],
["Start the debugger on the executable ./sim.",["gdb ./sim","gdb sim"]],
["Run script.py under the Python debugger.",["python -m pdb script.py","python3 -m pdb script.py"]],
["Create a new git repository in the current directory.",["git init"]],
["See which files have changed in git.",["git status"]],
["Stage analysis.py for the next commit.",["git add analysis.py"]],
["Commit staged changes with the message Fix bug.",["git commit -m \"Fix bug\""]],
["Show a one-line-per-commit history.",["git log --oneline"]],
["Create and switch to a new branch called feature.",["git checkout -b feature","git switch -c feature"]],
["Upload your commits on main to the remote origin.",["git push origin main","git push"]],
["Copy the repository at URL into a new folder.",["git clone URL"]]
],
pairs:[["compiler","translates source to machine code"],["linker","joins object files into an executable"],["-g","include debug symbols"],["-O2","optimise"],["-c","compile only, make .o"],["gdb","debugger for compiled code"],["pdb","Python debugger"],["gprof / cProfile","profilers"],["git add","stage changes"],["git commit","snapshot staged changes"],["git push / pull","send / fetch+merge remote"],["column-major","Fortran array order"],["row-major","C / NumPy default order"],["snake_case","Python functions and variables"],["module","file of related code you import / USE"],["subroutine","Fortran procedure called with CALL"],["prototype","quick version to test the idea"]]
});

/* ============ DATA: PYTHON (last) ============ */
TOPICS.push({id:'python',name:'Python fundamentals',short:'python',unit:'python',icon:'code',
notes:`## Types and conversion
Dynamic typing: \`x = 5\` (int), \`y = "Hi"\` (str), \`z = 3.14\` (float), list \`[1,2,3]\`, tuple \`(1,2,3)\` (immutable), dict \`{"k": "v"}\`, bool. Convert with \`int() float() str() bool()\`. **\`input()\` always returns a string**, so use \`int(input())\`.
## Operators and printing
\`/\` true division (float) · \`//\` floor division · \`%\` remainder · \`**\` power (\`3**2\` = 9) · \`and or not\`. \`"hi " + str(5)\` (str + int alone raises TypeError). f-strings: \`f"{name} is {age}"\`, \`f"{3.14159:.2f}"\` → \`3.14\`.
## Control flow
\`\`\`
if gpa >= 3.8 and acts >= 3:
    award = "Full"
elif gpa >= 3.5:
    award = "Half"
else:
    award = "Review"
status = "Pass" if avg >= 60 else "Fail"      # conditional expression
for n in range(10):      # 0..9
    if n == 5: break      # exits the loop: prints 0 1 2 3 4
    if n == 2: continue   # skips to the next iteration
while count <= 5:
    count += 1
\`\`\`
## Functions
\`\`\`
def greet(name, message="Hello"):     # default parameter
    """Docstring."""
    return f"{message}, {name}!"
greet("Alice")        # 'Hello, Alice!'
def get_person(): return "Ann", 30    # returns a tuple
n, a = get_person()
\`\`\`
Variables assigned inside a function are **local**. To modify a global use \`global x\`. Parameters are placeholders; arguments are the values you pass.
## Strings
\`upper() lower() title() strip() replace() split(",") ", ".join(lst)\`. \`"banana".count("na")\` = 2, \`"banana".find("na")\` = 2, \`find\` returns **-1** if missing (\`index\` raises an error).
## Lists (ordered, mutable, 0-indexed)
\`\`\`
a = [1, 2, 3, 4]
a[0] → 1   a[-1] → 4   a[1:3] → [2, 3]   (stop excluded)
a.append(5)   a.insert(1, 9)   a.remove(9)   a.pop(0)
a.sort()  a.reverse()     # in place, return None!
[x**2 for x in range(5) if x % 2 == 0]   # [0, 4, 16]
for i, v in enumerate(a): ...
b = a[:]   # or a.copy(): an independent copy (b = a is the SAME list)
\`\`\`
## Dicts
\`d = {"name": "Alice", "age": 30}\`. \`d["x"]\` raises **KeyError** if missing; \`d.get("x")\` → None, \`d.get("x", "Unknown")\`. \`d["email"] = ...\` adds a key. \`for k, v in d.items()\`. \`del d[k]\`, \`d.pop(k)\`, \`"k" in d\`. Keys must be immutable.
## Files
\`\`\`
with open("grades.txt", "r") as f:    # "w" overwrites, "a" appends; with closes the file
    for line in f:
        parts = line.strip().split(",")
        scores = list(map(int, parts[1:]))
with open("out.txt", "w") as out:
    out.write(f"{name},{avg:.2f}\\n")
\`\`\`
\`read()\` whole file as a string · \`readline()\` one line · \`readlines()\` list of lines.
## Modules
\`import math\`: \`math.sqrt(25)\` = 5.0, \`math.ceil(4.3)\` = 5, \`math.floor(4.7)\` = 4, \`math.pi\`, trig takes radians. \`import random\`: \`random.randint(1, 6)\` (**both ends inclusive**), \`random.random()\` in [0,1), \`random.uniform(1,5)\`, \`random.choice(lst)\`, \`random.sample(range(1,50), 6)\` (no repeats), \`random.shuffle(lst)\` (in place). \`import os\`: \`os.getcwd() os.listdir() os.mkdir() os.remove() os.getenv("PATH")\`; \`os.system("ls")\` runs a command but doesn't capture output, \`os.popen("ls").read()\` does.
## Regex: import re
\`re.search(p, s)\` first match (\`.group()\`, \`.group(1)\`) · \`re.findall(r"\\d+", "year 2024")\` → \`['2024']\` · \`re.sub(p, new, s)\` · \`re.match\` only at the start of the string.
## Monte Carlo π (your assignment)
Throw N points uniformly in [-1,1]². The fraction inside the unit circle ≈ π/4, so **π ≈ 4 · inside / N**. The error shrinks like 1/√N.`,
mcq:[
["`type(input('age? '))` is…",["int","str","float","depends on what you type"],1,"Wrap it: int(input(...))."],
["`7 // 2` and `7 / 2` give…",["3 and 3.5","3.5 and 3","3 and 3","4 and 3.5"],0,""],
["`[1,2,3,4][1:3]` is…",["[1,2,3]","[2,3]","[2,3,4]","[1,2]"],1,"Stop index is excluded."],
["`x = [3,1,2].sort()` makes x…",["[1,2,3]","None","[3,1,2]","an error"],1,"sort() is in place and returns None. Use sorted()."],
["`d = {'a':1}; d.get('b')` returns…",["KeyError","None","0","'b'"],1,"d['b'] would raise KeyError."],
["`random.randint(1, 6)` can return…",["1–5","1–6 inclusive","0–6","0–5"],1,"np.random.randint(1,6) excludes 6!"],
["`for n in range(5): if n==2: continue; print(n)` prints…",["0 1","0 1 3 4","0 1 2 3 4","2"],1,""],
["`b = a` for a list a, then `b.append(9)` …",["only b changes","a changes too (same object)","error","creates a copy"],1,"Use a.copy() or a[:]."],
["File mode 'w'…",["appends","overwrites / creates","reads","fails if it exists"],1,"'a' appends."],
["`with open(...) as f:` is preferred because…",["it's faster","the file closes automatically","it reads binary","it's required"],1,""],
["`'banana'.find('xyz')` returns…",["error","-1","0","None"],1,"index() would raise ValueError."],
["`f\"{3.14159:.2f}\"` gives…",["3.14159","3.14","3.1","3"],1,""],
["Which is immutable?",["list","dict","tuple","set"],2,""],
["Monte Carlo π: with N points and n_in inside the unit circle, π ≈",["n_in / N","4 * n_in / N","2 * n_in / N","N / n_in"],1,"Area ratio is π/4."],
["`[x**2 for x in [1,2,3,4]]` is…",["[1,4,9,16]","[2,4,6,8]","[1,2,3,4]","16"],0,""]
],
type:[
["Convert the string s to an integer.",["int(s)"],"","&gt;&gt;&gt;"],
["Build the list of squares of 0..9 with a list comprehension.",["[x**2 for x in range(10)]","[x*x for x in range(10)]","[i**2 for i in range(10)]"],"","&gt;&gt;&gt;"],
["Even numbers only from nums, as a list comprehension.",["[x for x in nums if x % 2 == 0]","[n for n in nums if n % 2 == 0]","[x for x in nums if x%2==0]"],"","&gt;&gt;&gt;"],
["Split the string line on commas.",["line.split(\",\")"],"","&gt;&gt;&gt;"],
["Join the list words into one string separated by ', '.",["\", \".join(words)"],"","&gt;&gt;&gt;"],
["Get key 'age' from dict d, returning 'Unknown' if missing.",["d.get(\"age\", \"Unknown\")"],"","&gt;&gt;&gt;"],
["Print name and age with an f-string: Alice is 30 years old.",["print(f\"{name} is {age} years old\")","print(f\"{name} is {age} years old.\")"],"","&gt;&gt;&gt;"],
["Format the float avg to 2 decimals in an f-string (just the f-string).",["f\"{avg:.2f}\""],"","&gt;&gt;&gt;"],
["Random integer from 1 to 6 inclusive with the random module.",["random.randint(1, 6)","random.randint(1,6)"],"","&gt;&gt;&gt;"],
["Pick 6 unique numbers from 1–49.",["random.sample(range(1, 50), 6)","random.sample(range(1,50),6)"],"","&gt;&gt;&gt;"],
["Open data.txt for reading using a context manager (just the with line).",["with open(\"data.txt\", \"r\") as f:","with open(\"data.txt\") as f:"],"","&gt;&gt;&gt;"],
["Find all runs of digits in text s with re.",["re.findall(r\"\\d+\", s)","re.findall(\"\\d+\", s)"],"","&gt;&gt;&gt;"],
["Square root of 25 with the math module.",["math.sqrt(25)"],"","&gt;&gt;&gt;"],
["Make an independent copy of list a.",["a.copy()","a[:]","list(a)"],"","&gt;&gt;&gt;"],
["Run script.py from the shell with Python 3.",["python3 script.py","python script.py"]]
].map(q=>{if(q[3]==="&gt;&gt;&gt;")q[3]=">>>";return q}),
pairs:[["int(input())","read a number from the user"],["//","floor division"],["%","remainder"],["**","power"],["a[1:3]","slice: index 1 and 2"],["a[-1]","last element"],["append","add to the end of a list"],["d.get(k)","value or None, no KeyError"],["tuple","immutable sequence"],["with open()","file closes automatically"],["'w' / 'a'","overwrite / append"],["break","exit the loop"],["continue","skip to next iteration"],["f\"{x:.2f}\"","2-decimal formatting"],["random.randint(a,b)","int, both ends inclusive"],["re.findall","list of all regex matches"]]
});

TOPICS.push({id:'numpy',name:'NumPy & random',short:'numpy',unit:'python',icon:'grid',
notes:`## Why NumPy
Fast vectorised maths on n-dimensional arrays. \`[1,2,3]*2\` = \`[1,2,3,1,2,3]\` (a list repeats) but \`np.array([1,2,3])*2\` = \`[2 4 6]\`. \`import numpy as np\`.
## Properties (a = [[1,2,3],[4,5,6]])
\`a.shape\` → (2, 3) · \`a.ndim\` → 2 · \`a.size\` → 6 · \`a.dtype\` → int64. Shape (2,3,4) has ndim 3 and size 24.
## Creating arrays
\`\`\`
np.zeros(5)  np.zeros((2,4))  np.ones((3,2))  np.full((2,3), 9)  np.empty((2,3)) (garbage, not zeros!)
np.arange(0, 10, 2)  → [0 2 4 6 8]        STOP EXCLUDED, you give a step
np.linspace(0, 1, 6) → [0. .2 .4 .6 .8 1.] BOTH ENDS INCLUDED, you give a count
np.eye(3)  identity    np.diag([2,4,6])    np.arange(1, 21).reshape(4, 5)
\`\`\`
dtype: \`np.array([1,2.5])\` → float64, \`[1,"two"]\` → strings. \`.astype(int)\` **truncates** (1.8 → 1). Integer arrays can't hold NaN.
## Indexing and slicing
\`a[row, col]\`, \`a[0, :]\` first row, \`a[:, -1]\` last column, \`a[1:3, 2:5]\` rows 1-2 and cols 2-4, \`a[::2]\` every other element, \`a[::-1]\` reversed.
- Boolean mask: \`scores[scores >= 80]\`. Combine with \`&\` and \`|\` and parentheses: \`x[(x >= 8) & (x <= 17)]\`. NOT with \`~\`. Python \`and\`/\`or\` do NOT work on arrays.
- Fancy indexing \`a[[0, 2, 4]]\` makes a copy.
## Views vs copies
Basic slices are **views**: \`b = a[1:4]; b[0] = 999\` changes a. \`.copy()\` is independent. \`flatten()\` is always a copy, \`ravel()\` is a view when possible, fancy and boolean indexing make copies.
## Reshape and transpose
\`np.arange(12).reshape(3, 4)\` keeps the element order and needs the same count (\`reshape(3,4)\` on 10 elements → ValueError). \`-1\` infers one dimension: \`reshape(4, -1)\`. \`a.T\` **swaps axes**, which is different from reshape.
## Vectorised maths and broadcasting
Elementwise \`+ - * /\`, ufuncs \`np.sqrt np.exp np.log np.abs np.round(a, 2)\`.
**Broadcasting rule:** compare shapes **from the right**. Dimensions must be **equal or 1**. Missing leading dims count as 1.
| shapes | result |
|---|---|
| (2,3) + (3,) | (2,3) ✓ |
| (2,3) + (2,1) | (2,3) ✓ |
| (4,1,3) + (1,5,3) | (4,5,3) ✓ |
| (2,3) + (2,) | ✗ error (3 vs 2) |
## Reductions and axis
\`sum mean min max median std var argmax argmin\` (std/var are population, ddof=0). **axis=0 collapses rows → one result per column**; axis=1 → one per row. For [[1,2,3],[4,5,6]]: \`sum(axis=0)\` = [5 7 9], \`sum(axis=1)\` = [6 15]. \`np.sum(scores < 60)\` counts the Trues.
## Sorting, unique, where
\`np.sort(a)\` returns a sorted copy · \`np.unique(g, return_counts=True)\` · \`np.where(s >= 70, "Pass", "Review")\` · \`np.where(cond)\` alone gives indices · \`np.clip(x, 0, 100)\`.
## Missing values
\`np.nan\` is a float. \`np.mean([10, 20, nan])\` → **nan**; \`np.nanmean\` ignores it. \`np.isnan(a).sum()\` counts NaNs. \`np.nan_to_num(a, nan=0.0)\`.
## Random
Modern: \`rng = np.random.default_rng(42)\`, then \`rng.integers(0, 10, size=5)\`, \`rng.random(4)\`, \`rng.normal(0, 1, size=5)\`. Legacy: \`np.random.seed(6100)\`, \`np.random.randint(0, 10)\` (**high excluded**), \`rand\`, \`randn\`, \`choice(..., replace=False)\`. A fixed seed reproduces the same numbers.
| function | parameters | mean | variance |
|---|---|---|---|
| \`normal(loc, scale, size)\` | scale = **std dev** | loc | scale² |
| \`binomial(n, p, size)\` | successes in n trials | np | np(1-p) |
| \`poisson(lam, size)\` | counts | lam | lam |
| \`uniform(low, high, size)\` | | (a+b)/2 | (b-a)²/12 |
| \`exponential(scale, size)\` | scale = **1/λ** | scale | scale² |
| \`chisquare(df, size)\` | right-skewed | df | 2·df |
| \`logistic(loc, scale, size)\` | heavier tails than normal | loc | s²π²/3 |
Binomial with large n and small p ≈ Poisson(np). Exponential(scale=2) is the same as chi-square(df=2). Bigger samples give smoother histograms closer to the true values (law of large numbers). Discrete: binomial, Poisson. Continuous: the rest.`,
mcq:[
["`np.arange(0, 10, 2)` is…",["[0 2 4 6 8 10]","[0 2 4 6 8]","[2 4 6 8]","5 evenly spaced numbers"],1,"Stop is excluded."],
["`np.linspace(0, 1, 5)` is…",["[0 .25 .5 .75 1]","[0 .2 .4 .6 .8]","step of 5","[0 1 2 3 4]"],0,"Count given, both ends included."],
["a = [[1,2,3],[4,5,6]]. `a.shape`?",["(3,2)","(2,3)","6","(2,)"],1,"size = 6, ndim = 2."],
["`a.sum(axis=0)` for [[1,2,3],[4,5,6]] is…",["[6 15]","[5 7 9]","21","[1 4]"],1,"axis=0 gives one result per column."],
["Which shapes broadcast?",["(2,3)+(2,)","(2,3)+(3,)","(3,4)+(3,)","(2,3)+(4,)"],1,"Compare from the right: 3 matches 3."],
["`b = a[1:4]; b[0] = 999` — a is…",["unchanged","changed (slice is a view)","an error","deleted"],1,"Use .copy() for independence."],
["flatten vs ravel:",["both copies","flatten always copies; ravel is a view when possible","both views","identical"],1,""],
["`np.array([1.8, 2.2, 3.9]).astype(int)` →",["[2 2 4]","[1 2 3]","[1.8 2.2 3.9]","error"],1,"astype truncates."],
["Correct elementwise AND of two conditions:",["x[x>8 and x<17]","x[(x>8) & (x<17)]","x[x>8 && x<17]","x[(x>8) and (x<17)]"],1,""],
["`np.mean([10, 20, np.nan, 40])` returns…",["23.33","nan","70","error"],1,"Use np.nanmean."],
["`np.random.normal(5, 2, 1000)` — the 2 is…",["variance","standard deviation","size","seed"],1,"loc = mean, scale = sd."],
["`np.random.exponential(scale=2)` has mean…",["0.5","2","4","1"],1,"scale = 1/λ = mean. Variance 4."],
["Poisson(lam=4) has mean and variance…",["4 and 2","4 and 4","2 and 4","4 and 16"],1,""],
["Binomial(1000, 0.004) is well approximated by…",["Normal(0,1)","Poisson(4)","Uniform(0,4)","Exponential(4)"],1,"Large n, small p, λ = np."],
["`np.random.randint(0, 10)` can return 10?",["Yes","No, the high end is excluded","Only with seed","Only as float"],1,"Python random.randint(0,10) CAN return 10."],
["`np.arange(10).reshape(3, 4)` →",["3x4 array","ValueError","pads with zeros","truncates"],1,"10 ≠ 12."],
["`a.T` on shape (2,3) gives shape…",["(2,3)","(3,2)","(6,)","(1,6)"],1,"Transpose swaps axes; reshape(3,2) reflows instead."]
],
type:[
["Import NumPy with its usual alias.",["import numpy as np"],"",">>>"],
["Create [0 2 4 6 8] with arange.",["np.arange(0, 10, 2)","np.arange(0,10,2)","np.arange(0, 9, 2)"],"",">>>"],
["6 evenly spaced points from 0 to 1 inclusive.",["np.linspace(0, 1, 6)","np.linspace(0,1,6)"],"",">>>"],
["A 3x3 identity matrix.",["np.eye(3)","np.identity(3)"],"",">>>"],
["A 2x4 array of zeros.",["np.zeros((2, 4))","np.zeros((2,4))"],"",">>>"],
["Turn np.arange(12) into 3 rows and 4 columns (method on a = np.arange(12)).",["a.reshape(3, 4)","a.reshape(3,4)","a.reshape(3, -1)","a.reshape(-1, 4)"],"",">>>"],
["Last column of 2D array a.",["a[:, -1]","a[:,-1]"],"",">>>"],
["First row of 2D array a.",["a[0, :]","a[0]","a[0,:]"],"",">>>"],
["Scores of at least 80 from array scores.",["scores[scores >= 80]"],"",">>>"],
["Values of x between 8 and 17 inclusive using a mask.",["x[(x >= 8) & (x <= 17)]"],"",">>>"],
["Column means of 2D array a.",["a.mean(axis=0)","np.mean(a, axis=0)"],"",">>>"],
["Row sums of 2D array a.",["a.sum(axis=1)","np.sum(a, axis=1)"],"",">>>"],
["Mean of a ignoring NaNs.",["np.nanmean(a)"],"",">>>"],
["Count NaNs in array a.",["np.isnan(a).sum()","np.sum(np.isnan(a))"],"",">>>"],
["Label scores 'Pass' if >= 70 else 'Review' using np.where.",["np.where(scores >= 70, \"Pass\", \"Review\")"],"",">>>"],
["Unique values of g with their counts.",["np.unique(g, return_counts=True)"],"",">>>"],
["Make a modern random generator seeded with 42.",["rng = np.random.default_rng(42)","np.random.default_rng(42)"],"",">>>"],
["10000 draws from a normal with mean 0, sd 1 (legacy np.random API).",["np.random.normal(0, 1, 10000)","np.random.normal(0,1,10000)","np.random.normal(loc=0, scale=1, size=10000)"],"",">>>"],
["10000 Poisson draws with λ = 4 (legacy API).",["np.random.poisson(4, 10000)","np.random.poisson(lam=4, size=10000)"],"",">>>"],
["Seed the legacy NumPy RNG with 6100.",["np.random.seed(6100)"],"",">>>"],
["Independent copy of array a.",["a.copy()","np.copy(a)"],"",">>>"]
],
pairs:[["shape","length along each dimension"],["size","total number of elements"],["ndim","number of dimensions"],["arange","step given, stop excluded"],["linspace","count given, both ends included"],["axis=0","one result per column"],["axis=1","one result per row"],["broadcasting","compare from the right; equal or 1"],["slice","a view, not a copy"],["flatten","always a copy"],["ravel","view when possible"],["a.T","transpose: swap axes"],["np.nanmean","mean ignoring NaN"],["np.where(c,a,b)","pick a where c is True, else b"],["normal scale","standard deviation"],["exponential scale","1/λ (= the mean)"],["Poisson","mean = variance = λ"],["seed","reproducible random numbers"]]
});

TOPICS.push({id:'mpl',name:'Matplotlib',short:'matplotlib',unit:'python',icon:'chart',
notes:`## Basics
\`\`\`
import matplotlib.pyplot as plt
plt.figure(figsize=(10, 5))                 # width, height in inches
plt.plot(x, y, color='green', linestyle='--', linewidth=2, marker='o', label='sin')
plt.title('Line Plot'); plt.xlabel('X'); plt.ylabel('Y')
plt.legend(loc='upper left'); plt.grid(True)
plt.savefig('plot.png', dpi=300)            # BEFORE show(), or the saved file can be blank
plt.show()
\`\`\`
\`plt.plot(y)\` alone uses x = 0, 1, 2… · \`plt.plot(x, y, 'o')\` markers only · \`plt.yscale('log')\` · \`plt.xlim(-1, 1)\` \`plt.ylim(...)\` · \`plt.gca().set_aspect('equal')\` (your π plot) · \`plt.annotate('peak', xy=(2,2), xytext=(3,4), arrowprops=dict(facecolor='black'))\` · \`plt.close()\` frees the figure.
## Which plot?
| goal | call |
|---|---|
| trend over x | \`plt.plot(x, y)\` |
| relation of two numeric vars | \`plt.scatter(x, y)\` (same length) |
| compare categories | \`plt.bar(cats, vals)\`, \`plt.barh\` |
| distribution of one variable | \`plt.hist(data, bins=30)\` (\`density=True\` makes area 1) |
| parts of a whole | \`plt.pie(sizes, labels=labels)\` |
| matrix / heatmap | \`plt.imshow(M, cmap='hot')\` |
| 3D surface as 2D | \`X, Y = np.meshgrid(x, y); plt.contour(X, Y, Z)\` |
| vector field | \`plt.streamplot(X, Y, U, V)\` |
| error bars | \`ax.errorbar(x, y, yerr=e, fmt='o')\` |
\`count, edges, patches = plt.hist(x, 60, density=True)\` returns the counts and the bin edges. Overlay histograms with \`alpha=0.5\` and \`label=\`. For discrete data, \`bins=np.arange(lo, hi+2) - 0.5\` centres the bins on integers.
## Subplots
\`\`\`
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4))   # 1 row, 2 cols
ax1.hist(data, bins=30); ax1.set_title('Plot 1'); ax1.set_xlabel('x')
fig, axes = plt.subplots(2, 2); axes[1, 1].scatter(x, y)
fig.suptitle('Dashboard'); plt.tight_layout()
fig.savefig('dash.png', dpi=300, bbox_inches='tight')
plt.subplot(2, 1, 1)          # state style: rows, cols, index (starts at 1)
\`\`\`
With **axes** use \`set_title / set_xlabel / set_ylabel\` (or \`ax.set(title=..., xlabel=...)\`). With **plt** use \`title / xlabel / ylabel\`.
## 3D
\`ax = fig.add_subplot(111, projection='3d')\`, then \`ax.plot(x, y, z)\`.
## Seaborn (your project)
\`sns.heatmap(df.corr(), annot=True, cmap='coolwarm')\`, \`sns.boxplot\`, \`sns.pairplot(df, hue='feed_type')\`.`,
mcq:[
["Best plot for the distribution of one numeric variable?",["pie","histogram","line","bar"],1,""],
["Best plot for the relationship between two numeric variables?",["bar","scatter","pie","hist"],1,""],
["Why call savefig BEFORE show?",["it's faster","show() can leave an empty figure, so the saved file is blank","savefig needs show","no reason"],1,""],
["`fig, ax = plt.subplots(2, 3)` creates…",["2 figures","a 2-row by 3-column grid of axes","3 rows, 2 cols","6 figures"],1,""],
["On an Axes object, set the title with…",["ax.title('x')","ax.set_title('x')","plt.ax_title","ax.name='x'"],1,""],
["`plt.subplot(2, 3, 5)` is…",["row 2, col 3","the 5th cell (1-indexed) of a 2x3 grid","5 plots","invalid"],1,""],
["`figsize=(10, 5)` is…",["height, width","width, height in inches","pixels","dpi"],1,""],
["`plt.hist(x, bins=30, density=True)` normalises so that…",["max is 1","total area is 1","counts sum to 30","x is scaled"],1,""],
["`plt.plot(x, y, 'o')` draws…",["a line","markers only","a circle","nothing"],1,""],
["What is plt.imshow good for?",["text","displaying a 2D array as an image / heatmap","3D lines","pie charts"],1,""],
["`alpha=0.5` does…",["50% bins","semi-transparent marks (for overlays)","half size","alphabetical order"],1,""],
["What does np.meshgrid give you for a contour plot?",["random numbers","2D coordinate grids X, Y","a colormap","a figure"],1,""]
],
type:[
["Import pyplot with its usual alias.",["import matplotlib.pyplot as plt"],"",">>>"],
["Line plot of y against x.",["plt.plot(x, y)","plt.plot(x,y)"],"",">>>"],
["Scatter plot of y against x.",["plt.scatter(x, y)","plt.scatter(x,y)"],"",">>>"],
["Histogram of data with 30 bins.",["plt.hist(data, bins=30)","plt.hist(data, 30)"],"",">>>"],
["Bar chart of values for categories.",["plt.bar(categories, values)"],"",">>>"],
["Label the x-axis 'Time (s)'.",["plt.xlabel(\"Time (s)\")"],"",">>>"],
["Show the legend in the upper left.",["plt.legend(loc=\"upper left\")"],"",">>>"],
["Save the current figure as fig1.png at 300 dpi.",["plt.savefig(\"fig1.png\", dpi=300)"],"",">>>"],
["Create a figure with 1 row and 2 subplots, unpacked into fig and (ax1, ax2).",["fig, (ax1, ax2) = plt.subplots(1, 2)"],"",">>>"],
["Create a 2x2 grid of subplots as fig, axes.",["fig, axes = plt.subplots(2, 2)","fig, ax = plt.subplots(2, 2)"],"",">>>"],
["Set the title of axes ax to 'Normal'.",["ax.set_title(\"Normal\")"],"",">>>"],
["Make a 10 by 5 inch figure.",["plt.figure(figsize=(10, 5))"],"",">>>"],
["Use a log scale on the y-axis.",["plt.yscale(\"log\")"],"",">>>"],
["Fix overlapping subplot labels automatically.",["plt.tight_layout()","fig.tight_layout()"],"",">>>"],
["Make the axes square so a circle looks round.",["plt.gca().set_aspect(\"equal\")","plt.axis(\"equal\")","ax.set_aspect(\"equal\")"],"",">>>"]
],
pairs:[["plot","line / trend"],["scatter","two numeric variables"],["bar","compare categories"],["hist","distribution of one variable"],["pie","parts of a whole"],["imshow","2D array as an image"],["contour","3D data on a 2D plane"],["streamplot","vector field"],["subplots(r,c)","returns fig and an axes grid"],["set_title","title on an Axes"],["savefig","write to file (before show)"],["figsize","(width, height) in inches"],["alpha","transparency"],["density=True","histogram area = 1"]]
});

TOPICS.push({id:'lsq',name:'Linear least squares',short:'fitting',unit:'python',icon:'fit',
notes:`> Your files only use \`np.polyfit\` (for detrending in the aquaculture project). The rest is the standard least-squares material that goes with the syllabus line "Introduction to Linear Least Squares".
## The idea
Data \`(xᵢ, yᵢ)\`, model \`ŷ = m·x + b\`. **Residual** rᵢ = yᵢ − ŷᵢ (observed minus predicted). Least squares picks m and b to **minimise the sum of squared residuals** S = Σ (yᵢ − m xᵢ − b)². Squaring makes all residuals positive and penalises big misses.
## Closed form for a line
\`\`\`
m = Σ(x - x̄)(y - ȳ) / Σ(x - x̄)²
b = ȳ - m·x̄
\`\`\`
The best-fit line always passes through the point of means (x̄, ȳ).
## Matrix form (linear in the parameters)
Write \`A p ≈ y\` with design matrix A = [x 1] (one column per parameter). The normal equations \`(AᵀA) p = Aᵀ y\` give the solution. "Linear" means linear **in the parameters**, so \`y = a + b x + c x²\` is still linear least squares.
## In NumPy
\`\`\`
m, b = np.polyfit(x, y, 1)           # degree 1: [slope, intercept], highest power first
c2, c1, c0 = np.polyfit(x, y, 2)     # quadratic
y_fit = np.polyval([m, b], x)        # evaluate (same as m*x + b)
residuals = y - y_fit
A = np.vstack([x, np.ones_like(x)]).T
p, res, rank, sv = np.linalg.lstsq(A, y, rcond=None)
from scipy.stats import linregress
r = linregress(x, y)   # slope, intercept, rvalue, pvalue, stderr
\`\`\`
## How good is the fit?
**R²** = 1 − SS_res/SS_tot is the fraction of variance explained (1 = perfect). Plot the residuals: they should look like random scatter around 0. A pattern (a curve) means the model is wrong.
- Overfitting: a degree n−1 polynomial goes through n points exactly but predicts badly.
- Outliers pull least-squares fits strongly, because the error is squared.
- Correlation is not causation.
## Detrending (your project)
Fit \`slope, intercept = np.polyfit(t, y, 1)\`, then \`detrended = y - (slope*t + intercept)\` removes the linear time trend.`,
mcq:[
["Least squares minimises…",["the sum of residuals","the sum of SQUARED residuals","the max residual","the number of points"],1,""],
["A residual is…",["predicted − observed","observed − predicted","x − y","the slope"],1,""],
["`m, b = np.polyfit(x, y, 1)` returns…",["intercept, slope","slope, intercept","r, p","only slope"],1,"Highest power first."],
["`y = a + b x + c x²` fitted by least squares is…",["nonlinear least squares","still LINEAR least squares (linear in a, b, c)","impossible","logistic regression"],1,""],
["The best-fit line always passes through…",["the origin","(x̄, ȳ)","the first point","the max point"],1,""],
["R² = 0.95 means…",["95% of points on the line","about 95% of the variance in y is explained by the model","slope 0.95","5% error per point"],1,""],
["A curved pattern in the residual plot means…",["great fit","the model form is wrong (e.g. needs a quadratic)","outliers removed","nothing"],1,""],
["Why are outliers a problem for least squares?",["they're ignored","squared errors give them big influence","they lower R² to 0","they make the slope 1"],1,""],
["Evaluate the polynomial with coefficients p at x:",["np.polyfit(p, x)","np.polyval(p, x)","np.poly(x)","p(x) only"],1,""],
["The normal equations are…",["A p = y exactly","(AᵀA) p = Aᵀy","p = A y","Aᵀ = A"],1,""]
],
type:[
["Fit a straight line to x, y and unpack slope and intercept.",["slope, intercept = np.polyfit(x, y, 1)","m, b = np.polyfit(x, y, 1)"],"",">>>"],
["Fit a quadratic to x, y, storing the coefficients in p.",["p = np.polyfit(x, y, 2)"],"",">>>"],
["Evaluate coefficients p at x, storing y_fit.",["y_fit = np.polyval(p, x)"],"",">>>"],
["Compute residuals from y and y_fit.",["residuals = y - y_fit","r = y - y_fit"],"",">>>"],
["Solve A p ≈ y by least squares with NumPy's linalg (first output only is fine).",["np.linalg.lstsq(A, y, rcond=None)","p = np.linalg.lstsq(A, y, rcond=None)[0]","p, *_ = np.linalg.lstsq(A, y, rcond=None)"],"",">>>"],
["Remove the linear trend: detrended from y, slope, intercept, t.",["detrended = y - (slope*t + intercept)","detrended = y - (slope * t + intercept)","detrended = y - slope*t - intercept"],"",">>>"]
],
pairs:[["residual","observed − predicted"],["least squares","minimise Σ residual²"],["np.polyfit(x,y,1)","returns [slope, intercept]"],["np.polyval","evaluate polynomial coefficients"],["R²","fraction of variance explained"],["normal equations","(AᵀA)p = Aᵀy"],["overfitting","high-degree fit that predicts badly"],["detrend","subtract the fitted trend line"]]
});

TOPICS.push({id:'pandas',name:'pandas DataFrames',short:'pandas',unit:'python',icon:'table',
notes:`## Load and inspect
\`\`\`
import pandas as pd
df = pd.read_csv("aquaculture_100_samples.csv")
df.head()  df.tail()  df.shape  len(df)  df.columns  df.dtypes
df.info()  df.describe()  df.isna().sum()  df["x"].value_counts()  df["x"].nunique()
df["month"] = pd.to_datetime(df["month"], format="%Y-%m")
df.to_csv("out.csv", index=False)
\`\`\`
## Selecting
\`df["col"]\` → a **Series** · \`df[["a", "b"]]\` → a **DataFrame** · \`df[df["x"] > 5]\` boolean filter · \`df[(df.a > 5) & (df.b == "A")]\` (use & and | with parentheses) · \`df.query("a > 5")\`.
| | loc | iloc |
|---|---|---|
| selects by | **labels** (and masks) | integer **positions** |
| slice end | **included**: loc[0:3] gives 4 rows | **excluded**: iloc[0:3] gives 3 rows |
| example | \`df.loc[mask, "weight"]\` | \`df.iloc[0, 2]\` |
## Changing data
\`df["biomass"] = df["count"] * df["avg_weight_g"]\` · \`df.rename(columns={"old": "new"})\` · \`df.drop(columns=["x"])\` · \`df.sort_values("col", ascending=False)\` · \`df.reset_index(drop=True)\` · \`df.set_index("name")\` · \`.astype(float)\` · \`.map()\` · \`.apply(func)\` · \`df.drop_duplicates()\`.
## groupby
\`\`\`
df.groupby("farm_site")["survival_rate_pct"].mean()          # Series, one value per group
df.groupby("farm_site")[["survival", "fcr"]].mean()          # DataFrame
df.groupby(["farm_site", "feed_type"]).size()                # rows per group (MultiIndex)
df.groupby("farm_site").agg(n=("sample_name", "count"),
                            mean_surv=("survival_rate_pct", "mean"))   # named aggregation
df["z"] = df.groupby("farm_site")["fcr"].transform(lambda s: (s - s.mean()) / s.std())
df.pivot_table(index="farm_site", columns="feed_type", values="survival_rate_pct", aggfunc="mean")
\`\`\`
**agg** shrinks each group to one row; **transform** returns the **same length** as the input (good for within-group z-scores).
## Combining
\`pd.merge(left, right, on="key", how="inner")\` (also left, right, outer) · \`pd.concat([a, b])\` stacks rows.
## Missing data
\`df.isna()\` / \`isnull()\` · \`df.dropna()\` drops rows with any NaN · \`df["w"].fillna(df["w"].median())\` · **pandas \`.mean()\` skips NaN by default** (np.mean does not). Dropping can bias the result if values aren't missing at random. Median imputation keeps the centre but shrinks the variance.
## Ranking and time series
\`.idxmax()\` returns the **label** of the max, \`.max()\` the value · \`df.nlargest(5, "col")\` · \`s.pct_change()*100\` · \`s.shift(1)\` lag · \`s.rolling(6).mean()\` (the first 5 are NaN) · \`s.cumsum()\` (Pareto: cumulative % of the total).
## Statistics from your project
- Min-max normalise: \`(x - x.min()) / (x.max() - x.min())\` gives 0..1. **Reverse lower-is-better** metrics like FCR: \`1 - norm\`.
- Composite score: \`0.40*survival + 0.30*fcr_rev + 0.30*biomass\`.
- Z-score \`(x - mean)/std\`. |z| > 2 is worth investigating, not deleting.
- \`df[cols].corr()\` gives Pearson r from −1 to 1. Correlation ≠ causation; watch for confounders.
- Bootstrap CI: resample **with replacement** (same size n) 2000 times, take each mean, then \`np.percentile(means, [2.5, 97.5])\`.
- Shannon diversity \`H = -Σ pᵢ ln pᵢ\`, highest when species are evenly mixed.
- Treat small groups (n < 3) cautiously.`,
mcq:[
["`df['col']` returns a…",["DataFrame","Series","list","dict"],1,"df[['col']] returns a DataFrame."],
["`df.loc[0:3]` on a default index returns how many rows?",["3","4","2","error"],1,"loc slices include the end label."],
["`df.iloc[0:3]` returns how many rows?",["3","4","2","error"],0,"iloc is positional and excludes the stop."],
["Mean survival per farm site:",["df.mean('farm_site')","df.groupby('farm_site')['survival_rate_pct'].mean()","df['farm_site'].mean()","df.pivot('mean')"],1,""],
["groupby + transform vs agg:",["identical","transform keeps the original length; agg gives one row per group","agg keeps length","transform sorts"],1,""],
["`df['w'].mean()` when w has NaNs…",["returns NaN","skips NaNs by default","raises","fills with 0"],1,"np.mean would return nan."],
["`s.idxmax()` returns…",["the max value","the index label of the max","the position as an int always","a boolean"],1,""],
["Correct filter for two conditions:",["df[df.a>5 and df.b<3]","df[(df.a>5) & (df.b<3)]","df[df.a>5 && df.b<3]","df.filter(a>5,b<3)"],1,""],
["Why reverse FCR before adding it to a composite score?",["it's negative","lower FCR is better, so a higher score should mean better","to normalise","it's required by pandas"],1,""],
["`s.rolling(6).mean()` — first non-NaN value appears at row…",["0","5 (the 6th row)","6","never"],1,""],
["Bootstrap resampling is done…",["without replacement","with replacement, same size n","on half the data","only once"],1,""],
["A correlation of 0.9 between two variables proves…",["causation","a strong linear association, not causation","nothing","they're equal"],1,""],
["Inner merge keeps…",["all left rows","only keys present in both","all rows","only unmatched rows"],1,"how='left' keeps all left rows."],
["`df.shape` returns…",["number of rows","(rows, columns)","column names","dtypes"],1,""]
],
type:[
["Import pandas with its usual alias.",["import pandas as pd"],"",">>>"],
["Read data.csv into df.",["df = pd.read_csv(\"data.csv\")"],"",">>>"],
["Show the first 5 rows of df.",["df.head()","df.head(5)"],"",">>>"],
["Count missing values per column in df.",["df.isna().sum()","df.isnull().sum()"],"",">>>"],
["Select columns a and b of df as a DataFrame.",["df[[\"a\", \"b\"]]"],"",">>>"],
["Rows of df where weight > 500.",["df[df[\"weight\"] > 500]","df[df.weight > 500]","df.loc[df[\"weight\"] > 500]"],"",">>>"],
["Value in row position 0, column position 2.",["df.iloc[0, 2]","df.iloc[0][2]"],"",">>>"],
["Mean survival_rate_pct per farm_site.",["df.groupby(\"farm_site\")[\"survival_rate_pct\"].mean()"],"",">>>"],
["Number of rows per feed_type with groupby.",["df.groupby(\"feed_type\").size()","df[\"feed_type\"].value_counts()","df.groupby(\"feed_type\").count()"],"",">>>"],
["Add column biomass = count times avg_weight.",["df[\"biomass\"] = df[\"count\"] * df[\"avg_weight\"]"],"",">>>"],
["Sort df by survival descending.",["df.sort_values(\"survival\", ascending=False)"],"",">>>"],
["Fill NaNs in column w with its median (return the Series).",["df[\"w\"].fillna(df[\"w\"].median())"],"",">>>"],
["Drop all rows that contain any NaN.",["df.dropna()"],"",">>>"],
["Inner-merge left and right on the column key.",["pd.merge(left, right, on=\"key\")","pd.merge(left, right, on=\"key\", how=\"inner\")","left.merge(right, on=\"key\")"],"",">>>"],
["Pivot table: mean survival with farm_site rows and feed_type columns.",["df.pivot_table(index=\"farm_site\", columns=\"feed_type\", values=\"survival\", aggfunc=\"mean\")"],"",">>>"],
["Correlation matrix of df's numeric columns.",["df.corr()","df.corr(numeric_only=True)"],"",">>>"],
["Index label of the maximum of Series s.",["s.idxmax()"],"",">>>"],
["Write df to out.csv without the index column.",["df.to_csv(\"out.csv\", index=False)"],"",">>>"]
],
pairs:[["read_csv","load a CSV into a DataFrame"],["head()","first 5 rows"],["shape","(rows, columns)"],["isna().sum()","missing values per column"],["loc","label-based, slice end included"],["iloc","position-based, slice end excluded"],["groupby().mean()","one mean per group"],["agg","one row per group"],["transform","same length as input"],["pivot_table","reshape with an aggregate"],["merge","join two DataFrames on a key"],["concat","stack DataFrames"],["fillna","replace NaN with a value"],["dropna","remove rows with NaN"],["idxmax","label of the max"],["rolling(6)","moving window"],["pct_change","% change from the previous row"],["corr()","Pearson correlation matrix"]]
});
