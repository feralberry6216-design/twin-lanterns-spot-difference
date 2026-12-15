// Pure game logic for Twin Lanterns: no DOM, no canvas, unit-tested by test.mjs.

/** Deterministic PRNG (mulberry32) so both pictures decorate identically. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (x1, y1, x2, y2) => (x1 - x2) ** 2 + (y1 - y2) ** 2;

/**
 * Which unfound difference (if any) does a click at scene coords x,y hit?
 * Nearest centre wins when radii overlap; found differences never re-trigger.
 */
export function hitDifference(diffs, found, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const d of diffs) {
    if (found.has(d.id)) continue;
    const dd = dist2(x, y, d.x, d.y);
    if (dd <= d.r * d.r && dd < bestD) { best = d; bestD = dd; }
  }
  return best;
}

/** Points for a find: base 100, +20 per streak step, capped bonus. */
export function scoreFor(streak) {
  return 100 + Math.min(8, Math.max(0, streak)) * 20;
}

export const WRONG_TIME_PENALTY = 5;   // seconds docked per wrong click
export const WRONG_SCORE_PENALTY = 40;
export const HINT_SCORE_COST = 150;

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 1-3 stars for a finished scene from time left, mistakes and hints used. */
export function starsFor({ timeLeft, timeTotal, wrong, hintsUsed }) {
  let score = 3;
  if (timeLeft < timeTotal * 0.25) score -= 1;
  if (wrong >= 3) score -= 1;
  if (hintsUsed >= 2) score -= 1;
  return clamp(score, 1, 3);
}

/** Validate a scene definition; returns a list of problems (empty = good). */
export function sceneProblems(scene, W, H) {
  const problems = [];
  if (!scene.id || !scene.name) problems.push('scene needs id and name');
  if (!Array.isArray(scene.diffs) || scene.diffs.length < 5) problems.push('too few differences');
  const ids = new Set();
  for (const d of scene.diffs ?? []) {
    if (ids.has(d.id)) problems.push(`duplicate diff id ${d.id}`);
    ids.add(d.id);
    if (d.x < 0 || d.x > W || d.y < 0 || d.y > H) problems.push(`diff ${d.id} outside picture`);
    if (d.r < 22 || d.r > 64) problems.push(`diff ${d.id} radius ${d.r} unfair`);
    if (!d.label) problems.push(`diff ${d.id} has no label`);
  }
  // Differences must not sit on top of each other.
  const ds = scene.diffs ?? [];
  for (let i = 0; i < ds.length; i++) {
    for (let j = i + 1; j < ds.length; j++) {
      const gap = Math.sqrt(dist2(ds[i].x, ds[i].y, ds[j].x, ds[j].y));
      if (gap < (ds[i].r + ds[j].r) * 0.55) problems.push(`diffs ${ds[i].id}/${ds[j].id} overlap`);
    }
  }
  if (!(scene.time >= 60)) problems.push('scene timer too short');
  if (typeof scene.paint !== 'function') problems.push('scene has no painter');
  return problems;
}
