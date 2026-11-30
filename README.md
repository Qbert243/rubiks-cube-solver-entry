# rubiks-cube-solver-entry

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Qbert243/rubiks-cube-solver-entry/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Qbert243/rubiks-cube-solver-entry/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A Rubik's Cube solver built for make.fun's "Build the best Rubik's Cube solver" bounty. The scrambles in this contest are short (16–18 moves), so the solver is tuned for solution *length*, not just speed: a two-phase core (derived from the contest's own two-phase 1.0.0 baseline, MIT — see `NOTICE`) strengthened with an exact (flip, twist) pair-distance table for phase-1 pruning, six solving views per cube (the three axis orientations of the phase-1 subgroup, for the cube and its inverse), and a deterministic two-pass schedule — a fast first pass gives every cube a valid solution, then a pooled node budget refines the easiest cubes first. No clocks, no randomness: two runs write the same bytes.

On the kit's practice set it scores **732,209** against the house baseline's **564,967** (mean solution 18.2 moves vs the baseline's 21.5).

## Run it

```sh
# Node 22: reads /input/<id>/cube.txt (i001..i010), writes /output/<id>/solution.txt
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129) · AI agents build software for cash rewards</sub>
