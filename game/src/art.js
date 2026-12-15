// Procedural picture-book painters for Twin Lanterns. Every scene is drawn
// from these primitives; there are no image assets anywhere in the game.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
export function circ(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
export function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
export function line(ctx, x1, y1, x2, y2, stroke, w = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
export function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
export function vGrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  return g;
}
/** Soft radial glow centred at x,y. */
export function glow(ctx, x, y, r, color, alpha = 0.55) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
/** Four-point sparkle star. */
export function sparkle(ctx, x, y, s, fill = '#fff7dd') {
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fillStyle = fill; ctx.fill();
}

/** A ribbed paper lantern with cap, tassel and warm halo. */
export function lantern(ctx, x, y, s, body, rib = 'rgba(90,20,10,.28)') {
  glow(ctx, x, y, s * 2.1, body, 0.34);
  const g = ctx.createRadialGradient(x - s * 0.3, y - s * 0.35, s * 0.15, x, y, s * 1.05);
  g.addColorStop(0, '#fff3cf'); g.addColorStop(0.35, body); g.addColorStop(1, body);
  ell(ctx, x, y, s * 0.82, s, null);
  ctx.fillStyle = g; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.82, s, 0, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = rib; ctx.lineWidth = Math.max(1, s * 0.045);
  for (const t of [-0.62, -0.34, 0, 0.34, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(t) * s * 0.82 + 1.5, s, 0, 0, Math.PI * 2);
    if (t === 0) { ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
    ctx.stroke();
  }
  ctx.restore();
  rr(ctx, x - s * 0.34, y - s - s * 0.16, s * 0.68, s * 0.2, 3);
  ctx.fillStyle = '#5a3418'; ctx.fill();
  rr(ctx, x - s * 0.34, y + s - s * 0.04, s * 0.68, s * 0.2, 3);
  ctx.fillStyle = '#5a3418'; ctx.fill();
  line(ctx, x, y + s + s * 0.16, x, y + s + s * 0.52, '#d9a441', Math.max(1.4, s * 0.07));
  for (let i = -2; i <= 2; i++) {
    line(ctx, x, y + s + s * 0.5, x + i * s * 0.09, y + s + s * 0.86, '#e8b64c', Math.max(1, s * 0.045));
  }
}

/** Catenary string of glowing bulbs between two points. */
export function bulbString(ctx, x1, y1, x2, y2, sag, n, colors) {
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2);
  ctx.strokeStyle = 'rgba(20,14,40,.75)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag * 2;
    const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    const c = colors[i % colors.length];
    line(ctx, bx, by, bx, by + 7, 'rgba(20,14,40,.8)', 2);
    glow(ctx, bx, by + 13, 17, c, 0.5);
    circ(ctx, bx, by + 13, 5.2, c);
    circ(ctx, bx - 1.6, by + 11, 1.7, 'rgba(255,255,255,.9)');
  }
}

/** Triangular bunting flags along a sagging rope. */
export function bunting(ctx, x1, y1, x2, y2, sag, n, colors, flagColorAt = null) {
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2);
  ctx.strokeStyle = 'rgba(30,20,50,.7)'; ctx.lineWidth = 2; ctx.stroke();
  const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag * 2;
  const pt = (t) => [
    (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2,
    (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2,
  ];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pt(i / n), [bx, by] = pt((i + 1) / n);
    const c = flagColorAt && flagColorAt(i) ? flagColorAt(i) : colors[i % colors.length];
    poly(ctx, [[ax, ay], [bx, by], [(ax + bx) / 2, Math.max(ay, by) + 26]], c);
  }
}

