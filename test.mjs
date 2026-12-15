// Logic tests for Twin Lanterns: difference detection, scoring, scene data.
// Run: node test.mjs
import assert from 'node:assert/strict';
import { SCENES, SCENE_W, SCENE_H } from './game/src/scenes.js';
import {
  hitDifference, scoreFor, formatTime, starsFor, sceneProblems, mulberry32,
} from './game/src/logic.js';

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };

check('four scenes with growing difference counts', () => {
  assert.equal(SCENES.length, 4);
  const counts = SCENES.map((s) => s.diffs.length);
  assert.deepEqual(counts, [8, 8, 9, 10]);
});

check('every scene definition is fair and complete', () => {
  for (const s of SCENES) {
    assert.deepEqual(sceneProblems(s, SCENE_W, SCENE_H), [], s.id);
  }
});

check('clicking a difference centre hits it', () => {
  for (const s of SCENES) {
    for (const d of s.diffs) {
      const hit = hitDifference(s.diffs, new Set(), d.x, d.y);
      assert.equal(hit?.id, d.id, `${s.id}/${d.id}`);
    }
  }
});

check('found differences never re-trigger', () => {
  const s = SCENES[0];
  const d = s.diffs[0];
  assert.equal(hitDifference(s.diffs, new Set([d.id]), d.x, d.y), null);
});

check('clicks far from any difference miss', () => {
  for (const s of SCENES) {
    // Corners and centre of the frame are clear of every radius in our scenes
    // only if the data says so; verify at least one clear point exists.
    let clear = 0;
    for (let x = 10; x < SCENE_W; x += 23) {
      for (let y = 10; y < SCENE_H; y += 23) {
        if (!hitDifference(s.diffs, new Set(), x, y)) clear += 1;
      }
    }
    assert.ok(clear > 200, `${s.id} has ${clear} clear sample points`);
  }
});

check('streak scoring rises and caps', () => {
  assert.equal(scoreFor(0), 100);
  assert.equal(scoreFor(1), 120);
  assert.equal(scoreFor(4), 180);
  assert.equal(scoreFor(99), 260);
});

check('time formatting', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(65), '1:05');
  assert.equal(formatTime(200), '3:20');
  assert.equal(formatTime(-5), '0:00');
});

check('stars reward clean, quick play', () => {
  assert.equal(starsFor({ timeLeft: 90, timeTotal: 180, wrong: 0, hintsUsed: 0 }), 3);
  assert.equal(starsFor({ timeLeft: 10, timeTotal: 180, wrong: 0, hintsUsed: 0 }), 2);
  assert.equal(starsFor({ timeLeft: 10, timeTotal: 180, wrong: 5, hintsUsed: 3 }), 1);
});

check('seeded decoration is deterministic', () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 50; i++) assert.equal(a(), b());
});

check('painters run against a recording stub without throwing', () => {
  // Minimal canvas-2d stub: any method is a no-op, gradients record stops.
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(_t, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
      if (prop === 'measureText') return () => ({ width: 40 });
      return () => {};
    },
    set() { return true; },
  });
  for (const s of SCENES) {
    s.paint(ctx, new Set());
    s.paint(ctx, new Set(s.diffs.map((d) => d.id)));
  }
});

console.log(`\n${passed} tests passed`);
