// Twin Lanterns — a spot-the-difference stroll through four painted scenes.
// Canvas UI, procedural pictures (scenes.js), synthesized sound, no assets.

import { SCENES, SCENE_W, SCENE_H } from './scenes.js';
import {
  hitDifference, scoreFor, formatTime, starsFor, clamp,
  WRONG_TIME_PENALTY, WRONG_SCORE_PENALTY, HINT_SCORE_COST,
} from './logic.js';
import { rr, circ, ell, glow, sparkle, lantern } from './art.js';

const W = 1280, H = 800;
const PANEL_Y = 104;
const PANELS = [{ x: 24, y: PANEL_Y }, { x: 660, y: PANEL_Y }];
const GOLD = '#f5c86b', CREAM = '#fdf3dd', INK = '#241d4d';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const viewScale = clamp(window.devicePixelRatio || 1, 1, 2);
canvas.width = W * viewScale;
canvas.height = H * viewScale;
ctx.scale(viewScale, viewScale);

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

/* ---------------- state ---------------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const G = {
  state: 'title',            // title | help | play | pause | complete | campaign | timeup
  level: 0,
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  scoreAtLevelStart: 0,
  streak: 0,
  bestStreak: 0,
  wrong: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  timeLeft: 0,
  message: '',
  messageT: 0,
  hint: null,                // { diff, t }
  particles: [],
  floaters: [],
  wrongMarks: [],
  cursor: null,              // keyboard ring { x, y } in canvas coords
  hover: null,
  muted: store.get('twin-lanterns-muted', false),
  unlocked: store.get('twin-lanterns-unlocked', 0),
  stars: store.get('twin-lanterns-stars', {}),
  best: store.get('twin-lanterns-best', 0),
  shake: 0,
  lastTickSecond: -1,
  buttons: [],
  panels: [null, null],
  elapsed: 0,
};

const scene = () => SCENES[G.level];
const remaining = () => scene().diffs.length - G.found.size;

function renderPanels() {
  const s = scene();
  G.panels = [new Set(), new Set(s.diffs.map((d) => d.id))].map((alt) => {
    const c = document.createElement('canvas');
    c.width = SCENE_W * 2; c.height = SCENE_H * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    s.paint(g, alt);
    return c;
  });
}

function startLevel(index, keepScore = false) {
  G.level = clamp(index, 0, SCENES.length - 1);
  G.found = new Set();
  G.foundAt = new Map();
  G.streak = 0; G.wrong = 0; G.hintsUsed = 0;
  G.hintsLeft = scene().hints;
  G.timeLeft = scene().time;
  G.hint = null; G.particles = []; G.floaters = []; G.wrongMarks = [];
  G.lastTickSecond = -1;
  if (!keepScore) { G.score = 0; }
  G.scoreAtLevelStart = G.score;
  G.message = `Find ${scene().diffs.length} differences`;
  G.messageT = 3;
  renderPanels();
  G.state = 'play';
}

function retryLevel() {
  G.score = G.scoreAtLevelStart;
  startLevel(G.level, true);
  G.scoreAtLevelStart = G.score;
}

/* ---------------- sound (WebAudio synth) ---------------- */
let audio = null;
function ensureAudio() {
  if (audio || shotMode) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
  } catch { audio = null; }
}
function tone(freq, dur = 0.16, { type = 'sine', delay = 0, vol = 0.16, slide = 0 } = {}) {
  if (!audio || G.muted) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(audio.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
const sfx = {
  click: () => tone(660, 0.07, { type: 'triangle', vol: 0.08 }),
  find: (streak) => {
    const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319];
    const base = scale[Math.min(streak, scale.length - 1)];
    tone(base, 0.22, { type: 'triangle', vol: 0.18 });
    tone(base * 1.5, 0.3, { type: 'sine', delay: 0.07, vol: 0.14 });
    tone(base * 2, 0.36, { delay: 0.14, vol: 0.08 });
  },
  wrong: () => tone(190, 0.24, { type: 'sawtooth', vol: 0.07, slide: -90 }),
  hint: () => [880, 1109, 1319, 1760].forEach((f, i) => tone(f, 0.18, { delay: i * 0.06, vol: 0.07 })),
  tick: () => tone(980, 0.05, { type: 'square', vol: 0.035 }),
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
    tone(f, 0.34, { type: 'triangle', delay: i * 0.13, vol: 0.16 })),
  timeup: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, { type: 'triangle', delay: i * 0.16, vol: 0.13 })),
};

/* ---------------- play actions ---------------- */
function burst(cx, cy, colors, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 40 + Math.random() * 130;
    G.particles.push({
      x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
      life: 0, ttl: 0.7 + Math.random() * 0.6,
      size: 2.4 + Math.random() * 4.4,
      color: colors[i % colors.length],
      star: i % 3 === 0,
    });
  }
}

function panelPoint(side, d) {
  return { x: PANELS[side].x + d.x, y: PANELS[side].y + d.y };
}