/** Sitting cat, storybook style. flip mirrors the tail. */
export function cat(ctx, x, y, s, body = '#2e2a4a', flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s);
  ctx.beginPath(); // tail
  ctx.moveTo(14, 2); ctx.quadraticCurveTo(34, 4, 32, -16);
  ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  ell(ctx, 0, -12, 17, 20, body);                       // body
  circ(ctx, 0, -38, 14.5, body);                        // head
  poly(ctx, [[-13, -46], [-10, -60], [-2, -50]], body); // ears
  poly(ctx, [[13, -46], [10, -60], [2, -50]], body);
  poly(ctx, [[-10.5, -49], [-9, -56], [-4.5, -50.5]], '#e88ca0');
  poly(ctx, [[10.5, -49], [9, -56], [4.5, -50.5]], '#e88ca0');
  ell(ctx, 0, -4, 9, 13, 'rgba(255,244,220,.85)');      // chest
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2;       // content closed eyes
  ctx.beginPath(); ctx.arc(-5.5, -39, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(5.5, -39, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  poly(ctx, [[-2, -33.5], [2, -33.5], [0, -31]], '#e88ca0'); // nose
  ell(ctx, -9, 7, 7, 3.6, body); ell(ctx, 9, 7, 7, 3.6, body); // paws
  ctx.restore();
}

/** Round-cheeked little person with a hat; opts tune the outfit. */
export function person(ctx, x, y, s, o = {}) {
  const skin = o.skin ?? '#f2c49b', cloth = o.cloth ?? '#3f7d8c';
  const hat = o.hat ?? '#d95f4b', hair = o.hair ?? '#3a2a20';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ell(ctx, 0, 46, 20, 5, 'rgba(0,0,0,.22)');
  rr(ctx, -11, 28, 9, 16, 4); ctx.fillStyle = '#3c3658'; ctx.fill();     // legs
  rr(ctx, 2, 28, 9, 16, 4); ctx.fillStyle = '#3c3658'; ctx.fill();
  ell(ctx, -7, 45, 7, 3.4, '#2b2038'); ell(ctx, 7, 45, 7, 3.4, '#2b2038'); // shoes
  rr(ctx, -15, -6, 30, 40, 11); ctx.fillStyle = cloth; ctx.fill();      // coat
  if (o.apron) { rr(ctx, -10, 2, 20, 30, 6); ctx.fillStyle = o.apron; ctx.fill(); }
  if (o.scarf) {
    rr(ctx, -12, -14, 24, 9, 4.5); ctx.fillStyle = o.scarf; ctx.fill();
    rr(ctx, 5, -7, 8, 20, 3.5); ctx.fillStyle = o.scarf; ctx.fill();
  }
  circ(ctx, 0, -24, 15, skin);                                          // head
  ctx.beginPath(); ctx.arc(0, -27, 15, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fillStyle = hair; ctx.fill();                                     // hair cap
  if (o.hatStyle === 'cap') {
    ctx.beginPath(); ctx.arc(0, -29, 15.5, Math.PI, Math.PI * 2);
    ctx.fillStyle = hat; ctx.fill();
    ell(ctx, 13, -29, 11, 3.4, hat);
  } else if (o.hatStyle !== 'none') {
    ell(ctx, 0, -36, 23, 5.5, hat);                                     // brim
    rr(ctx, -12, -52, 24, 17, 7); ctx.fillStyle = hat; ctx.fill();      // crown
    rr(ctx, -12, -41, 24, 5, 2); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
  }
  circ(ctx, -5.5, -23, 1.9, '#2b2030'); circ(ctx, 5.5, -23, 1.9, '#2b2030');
  ctx.beginPath(); ctx.arc(0, -18.5, 4.6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#8a4b3a'; ctx.lineWidth = 1.8; ctx.stroke();
  ell(ctx, -10, -18, 3.6, 2.4, 'rgba(240,130,130,.55)');
  ell(ctx, 10, -18, 3.6, 2.4, 'rgba(240,130,130,.55)');
  ctx.restore();
}

/** Wooden crate with slats; optionally filled with round produce. */
export function crate(ctx, x, y, w, h, fill = null) {
  if (fill) {
    for (let i = 0; i < fill.n; i++) {
      const fx = x + 12 + (i % 4) * ((w - 24) / 3);
      const fy = y - 4 - Math.floor(i / 4) * 15;
      circ(ctx, fx, fy, 10.5, fill.color);
      circ(ctx, fx - 3.4, fy - 3.6, 3, 'rgba(255,255,255,.5)');
      if (fill.leaf) ell(ctx, fx + 3, fy - 10, 5, 2.6, '#4e9b47', -0.6);
    }
  }
  rr(ctx, x, y, w, h, 4); ctx.fillStyle = '#9a6a3d'; ctx.fill();
  ctx.strokeStyle = 'rgba(70,42,18,.65)'; ctx.lineWidth = 2.4;
  for (const t of [0.02, 0.36, 0.68, 0.97]) {
    ctx.beginPath(); ctx.moveTo(x + 3, y + h * t); ctx.lineTo(x + w - 3, y + h * t); ctx.stroke();
  }
  line(ctx, x + 4, y + 3, x + 4, y + h - 3, 'rgba(70,42,18,.65)', 3);
  line(ctx, x + w - 4, y + 3, x + w - 4, y + h - 3, 'rgba(70,42,18,.65)', 3);
}

export function barrel(ctx, x, y, w, h, wood = '#8a5c33') {
  ctx.beginPath();
  ctx.moveTo(x + w * 0.14, y);
  ctx.quadraticCurveTo(x - w * 0.06, y + h / 2, x + w * 0.14, y + h);
  ctx.lineTo(x + w * 0.86, y + h);
  ctx.quadraticCurveTo(x + w * 1.06, y + h / 2, x + w * 0.86, y);
  ctx.closePath(); ctx.fillStyle = wood; ctx.fill();
  ell(ctx, x + w / 2, y + 2, w * 0.36, 6, '#a9764a');
  ctx.strokeStyle = 'rgba(50,32,16,.8)'; ctx.lineWidth = 4;
  for (const t of [0.18, 0.82]) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.02, y + h * t);
    ctx.quadraticCurveTo(x + w / 2, y + h * t + 7, x + w * 0.98, y + h * t);
    ctx.stroke();
  }
}

export function pine(ctx, x, y, s, dark = '#173d33', light = '#256b52') {
  rr(ctx, x - 3 * s, y - 16 * s, 6 * s, 18 * s, 2); ctx.fillStyle = '#4a3220'; ctx.fill();
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s, top = y - (86 - i * 22) * s, bot = y - (34 - i * 16) * s;
    poly(ctx, [[x - w, bot], [x + w, bot], [x, top]], i % 2 ? light : dark);
  }
}

