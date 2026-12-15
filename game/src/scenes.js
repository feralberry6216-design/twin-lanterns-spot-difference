// The four Twin Lanterns pictures. Each scene paints itself twice: once plain
// (left) and once with its `alt` set of difference ids switched on (right).
// Decorative randomness is re-seeded identically for both panels, and no
// difference branch ever consumes randomness, so the twins stay twins.

import { mulberry32 } from './logic.js';
import {
  rr, circ, ell, line, poly, vGrad, glow, sparkle, lantern, bulbString,
  bunting, cat, person, crate, barrel, pine, cloud, bigLeaf, flower,
  butterfly, bird, owl, pot, awning,
} from './art.js';

export const SCENE_W = 596;
export const SCENE_H = 640;

/* ------------------------------------------------------------------ */
/* Scene 1 — The Lantern Market at dusk                                */
/* ------------------------------------------------------------------ */
function paintMarket(ctx, alt) {
  const W = SCENE_W, H = SCENE_H;
  const rng = mulberry32(1101);
  const stars = Array.from({ length: 70 }, () => [rng() * W, rng() * 250, 0.8 + rng() * 1.7]);
  const cobbles = Array.from({ length: 90 }, () => [rng() * W, 492 + rng() * 140, 14 + rng() * 30]);
  const jars = ['#e8b64c', '#7fc8a9', '#e88ca0', '#8fb6e8', '#f2e3c9', '#c99be8'];

  vGrad(ctx, 0, 0, W, H, [[0, '#241d52'], [0.42, '#6d3568'], [0.68, '#d9705a'], [0.78, '#e89a5f'], [0.79, '#4a2c50'], [1, '#2c1c3e']]);
  for (const [x, y, r] of stars) circ(ctx, x, y, r, 'rgba(255,244,214,.8)');
  sparkle(ctx, 150, 66, 9); sparkle(ctx, 356, 44, 7); sparkle(ctx, 60, 196, 6);

  // Moon: crescent on the left, full and sleepy-faced on the right.
  glow(ctx, 492, 88, 74, '#ffe9b0', 0.5);
  circ(ctx, 492, 88, 31, '#ffeec2');
  if (!alt.has('moon')) circ(ctx, 477, 79, 27, '#4a2c63');
  else {
    circ(ctx, 481, 80, 5, 'rgba(214,178,110,.7)');
    circ(ctx, 503, 99, 4, 'rgba(214,178,110,.7)');
    ctx.beginPath(); ctx.arc(486, 88, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#b98d4e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(500, 88, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // Rooftop skyline with lit windows.
  const roofs = [[-10, 330, 120, 170], [96, 292, 104, 208], [196, 344, 128, 156], [318, 306, 112, 194], [424, 338, 118, 162], [530, 316, 90, 184]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillStyle = '#33224e'; ctx.fillRect(x, y, w, h);
    poly(ctx, [[x - 8, y], [x + w / 2, y - 34], [x + w + 8, y]], '#241839');
  }
  const win = (x, y, lit) => {
    rr(ctx, x, y, 17, 23, 7);
    ctx.fillStyle = lit ? '#ffd98a' : '#241839'; ctx.fill();
    if (lit) glow(ctx, x + 8, y + 11, 22, '#ffd98a', 0.35);
    line(ctx, x + 8.5, y + 1, x + 8.5, y + 22, 'rgba(60,36,60,.8)', 2);
  };
  win(38, 372, true); win(70, 420, false); win(128, 338, true);
  win(160, 392, true); win(232, 386, false); win(272, 424, true);
  win(348, 356, true); win(384, 410, false); win(456, 384, true); win(548, 366, true);
  win(88, 344, !alt.has('window')); // the difference window, top of 2nd house

  // Strings of bulbs and bunting over the street.
  bulbString(ctx, -6, 128, 300, 104, 34, 9, ['#ffd98a', '#ff9d7a', '#a9e6c5', '#ffc4d6']);
  bulbString(ctx, 300, 104, 602, 132, 34, 9, ['#ffc4d6', '#ffd98a', '#a9d6ff', '#ff9d7a']);
  bunting(ctx, 52, 240, 544, 224, 30, 9,
    ['#e95d4f', '#f2b04e', '#4fae8c', '#5b8dd9', '#c96fb8'],
    (i) => (i === 4 && alt.has('bunting') ? '#f7ead2' : null));

  // Hanging lanterns; the big one changes colour.
  line(ctx, 88, 96, 88, 118, 'rgba(20,14,40,.85)', 2.5);
  lantern(ctx, 88, 162, 42, alt.has('lantern') ? '#2fb3a6' : '#e2483d');
  line(ctx, 528, 168, 528, 188, 'rgba(20,14,40,.85)', 2.5);
  lantern(ctx, 528, 224, 32, '#f2a03d');
  line(ctx, 300, 150, 300, 166, 'rgba(20,14,40,.85)', 2.5);
  lantern(ctx, 300, 196, 26, '#c96fb8');

  /* Left stall: tea and jars, with its keeper. */
  person(ctx, 148, 404, 1.18, { cloth: '#3f7d8c', apron: '#f2e3c9', hat: '#d95f4b' });
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(34, 318, 10, 168); ctx.fillRect(252, 318, 10, 168);
  awning(ctx, 22, 288, 252, 34, '#e2483d', '#f7ead2');
  rr(ctx, 30, 452, 236, 26, 5); ctx.fillStyle = '#7a4a28'; ctx.fill();
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(40, 478, 216, 66);
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(40, 478, 216, 8);
  for (let i = 0; i < 6; i++) { // spice jars on the counter
    const jx = 48 + i * 27;
    rr(ctx, jx, 424, 20, 28, 6); ctx.fillStyle = jars[i]; ctx.fill();
    rr(ctx, jx + 2, 418, 16, 8, 3); ctx.fillStyle = '#5a3418'; ctx.fill();
    ell(ctx, jx + 6, 434, 3.4, 6, 'rgba(255,255,255,.45)');
  }
  // Teapot; its curl of steam vanishes on the right.
  ell(ctx, 232, 440, 17, 13, '#37506e');
  poly(ctx, [[246, 436], [260, 428], [248, 446]], '#37506e');
  ctx.beginPath(); ctx.arc(216, 438, 8, Math.PI * 0.6, Math.PI * 1.5);
  ctx.strokeStyle = '#37506e'; ctx.lineWidth = 4; ctx.stroke();
  circ(ctx, 232, 426, 4.5, '#f2b04e');
  if (!alt.has('steam')) {
    ctx.strokeStyle = 'rgba(255,248,235,.85)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (const dx of [-6, 5]) {
      ctx.beginPath();
      ctx.moveTo(232 + dx, 418);
      ctx.bezierCurveTo(226 + dx, 404, 240 + dx, 398, 233 + dx, 384);
      ctx.stroke();
    }
  }
  circ(ctx, 206, 446, 7, '#f7ead2'); ell(ctx, 206, 443, 7, 2.6, '#8a5a33');

  /* Right stall: fabrics and a painted sign. */
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(340, 322, 10, 164); ctx.fillRect(552, 322, 10, 164);
  awning(ctx, 328, 292, 248, 34, '#2e7d8c', '#f7ead2');
  const cloths = ['#c96fb8', '#f2b04e', '#4fae8c', '#e95d4f', '#5b8dd9'];
  cloths.forEach((c, i) => {
    const cx = 352 + i * 42;
    rr(ctx, cx, 352, 34, 84 + (i % 2) * 14, 4); ctx.fillStyle = c; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    for (let s = 0; s < 3; s++) ctx.fillRect(cx + 5, 364 + s * 22, 24, 4);
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(cx, 352, 6, 84 + (i % 2) * 14);
  });
  rr(ctx, 336, 452, 232, 26, 5); ctx.fillStyle = '#7a4a28'; ctx.fill();
  ctx.fillStyle = '#5d3a22'; ctx.fillRect(346, 478, 212, 66);
  // Sign board: three gold strokes, or only two.
  line(ctx, 436, 330, 436, 344, 'rgba(20,14,40,.85)', 2.5);
  line(ctx, 486, 330, 486, 344, 'rgba(20,14,40,.85)', 2.5);
  rr(ctx, 422, 344, 78, 52, 8); ctx.fillStyle = '#3c2a5e'; ctx.fill();
  ctx.strokeStyle = '#f2b04e'; ctx.lineWidth = 3; ctx.stroke();
  const strokes = alt.has('sign') ? 2 : 3;
  for (let i = 0; i < strokes; i++) {
    line(ctx, 438, 358 + i * 13, 484, 358 + i * 13, '#ffd98a', 5);
  }
  circ(ctx, 461, 388, 4, '#ff9d7a');

  /* Street level: cobbles, puddle, crates, the market cat. */
  for (const [x, y, w] of cobbles) ell(ctx, x, y, w / 2, w / 5.2, 'rgba(255,214,170,.07)');
  ell(ctx, 300, 596, 92, 17, 'rgba(120,90,190,.4)');
  ell(ctx, 268, 592, 30, 5, 'rgba(255,180,110,.5)');
  ell(ctx, 332, 600, 24, 4, 'rgba(255,150,170,.45)');
  crate(ctx, 52, 566, 108, 50);
  if (!alt.has('cat')) cat(ctx, 106, 540, 1.05, '#332b52');
  barrel(ctx, 172, 552, 52, 66);
  crate(ctx, 408, 560, 126, 54, { n: alt.has('apples') ? 5 : 8, color: '#d94f3d', leaf: true });
  crate(ctx, 292, 584, 84, 40, { n: 4, color: '#f2a03d', leaf: false });
  glow(ctx, 300, 470, 260, '#ffb37a', 0.16);
}

const market = {
  id: 'market', name: 'The Lantern Market', sub: 'Dusk over the tea stalls',
  time: 170, hints: 3, paint: paintMarket,
  diffs: [
    { id: 'lantern', x: 88, y: 162, r: 48, label: 'the big lantern changed colour' },
    { id: 'moon', x: 492, y: 88, r: 44, label: 'the moon filled out' },
    { id: 'bunting', x: 298, y: 272, r: 38, label: 'the middle flag went pale' },
    { id: 'window', x: 96, y: 356, r: 32, label: 'a window went dark' },
    { id: 'steam', x: 232, y: 404, r: 36, label: 'the teapot lost its steam' },
    { id: 'sign', x: 461, y: 370, r: 42, label: 'the sign lost a gold stroke' },
    { id: 'cat', x: 106, y: 516, r: 44, label: 'the market cat slipped away' },
    { id: 'apples', x: 471, y: 542, r: 44, label: 'three apples are missing' },
  ],
};

/* ------------------------------------------------------------------ */
/* Scene 2 — The Observatory Terrace                                   */
/* ------------------------------------------------------------------ */
function paintObservatory(ctx, alt) {
  const W = SCENE_W, H = SCENE_H;
  const rng = mulberry32(2202);
  const stars = Array.from({ length: 150 }, () => [rng() * W, rng() * 440, 0.7 + rng() * 1.9]);
  const milky = Array.from({ length: 46 }, () => {
    const t = rng();
    return [60 + t * 470 + (rng() - 0.5) * 90, 60 + t * 300 + (rng() - 0.5) * 70, 12 + rng() * 30];
  });

  vGrad(ctx, 0, 0, W, H, [[0, '#0a0f33'], [0.55, '#1c2a5e'], [0.78, '#35507e'], [0.79, '#232c52'], [1, '#161c3a']]);
  for (const [x, y, r] of milky) ell(ctx, x, y, r, r * 0.42, 'rgba(190,205,255,.05)', 0.55);
  for (const [x, y, r] of stars) circ(ctx, x, y, r, 'rgba(240,246,255,.9)');
  sparkle(ctx, 84, 300, 8); sparkle(ctx, 540, 250, 7); sparkle(ctx, 330, 70, 6);

  // Comet with a two-tone tail; gone on the right.
  if (!alt.has('comet')) {
    const tail = ctx.createLinearGradient(196, 84, 96, 150);
    tail.addColorStop(0, 'rgba(190,240,255,.95)');
    tail.addColorStop(1, 'rgba(120,170,255,0)');
    poly(ctx, [[196, 78], [92, 138], [110, 158], [200, 96]], null);
    ctx.fillStyle = tail; ctx.fill();
    glow(ctx, 198, 88, 34, '#cfeeff', 0.8);
    circ(ctx, 198, 88, 9, '#ffffff');
    circ(ctx, 198, 88, 5, '#bfe9ff');
  }

  // Ringed planet; the ring is the difference.
  glow(ctx, 452, 122, 96, '#a9c6ff', 0.35);
  if (!alt.has('ring')) {
    ctx.save(); ctx.translate(452, 122); ctx.rotate(-0.32);
    ctx.beginPath(); ctx.ellipse(0, 0, 84, 21, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = '#e8cf9e'; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 84, 21, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = 'rgba(160,120,70,.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  const pg = ctx.createRadialGradient(436, 104, 8, 452, 122, 50);
  pg.addColorStop(0, '#ffe3c2'); pg.addColorStop(0.55, '#e8a37c'); pg.addColorStop(1, '#b96a63');
  circ(ctx, 452, 122, 46, null); ctx.fillStyle = pg; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(452, 122, 46, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(255,240,214,.5)'; ctx.fillRect(406, 104, 92, 10);
  ctx.fillStyle = 'rgba(150,80,80,.45)'; ctx.fillRect(406, 128, 92, 12);
  ell(ctx, 470, 140, 13, 7, 'rgba(255,220,190,.65)');
  ctx.restore();
  if (!alt.has('ring')) {
    ctx.save(); ctx.translate(452, 122); ctx.rotate(-0.32);
    ctx.beginPath(); ctx.ellipse(0, 0, 84, 21, 0, 0, Math.PI);
    ctx.strokeStyle = '#f2ddae'; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 84, 21, 0, 0, Math.PI);
    ctx.strokeStyle = 'rgba(160,120,70,.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  circ(ctx, 540, 196, 7, '#cfe0ff'); circ(ctx, 537, 193, 2.4, '#ffffff');

  // A little constellation; one star too many on the right.
  const con = [[128, 268], [168, 232], [212, 248], [238, 206], [282, 224]];
  ctx.strokeStyle = 'rgba(170,200,255,.55)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(con[0][0], con[0][1]);
  for (const [x, y] of con.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
  for (const [x, y] of con) { glow(ctx, x, y, 13, '#cfe0ff', 0.7); circ(ctx, x, y, 3.6, '#ffffff'); }
  if (alt.has('constellation')) {
    line(ctx, 212, 248, 196, 292, 'rgba(170,200,255,.55)', 1.8);
    glow(ctx, 196, 292, 15, '#ffe9b0', 0.85);
    sparkle(ctx, 196, 292, 9, '#ffe9b0');
  }

  // Mountains and pines.
  poly(ctx, [[0, 470], [90, 392], [180, 452], [270, 386], [370, 458], [470, 398], [596, 462], [596, 520], [0, 520]], '#1a2450');
  poly(ctx, [[90, 392], [112, 414], [90, 424], [70, 412]], 'rgba(230,240,255,.85)');
  poly(ctx, [[270, 386], [294, 410], [270, 420], [248, 408]], 'rgba(230,240,255,.85)');
  poly(ctx, [[470, 398], [490, 418], [470, 426], [452, 416]], 'rgba(230,240,255,.8)');
  pine(ctx, 36, 516, 0.95); pine(ctx, 566, 522, 1.05); pine(ctx, 520, 512, 0.75);

  // Terrace floor and railing.
  vGrad(ctx, 0, 506, W, 134, [[0, '#2c3560'], [1, '#1a2044']]);
  ctx.strokeStyle = 'rgba(160,180,230,.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(i * 96 - 30, 640); ctx.lineTo(i * 80 + 30, 508); ctx.stroke(); }
  for (const y of [540, 578, 618]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = '#121836'; ctx.fillRect(0, 486, W, 7);
  for (let x = 12; x < W; x += 34) ctx.fillRect(x, 486, 5, 34);

  /* Dome house on the left; its round window goes dark. */
  rr(ctx, 44, 404, 168, 104, 8); ctx.fillStyle = '#3a4478'; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(44, 404, 168, 12);
  ctx.beginPath(); ctx.arc(128, 406, 86, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#5b6db3'; ctx.fill();
  ctx.beginPath(); ctx.arc(128, 406, 86, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,26,60,.6)'; ctx.lineWidth = 3; ctx.stroke();
  for (const a of [Math.PI * 1.2, Math.PI * 1.42, Math.PI * 1.62, Math.PI * 1.82]) {
    line(ctx, 128, 406, 128 + Math.cos(a) * 86, 406 + Math.sin(a) * 86, 'rgba(30,38,84,.5)', 2.4);
  }
  rr(ctx, 112, 318, 32, 52, 12); ctx.fillStyle = '#141b40'; ctx.fill(); // dome slit
  line(ctx, 128, 318, 158, 282, '#c9a45c', 7);                            // peeking scope
  circ(ctx, 160, 280, 7, '#e8cf9e');
  rr(ctx, 106, 446, 44, 62, 18); ctx.fillStyle = '#2a3263'; ctx.fill();  // door
  circ(ctx, 140, 480, 3.6, '#f2c86b');
  const litWin = !alt.has('domewin');
  circ(ctx, 72, 446, 15, litWin ? '#ffd98a' : '#141b40');
  if (litWin) glow(ctx, 72, 446, 34, '#ffd98a', 0.55);
  ctx.beginPath(); ctx.arc(72, 446, 15, 0, Math.PI * 2);
  ctx.strokeStyle = '#8fa3d9'; ctx.lineWidth = 3.4; ctx.stroke();
  line(ctx, 72, 431, 72, 461, '#8fa3d9', 2.6); line(ctx, 57, 446, 87, 446, '#8fa3d9', 2.6);
  circ(ctx, 182, 446, 12, '#ffd98a'); glow(ctx, 182, 446, 26, '#ffd98a', 0.45);
  ctx.beginPath(); ctx.arc(182, 446, 12, 0, Math.PI * 2);
  ctx.strokeStyle = '#8fa3d9'; ctx.lineWidth = 3; ctx.stroke();

  /* Astronomer, telescope, chart table, owl. */
  person(ctx, 296, 478, 1.16, {
    cloth: '#4a3a72', hat: '#2c3560', hatStyle: 'cap',
    scarf: alt.has('scarf') ? '#f2c14e' : '#d94f5e', skin: '#c98a5e', hair: '#1e1626',
  });
  // Telescope on its tripod; brass turns teal.
  const tube = alt.has('telescope') ? '#2e8c8c' : '#c9963c';
  line(ctx, 398, 452, 368, 540, '#3a2c20', 6);
  line(ctx, 398, 452, 430, 540, '#3a2c20', 6);
  line(ctx, 398, 452, 398, 542, '#2c2118', 6);
  ctx.save(); ctx.translate(398, 436); ctx.rotate(-0.62);
  rr(ctx, -16, -74, 32, 104, 13); ctx.fillStyle = tube; ctx.fill();
  rr(ctx, -16, -74, 11, 104, 6); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
  rr(ctx, -19, -84, 38, 16, 6); ctx.fillStyle = '#5a4028'; ctx.fill();
  ell(ctx, 0, -84, 15, 5, '#bfe9ff');
  rr(ctx, -19, 16, 38, 12, 5); ctx.fillStyle = '#5a4028'; ctx.fill();
  rr(ctx, -7, 28, 14, 20, 5); ctx.fillStyle = '#3a2c20'; ctx.fill();
  ctx.restore();
  circ(ctx, 398, 452, 10, '#5a4028'); circ(ctx, 398, 452, 4.5, '#c9a45c');

  // Chart table: crescent moon sketch, or a star.
  ctx.fillStyle = '#4a3220'; ctx.fillRect(238, 548, 8, 46); ctx.fillRect(318, 548, 8, 46);
  rr(ctx, 226, 536, 112, 14, 5); ctx.fillStyle = '#6b4a2e'; ctx.fill();
  ctx.save(); ctx.translate(272, 528); ctx.rotate(-0.05);
  rr(ctx, -38, -14, 76, 26, 3); ctx.fillStyle = '#f4ecd8'; ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  if (alt.has('chart')) sparkle(ctx, -16, 0, 9, '#4a5aa8');
  else {
    circ(ctx, -16, 0, 9, '#4a5aa8');
    circ(ctx, -20, -3, 7.6, '#f4ecd8');
  }
  ctx.strokeStyle = 'rgba(90,90,140,.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(2, -7 + i * 7); ctx.lineTo(30, -7 + i * 7); ctx.stroke(); }
  ctx.restore();
  rr(ctx, 316, 516, 15, 20, 3); ctx.fillStyle = '#d94f5e'; ctx.fill();   // mug
  ctx.beginPath(); ctx.arc(333, 526, 5.5, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = '#d94f5e'; ctx.lineWidth = 3; ctx.stroke();

  if (!alt.has('owl')) owl(ctx, 524, 456, 1.05);
  lantern(ctx, 486, 572, 24, '#f2a03d');
  // Stack of star atlases.
  rr(ctx, 96, 592, 64, 13, 3); ctx.fillStyle = '#7a3b5e'; ctx.fill();
  rr(ctx, 102, 580, 54, 13, 3); ctx.fillStyle = '#2e6b7a'; ctx.fill();
  rr(ctx, 108, 568, 44, 13, 3); ctx.fillStyle = '#c9963c'; ctx.fill();
  glow(ctx, 300, 430, 280, '#7a9ae8', 0.12);
}

const observatory = {
  id: 'observatory', name: 'The Observatory Terrace', sub: 'One clear night, two skies',
  time: 180, hints: 3, paint: paintObservatory,
  diffs: [
    { id: 'comet', x: 166, y: 104, r: 46, label: 'the comet streaked away' },
    { id: 'ring', x: 452, y: 122, r: 56, label: 'the planet lost its ring' },
    { id: 'constellation', x: 196, y: 272, r: 38, label: 'a new star joined the constellation' },
    { id: 'domewin', x: 72, y: 446, r: 32, label: 'the dome window went dark' },
    { id: 'scarf', x: 296, y: 460, r: 34, label: 'the scarf changed colour' },
    { id: 'telescope', x: 380, y: 406, r: 46, label: 'the telescope turned teal' },
    { id: 'chart', x: 256, y: 528, r: 34, label: 'the chart sketch changed' },
    { id: 'owl', x: 524, y: 452, r: 40, label: 'the owl flew off' },
  ],
};

/* ------------------------------------------------------------------ */
/* Scene 3 — The Glasshouse Garden                                     */
/* ------------------------------------------------------------------ */
function paintGlasshouse(ctx, alt) {
  const W = SCENE_W, H = SCENE_H;
  const rng = mulberry32(3303);
  const bedFlowers = Array.from({ length: 34 }, () => [20 + rng() * (W - 40), 556 + rng() * 66, 6 + rng() * 6, rng()]);
  const leaves = Array.from({ length: 26 }, () => [rng() * W, 430 + rng() * 120, rng()]);

  vGrad(ctx, 0, 0, W, H, [[0, '#a8dcf0'], [0.45, '#d8f2dc'], [0.75, '#eef6d8'], [0.76, '#c98d5f'], [1, '#a06a42']]);
  // Sun and its rays through the glass.
  glow(ctx, 104, 92, 110, '#fff3b0', 0.85);
  circ(ctx, 104, 92, 34, '#ffdf6b');
  circ(ctx, 104, 92, 27, '#ffe98f');
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff7cf';
  poly(ctx, [[70, 110], [210, 470], [330, 470], [150, 96]], null); ctx.fill();
  poly(ctx, [[130, 120], [360, 470], [450, 470], [190, 104]], null); ctx.fill();
  ctx.restore();
  cloud(ctx, 330, 84, 0.9, 'rgba(255,255,255,.75)');
  cloud(ctx, 486, 140, 0.65, 'rgba(255,255,255,.65)');

  // A faint rainbow refracted in the panes; gone on the right.
  if (!alt.has('rainbow')) {
    const bands = ['rgba(240,110,110,.55)', 'rgba(245,180,90,.55)', 'rgba(250,230,130,.55)', 'rgba(140,220,160,.55)', 'rgba(130,180,240,.55)'];
    bands.forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(596, 210, 150 - i * 13, Math.PI * 0.92, Math.PI * 1.42);
      ctx.strokeStyle = c; ctx.lineWidth = 12; ctx.stroke();
    });
  }

  // Garden hills seen through the glass, then the glasshouse frame.
  ell(ctx, 90, 500, 260, 120, 'rgba(110,190,120,.55)');
  ell(ctx, 520, 510, 280, 130, 'rgba(90,175,110,.5)');
  ctx.strokeStyle = 'rgba(70,110,105,.55)'; ctx.lineWidth = 5;
  for (const x of [8, 118, 238, 358, 478, 588]) {
    ctx.beginPath(); ctx.moveTo(x, 640); ctx.lineTo(x, 150);
    ctx.quadraticCurveTo(x, 40, 298, 16); ctx.stroke();
  }
  for (const y of [150, 300, 448]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  for (const x of [63, 178, 298, 418, 533]) { ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x + 26, 180); ctx.stroke(); }

  // Hanging pots with trailing vines; the middle one is lifted away.
  const hangPot = (x, y) => {
    line(ctx, x, 0, x, y - 16, 'rgba(80,60,40,.8)', 2.4);
    pot(ctx, x - 26, y, 52, 40, '#b85c38');
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 9, y - 6);
      ctx.quadraticCurveTo(x + i * 16, y + 26, x + i * 12, y + 52 + Math.abs(i) * -6);
      ctx.strokeStyle = '#3e8c54'; ctx.lineWidth = 3; ctx.stroke();
      ell(ctx, x + i * 13, y + 30, 7, 4, '#57ab6e', i * 0.5);
      ell(ctx, x + i * 11, y + 50, 6, 3.6, '#2e7d4f', i * 0.4);
    }
    flower(ctx, x - 12, y - 14, 8, '#f28bb4');
    flower(ctx, x + 13, y - 12, 7, '#f7c948');
  };
  hangPot(172, 168);
  if (!alt.has('hangpot')) hangPot(298, 142);
  hangPot(424, 168);

  // Songbird on a branch; flown on the right.
  ctx.beginPath(); ctx.moveTo(-6, 262);
  ctx.quadraticCurveTo(80, 236, 168, 250);
  ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  for (const [lx, ly, r] of [[30, 238, -0.7], [66, 226, -0.3], [140, 232, 0.4], [162, 246, 0.8]]) {
    ell(ctx, lx, ly, 15, 7, '#4e9b47', r);
  }
  if (!alt.has('bird')) {
    bird(ctx, 104, 224, 1.15, '#7ab8e8', '#4a7fc9');
    line(ctx, 100, 236, 100, 246, '#e8a13c', 2.6);
    line(ctx, 110, 236, 110, 246, '#e8a13c', 2.6);
  }
  butterfly(ctx, 452, 252, 1.25, alt.has('butterfly') ? '#5b8dd9' : '#f28c3c');
  butterfly(ctx, 208, 330, 0.8, '#c96fb8');

  /* Fountain at the centre; one arc of water dries up. */
  ell(ctx, 298, 536, 118, 26, '#8fb6c9');
  ell(ctx, 298, 528, 118, 26, '#b9d9e8');
  ell(ctx, 298, 528, 100, 20, '#7fc4de');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    ell(ctx, 298 + Math.cos(a) * 108, 534 + Math.sin(a) * 22, 13, 8, '#a8c4d4');
  }
  rr(ctx, 288, 440, 20, 88, 8); ctx.fillStyle = '#9fc2d4'; ctx.fill();
  ell(ctx, 298, 446, 44, 12, '#b9d9e8');
  ell(ctx, 298, 442, 36, 9, '#7fc4de');
  circ(ctx, 298, 420, 11, '#9fc2d4');
  sparkle(ctx, 298, 404, 10, '#dff4ff');
  ctx.strokeStyle = 'rgba(190,235,255,.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const arc = (dir) => {
    ctx.beginPath();
    ctx.moveTo(298, 414);
    ctx.quadraticCurveTo(298 + dir * 52, 436, 298 + dir * 78, 516);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(298, 430);
    ctx.quadraticCurveTo(298 + dir * 34, 446, 298 + dir * 40, 500);
    ctx.stroke();
  };
  arc(-1);
  if (!alt.has('fountain')) arc(1);
  for (const [dx, dy] of [[-78, 520], [-40, 504], [40, 504], [78, 520], [0, 428]]) {
    circ(ctx, 298 + dx, dy, 3.4, 'rgba(220,245,255,.95)');
  }
  // A very pleased frog on the basin rim.
  ell(ctx, 214, 516, 15, 10, '#57ab6e');
  circ(ctx, 206, 506, 5.5, '#57ab6e'); circ(ctx, 220, 506, 5.5, '#57ab6e');
  circ(ctx, 206, 505, 2.4, '#20301f'); circ(ctx, 220, 505, 2.4, '#20301f');
  ctx.beginPath(); ctx.arc(213, 514, 6, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.strokeStyle = '#2e5d3a'; ctx.lineWidth = 2; ctx.stroke();

  /* Planting: monsteras, sunflower, flower beds, foreground pots. */
  bigLeaf(ctx, 66, 520, 1.5, -0.5, '#2e7d4f');
  bigLeaf(ctx, 96, 528, alt.has('leaf') ? 2.15 : 1.35, 0.12, '#35945e');
  bigLeaf(ctx, 40, 512, 1.15, -0.95, '#256b42');
  bigLeaf(ctx, 540, 524, 1.45, 0.5, '#2e7d4f');
  bigLeaf(ctx, 566, 514, 1.1, 0.95, '#256b42');
  for (const [x, y, t] of leaves) ell(ctx, x, y, 17, 8, t > 0.5 ? 'rgba(70,160,90,.5)' : 'rgba(46,125,79,.45)', t * 2 - 1);

  // Sunflower, head and all, missing on the right.
  ctx.beginPath(); ctx.moveTo(516, 540);
  ctx.quadraticCurveTo(508, 470, 516, 404);
  ctx.strokeStyle = '#3e8c54'; ctx.lineWidth = 7; ctx.stroke();
  ell(ctx, 498, 486, 20, 9, '#4e9b47', -0.6);
  ell(ctx, 534, 462, 18, 8, '#57ab6e', 0.55);
  if (!alt.has('sunflower')) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ell(ctx, 516 + Math.cos(a) * 30, 378 + Math.sin(a) * 30, 17, 8, '#f7b731', a);
    }
    circ(ctx, 516, 378, 25, '#7a4a22');
    circ(ctx, 508, 370, 3, '#5d3a18'); circ(ctx, 524, 376, 3, '#5d3a18');
    circ(ctx, 515, 388, 3, '#5d3a18'); circ(ctx, 526, 392, 2.6, '#5d3a18');
  }

  const petalColors = ['#f28bb4', '#f7c948', '#e95d4f', '#c99be8', '#ffffff'];
  for (const [x, y, s, t] of bedFlowers) {
    line(ctx, x, y + 16, x, y + 4, '#3e8c54', 2.6);
    flower(ctx, x, y, s, petalColors[Math.floor(t * petalColors.length) % petalColors.length]);
  }
  // Terracotta floor tiles.
  ctx.strokeStyle = 'rgba(120,70,40,.35)'; ctx.lineWidth = 3;
  for (const y of [566, 602]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  pot(ctx, 116, 566, 72, 58, '#c96f4a', alt.has('potstripe') ? null : '#f7ead2');
  flower(ctx, 138, 548, 11, '#e95d4f'); flower(ctx, 162, 540, 10, '#f28bb4');
  flower(ctx, 150, 560, 9, '#f7c948');
  bigLeaf(ctx, 128, 566, 0.62, -0.5, '#35945e');
  bigLeaf(ctx, 176, 566, 0.58, 0.5, '#2e7d4f');

  // Watering can changes colour.
  const can = alt.has('can') ? '#d94f3d' : '#2e8c8c';
  rr(ctx, 428, 552, 58, 44, 10); ctx.fillStyle = can; ctx.fill();
  poly(ctx, [[428, 562], [398, 538], [406, 528], [432, 550]], can);
  circ(ctx, 402, 532, 9, can);
  ctx.beginPath(); ctx.arc(457, 550, 19, Math.PI, Math.PI * 2);
  ctx.strokeStyle = can; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(492, 574, 13, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = can; ctx.lineWidth = 6; ctx.stroke();
  ell(ctx, 443, 566, 5, 12, 'rgba(255,255,255,.35)');
  glow(ctx, 298, 300, 300, '#fff2b8', 0.14);
}

const glasshouse = {
  id: 'glasshouse', name: 'The Glasshouse Garden', sub: 'Morning among the monsteras',
  time: 190, hints: 3, paint: paintGlasshouse,
  diffs: [
    { id: 'rainbow', x: 508, y: 96, r: 46, label: 'the rainbow faded' },
    { id: 'hangpot', x: 298, y: 156, r: 44, label: 'the middle hanging pot is gone' },
    { id: 'bird', x: 104, y: 222, r: 40, label: 'the songbird flew off' },
    { id: 'butterfly', x: 452, y: 252, r: 38, label: 'the butterfly changed colour' },
    { id: 'fountain', x: 352, y: 466, r: 42, label: 'one fountain arc dried up' },
    { id: 'leaf', x: 96, y: 446, r: 48, label: 'a monstera leaf grew' },
    { id: 'sunflower', x: 516, y: 378, r: 48, label: 'the sunflower head is missing' },
    { id: 'potstripe', x: 152, y: 592, r: 40, label: 'the pot lost its stripe' },
    { id: 'can', x: 452, y: 566, r: 44, label: 'the watering can turned red' },
  ],
};

/* ------------------------------------------------------------------ */
/* Scene 4 — The Harbour at Dawn                                       */
/* ------------------------------------------------------------------ */
function paintHarbour(ctx, alt) {
  const W = SCENE_W, H = SCENE_H;
  const rng = mulberry32(4404);
  const waves = Array.from({ length: 64 }, () => [rng() * W, 392 + rng() * 220, 12 + rng() * 26]);
  const shimmer = Array.from({ length: 40 }, () => [(rng() - 0.5) * 2, rng()]);

  vGrad(ctx, 0, 0, W, H, [[0, '#8d7fc9'], [0.34, '#e89bb0'], [0.56, '#f7c489'], [0.585, '#f9d9a0'], [0.6, '#3e7d96'], [1, '#1f4a66']]);
  // Low sun and pink clouds.
  glow(ctx, 190, 352, 130, '#ffdf9e', 0.8);
  circ(ctx, 190, 352, 42, '#ffe6ae');
  circ(ctx, 190, 352, 35, '#fff0c4');
  cloud(ctx, 96, 108, 1.0, 'rgba(255,214,224,.85)');
  cloud(ctx, 330, 74, 0.8, 'rgba(255,226,214,.8)');
  cloud(ctx, 470, 150, 0.62, 'rgba(255,214,224,.7)');
  cloud(ctx, 210, 196, 0.55, 'rgba(255,232,220,.65)');

  // Gulls; one is missing on the right.
  const gull = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y);
    ctx.quadraticCurveTo(x - 6 * s, y - 9 * s, x, y);
    ctx.quadraticCurveTo(x + 6 * s, y - 9 * s, x + 16 * s, y);
    ctx.strokeStyle = 'rgba(70,60,110,.85)'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round'; ctx.stroke();
  };
  gull(96, 176, 1); gull(262, 128, 0.8); gull(392, 210, 0.7);
  if (!alt.has('gull')) gull(150, 238, 1.15);
  bird(ctx, 528, 92, 0.9, '#ffffff', '#c9d4e8', -1);

  // Distant island with pines and a tiny hut.
  ell(ctx, 84, 378, 120, 26, '#5d6fa8');
  pine(ctx, 44, 372, 0.62, '#2c4a5e', '#38657a');
  pine(ctx, 78, 366, 0.8, '#2c4a5e', '#38657a');
  pine(ctx, 118, 374, 0.55, '#2c4a5e', '#38657a');
  rr(ctx, 138, 348, 30, 22, 3); ctx.fillStyle = '#f2e3c9'; ctx.fill();
  poly(ctx, [[134, 350], [153, 334], [172, 350]], '#b85c4a');
  circ(ctx, 153, 360, 4.5, '#ffd98a');

  // Sea sparkle and the sun's reflection path.
  for (const [x, y, w] of waves) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y - 4, x + w / 2, y);
    ctx.strokeStyle = 'rgba(200,240,255,.35)'; ctx.lineWidth = 2.6; ctx.stroke();
  }
  if (!alt.has('reflection')) {
    for (const [off, t] of shimmer) {
      const y = 392 + t * 210;
      const w = 16 + t * 54;
      ell(ctx, 190 + off * (10 + t * 42), y, w / 2, 3.2, `rgba(255,214,140,${0.75 - t * 0.45})`);
    }
  }

  /* Lighthouse on its rocks; beam and window are differences. */
  ell(ctx, 498, 452, 104, 34, '#4a4468');
  ell(ctx, 452, 438, 52, 24, '#5d5580');
  ell(ctx, 548, 440, 48, 22, '#3c3658');
  if (!alt.has('beam')) {
    const beam = ctx.createLinearGradient(492, 196, 250, 130);
    beam.addColorStop(0, 'rgba(255,240,190,.75)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    poly(ctx, [[492, 188], [246, 104], [262, 168], [492, 208]], null);
    ctx.fillStyle = beam; ctx.fill();
  }
  poly(ctx, [[466, 440], [474, 236], [518, 236], [528, 440]], '#f4efe4');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(466, 440); ctx.lineTo(474, 236); ctx.lineTo(518, 236); ctx.lineTo(528, 440);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(460, 268, 76, 34); ctx.fillRect(460, 336, 76, 36); ctx.fillRect(460, 404, 76, 36);
  ctx.fillStyle = 'rgba(90,60,90,.18)'; ctx.fillRect(500, 236, 30, 204);
  ctx.restore();
  rr(ctx, 488, 306, 17, 24, 8);
  ctx.fillStyle = alt.has('lampwin') ? '#3c3658' : '#ffd98a'; ctx.fill();
  if (!alt.has('lampwin')) glow(ctx, 496, 318, 26, '#ffd98a', 0.55);
  rr(ctx, 484, 392, 24, 48, 10); ctx.fillStyle = '#4a3a5e'; ctx.fill();
  circ(ctx, 502, 418, 3, '#f2c86b');
  rr(ctx, 466, 222, 60, 15, 5); ctx.fillStyle = '#3c3658'; ctx.fill();
  rr(ctx, 476, 188, 40, 36, 5); ctx.fillStyle = '#ffe9a8'; ctx.fill();
  glow(ctx, 496, 206, 52, '#ffedb8', 0.75);
  ctx.strokeStyle = '#3c3658'; ctx.lineWidth = 3.4;
  for (const x of [476, 489, 502, 516]) { ctx.beginPath(); ctx.moveTo(x, 188); ctx.lineTo(x, 224); ctx.stroke(); }
  poly(ctx, [[468, 190], [496, 162], [524, 190]], '#d94f3d');
  circ(ctx, 496, 160, 5, '#3c3658');

  /* Boats. */
  const sailboat = (x, y, s, sail, emblem) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    line(ctx, 0, -118, 0, 6, '#5a4028', 5);
    poly(ctx, [[4, -112], [4, -8], [58, -8]], sail);
    poly(ctx, [[-4, -100], [-4, -8], [-42, -8]], '#f7ead2');
    if (emblem) sparkle(ctx, 24, -52, 15, '#e8875a');
    poly(ctx, [[0, -118], [26, -110], [0, -101]], '#d94f5e');
    poly(ctx, [[-56, 2], [62, 2], [44, 30], [-38, 30]], '#8a4a34');
    ctx.fillStyle = '#6e3a28'; ctx.fillRect(-56, 2, 118, 7);
    circ(ctx, -22, 17, 5.5, '#f2e3c9'); circ(ctx, 2, 17, 5.5, '#f2e3c9'); circ(ctx, 26, 17, 5.5, '#f2e3c9');
    ell(ctx, 0, 38, 58, 7, 'rgba(255,255,255,.28)');
    ctx.restore();
  };
  sailboat(316, 486, 1.06, '#ffffff', !alt.has('sail'));
  // Little fishing boat; its flag changes colour.
  ctx.save(); ctx.translate(104, 512);
  line(ctx, 0, -64, 0, 4, '#5a4028', 4);
  poly(ctx, [[2, -60], [2, -6], [34, -6]], '#f2d8a8');
  poly(ctx, [[0, -64], [24, -57], [0, -49]], alt.has('flag') ? '#2e8c8c' : '#f2b04e');
  poly(ctx, [[-44, 0], [48, 0], [34, 24], [-30, 24]], '#2e6b7a');
  ctx.fillStyle = '#24555f'; ctx.fillRect(-44, 0, 92, 6);
  ell(ctx, 0, 31, 46, 6, 'rgba(255,255,255,.28)');
  ctx.restore();
  // Buoy bobbing nearby; repainted on the right.
  ell(ctx, 428, 540, 26, 6, 'rgba(255,255,255,.3)');
  poly(ctx, [[414, 538], [442, 538], [434, 508], [422, 508]], alt.has('buoy') ? '#f2c14e' : '#d94f3d');
  ctx.fillStyle = '#f7ead2'; ctx.fillRect(417, 522, 22, 7);
  circ(ctx, 428, 502, 6, alt.has('buoy') ? '#f2c14e' : '#d94f3d');

  /* Pier in the foreground. */
  poly(ctx, [[0, 640], [0, 584], [596, 556], [596, 640]], '#6e4a30');
  ctx.strokeStyle = 'rgba(50,32,18,.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(i * 74, 640); ctx.lineTo(i * 74 + 30, 566 - i * 1.2); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 606); ctx.lineTo(596, 582); ctx.stroke();
  for (const x of [40, 210, 380, 548]) {
    rr(ctx, x, 540 - x * 0.045, 13, 52, 5); ctx.fillStyle = '#54382a'; ctx.fill();
    ell(ctx, x + 6.5, 540 - x * 0.045, 8, 4, '#6e4a30');
  }
  // Fish crate: full, or the fish have slipped away.
  crate(ctx, 92, 588, 104, 44);
  if (!alt.has('fish')) {
    for (const [fx, fy, flip] of [[122, 584, 1], [156, 580, -1], [140, 594, 1]]) {
      ctx.save(); ctx.translate(fx, fy); ctx.scale(flip, 1);
      ell(ctx, 0, 0, 17, 7, '#a9c6d9');
      poly(ctx, [[-15, 0], [-26, -8], [-26, 8]], '#7fa8c4');
      circ(ctx, 10, -2, 2.2, '#26304a');
      ctx.restore();
    }
  }
  // Coiled rope, present or tidied away.
  if (!alt.has('rope')) {
    for (const [rx, ry] of [[38, 13], [30, 10], [21, 7]]) {
      ctx.beginPath(); ctx.ellipse(318, 600, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(352, 602);
    ctx.quadraticCurveTo(386, 592, 398, 606);
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 5; ctx.stroke();
  }
  barrel(ctx, 486, 560, 48, 62);
  if (alt.has('barrel')) barrel(ctx, 534, 566, 44, 56, '#7a4a2a');
  person(ctx, 398, 556, 1.02, { cloth: '#d97a3d', hat: '#f2c14e', skin: '#8a5a3c', hair: '#241a14' });
  line(ctx, 412, 544, 452, 496, '#5a4028', 3.4); // fishing rod
  line(ctx, 452, 496, 452, 542, 'rgba(255,255,255,.7)', 1.6);
  circ(ctx, 452, 544, 3.4, '#d94f5e');
  cat(ctx, 250, 586, 0.82, '#4a3a5e', -1);
  glow(ctx, 298, 330, 300, '#ffb37a', 0.13);
}

const harbour = {
  id: 'harbour', name: 'The Harbour at Dawn', sub: 'First light, last differences',
  time: 200, hints: 3, paint: paintHarbour,
  diffs: [
    { id: 'gull', x: 150, y: 238, r: 38, label: 'a gull is missing' },
    { id: 'beam', x: 372, y: 150, r: 52, label: 'the lighthouse beam went out' },
    { id: 'lampwin', x: 496, y: 318, r: 32, label: 'the lighthouse window went dark' },
    { id: 'sail', x: 342, y: 430, r: 44, label: 'the sail lost its star' },
    { id: 'flag', x: 114, y: 452, r: 34, label: 'the little flag changed colour' },
    { id: 'reflection', x: 190, y: 510, r: 50, label: 'the sun path on the water vanished' },
    { id: 'buoy', x: 428, y: 522, r: 38, label: 'the buoy was repainted' },
    { id: 'fish', x: 144, y: 584, r: 42, label: 'the fish slipped away' },
    { id: 'rope', x: 318, y: 600, r: 42, label: 'the rope coil was tidied away' },
    { id: 'barrel', x: 556, y: 592, r: 42, label: 'an extra barrel appeared' },
  ],
};

export const SCENES = [market, observatory, glasshouse, harbour];