function markAt(canvasX, canvasY) {
  if (G.state !== 'play') return;
  const side = canvasX < PANELS[1].x - 20 ? 0 : 1;
  const p = PANELS[side];
  const sx = canvasX - p.x, sy = canvasY - p.y;
  if (sx < 0 || sx > SCENE_W || sy < 0 || sy > SCENE_H) return;
  const hit = hitDifference(scene().diffs, G.found, sx, sy);
  if (hit) {
    G.found.add(hit.id);
    G.foundAt.set(hit.id, G.elapsed);
    const gained = scoreFor(G.streak);
    G.score += gained;
    G.streak += 1;
    G.bestStreak = Math.max(G.bestStreak, G.streak);
    if (G.hint && G.hint.diff.id === hit.id) G.hint = null;
    for (const s of [0, 1]) {
      const pt = panelPoint(s, hit);
      burst(pt.x, pt.y, [GOLD, '#ff9d7a', '#a9e6c5', '#ffffff']);
    }
    const pt = panelPoint(side, hit);
    G.floaters.push({ x: pt.x, y: pt.y - hit.r - 8, text: `+${gained}`, life: 0, color: GOLD });
    G.message = `Found it — ${hit.label}!`;
    G.messageT = 3.2;
    sfx.find(G.streak - 1);
    if (remaining() === 0) finishLevel();
  } else {
    G.wrong += 1;
    G.streak = 0;
    G.score = Math.max(G.scoreAtLevelStart, G.score - WRONG_SCORE_PENALTY);
    G.timeLeft = Math.max(0, G.timeLeft - WRONG_TIME_PENALTY);
    G.wrongMarks.push({ x: canvasX, y: canvasY, t: 0 });
    G.shake = 6;
    G.message = `Not there — minus ${WRONG_TIME_PENALTY} seconds`;
    G.messageT = 2.2;
    sfx.wrong();
    if (G.timeLeft <= 0) timeUp();
  }
}

function useHint() {
  if (G.state !== 'play' || G.hintsLeft <= 0 || remaining() === 0) return;
  const unfound = scene().diffs.filter((d) => !G.found.has(d.id));
  const diff = unfound[Math.floor(Math.random() * unfound.length)];
  G.hintsLeft -= 1;
  G.hintsUsed += 1;
  G.score = Math.max(G.scoreAtLevelStart, G.score - HINT_SCORE_COST);
  G.hint = { diff, t: 0 };
  G.message = 'The lanterns glow near one difference…';
  G.messageT = 2.6;
  sfx.hint();
}

function finishLevel() {
  const timeBonus = Math.round(G.timeLeft) * 5;
  G.score += timeBonus;
  G.lastBonus = timeBonus;
  const stars = starsFor({
    timeLeft: G.timeLeft, timeTotal: scene().time,
    wrong: G.wrong, hintsUsed: G.hintsUsed,
  });
  G.lastStars = stars;
  if (stars > (G.stars[scene().id] ?? 0)) {
    G.stars[scene().id] = stars;
    store.set('twin-lanterns-stars', G.stars);
  }
  if (G.level + 1 > G.unlocked && G.level + 1 < SCENES.length) {
    G.unlocked = G.level + 1;
    store.set('twin-lanterns-unlocked', G.unlocked);
  }
  if (G.score > G.best) { G.best = G.score; store.set('twin-lanterns-best', G.best); }
  G.state = G.level === SCENES.length - 1 ? 'campaign' : 'complete';
  for (let i = 0; i < 5; i++) {
    burst(220 + i * 210, 250 + (i % 2) * 120, [GOLD, '#ff9d7a', '#a9e6c5', '#c99be8', '#ffffff'], 34);
  }
  sfx.fanfare();
}

function timeUp() {
  G.state = 'timeup';
  sfx.timeup();
}

/* ---------------- input ---------------- */
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (e) => { G.hover = canvasPos(e); });
canvas.addEventListener('pointerdown', (e) => {
  canvas.focus();
  ensureAudio();
  if (audio && audio.state === 'suspended') audio.resume();
  const { x, y } = canvasPos(e);
  for (const b of G.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h && !b.disabled) {
      sfx.click();
      b.action();
      return;
    }
  }
  markAt(x, y);
});