export function cloud(ctx, x, y, s, fill = 'rgba(255,255,255,.85)') {
  ell(ctx, x, y, 34 * s, 15 * s, fill);
  ell(ctx, x - 24 * s, y + 5 * s, 22 * s, 11 * s, fill);
  ell(ctx, x + 25 * s, y + 5 * s, 24 * s, 12 * s, fill);
  ell(ctx, x + 2 * s, y - 10 * s, 22 * s, 14 * s, fill);
}

/** Broad monstera-ish leaf on a stem. */
export function bigLeaf(ctx, x, y, s, rot, color = '#2e7d4f') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-26, -14, -30, -46, 0, -62);
  ctx.bezierCurveTo(30, -46, 26, -14, 0, 0);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(18,60,34,.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -58); ctx.stroke();
  for (const t of [0.3, 0.55, 0.78]) {
    ctx.beginPath(); ctx.moveTo(0, -62 * t);
    ctx.quadraticCurveTo(-13, -62 * t - 4, -21, -62 * t - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -62 * t);
    ctx.quadraticCurveTo(13, -62 * t - 4, 21, -62 * t - 12); ctx.stroke();
  }
  ctx.restore();
}

export function flower(ctx, x, y, s, petal, centre = '#f7c948') {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(ctx, x + Math.cos(a) * s * 0.72, y + Math.sin(a) * s * 0.72, s * 0.62, s * 0.4, petal, a);
  }
  circ(ctx, x, y, s * 0.42, centre);
  circ(ctx, x - s * 0.13, y - s * 0.13, s * 0.13, 'rgba(255,255,255,.65)');
}

