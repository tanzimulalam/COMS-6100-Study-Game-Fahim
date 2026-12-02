# COMS 6100 Exam Arcade

A browser study game for the COMS 6100 (Fundamentals of Computational Science) final. It is one HTML file: open `index.html` in any browser. There is nothing to install and no server.

## What's inside

- **14 topics in course order** (Python last): shell basics, files and permissions, streams/grep/regex, sort/sed/awk, SSH/tmux/processes, Slurm, Vim, LaTeX, compilers and tools, Python, NumPy and random distributions, Matplotlib, least squares, and pandas.
- **Each topic has five modes:**
  - Learn: notes
  - Flashcards
  - Quiz: multiple choice with explanations
  - Terminal: type the real command
  - Match: drag and drop
- **Final-Final:** every quiz taken in class (8 quizzes, 144 questions) with the checked answer under each one, red notes where the paper answer was wrong, search, and a hide-answers mode for self-testing.
- **Exam Day Prep:** 603 commands and facts from every chapter in 41 categories, each with a one-line explanation, plus search and ▶ buttons that send a command to the Linux Lab.
- **Arcade games:**
  - Slurm Forge: drag job-script lines into order
  - Script Studio: write a whole Slurm script, auto-graded
  - Pipe Dream: build pipelines
  - Regex Range
  - chmod Lock
  - Boss Fight: 20 mixed questions, 3 lives
  - Review Pile: everything you missed
- **Linux Lab:** a simulated terminal docked beside the page. It has three machines (a laptop, `herschel-nfs`, `babbage`) with:
  - their own files
  - `ssh`, `scp`, `sftp` and `tmux` (detach with Ctrl-b d, plus a "Drop Wi-Fi" button)
  - job control (Ctrl-Z, `bg`, `fg`, `kill -9`)
  - pipes and redirection
  - grep, sed and a real awk interpreter
  - a mini vim and nano
  - a working Slurm scheduler: `sbatch` scripts really run and write their logs, plus `squeue`, `sacct`, `scancel`, arrays with `%` limits, modules, `srun --pty bash`, out-of-memory and time-limit failures
  - 42 missions that check themselves as you type

Everything is simulated in the browser. Nothing connects to a real server, and any password works in the simulator. Never type a real password into it.

Progress is saved in your browser's local storage only.

## Building

The playable file is `index.html`. To rebuild it after editing `src/`:

```bash
./build.sh
```

## Tests

```bash
node tests/selftest.js   # checks question data, Slurm Forge order rules, regex solutions, Script Studio graders
node tests/labtest.js    # scripted run of lecture commands through the Linux Lab simulator (takes ~30 s)
```
