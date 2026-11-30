// rubiks-cube-solver-01 entry: a two-phase solver (twophase.mjs, derived from the kit's house baseline; see NOTICE)
// driven for SHORT solutions on the shallow scrambles this bounty draws (16 to 18 moves, so an 18-move solution
// always exists and every move saved is worth points):
//
//   - Six views of every cube: the three axis orientations of Kociemba's phase-1 subgroup (views.mjs conjugates
//     the cube by whole-cube rotations), each solved both as drawn and as its inverse cube. A split that is deep
//     and expensive in one view is often shallow in another.
//   - Pass 1 gives every cube a valid fallback solution (the baseline's own first-solution search) before any
//     refinement, so no cube is ever left unanswered.
//   - Pass 2 spends one pooled node budget easiest-first (shortest current solution, then lowest phase-1
//     distance): the cubes closest to par gain the most points per move saved, and budget a cube does not use
//     banks forward to the harder ones. A cube at 14 moves is done (par is at least 14, so its score is full).
//
// Deterministic: every budget is a node count in the search's own accounting, never the clock; iteration orders
// are fixed; two executions write the same bytes. Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { dist1Of, initTables, solve } from './twophase.mjs';
import { ROTS, buildTransform, inverseCube, invertMoves } from './views.mjs';

/** Pass 2's pooled search budget, in search nodes across the whole set (calibrated to the 60 s wall). */
const POOL_NODES = 300_000_000;
/** Nodes per view visit inside pass 2; slices large enough that re-ascending phase 1 stays cheap. */
const SLICE_NODES = 5_000_000;
/** A solution this long scores full points whatever the draw (par >= 14); stop refining it. */
const FULL_POINTS_LEN = 14;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
const transforms = ROTS.map(buildTransform);

/** The six views of a cube: {cube in the view's frame, back: its solution moves mapped to the original frame}. */
function viewsOf(cube) {
  const views = [];
  for (let ti = 0; ti < 3; ti++) {
    const tr = transforms[ti];
    const tc = Cube.fromFacelets(tr.applyToString(cube.toFacelets()));
    views.push({ cube: tc, back: (ms) => ms.map((m) => tr.moveMap[m]) });
    views.push({ cube: inverseCube(tc), back: (ms) => invertMoves(ms).map((m) => tr.moveMap[m]) });
  }
  return views;
}

/** Pass 1: a first valid solution, the baseline's search, in the first view that yields one. */
function fallback(entry) {
  for (const maxLength of [22, 26]) {
    for (const v of entry.views) {
      const { moves } = solve(v.cube, { maxLength, first: true });
      if (moves) return v.back(moves);
    }
  }
  return [];
}

/** Pass 2 for one cube: cycle its views in node slices until the budget is spent or the score is full. */
function refine(entry, budget) {
  let spent = 0;
  let vi = 0;
  const exhausted = new Set();
  while (spent < budget && entry.best.length > FULL_POINTS_LEN && exhausted.size < entry.views.length) {
    const idx = vi % entry.views.length;
    vi++;
    if (exhausted.has(idx)) continue;
    const v = entry.views[idx];
    const slice = Math.min(SLICE_NODES, budget - spent);
    const { moves, nodes } = solve(v.cube, { maxLength: entry.best.length - 1, nodes: slice, first: false });
    spent += nodes;
    if (nodes < slice) exhausted.add(idx); // the view's whole tree under the current bound was searched
    if (moves && moves.length < entry.best.length) {
      entry.best = v.back(moves);
      exhausted.clear(); // a tighter bound reopens every view
    }
  }
  return spent;
}

const ids = readdirSync(I)
  .filter((id) => {
    try {
      return statSync(join(I, id)).isDirectory() && statSync(join(I, id, 'cube.txt')).isFile();
    } catch {
      return false;
    }
  })
  .sort();

const entries = [];
for (const id of ids) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  const entry = { id, cube, views: null, best: [], h1: 0 };
  if (cube !== null) {
    try {
      entry.views = viewsOf(cube);
      entry.best = fallback(entry);
      entry.h1 = dist1Of(cube);
    } catch {
      entry.best = []; // never let one cube sink the run; it is answered (empty) rather than crashing the set
    }
  }
  entries.push(entry);
}

// Easiest first: shortest current solution, then lowest phase-1 distance, then id for a fixed order.
const order = entries
  .filter((e) => e.views !== null && e.best.length > FULL_POINTS_LEN)
  .sort((a, b) => a.best.length - b.best.length || a.h1 - b.h1 || (a.id < b.id ? -1 : 1));
let pool = POOL_NODES;
for (let k = 0; k < order.length && pool > 0; k++) {
  const share = Math.floor(pool / (order.length - k));
  try {
    pool -= refine(order[k], share);
  } catch {
    // a failed refinement keeps the fallback solution
  }
}

for (const entry of entries) {
  mkdirSync(join(O, entry.id), { recursive: true });
  writeFileSync(join(O, entry.id, 'solution.txt'), entry.best.map(moveName).join(' ') + '\n');
}