canvas.addEventListener('keydown', (e) => {
  ensureAudio();
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  if (key === 'm') { G.muted = !G.muted; store.set('twin-lanterns-muted', G.muted); return; }
  if (G.state === 'title') {
    if (key === 'enter' || key === ' ') startLevel(0);
    if (key === 'h') G.state = 'help';
    const n = Number(key);
    if (n >= 1 && n <= SCENES.length && n - 1 <= G.unlocked) startLevel(n - 1);
    return;
  }
  if (G.state === 'help') {
    if (key === 'enter' || key === 'escape' || key === 'h') G.state = 'title';
    return;
  }
  if (G.state === 'complete') {
    if (key === 'enter' || key === ' ') startLevel(G.level + 1, true);
    if (key === 'escape') G.state = 'title';
    return;
  }
  if (G.state === 'campaign' || G.state === 'timeup') {
    if (key === 'enter' || key === ' ') {
      if (G.state === 'campaign') startLevel(0); else retryLevel();
    }
    if (key === 'escape') G.state = 'title';
    return;
  }
  if (key === 'p' || key === 'escape') {
    G.state = G.state === 'pause' ? 'play' : 'pause';
    return;
  }
  if (G.state !== 'play') return;
  if (key === 'h') useHint();
  if (key === 'r') retryLevel();
  const step = e.shiftKey ? 42 : 16;
  if (key.startsWith('arrow')) {
    if (!G.cursor) G.cursor = { x: PANELS[0].x + SCENE_W / 2, y: PANEL_Y + SCENE_H / 2 };
    if (key === 'arrowleft') G.cursor.x -= step;
    if (key === 'arrowright') G.cursor.x += step;
    if (key === 'arrowup') G.cursor.y -= step;
    if (key === 'arrowdown') G.cursor.y += step;
    G.cursor.x = clamp(G.cursor.x, PANELS[0].x + 8, PANELS[1].x + SCENE_W - 8);
    G.cursor.y = clamp(G.cursor.y, PANEL_Y + 8, PANEL_Y + SCENE_H - 8);
    // Hop the divider gap so the ring never sits between pictures.
    if (G.cursor.x > PANELS[0].x + SCENE_W && G.cursor.x < PANELS[1].x) {
      G.cursor.x = key === 'arrowleft' ? PANELS[0].x + SCENE_W - 8 : PANELS[1].x + 8;
    }
  }
  if ((key === ' ' || key === 'enter') && G.cursor) markAt(G.cursor.x, G.cursor.y);
});

/* ---------------- update ---------------- */
function update(dt) {
  G.elapsed += dt;
  if (G.messageT > 0) G.messageT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
  for (const p of G.particles) {
    p.life += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 190 * dt; p.vx *= 0.985;
  }
  G.particles = G.particles.filter((p) => p.life < p.ttl);
  for (const f of G.floaters) { f.life += dt; f.y -= 34 * dt; }
  G.floaters = G.floaters.filter((f) => f.life < 1.25);
  for (const m of G.wrongMarks) m.t += dt;
  G.wrongMarks = G.wrongMarks.filter((m) => m.t < 0.75);
  if (G.hint) {
    G.hint.t += dt;
    if (G.hint.t > 2.4) G.hint = null;
  }
  if (G.state === 'play' && !shotMode) {
    G.timeLeft -= dt;
    const sec = Math.ceil(G.timeLeft);
    if (sec <= 10 && sec !== G.lastTickSecond && sec > 0) {
      G.lastTickSecond = sec;
      sfx.tick();
    }
    if (G.timeLeft <= 0) { G.timeLeft = 0; timeUp(); }
  }
}

/* ---------------- drawing helpers ---------------- */
const DISPLAY = 'Georgia, "Times New Roman", serif';
const UI = 'system-ui, "Segoe UI", sans-serif';

function text(str, x, y, size, color = CREAM, align = 'center', font = UI, weight = 600) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, label, action, { primary = false, disabled = false, size = 17 } = {}) {
  const hovered = !disabled && G.hover &&
    G.hover.x >= x && G.hover.x <= x + w && G.hover.y >= y && G.hover.y <= y + h;
  rr(ctx, x, y, w, h, Math.min(14, h / 2));
  if (primary) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, hovered ? '#ffd98a' : GOLD);
    g.addColorStop(1, '#e09a3e');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = hovered ? 'rgba(245,200,107,.28)' : 'rgba(245,200,107,.13)';
  }
  ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(245,200,107,.25)' : 'rgba(245,200,107,.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, size,
    disabled ? 'rgba(253,243,221,.4)' : primary ? '#3a2410' : CREAM, 'center', UI, 700);
  G.buttons.push({ x, y, w, h, action, disabled });
}

function iconButton(x, y, w, h, label, action, drawIcon, disabled = false) {
  const hovered = !disabled && G.hover &&
    G.hover.x >= x && G.hover.x <= x + w && G.hover.y >= y && G.hover.y <= y + h;
  rr(ctx, x, y, w, h, 13);
  ctx.fillStyle = hovered ? 'rgba(245,200,107,.3)' : 'rgba(245,200,107,.13)';
  ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(245,200,107,.25)' : 'rgba(245,200,107,.7)';
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.save();
  ctx.translate(x + w / 2, y + 19);
  ctx.strokeStyle = disabled ? 'rgba(253,243,221,.4)' : GOLD;
  ctx.fillStyle = disabled ? 'rgba(253,243,221,.4)' : GOLD;
  ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  drawIcon();
  ctx.restore();
  text(label, x + w / 2, y + h - 11, 10.5,
    disabled ? 'rgba(253,243,221,.4)' : 'rgba(253,243,221,.85)', 'center', UI, 600);
  G.buttons.push({ x, y, w, h, action, disabled });
}