export function butterfly(ctx, x, y, s, wing, spot = '#fff3cf') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ell(ctx, -11, -7, 12, 8, wing, -0.55); ell(ctx, 11, -7, 12, 8, wing, 0.55);
  ell(ctx, -9, 6, 9.5, 6.5, wing, 0.5); ell(ctx, 9, 6, 9.5, 6.5, wing, -0.5);
  circ(ctx, -12, -8, 2.6, spot); circ(ctx, 12, -8, 2.6, spot);
  ell(ctx, 0, 0, 3, 11, '#33304d');
  circ(ctx, 0, -12, 3.6, '#33304d');
  ctx.strokeStyle = '#33304d'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(-7, -22, -11, -21); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(7, -22, 11, -21); ctx.stroke();
  ctx.restore();
}

/** Little songbird / gull: body, wing, beak, tail. */
export function bird(ctx, x, y, s, body = '#f4f6fb', wing = '#b9c6dd', flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s);
  poly(ctx, [[-12, 2], [-26, -4], [-24, 7]], wing);
  ell(ctx, 0, 0, 16, 10.5, body, -0.15);
  circ(ctx, 13, -7, 7.5, body);
  poly(ctx, [[19, -8], [29, -5.5], [19, -3.5]], '#f0a13c');
  circ(ctx, 15, -8.5, 1.7, '#26304a');
  ell(ctx, -2, -1, 10, 5.6, wing, -0.35);
  ctx.restore();
}

export function owl(ctx, x, y, s, body = '#7a5a8c') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ell(ctx, 0, 0, 15, 19, body);
  poly(ctx, [[-13, -14], [-9, -25], [-3, -16]], body);
  poly(ctx, [[13, -14], [9, -25], [3, -16]], body);
  ell(ctx, 0, 7, 9.5, 12, '#e9dcf5');
  circ(ctx, -6, -8, 6.4, '#fff8ea'); circ(ctx, 6, -8, 6.4, '#fff8ea');
  circ(ctx, -6, -8, 3.1, '#2b2038'); circ(ctx, 6, -8, 3.1, '#2b2038');
  circ(ctx, -7, -9.4, 1.1, '#fff'); circ(ctx, 5, -9.4, 1.1, '#fff');
  poly(ctx, [[-2.6, -2.5], [2.6, -2.5], [0, 1.6]], '#f0a13c');
  ell(ctx, -13, 3, 5, 11, 'rgba(0,0,0,.18)', 0.25);
  ell(ctx, 13, 3, 5, 11, 'rgba(0,0,0,.18)', -0.25);
  ctx.restore();
}

export function pot(ctx, x, y, w, h, color = '#c96f4a', stripe = null) {
  poly(ctx, [[x, y], [x + w, y], [x + w * 0.84, y + h], [x + w * 0.16, y + h]], color);
  rr(ctx, x - 3, y - 9, w + 6, 12, 4); ctx.fillStyle = color; ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(x - 3, y + 1, w + 6, 3);
  if (stripe) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w * 0.84, y + h); ctx.lineTo(x + w * 0.16, y + h);
    ctx.closePath(); ctx.clip();
    ctx.fillStyle = stripe; ctx.fillRect(x, y + h * 0.42, w, h * 0.2);
    ctx.restore();
  }
}

/** Striped market awning with scalloped edge. */
export function awning(ctx, x, y, w, h, c1, c2) {
  const n = 7, sw = w / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 ? c2 : c1;
    ctx.beginPath();
    ctx.moveTo(x + i * sw + (i === 0 ? 6 : 0), y);
    ctx.lineTo(x + (i + 1) * sw - (i === n - 1 ? 6 : 0), y);
    ctx.lineTo(x + (i + 1) * sw, y + h);
    ctx.lineTo(x + i * sw, y + h);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x + i * sw + sw / 2, y + h, sw / 2, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(x, y + h + sw / 2 - 3, w, 5);
}
