// Multi-view machinery for the two-phase search: whole-cube rotations (conjugation by a rotation permutes the
// facelets and renames the face letters, which moves Kociemba's phase-1 subgroup to another axis), the cubie
// inverse, and the move map between frames. Nothing is derived by hand: each rotation's move map is probed at
// startup by transforming the eighteen one-move cubes and matching them against the basic turns, so a wrong
// permutation fails loudly here rather than silently in the search.
import { Cube, FACES } from './cube.mjs';

// ---- 3D coordinates for each facelet: returns [pos, normal] with components in {-1,0,1}
function faceletCoord(idx) {
  const face = (idx / 9) | 0, n = idx % 9, r = (n / 3) | 0, c = n % 3;
  switch (face) {
    case 0: return [[c - 1, 1, r - 1], [0, 1, 0]];    // U: row0 at B(z=-1), row2 at F(z=+1), col0 at L(x=-1)
    case 1: return [[1, 1 - r, 1 - c], [1, 0, 0]];    // R: col0 at F(z=+1), col2 at B(z=-1)
    case 2: return [[c - 1, 1 - r, 1], [0, 0, 1]];    // F
    case 3: return [[c - 1, -1, 1 - r], [0, -1, 0]];  // D: row0 at F(z=+1)
    case 4: return [[-1, 1 - r, c - 1], [-1, 0, 0]];  // L: col0 at B(z=-1), col2 at F(z=+1)
    case 5: return [[1 - c, 1 - r, -1], [0, 0, -1]];  // B: col0 at R(x=+1)
  }
}
const COORDS = [];
const INDEX = new Map();
for (let i = 0; i < 54; i++) {
  const cd = faceletCoord(i);
  COORDS.push(cd);
  INDEX.set(cd[0].join(',') + '|' + cd[1].join(','), i);
}

// Rotation matrices as functions on [x,y,z]
export const ROTS = [
  (v) => v,                              // identity
  ([x, y, z]) => [z, x, y],              // cyclic X->Y? maps axes: new = (z,x,y)
  ([x, y, z]) => [y, z, x],              // cyclic other way
];

// Build transform for a rotation: {applyToString(s), moveMap} where moveMap[m'] = m
// (a solution move m' found in the transformed frame equals move moveMap[m'] in the original frame).
export function buildTransform(rot) {
  // position permutation: facelet i moves to P[i]
  const P = new Array(54);
  for (let i = 0; i < 54; i++) {
    const [p, n] = COORDS[i];
    const np = rot(p), nn = rot(n);
    P[i] = INDEX.get(np.join(',') + '|' + nn.join(','));
  }
  // rename: letter of face g -> letter of the face position where g's center landed
  const rename = new Array(6);
  for (let g = 0; g < 6; g++) rename[g] = (P[9 * g + 4] / 9) | 0;
  const applyToString = (s) => {
    const out = new Array(54);
    for (let i = 0; i < 54; i++) out[P[i]] = FACES[rename[FACES.indexOf(s[i])]];
    return out.join('');
  };
  // move map by probing: transform of (solved after move m) is (solved after move m')
  const solved = new Cube().toFacelets();
  const moveMap = new Array(18);
  for (let m = 0; m < 18; m++) {
    const t = applyToString(new Cube().turn(m).toFacelets());
    let found = -1;
    for (let m2 = 0; m2 < 18; m2++) {
      if (new Cube().turn(m2).toFacelets() === t) { found = m2; break; }
    }
    if (found < 0) throw new Error('move probe failed for ' + m);
    moveMap[found] = m; // solution move `found` in transformed frame == move m in original frame
  }
  return { applyToString, moveMap };
}

// Cubie inverse (Kociemba's invCubieCube formulas).
export function inverseCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 12; i++) inv.ep[c.ep[i]] = i;
  for (let i = 0; i < 12; i++) inv.eo[i] = c.eo[inv.ep[i]];
  for (let i = 0; i < 8; i++) inv.cp[c.cp[i]] = i;
  for (let i = 0; i < 8; i++) inv.co[i] = (3 - c.co[inv.cp[i]]) % 3;
  return inv;
}

// Invert a solution sequence (reverse order, quarter<->prime, half stays).
export function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    const p = m % 3;
    out[i] = m - p + (p === 1 ? 1 : p === 0 ? 2 : 0);
  }
  return out;
}