function starShape(cx, cy, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}

/* ---------------- header / footer ---------------- */
function drawHeader() {
  lantern(ctx, 50, 42, 19, '#e2483d');
  ctx.save();
  try { ctx.letterSpacing = '3px'; } catch { /* older canvas */ }
  text('TWIN LANTERNS', 84, 30, 21, GOLD, 'left', DISPLAY, 700);
  ctx.restore();
  const inGame = G.state !== 'title' && G.state !== 'help';
  text(inGame ? `${scene().name} — ${scene().sub}` : 'a spot-the-difference stroll',
    84, 58, 15.5, 'rgba(253,243,221,.78)', 'left', DISPLAY, 400);

  // The remaining counter: the heart of the header.
  const pillX = 472, pillW = 336;
  rr(ctx, pillX, 14, pillW, 60, 30);
  ctx.fillStyle = 'rgba(245,200,107,.14)'; ctx.fill();
  ctx.strokeStyle = 'rgba(245,200,107,.8)'; ctx.lineWidth = 1.8; ctx.stroke();
  text(String(remaining()), pillX + 44, 40, 42, GOLD, 'center', DISPLAY, 700);
  text(remaining() === 1 ? 'LEFT' : 'TO FIND', pillX + 44, 66, 10.5, 'rgba(253,243,221,.8)');
  const total = scene().diffs.length;
  const dotsW = total * 21;
  for (let i = 0; i < total; i++) {
    const dx = pillX + 96 + (pillW - 96 - dotsW) / 2 + i * 21 + 10;
    if (i < G.found.size) {
      circ(ctx, dx, 44, 7.5, GOLD);
      ctx.beginPath();
      ctx.moveTo(dx - 3.4, 44); ctx.lineTo(dx - 1, 46.8); ctx.lineTo(dx + 3.8, 41);
      ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(dx, 44, 7.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(253,243,221,.55)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }

  text('SCORE', 844, 27, 11, 'rgba(253,243,221,.65)');
  text(G.score.toLocaleString('en-US'), 844, 55, 23, CREAM, 'center', DISPLAY, 700);
  const lowTime = G.state === 'play' && G.timeLeft < 15;
  const timeColor = lowTime && Math.floor(G.elapsed * 2) % 2 === 0 ? '#ff8a7a' : CREAM;
  text('TIME', 924, 27, 11, 'rgba(253,243,221,.65)');
  text(formatTime(G.timeLeft || scene().time), 924, 55, 23, timeColor, 'center', DISPLAY, 700);

  const bx = 962, by = 16, bh = 56;
  iconButton(bx, by, 96, bh, `Hint × ${G.hintsLeft}`, useHint, () => {
    sparkle(ctx, -16, 0, 10, GOLD);
    text('H', 12, 1, 17, GOLD, 'center', UI, 800);
  }, G.state !== 'play' || G.hintsLeft <= 0);
  iconButton(bx + 104, by, 56, bh, G.state === 'pause' ? 'Resume' : 'Pause', () => {
    if (G.state === 'play') G.state = 'pause';
    else if (G.state === 'pause') G.state = 'play';
  }, () => {
    if (G.state === 'pause') {
      ctx.beginPath(); ctx.moveTo(-5, -9); ctx.lineTo(8, 0); ctx.lineTo(-5, 9);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillRect(-8, -9, 6, 18); ctx.fillRect(2, -9, 6, 18);
    }
  }, G.state !== 'play' && G.state !== 'pause');
  iconButton(bx + 168, by, 56, bh, G.muted ? 'Muted' : 'Sound', () => {
    G.muted = !G.muted; store.set('twin-lanterns-muted', G.muted);
  }, () => {
    ctx.beginPath();
    ctx.moveTo(-11, -4); ctx.lineTo(-5, -4); ctx.lineTo(3, -11); ctx.lineTo(3, 11);
    ctx.lineTo(-5, 4); ctx.lineTo(-11, 4); ctx.closePath(); ctx.fill();
    if (G.muted) {
      ctx.beginPath();
      ctx.moveTo(7, -6); ctx.lineTo(14, 6); ctx.moveTo(14, -6); ctx.lineTo(7, 6);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(5, 0, 7, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(5, 0, 11.5, -0.9, 0.9); ctx.stroke();
    }
  });
  iconButton(bx + 232, by, 56, bh, 'Restart', () => {
    if (G.state === 'play' || G.state === 'pause') retryLevel();
  }, () => {
    ctx.beginPath(); ctx.arc(0, 1, 9.5, Math.PI * 0.35, Math.PI * 1.95); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -10); ctx.lineTo(10.5, -1); ctx.lineTo(2.5, -5.5);
    ctx.closePath(); ctx.fill();
  }, G.state !== 'play' && G.state !== 'pause');

  // Timer bar.
  const frac = clamp(G.timeLeft / scene().time, 0, 1);
  rr(ctx, 24, 90, W - 48, 5, 2.5);
  ctx.fillStyle = 'rgba(253,243,221,.14)'; ctx.fill();
  if (frac > 0) {
    rr(ctx, 24, 90, (W - 48) * frac, 5, 2.5);
    ctx.fillStyle = frac < 0.12 ? '#ff8a7a' : GOLD; ctx.fill();
  }
}

function drawFooter() {
  text('Click either picture · Arrows + Space · H hint · P pause · M sound',
    24, 774, 13.5, 'rgba(253,243,221,.55)', 'left', UI, 500);
  if (G.messageT > 0 && G.message) {
    text(G.message, W / 2, 774, 16.5, GOLD, 'center', DISPLAY, 700);
  }
  const right = G.streak >= 2 ? `Streak × ${G.streak}` : `Best ${G.best.toLocaleString('en-US')}`;
  text(right, W - 24, 774, 14.5, G.streak >= 2 ? '#ff9d7a' : 'rgba(253,243,221,.55)', 'right', UI, 700);
}

/* ---------------- panels & markers ---------------- */
function drawPanels() {
  const shakeX = G.shake > 0 ? Math.sin(G.elapsed * 70) * G.shake * 0.6 : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  PANELS.forEach((p, side) => {
    ctx.save();
    rr(ctx, p.x, p.y, SCENE_W, SCENE_H, 16);
    ctx.clip();
    if (G.panels[side]) ctx.drawImage(G.panels[side], p.x, p.y, SCENE_W, SCENE_H);
    ctx.restore();
    rr(ctx, p.x, p.y, SCENE_W, SCENE_H, 16);
    ctx.strokeStyle = 'rgba(245,200,107,.85)'; ctx.lineWidth = 2.6; ctx.stroke();
    rr(ctx, p.x + 5, p.y + 5, SCENE_W - 10, SCENE_H - 10, 12);
    ctx.strokeStyle = 'rgba(20,14,50,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    // Picture tag.
    const label = side === 0 ? 'FIRST PICTURE' : 'SECOND PICTURE';
    ctx.font = `700 11px ${UI}`;
    const tw = ctx.measureText(label).width + 22;
    rr(ctx, p.x + 14, p.y + SCENE_H - 36, tw, 24, 12);
    ctx.fillStyle = 'rgba(20,14,50,.72)'; ctx.fill();
    ctx.strokeStyle = 'rgba(245,200,107,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(label, p.x + 14 + tw / 2, p.y + SCENE_H - 23, 11, GOLD);
  });
  // Divider lantern between the twins.
  lantern(ctx, W / 2, PANEL_Y + SCENE_H / 2, 15, '#f2a03d');

  // Found markers on BOTH pictures.
  for (const d of scene().diffs) {
    if (!G.found.has(d.id)) continue;
    const age = G.elapsed - (G.foundAt.get(d.id) ?? 0);
    const pop = age < 0.35 ? 1 + Math.sin((age / 0.35) * Math.PI) * 0.22 : 1;
    const breathe = 1 + Math.sin(G.elapsed * 2.4 + d.x) * 0.02;
    const r = Math.min(d.r, 54) * pop * breathe;
    for (const side of [0, 1]) {
      const { x, y } = panelPoint(side, d);
      glow(ctx, x, y, r * 1.5, GOLD, 0.28);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.stroke();
      const bx2 = x + r * 0.72, by2 = y - r * 0.72;
      circ(ctx, bx2, by2, 13, GOLD);
      ctx.beginPath(); ctx.arc(bx2, by2, 13, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx2 - 5.5, by2 + 0.5); ctx.lineTo(bx2 - 1.5, by2 + 5); ctx.lineTo(bx2 + 6, by2 - 5);
      ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
    }
  }

  // Hint: expanding rings around one unfound difference.
  if (G.hint && G.state === 'play') {
    const d = G.hint.diff;
    for (const side of [0, 1]) {
      const { x, y } = panelPoint(side, d);
      glow(ctx, x, y, 74, GOLD, 0.4);
      for (let i = 0; i < 3; i++) {
        const phase = (G.hint.t * 0.85 + i / 3) % 1;
        ctx.beginPath(); ctx.arc(x, y, 18 + phase * 52, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(245,200,107,${0.95 * (1 - phase)})`;
        ctx.lineWidth = 4; ctx.stroke();
      }
      sparkle(ctx, x, y - 56, 11, GOLD);
    }
  }

  // Wrong-click crosses.
  for (const m of G.wrongMarks) {
    const a = 1 - m.t / 0.75;
    const s = 13 + m.t * 14;
    ctx.strokeStyle = `rgba(255,110,95,${a})`;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
    ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s);
    ctx.stroke();
  }

  // Keyboard ring.
  if (G.cursor && G.state === 'play') {
    const { x, y } = G.cursor;
    ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.strokeStyle = '#5b8dd9'; ctx.lineWidth = 2.4; ctx.stroke();
    circ(ctx, x, y, 3, '#5b8dd9');
  }
  ctx.restore();
}

function drawParticlesAndFloaters() {
  for (const p of G.particles) {
    const a = 1 - p.life / p.ttl;
    ctx.save();
    ctx.globalAlpha = a;
    if (p.star) sparkle(ctx, p.x, p.y, p.size * 1.7, p.color);
    else circ(ctx, p.x, p.y, p.size, p.color);
    ctx.restore();
  }
  for (const f of G.floaters) {
    ctx.save();
    ctx.globalAlpha = 1 - f.life / 1.25;
    text(f.text, f.x, f.y, 27, f.color, 'center', DISPLAY, 700);
    ctx.restore();
  }
}

/* ---------------- overlays ---------------- */
function card(x, y, w, h) {
  ctx.fillStyle = 'rgba(14,10,38,.66)';
  ctx.fillRect(0, 88, W, H - 88);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#2c2260');
  g.addColorStop(1, '#1c1547');
  rr(ctx, x, y, w, h, 24);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(245,200,107,.85)'; ctx.lineWidth = 2.4; ctx.stroke();
  lantern(ctx, x + 44, y + 52, 21, '#e2483d');
  lantern(ctx, x + w - 44, y + 52, 21, '#2fb3a6');
}

function drawTitle() {
  card(216, 116, 848, 604);
  text('Twin Lanterns', W / 2, 196, 72, GOLD, 'center', DISPLAY, 700);
  text('a spot-the-difference stroll', W / 2, 244, 24, 'rgba(253,243,221,.85)', 'center', DISPLAY, 400);
  text('Two pictures hang side by side in every scene — nearly twins, never quite.',
    W / 2, 284, 17, 'rgba(253,243,221,.8)');
  text('Click a difference in either picture before the lanterns dim.',
    W / 2, 310, 17, 'rgba(253,243,221,.8)');
  button(W / 2 - 150, 336, 300, 62, 'Begin the stroll', () => startLevel(0), { primary: true, size: 21 });
  button(W / 2 + 166, 336, 170, 62, 'How to play', () => { G.state = 'help'; }, { size: 17 });
  text('or revisit a scene', W / 2, 434, 14.5, 'rgba(253,243,221,.6)', 'center', DISPLAY, 400);
  SCENES.forEach((s, i) => {
    const cw = 186, gap = 16;
    const x = W / 2 - (cw * 4 + gap * 3) / 2 + i * (cw + gap);
    const y = 458, locked = i > G.unlocked;
    const hovered = !locked && G.hover && G.hover.x >= x && G.hover.x <= x + cw &&
      G.hover.y >= y && G.hover.y <= y + 148;
    rr(ctx, x, y, cw, 148, 16);
    ctx.fillStyle = hovered ? 'rgba(245,200,107,.24)' : 'rgba(253,243,221,.07)';
    ctx.fill();
    ctx.strokeStyle = locked ? 'rgba(253,243,221,.2)' : 'rgba(245,200,107,.65)';
    ctx.lineWidth = 1.6; ctx.stroke();
    text(`SCENE ${i + 1}`, x + cw / 2, y + 24, 11.5, locked ? 'rgba(253,243,221,.4)' : GOLD);
    const words = s.name.replace('The ', '').split(' ');
    text(words.slice(0, -1).join(' ') || words[0], x + cw / 2, y + 52, 19,
      locked ? 'rgba(253,243,221,.45)' : CREAM, 'center', DISPLAY, 700);
    text(words[words.length - 1], x + cw / 2, y + 76, 19,
      locked ? 'rgba(253,243,221,.45)' : CREAM, 'center', DISPLAY, 700);
    if (locked) {
      text('locked', x + cw / 2, y + 112, 14, 'rgba(253,243,221,.45)', 'center', DISPLAY, 400);
    } else {
      text(`${s.diffs.length} differences · ${formatTime(s.time)}`, x + cw / 2, y + 104, 13.5,
        'rgba(253,243,221,.75)');
      const earned = G.stars[s.id] ?? 0;
      for (let k = 0; k < 3; k++) {
        starShape(x + cw / 2 - 26 + k * 26, y + 128, 10,
          k < earned ? GOLD : 'rgba(253,243,221,.22)');
      }
    }
    G.buttons.push({ x, y, w: cw, h: 148, action: () => startLevel(i), disabled: locked });
  });
  text(`Best score ${G.best.toLocaleString('en-US')} · Enter begins · 1–4 picks a scene`,
    W / 2, 656, 14.5, 'rgba(253,243,221,.6)');
  text('Wrong clicks cost 5 seconds. Hints cost points. Streaks pay extra.',
    W / 2, 684, 14.5, 'rgba(253,243,221,.6)');
}

function drawHelp() {
  card(286, 128, 708, 560);
  text('How to play', W / 2, 196, 44, GOLD, 'center', DISPLAY, 700);
  const rows = [
    ['Look', 'Each scene shows the same picture twice, with a handful of quiet changes.'],
    ['Click', 'Tap a difference in EITHER picture. Rings mark it on both, and the counter drops.'],
    ['Changes', 'Things vanish, appear, change colour, grow, or lose a detail — nothing moves.'],
    ['Wrong tap', 'Costs 5 seconds and 40 points, and breaks your streak.'],
    ['Streaks', 'Consecutive finds pay 100, 120, 140… up to 260 points each.'],
    ['Hints', 'Press H or the Hint button: lanterns glow around one difference (−150 points).'],
    ['Keyboard', 'Arrow keys move the blue ring, Space marks, P pauses, R restarts, M mutes.'],
    ['Finish', 'Clear all four scenes. Leftover time pays 5 points a second.'],
  ];
  rows.forEach(([head, body], i) => {
    const y = 254 + i * 44;
    sparkle(ctx, 356, y, 8, GOLD);
    text(head, 376, y, 17, GOLD, 'left', UI, 800);
    text(body, 486, y, 15.5, 'rgba(253,243,221,.88)', 'left', UI, 500);
  });
  button(W / 2 - 110, 612, 220, 54, 'Back', () => { G.state = 'title'; }, { primary: true, size: 18 });
}

function statRow(label, value, y) {
  text(label, W / 2 - 190, y, 17, 'rgba(253,243,221,.75)', 'left', UI, 500);
  text(value, W / 2 + 190, y, 17, CREAM, 'right', UI, 700);
}

function drawComplete() {
  card(356, 150, 568, 500);
  text('Scene complete!', W / 2, 224, 44, GOLD, 'center', DISPLAY, 700);
  text(scene().name, W / 2, 262, 19, 'rgba(253,243,221,.8)', 'center', DISPLAY, 400);
  for (let k = 0; k < 3; k++) {
    const earned = k < (G.lastStars ?? 1);
    if (earned) glow(ctx, W / 2 - 64 + k * 64, 322, 40, GOLD, 0.5);
    starShape(W / 2 - 64 + k * 64, 322, 27, earned ? GOLD : 'rgba(253,243,221,.2)');
  }
  statRow('Time to spare', formatTime(G.timeLeft), 386);
  statRow('Time bonus', `+${G.lastBonus ?? 0}`, 418);
  statRow('Wrong clicks', String(G.wrong), 450);
  statRow('Hints used', String(G.hintsUsed), 482);
  statRow('Score so far', G.score.toLocaleString('en-US'), 514);
  button(W / 2 - 150, 548, 300, 58, 'Next scene', () => startLevel(G.level + 1, true),
    { primary: true, size: 20 });
  button(W / 2 - 150, 616, 144, 44, 'Replay', () => retryLevel(), { size: 15 });
  button(W / 2 + 6, 616, 144, 44, 'Menu', () => { G.state = 'title'; }, { size: 15 });
}

function drawCampaign() {
  card(336, 140, 608, 520);
  // Trophy.
  ctx.save(); ctx.translate(W / 2, 268);
  glow(ctx, 0, 0, 96, GOLD, 0.45);
  ctx.beginPath();
  ctx.moveTo(-42, -52); ctx.lineTo(42, -52);
  ctx.quadraticCurveTo(42, 6, 0, 14);
  ctx.quadraticCurveTo(-42, 6, -42, -52);
  const tg = ctx.createLinearGradient(-42, -52, 42, 20);
  tg.addColorStop(0, '#ffe3a1'); tg.addColorStop(1, '#dd9435');
  ctx.fillStyle = tg; ctx.fill();
  ctx.strokeStyle = '#b97a26'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-48, -34, 17, Math.PI * 0.45, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(48, -34, 17, -Math.PI * 0.5, Math.PI * 0.55); ctx.stroke();
  ctx.fillStyle = '#dd9435';
  ctx.fillRect(-7, 12, 14, 24);
  rr(ctx, -30, 36, 60, 13, 5); ctx.fill();
  starShape(0, -26, 16, '#fff3cf');
  ctx.restore();
  text('The whole stroll, complete!', W / 2, 368, 40, GOLD, 'center', DISPLAY, 700);
  text('Every twin picture reconciled, every lantern accounted for.',
    W / 2, 404, 17, 'rgba(253,243,221,.85)', 'center', DISPLAY, 400);
  statRow('Final score', G.score.toLocaleString('en-US'), 452);
  statRow('Best streak', `× ${G.bestStreak}`, 484);
  statRow('Best score', G.best.toLocaleString('en-US'), 516);
  button(W / 2 - 150, 548, 300, 58, 'Stroll again', () => startLevel(0), { primary: true, size: 20 });
  button(W / 2 - 80, 616, 160, 40, 'Menu', () => { G.state = 'title'; }, { size: 15 });
}

function drawPause() {
  card(456, 216, 368, 368);
  text('Paused', W / 2, 292, 44, GOLD, 'center', DISPLAY, 700);
  text('The lanterns wait for you.', W / 2, 332, 17, 'rgba(253,243,221,.8)', 'center', DISPLAY, 400);
  button(W / 2 - 120, 368, 240, 56, 'Resume', () => { G.state = 'play'; }, { primary: true, size: 19 });
  button(W / 2 - 120, 438, 240, 50, 'Restart scene', () => retryLevel(), { size: 16 });
  button(W / 2 - 120, 500, 240, 50, 'Menu', () => { G.state = 'title'; }, { size: 16 });
}

function drawTimeUp() {
  card(396, 196, 488, 408);
  lantern(ctx, W / 2, 292, 34, '#5d5580');
  text('The lanterns dimmed…', W / 2, 372, 38, GOLD, 'center', DISPLAY, 700);
  text(`You found ${G.found.size} of ${scene().diffs.length} differences in ${scene().name}.`,
    W / 2, 414, 17, 'rgba(253,243,221,.85)');
  text('They are still in there, hiding in plain sight.',
    W / 2, 442, 16, 'rgba(253,243,221,.7)', 'center', DISPLAY, 400);
  button(W / 2 - 130, 476, 260, 58, 'Try again', () => retryLevel(), { primary: true, size: 20 });
  button(W / 2 - 80, 546, 160, 42, 'Menu', () => { G.state = 'title'; }, { size: 15 });
}

/* ---------------- frame ---------------- */
function draw() {
  G.buttons = [];
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1d1748');
  bg.addColorStop(0.6, '#171233');
  bg.addColorStop(1, '#120e2c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 120, -30, 320, '#5b4aa8', 0.35);
  glow(ctx, 1180, 830, 340, '#2e5d7a', 0.3);
  drawHeader();
  drawPanels();
  drawParticlesAndFloaters();
  drawFooter();
  if (G.state === 'title') drawTitle();
  else if (G.state === 'help') drawHelp();
  else if (G.state === 'pause') drawPause();
  else if (G.state === 'complete') drawComplete();
  else if (G.state === 'campaign') drawCampaign();
  else if (G.state === 'timeup') drawTimeUp();
}

/* ---------------- screenshot setups ---------------- */
function shotSetup(level, foundCount, { score, timeLeft, streak, message, hintId = null }) {
  G.elapsed = 2.4;
  startLevel(level);
  G.score = score;
  G.scoreAtLevelStart = 0;
  G.timeLeft = timeLeft;
  G.streak = streak;
  G.bestStreak = streak;
  scene().diffs.slice(0, foundCount).forEach((d) => {
    G.found.add(d.id);
    G.foundAt.set(d.id, G.elapsed - 2);
  });
  const last = scene().diffs[foundCount - 1];
  if (last) {
    for (const side of [0, 1]) {
      const pt = panelPoint(side, last);
      burst(pt.x, pt.y, [GOLD, '#ff9d7a', '#a9e6c5', '#ffffff']);
    }
    const pt = panelPoint(1, last);
    G.floaters.push({ x: pt.x, y: pt.y - last.r - 14, text: '+140', life: 0.25, color: GOLD });
    for (let i = 0; i < 14; i++) update(0.025);
  }
  if (hintId) {
    const diff = scene().diffs.find((d) => d.id === hintId);
    G.hint = { diff, t: 0.85 };
    G.hintsLeft = scene().hints - 1;
    G.hintsUsed = 1;
  }
  G.message = message;
  G.messageT = 99;
  G.state = 'play';
}

function applyShot() {
  switch (shotMode) {
    case 'cover':
      shotSetup(0, 3, {
        score: 1240, timeLeft: 97, streak: 3,
        message: 'Found it — the middle flag went pale!',
      });
      break;
    case 'observatory':
      shotSetup(1, 2, {
        score: 2380, timeLeft: 124, streak: 2,
        message: 'Found it — the planet lost its ring!',
      });
      break;
    case 'glasshouse':
      shotSetup(2, 2, {
        score: 3560, timeLeft: 141, streak: 2,
        message: 'The lanterns glow near one difference…',
        hintId: 'butterfly',
      });
      break;
    case 'harbour':
      shotSetup(3, 4, {
        score: 5120, timeLeft: 88, streak: 4,
        message: 'Found it — the sail lost its star!',
      });
      break;
    case 'complete':
      shotSetup(3, 10, {
        score: 6890, timeLeft: 64, streak: 6,
        message: 'Every difference found!',
      });
      G.lastStars = 3;
      G.state = 'campaign';
      break;
    case 'title':
    default:
      G.elapsed = 2.4;
      renderPanels();
      G.state = 'title';
      break;
  }
}

/* ---------------- boot ---------------- */
if (shotMode) applyShot();
else {
  renderPanels();
  G.timeLeft = scene().time;
  G.state = 'title';
}
canvas.focus({ preventScroll: true });

let lastTs = performance.now();
function frame(ts) {
  const dt = shotMode ? 0 : clamp((ts - lastTs) / 1000, 0, 0.05);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
