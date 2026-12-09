// Dessins du Rafiot (canvas + SVG), style cartoon à contours épais
export const INK = '#2b1d3a';

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function stroke(c, w) { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }

// ---------- Ciel ----------
export function makeCloudSprite(w, h, seed, tint) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const r = rng(seed);
  const n = 6;
  const puffs = [];
  for (let i = 0; i < n; i++) puffs.push([w * (0.18 + 0.64 * i / (n - 1)), h * (0.55 + (r() - 0.5) * 0.2), h * (0.22 + r() * 0.2)]);
  c.fillStyle = tint || 'rgba(255,255,255,0.9)';
  puffs.forEach(([x, y, rr]) => { c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); });
  c.fillRect(w * 0.18, h * 0.55, w * 0.64, h * 0.3);
  return cv;
}

// ---------- Bateau (vu de l'arrière) ----------
export function drawShip(c, x, y, w, tilt, t, opts = {}) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt * 0.35);
  const lw = Math.max(2, w * 0.035);
  // ballon
  const by = -w * 0.62, rx = w * 0.42, ry = w * 0.36;
  c.strokeStyle = INK; c.lineWidth = lw * 0.6;
  c.beginPath(); c.moveTo(-w * 0.3, -w * 0.08); c.lineTo(-rx * 0.7, by + ry * 0.6); c.moveTo(w * 0.3, -w * 0.08); c.lineTo(rx * 0.7, by + ry * 0.6); c.stroke();
  c.beginPath(); c.ellipse(0, by, rx, ry, 0, 0, 7); c.fillStyle = opts.balloon || '#ffcf3f'; c.fill();
  c.save(); c.clip();
  c.fillStyle = '#ff7a59';
  for (const k of [-0.55, 0.15]) { c.beginPath(); c.ellipse(rx * k + rx * 0.2, by, rx * 0.18, ry * 1.1, 0, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-rx * 0.35, by - ry * 0.35, rx * 0.25, ry * 0.18, -0.5, 0, 7); c.fill();
  c.restore();
  c.beginPath(); c.ellipse(0, by, rx, ry, 0, 0, 7); stroke(c, lw);
  // coque
  c.beginPath();
  c.moveTo(-w * 0.5, -w * 0.1);
  c.lineTo(w * 0.5, -w * 0.1);
  c.quadraticCurveTo(w * 0.44, w * 0.22, w * 0.2, w * 0.25);
  c.lineTo(-w * 0.2, w * 0.25);
  c.quadraticCurveTo(-w * 0.44, w * 0.22, -w * 0.5, -w * 0.1);
  c.closePath();
  c.fillStyle = '#b5733f'; c.fill();
  c.save(); c.clip();
  c.strokeStyle = '#7a4521'; c.lineWidth = lw * 0.5;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-w * 0.6, -w * 0.1 + i * w * 0.085); c.lineTo(w * 0.6, -w * 0.1 + i * w * 0.085); c.stroke(); }
  c.fillStyle = '#d9955a'; c.fillRect(-w * 0.6, -w * 0.1, w * 1.2, w * 0.05);
  c.restore();
  c.beginPath();
  c.moveTo(-w * 0.5, -w * 0.1); c.lineTo(w * 0.5, -w * 0.1);
  c.quadraticCurveTo(w * 0.44, w * 0.22, w * 0.2, w * 0.25); c.lineTo(-w * 0.2, w * 0.25);
  c.quadraticCurveTo(-w * 0.44, w * 0.22, -w * 0.5, -w * 0.1); c.closePath(); stroke(c, lw);
  // hélice
  c.save(); c.translate(0, w * 0.08);
  c.fillStyle = '#e8e3f0';
  const sp = t * (opts.spin || 12);
  for (let i = 0; i < 3; i++) { c.save(); c.rotate(sp + i * 2.094); c.beginPath(); c.ellipse(0, -w * 0.09, w * 0.035, w * 0.09, 0, 0, 7); c.fill(); stroke(c, lw * 0.5); c.restore(); }
  c.beginPath(); c.arc(0, 0, w * 0.03, 0, 7); c.fillStyle = '#ff7a59'; c.fill(); stroke(c, lw * 0.5);
  c.restore();
  // fanion
  c.beginPath(); c.moveTo(0, by - ry); c.lineTo(0, by - ry - w * 0.18); stroke(c, lw * 0.6);
  c.beginPath(); c.moveTo(0, by - ry - w * 0.18); c.lineTo(w * 0.16 + Math.sin(t * 8) * w * 0.02, by - ry - w * 0.14); c.lineTo(0, by - ry - w * 0.1); c.closePath();
  c.fillStyle = '#4ecdc4'; c.fill(); stroke(c, lw * 0.5);
  if (opts.flash) { c.globalAlpha = 0.5; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, by, rx, ry, 0, 0, 7); c.fill(); }
  c.restore();
}

// ---------- Dangers ----------
export function drawRock(c, x, y, r, seed, t) {
  const rr = rng(seed);
  const pts = [];
  const n = 8;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const k = 0.78 + rr() * 0.3; pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k * 0.85]); }
  c.save(); c.translate(x, y + Math.sin(t * 2 + seed) * r * 0.06);
  // racines
  c.strokeStyle = '#6b4f3a'; c.lineWidth = Math.max(1.5, r * 0.06);
  for (let i = 0; i < 3; i++) { c.beginPath(); const sx = (i - 1) * r * 0.4; c.moveTo(sx, r * 0.5); c.quadraticCurveTo(sx + r * 0.15, r * 0.9, sx - r * 0.05, r * (1.05 + i * 0.1)); c.stroke(); }
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  c.fillStyle = '#9a8aa6'; c.fill();
  c.save(); c.clip();
  c.fillStyle = '#7d6c8c'; c.beginPath(); c.ellipse(r * 0.25, r * 0.45, r * 0.9, r * 0.5, 0, 0, 7); c.fill();
  c.fillStyle = '#7bc96f'; c.beginPath(); c.ellipse(0, -r * 0.75, r * 1.2, r * 0.45, 0, 0, 7); c.fill();
  c.restore();
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  stroke(c, Math.max(2, r * 0.09));
  c.restore();
}

export function drawGull(c, x, y, s, t, ph) {
  const f = Math.sin(t * 12 + ph) * 0.5;
  c.save(); c.translate(x, y);
  c.beginPath();
  c.moveTo(-s, -s * 0.2 - f * s * 0.6);
  c.quadraticCurveTo(-s * 0.5, -s * 0.7 - f * s * 0.4, 0, 0);
  c.quadraticCurveTo(s * 0.5, -s * 0.7 - f * s * 0.4, s, -s * 0.2 - f * s * 0.6);
  c.quadraticCurveTo(s * 0.5, -s * 0.25, 0, s * 0.25);
  c.quadraticCurveTo(-s * 0.5, -s * 0.25, -s, -s * 0.2 - f * s * 0.6);
  c.fillStyle = '#fff'; c.fill(); stroke(c, Math.max(1.5, s * 0.14));
  c.beginPath(); c.moveTo(-s * 0.08, s * 0.15); c.lineTo(0, s * 0.42); c.lineTo(s * 0.08, s * 0.15); c.fillStyle = '#ffb347'; c.fill(); stroke(c, s * 0.08);
  c.beginPath(); c.arc(-s * 0.12, s * 0.02, s * 0.06, 0, 7); c.arc(s * 0.12, s * 0.02, s * 0.06, 0, 7); c.fillStyle = INK; c.fill();
  c.restore();
}

export function drawStorm(c, x, y, r, t, flash) {
  c.save(); c.translate(x, y);
  const puffs = [[-0.6, 0.1, 0.45], [-0.2, -0.2, 0.55], [0.3, -0.15, 0.5], [0.65, 0.12, 0.4], [0, 0.2, 0.5]];
  c.fillStyle = flash ? '#cfc2ff' : '#5a4a78';
  c.beginPath(); puffs.forEach(([px, py, pr]) => { c.moveTo(px * r + pr * r, py * r); c.arc(px * r, py * r, pr * r, 0, 7); }); c.fill();
  c.strokeStyle = INK; c.lineWidth = Math.max(2, r * 0.07);
  puffs.forEach(([px, py, pr]) => { c.beginPath(); c.arc(px * r, py * r, pr * r, Math.PI * 0.95, Math.PI * 2.05); c.stroke(); });
  c.beginPath(); c.moveTo(-r, r * 0.45); c.lineTo(r, r * 0.45); c.stroke();
  // yeux grognons
  c.fillStyle = '#fff25c';
  c.beginPath(); c.ellipse(-r * 0.22, 0, r * 0.09, r * 0.06, 0.4, 0, 7); c.ellipse(r * 0.22, 0, r * 0.09, r * 0.06, -0.4, 0, 7); c.fill();
  // gouttes
  c.strokeStyle = 'rgba(160,190,255,0.8)'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const gx = (i / 5 - 0.5) * r * 1.6; const gy = r * 0.55 + ((t * 120 + i * 37) % (r * 0.8)); c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy + 8); c.stroke(); }
  c.restore();
}

export function drawBolt(c, x1, y1, x2, y2, seed) {
  const r = rng(seed);
  c.save();
  c.beginPath(); c.moveTo(x1, y1);
  const n = 6;
  for (let i = 1; i < n; i++) { const k = i / n; c.lineTo(x1 + (x2 - x1) * k + (r() - 0.5) * 30, y1 + (y2 - y1) * k); }
  c.lineTo(x2, y2);
  c.strokeStyle = '#fff25c'; c.lineWidth = 7; c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
  c.restore();
}

export function drawWhale(c, x, y, w, t) {
  c.save(); c.translate(x, y);
  const lw = Math.max(2, w * 0.025);
  c.rotate(Math.sin(t * 1.5) * 0.04);
  // queue
  c.beginPath(); c.moveTo(w * 0.38, 0); c.quadraticCurveTo(w * 0.55, -w * 0.05, w * 0.6, -w * 0.2); c.quadraticCurveTo(w * 0.52, -w * 0.02, w * 0.62, w * 0.1); c.quadraticCurveTo(w * 0.5, w * 0.05, w * 0.38, w * 0.06);
  c.fillStyle = '#3f6fc4'; c.fill(); stroke(c, lw);
  c.beginPath(); c.ellipse(0, 0, w * 0.42, w * 0.2, 0, 0, 7); c.fillStyle = '#4d7fd1'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#cfe3ff'; c.beginPath(); c.ellipse(-w * 0.05, w * 0.16, w * 0.4, w * 0.12, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(43,29,58,0.3)'; c.lineWidth = lw * 0.6;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-w * 0.3 + i * w * 0.08, w * 0.06); c.lineTo(-w * 0.28 + i * w * 0.08, w * 0.2); c.stroke(); }
  c.restore();
  c.beginPath(); c.ellipse(0, 0, w * 0.42, w * 0.2, 0, 0, 7); stroke(c, lw);
  // nageoire
  c.beginPath(); c.moveTo(-w * 0.05, w * 0.08); c.quadraticCurveTo(w * 0.05, w * 0.25 + Math.sin(t * 3) * w * 0.03, w * 0.12, w * 0.12); c.fillStyle = '#3f6fc4'; c.fill(); stroke(c, lw);
  // oeil et sourire
  c.beginPath(); c.arc(-w * 0.26, -w * 0.03, w * 0.035, 0, 7); c.fillStyle = '#fff'; c.fill(); stroke(c, lw * 0.6);
  c.beginPath(); c.arc(-w * 0.265, -w * 0.025, w * 0.016, 0, 7); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(-w * 0.3, w * 0.03, w * 0.06, 0.2, 1.4); stroke(c, lw * 0.7);
  // jet
  const jy = -w * 0.2;
  c.fillStyle = 'rgba(200,230,255,0.9)';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-w * 0.1 + (i - 1) * w * 0.05, jy - w * 0.06 - Math.abs(Math.sin(t * 4 + i)) * w * 0.05, w * 0.035, 0, 7); c.fill(); }
  c.restore();
}

export function drawCrate(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2 + x) * 0.15);
  const lw = Math.max(2, s * 0.09);
  c.fillStyle = '#c98b4b'; c.fillRect(-s / 2, -s / 2, s, s);
  c.strokeStyle = '#8a5a2b'; c.lineWidth = lw * 0.7;
  c.beginPath(); c.moveTo(-s / 2, -s / 2); c.lineTo(s / 2, s / 2); c.moveTo(-s / 2, 0); c.lineTo(s / 2, 0); c.stroke();
  c.strokeStyle = INK; c.lineWidth = lw; c.strokeRect(-s / 2, -s / 2, s, s);
  c.fillStyle = '#c9c9d6';
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { c.beginPath(); c.arc(a * s * 0.36, b * s * 0.36, s * 0.07, 0, 7); c.fill(); });
  // ballon
  c.beginPath(); c.moveTo(0, -s / 2); c.lineTo(0, -s * 0.9); stroke(c, lw * 0.5);
  c.beginPath(); c.arc(0, -s * 1.05, s * 0.2, 0, 7); c.fillStyle = '#ff7a59'; c.fill(); stroke(c, lw * 0.6);
  c.restore();
}

export function drawBomb(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.rotate(t * 3);
  c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.55, 0, 0, 7); c.fillStyle = '#f4efe1'; c.fill();
  c.fillStyle = '#9b8e7a';
  [[-0.15, -0.2], [0.18, 0.05], [-0.05, 0.3], [0.1, -0.35]].forEach(([a, b]) => { c.beginPath(); c.arc(a * s, b * s, s * 0.06, 0, 7); c.fill(); });
  c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.55, 0, 0, 7); stroke(c, Math.max(2, s * 0.08));
  c.restore();
  c.beginPath(); c.arc(x, y - s * 0.62, s * 0.1, 0, 7); c.fillStyle = (Math.floor(t * 8) % 2) ? '#ff3b3b' : '#ffd23f'; c.fill();
}

export function drawBoss(c, x, y, s, t, hp, hit) {
  c.save(); c.translate(x, y);
  const f = Math.sin(t * 7) * 0.4;
  const lw = Math.max(2.5, s * 0.03);
  // ailes
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(k * s * 0.2, 0);
    c.quadraticCurveTo(k * s * 0.6, -s * 0.35 - f * s * 0.3, k * s * 0.95, -s * 0.1 - f * s * 0.4);
    c.quadraticCurveTo(k * s * 0.6, s * 0.05, k * s * 0.2, s * 0.15);
    c.fillStyle = '#e9edf5'; c.fill(); stroke(c, lw);
    c.beginPath(); c.moveTo(k * s * 0.8, -s * 0.12 - f * s * 0.38); c.lineTo(k * s * 0.95, -s * 0.1 - f * s * 0.4); c.strokeStyle = INK; c.lineWidth = lw * 2; c.stroke();
  }
  c.beginPath(); c.ellipse(0, 0, s * 0.25, s * 0.3, 0, 0, 7); c.fillStyle = hit ? '#ffb3b3' : '#fff'; c.fill(); stroke(c, lw);
  // casquette
  c.beginPath(); c.ellipse(0, -s * 0.24, s * 0.2, s * 0.08, 0, Math.PI, 0); c.fillStyle = '#28306b'; c.fill(); stroke(c, lw);
  c.fillStyle = '#28306b'; c.fillRect(-s * 0.22, -s * 0.25, s * 0.44, s * 0.05); c.strokeStyle = INK; c.lineWidth = lw; c.strokeRect(-s * 0.22, -s * 0.25, s * 0.44, s * 0.05);
  c.beginPath(); c.arc(0, -s * 0.3, s * 0.035, 0, 7); c.fillStyle = '#ffd23f'; c.fill();
  // yeux fâchés
  c.fillStyle = INK;
  c.beginPath(); c.arc(-s * 0.08, -s * 0.1, s * 0.03, 0, 7); c.arc(s * 0.08, -s * 0.1, s * 0.03, 0, 7); c.fill();
  c.lineWidth = lw; c.beginPath(); c.moveTo(-s * 0.14, -s * 0.17); c.lineTo(-s * 0.03, -s * 0.13); c.moveTo(s * 0.14, -s * 0.17); c.lineTo(s * 0.03, -s * 0.13); c.stroke();
  c.beginPath(); c.moveTo(-s * 0.06, -s * 0.04); c.lineTo(0, s * 0.1); c.lineTo(s * 0.06, -s * 0.04); c.fillStyle = '#ffb347'; c.fill(); stroke(c, lw * 0.7);
  c.restore();
  // jauge
  const bw = s * 0.8;
  c.fillStyle = 'rgba(43,29,58,0.6)'; c.fillRect(x - bw / 2, y - s * 0.5, bw, 8);
  c.fillStyle = '#ff5d5d'; c.fillRect(x - bw / 2, y - s * 0.5, bw * Math.max(0, hp) / 10, 8);
}

// ---------- Cale (vue du Mécano) ----------
export function hullPath(c, W, H) {
  c.beginPath();
  c.moveTo(W * 0.05, H * 0.15);
  c.lineTo(W * 0.05, H * 0.68);
  c.bezierCurveTo(W * 0.06, H * 0.9, W * 0.3, H * 0.975, W * 0.5, H * 0.975);
  c.bezierCurveTo(W * 0.7, H * 0.975, W * 0.94, H * 0.9, W * 0.95, H * 0.68);
  c.lineTo(W * 0.95, H * 0.15);
  c.closePath();
}

export function drawInteriorBg(c, W, H) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#4a2f22'); g.addColorStop(1, '#2c1a12');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  hullPath(c, W, H);
  c.fillStyle = '#8a5a3b'; c.fill();
  c.save(); hullPath(c, W, H); c.clip();
  c.strokeStyle = '#6e4529'; c.lineWidth = 2;
  for (let y = H * 0.15; y < H; y += H * 0.055) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.fillStyle = '#7a4c30';
  for (let y = H * 0.15, i = 0; y < H; y += H * 0.055, i++) for (let x = (i % 2) * W * 0.12; x < W; x += W * 0.24) c.fillRect(x, y, 3, H * 0.055);
  // côtes du navire
  c.strokeStyle = '#5c3820'; c.lineWidth = W * 0.025;
  for (const k of [0.3, 0.7]) { c.beginPath(); c.moveTo(W * k, H * 0.15); c.lineTo(W * k, H * 0.98); c.stroke(); }
  c.restore();
  // pont
  c.fillStyle = '#b5733f'; c.fillRect(0, H * 0.1, W, H * 0.055);
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-2, H * 0.1, W + 4, H * 0.055);
  hullPath(c, W, H); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
}

export function drawWater(c, W, H, level, t) {
  if (level <= 0.001) return;
  const top = H * 0.975 - level * (H * 0.975 - H * 0.155);
  c.save(); hullPath(c, W, H); c.clip();
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 10) c.lineTo(x, top + Math.sin(x * 0.04 + t * 3) * 5);
  c.lineTo(W, H); c.closePath();
  c.fillStyle = 'rgba(64,156,230,0.62)'; c.fill();
  c.strokeStyle = 'rgba(220,240,255,0.9)'; c.lineWidth = 3;
  c.beginPath(); for (let x = 0; x <= W; x += 10) { const y = top + Math.sin(x * 0.04 + t * 3) * 5; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  c.restore();
}

export function drawLeak(c, x, y, s, side, t, prog) {
  c.save(); c.translate(x, y);
  c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-s * 0.3, -s * 0.3); c.lineTo(-s * 0.05, -s * 0.05); c.lineTo(-s * 0.2, s * 0.1); c.lineTo(s * 0.1, s * 0.3); c.moveTo(-s * 0.05, -s * 0.05); c.lineTo(s * 0.25, -s * 0.2); c.stroke();
  c.beginPath(); c.arc(0, 0, s * 0.12, 0, 7); c.fillStyle = '#1a0f0a'; c.fill();
  // jet d'eau vers l'intérieur
  const dir = side === 'L' ? 1 : side === 'R' ? -1 : 0;
  c.strokeStyle = 'rgba(120,200,255,0.9)'; c.lineWidth = s * 0.14;
  for (let i = 0; i < 3; i++) {
    const wob = Math.sin(t * 20 + i) * s * 0.05;
    c.beginPath(); c.moveTo(0, 0);
    if (dir) c.quadraticCurveTo(dir * s * (0.8 + i * 0.2), -s * 0.2 + wob, dir * s * (1.1 + i * 0.25), s * (0.7 + i * 0.2));
    else c.quadraticCurveTo((i - 1) * s * 0.3 + wob, s * 0.5, (i - 1) * s * 0.5, s * 1.3);
    c.stroke();
  }
  if (prog > 0) {
    c.beginPath(); c.arc(0, 0, s * 0.55, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
    c.strokeStyle = '#7dffb0'; c.lineWidth = 6; c.stroke();
  }
  c.restore();
}

export function drawInteriorDecor(c, W, H) {
  // cordages, poulies, carte et casseroles
  c.save();
  c.strokeStyle = '#c9a66b'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(W * 0.38, H * 0.155); c.quadraticCurveTo(W * 0.45, H * 0.26, W * 0.62, H * 0.155); c.stroke();
  c.beginPath(); c.moveTo(W * 0.06, H * 0.155); c.quadraticCurveTo(W * 0.11, H * 0.22, W * 0.24, H * 0.155); c.stroke();
  // carte au mur
  c.save(); c.translate(W * 0.5, H * 0.33); c.rotate(-0.05);
  c.fillStyle = '#f3e3b8'; c.fillRect(-W * 0.08, -H * 0.035, W * 0.16, H * 0.07);
  c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(-W * 0.08, -H * 0.035, W * 0.16, H * 0.07);
  c.strokeStyle = '#c0392b'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(-W * 0.06, H * 0.02); c.quadraticCurveTo(0, -H * 0.03, W * 0.05, H * 0.01); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#c0392b'; c.font = `bold ${Math.round(W * 0.03)}px Nunito, sans-serif`; c.textAlign = 'center'; c.fillText('X', W * 0.055, H * 0.02);
  c.restore();
  // casseroles suspendues
  for (const [k, r] of [[0.62, 0.032], [0.68, 0.024]]) {
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(W * k, H * 0.155); c.lineTo(W * k, H * 0.2); c.stroke();
    c.beginPath(); c.arc(W * k, H * 0.2 + W * r, W * r, 0, 7); c.fillStyle = '#9aa0b5'; c.fill(); c.lineWidth = 2.5; c.stroke();
  }
  // caisses empilées
  for (const [x, y, w] of [[0.83, 0.83, 0.09], [0.86, 0.76, 0.07]]) {
    c.fillStyle = '#b07a42'; c.fillRect(W * x - W * w / 2, H * y - W * w / 2, W * w, W * w);
    c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(W * x - W * w / 2, H * y - W * w / 2, W * w, W * w);
    c.strokeStyle = '#7a4c30'; c.beginPath(); c.moveTo(W * x - W * w / 2, H * y - W * w / 2); c.lineTo(W * x + W * w / 2, H * y + W * w / 2); c.stroke();
  }
  c.restore();
}

export function drawPorthole(c, x, y, r, t, under) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = '#c9a24a'; c.fill(); stroke(c, 3);
  c.beginPath(); c.arc(0, 0, r * 0.75, 0, 7); c.save(); c.clip();
  const g = c.createLinearGradient(0, -r, 0, r);
  if (under) { g.addColorStop(0, '#1b5f9e'); g.addColorStop(1, '#0d3563'); }
  else { g.addColorStop(0, '#9fdcff'); g.addColorStop(0.5, '#9fdcff'); g.addColorStop(0.5, '#2a9fd8'); g.addColorStop(1, '#1b6fae'); }
  c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2);
  const wy = under ? -r : Math.sin(t * 2) * r * 0.25;
  if (!under) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); for (let i = -r; i <= r; i += 4) c.lineTo(i, wy + Math.sin(i * 0.3 + t * 5) * 2); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 3; i++) { const by = ((t * 0.6 + i * 0.33) % 1) * r * 1.6 - r * 0.8; c.beginPath(); c.arc(Math.sin(i * 2 + t) * r * 0.3, -by, 2.5, 0, 7); c.fill(); }
  c.restore();
  c.beginPath(); c.arc(0, 0, r * 0.75, 0, 7); stroke(c, 2.5);
  c.restore();
}

export function drawLantern(c, x, y, s, t, level, fog, act) {
  const sw = Math.sin(t * 1.6) * 0.12;
  c.save(); c.translate(x, y - s * 0.9); c.rotate(sw);
  c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -s * 0.4); c.lineTo(0, s * 0.5); c.stroke();
  c.translate(0, s * 0.9);
  if (level > 0.02) {
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, s * (1.2 + level * 2.4));
    gr.addColorStop(0, `rgba(255,220,120,${0.25 + level * 0.35})`); gr.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, s * (1.2 + level * 2.4), 0, 7); c.fill();
  }
  c.fillStyle = '#5b5b6b'; c.beginPath(); c.moveTo(-s * 0.3, -s * 0.4); c.lineTo(s * 0.3, -s * 0.4); c.lineTo(s * 0.2, -s * 0.55); c.lineTo(-s * 0.2, -s * 0.55); c.closePath(); c.fill(); stroke(c, 2.5);
  c.beginPath(); c.roundRect(-s * 0.28, -s * 0.4, s * 0.56, s * 0.75, 6);
  c.fillStyle = `rgb(${120 + level * 135},${90 + level * 130},${60 + level * 40})`; c.fill(); stroke(c, 3);
  c.beginPath(); c.ellipse(0, 0, s * 0.1, s * 0.18 * (0.5 + level), 0, 0, 7); c.fillStyle = level > 0.05 ? '#fff6b0' : '#555'; c.fill();
  c.fillStyle = '#5b5b6b'; c.fillRect(-s * 0.3, s * 0.35, s * 0.6, s * 0.1);
  c.restore();
  // jauge + consigne
  c.save();
  c.beginPath(); c.arc(x, y, s * 0.9, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 6; c.stroke();
  c.beginPath(); c.arc(x, y, s * 0.9, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * level); c.strokeStyle = level > 0.5 ? '#ffd23f' : level > 0.25 ? '#ff9f1c' : '#ff5d5d'; c.lineWidth = 5; c.stroke();
  if (fog) {
    const a = 0.6 + Math.sin(t * 8) * 0.4;
    c.globalAlpha = a; c.font = `800 ${Math.round(s * 0.42)}px Nunito, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 4;
    const tx = x - s * 0.6, ty = y + s * 1.25;
    c.strokeText('BROUILLARD ! Tapote la lanterne', tx, ty); c.fillText('BROUILLARD ! Tapote la lanterne', tx, ty);
  }
  c.restore();
}

export function drawTentacleIn(c, x, y, s, t, hp) {
  c.save(); c.translate(x, y);
  c.fillStyle = '#1a0f0a'; c.beginPath(); c.ellipse(0, s * 0.25, s * 0.45, s * 0.14, 0, 0, 7); c.fill();
  const sw = Math.sin(t * 5) * s * 0.25, h = s * 1.4;
  c.beginPath(); c.moveTo(-s * 0.25, s * 0.25);
  c.bezierCurveTo(-s * 0.3, -h * 0.3, sw - s * 0.15, -h * 0.6, sw + s * 0.1, -h * 0.85);
  c.quadraticCurveTo(sw + s * 0.3, -h * 0.75, sw + s * 0.12, -h * 0.55);
  c.bezierCurveTo(s * 0.1, -h * 0.3, s * 0.2, 0, s * 0.22, s * 0.25); c.closePath();
  c.fillStyle = '#9b4fd1'; c.fill(); stroke(c, 3);
  c.fillStyle = '#e8c6ff';
  for (let i = 1; i < 6; i++) { const k = i / 6; c.beginPath(); c.arc(sw * k * k + s * 0.05, s * 0.2 - h * k * 0.9, s * 0.06 * (1 - k * 0.5), 0, 7); c.fill(); }
  c.font = `800 ${Math.round(s * 0.26)}px Nunito, sans-serif`; c.textAlign = 'center';
  c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 4;
  const lbl = 'TAPOTE ! ' + hp;
  c.strokeText(lbl, sw, -h * 0.95); c.fillText(lbl, sw, -h * 0.95);
  c.restore();
}

export function drawBarrel(c, x, y, s) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.ellipse(0, 0, s * 0.36, s * 0.45, 0, 0, 7); c.fillStyle = '#9c6236'; c.fill();
  c.strokeStyle = '#5b5b6b'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-s * 0.34, -s * 0.18); c.lineTo(s * 0.34, -s * 0.18); c.moveTo(-s * 0.34, s * 0.18); c.lineTo(s * 0.34, s * 0.18); c.stroke();
  c.beginPath(); c.ellipse(0, 0, s * 0.36, s * 0.45, 0, 0, 7); stroke(c, 3);
  c.restore();
}

export function drawFire(c, x, y, s, I, t) {
  if (I <= 0) return;
  c.save(); c.translate(x, y - s * 0.2);
  const k = 0.45 + I * 0.75;
  const layers = [['#ff4d2e', 1], ['#ff9f1c', 0.72], ['#ffd23f', 0.45]];
  layers.forEach(([col, m], i) => {
    const h = s * k * m * (1 + Math.sin(t * 15 + i * 2) * 0.12);
    const wd = s * 0.42 * k * m;
    c.beginPath(); c.moveTo(-wd, 0);
    c.quadraticCurveTo(-wd * 1.1, -h * 0.5, -wd * 0.2 + Math.sin(t * 9 + i) * wd * 0.3, -h);
    c.quadraticCurveTo(wd * 0.3, -h * 0.55, wd * 0.5, -h * 0.75 + Math.sin(t * 11) * 4);
    c.quadraticCurveTo(wd * 1.1, -h * 0.4, wd, 0);
    c.closePath(); c.fillStyle = col; c.fill();
    if (i === 0) stroke(c, 3);
  });
  c.restore();
}

export function drawWheel(c, x, y, r, t, speed, nap, hunger) {
  c.save(); c.translate(x, y);
  // support
  c.beginPath(); c.moveTo(-r * 0.7, r * 1.15); c.lineTo(0, 0); c.lineTo(r * 0.7, r * 1.15); c.strokeStyle = INK; c.lineWidth = 7; c.stroke();
  c.strokeStyle = '#c9c9d6'; c.lineWidth = 4; c.stroke();
  // jauge de faim
  c.beginPath(); c.arc(0, 0, r * 1.18, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5);
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 9; c.stroke();
  c.beginPath(); c.arc(0, 0, r * 1.18, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.max(0, hunger) / 100);
  c.strokeStyle = hunger > 55 ? '#7dffb0' : hunger > 25 ? '#ffd23f' : '#ff5d5d'; c.lineWidth = 7; c.stroke();
  // roue
  const rot = t * speed * 6;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); stroke(c, 5);
  c.save(); c.rotate(rot);
  c.strokeStyle = '#d9d4e6'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r); c.stroke(); }
  c.restore();
  c.beginPath(); c.arc(0, 0, r * 0.92, 0, 7); c.strokeStyle = '#d9d4e6'; c.lineWidth = 3; c.stroke();
  // hamster
  const hy = r * 0.55, bob = nap > 0 ? 0 : Math.abs(Math.sin(t * speed * 14)) * r * 0.06;
  c.save(); c.translate(0, hy - bob);
  c.beginPath(); c.ellipse(0, 0, r * 0.36, r * 0.28, 0, 0, 7); c.fillStyle = '#e8a35c'; c.fill(); stroke(c, 3);
  c.beginPath(); c.ellipse(r * 0.05, r * 0.06, r * 0.22, r * 0.15, 0, 0, 7); c.fillStyle = '#fbe3c4'; c.fill();
  c.beginPath(); c.arc(-r * 0.18, -r * 0.24, r * 0.09, 0, 7); c.arc(r * 0.16, -r * 0.24, r * 0.09, 0, 7); c.fillStyle = '#e8a35c'; c.fill(); stroke(c, 2.5);
  c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 2.5;
  if (nap > 0) { c.beginPath(); c.moveTo(-r * 0.16, -r * 0.05); c.lineTo(-r * 0.06, -r * 0.05); c.moveTo(r * 0.06, -r * 0.05); c.lineTo(r * 0.16, -r * 0.05); c.stroke(); }
  else if (hunger < 25) { c.beginPath(); c.arc(-r * 0.11, -r * 0.05, r * 0.04, 0, 7); c.arc(r * 0.11, -r * 0.05, r * 0.04, 0, 7); c.fill(); c.beginPath(); c.arc(0, r * 0.1, r * 0.06, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  else { c.beginPath(); c.arc(-r * 0.11, -r * 0.05, r * 0.045, 0, 7); c.arc(r * 0.11, -r * 0.05, r * 0.045, 0, 7); c.fill(); c.beginPath(); c.arc(0, r * 0.02, r * 0.06, 0.3, Math.PI - 0.3); c.stroke(); }
  c.beginPath(); c.arc(0, r * 0.0, r * 0.035, 0, 7); c.fillStyle = '#ff8fa3'; c.fill();
  c.restore();
  if (nap > 0) { c.fillStyle = '#fff'; c.font = `bold ${Math.round(r * 0.35)}px Nunito, sans-serif`; c.fillText('Z', r * 0.5, -r * 0.5 - (t * 20 % 15)); c.fillText('z', r * 0.75, -r * 0.8 - (t * 15 % 12)); }
  c.restore();
}

export function drawSack(c, x, y, s, seeds, max) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-s * 0.4, s * 0.45); c.quadraticCurveTo(-s * 0.55, -s * 0.1, -s * 0.25, -s * 0.35); c.lineTo(s * 0.25, -s * 0.35); c.quadraticCurveTo(s * 0.55, -s * 0.1, s * 0.4, s * 0.45); c.closePath();
  c.fillStyle = seeds > 0 ? '#d8c08e' : '#a8987a'; c.fill(); stroke(c, 3);
  c.fillStyle = '#6b4f2a';
  const n = Math.min(6, seeds == null ? 6 : Math.ceil(seeds / 2));
  for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(-s * 0.2 + (i % 3) * s * 0.2, -s * 0.38 - Math.floor(i / 3) * s * 0.06, s * 0.05, s * 0.035, i, 0, 7); c.fill(); }
  c.fillStyle = INK; c.font = `bold ${Math.round(s * 0.17)}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(seeds == null ? 'GRAINES' : seeds > 0 ? `${seeds} graines` : 'VIDE !', 0, s * 0.12);
  c.restore();
}

export function drawSeed(c, x, y, s) {
  c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.32, 0.5, 0, 7); c.fillStyle = '#8a6a3a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
}

export function drawEgg(c, x, y, s, t, wet, crack) {
  c.save(); c.translate(x, y);
  // nid
  c.beginPath(); c.ellipse(0, s * 0.35, s * 0.6, s * 0.2, 0, 0, 7); c.fillStyle = '#c9a05a'; c.fill(); stroke(c, 3);
  c.rotate(Math.sin(t * (wet ? 9 : 2)) * (wet ? 0.12 : 0.05));
  c.beginPath(); c.ellipse(0, 0, s * 0.36, s * 0.46, 0, 0, 7); c.fillStyle = '#fff4dc'; c.fill();
  c.fillStyle = '#9ad1d4';
  [[-0.12, -0.15, 0.08], [0.15, 0.05, 0.1], [-0.05, 0.25, 0.07], [0.12, -0.28, 0.05]].forEach(([a, b, r]) => { c.beginPath(); c.arc(a * s, b * s, r * s, 0, 7); c.fill(); });
  c.beginPath(); c.ellipse(0, 0, s * 0.36, s * 0.46, 0, 0, 7); stroke(c, 3);
  if (crack) { c.beginPath(); c.moveTo(-s * 0.3, -s * 0.05); c.lineTo(-s * 0.12, s * 0.05); c.lineTo(0, -s * 0.08); c.lineTo(s * 0.12, s * 0.04); c.lineTo(s * 0.3, -s * 0.06); stroke(c, 2.5); }
  c.restore();
  if (wet) { c.fillStyle = '#fff'; c.font = `bold ${Math.round(s * 0.3)}px Nunito, sans-serif`; c.textAlign = 'center'; c.fillText('brrr', x, y - s * 0.6); }
}

export function drawBalls(c, x, y, s, n) {
  for (let i = 0; i < n; i++) {
    const bx = x + ((i % 3) - 1) * s * 0.3, by = y - Math.floor(i / 3) * s * 0.25;
    c.beginPath(); c.arc(bx, by, s * 0.15, 0, 7); c.fillStyle = '#ff5fa2'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.arc(bx - s * 0.04, by - s * 0.05, s * 0.04, 0, 7); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fill();
  }
}

export function drawHatch(c, x, y, s, loaded) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.roundRect(-s * 0.45, -s * 0.25, s * 0.9, s * 0.5, 8); c.fillStyle = '#5b5b6b'; c.fill(); stroke(c, 3);
  c.fillStyle = '#fff'; c.font = `bold ${Math.round(s * 0.2)}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(`CANON ${loaded}/3`, 0, 0);
  c.restore();
}

export function drawPump(c, x, y, s, t, act) {
  c.save(); c.translate(x, y);
  c.fillStyle = '#5b5b6b'; c.beginPath(); c.roundRect(-s * 0.18, -s * 0.1, s * 0.36, s * 0.5, 6); c.fill(); stroke(c, 3);
  c.save(); c.rotate(act > 0 ? 0.7 : -0.3);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 0.5); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#c9c9d6'; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.arc(0, -s * 0.52, s * 0.1, 0, 7); c.fillStyle = '#ff7a59'; c.fill(); stroke(c, 3);
  c.restore();
  c.fillStyle = '#fff'; c.font = `bold ${Math.round(s * 0.16)}px Nunito, sans-serif`; c.textAlign = 'center'; c.fillText('POMPE', 0, s * 0.62);
  c.restore();
}

export function drawParrot(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3) * 0.08);
  c.beginPath(); c.ellipse(0, 0, s * 0.22, s * 0.32, 0, 0, 7); c.fillStyle = '#3ecf6b'; c.fill(); stroke(c, 2.5);
  c.beginPath(); c.arc(0, -s * 0.3, s * 0.17, 0, 7); c.fillStyle = '#ff4d4d'; c.fill(); stroke(c, 2.5);
  c.beginPath(); c.moveTo(s * 0.12, -s * 0.32); c.quadraticCurveTo(s * 0.32, -s * 0.28, s * 0.14, -s * 0.18); c.fillStyle = '#ffd23f'; c.fill(); stroke(c, 2);
  c.beginPath(); c.arc(s * 0.04, -s * 0.34, s * 0.035, 0, 7); c.fillStyle = INK; c.fill();
  c.restore();
}

// ---------- Illustrations SVG des îles ----------
const S = (inner, sky) => `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
<rect width="320" height="180" fill="url(#sk)"/>
<g fill="#fff" opacity=".85"><ellipse cx="50" cy="40" rx="34" ry="12"/><ellipse cx="70" cy="32" rx="20" ry="12"/><ellipse cx="260" cy="28" rx="30" ry="10"/><ellipse cx="245" cy="22" rx="16" ry="10"/></g>
<rect y="120" width="320" height="60" fill="#2a9fd8"/>
<path d="M0 128 Q20 122 40 128 T80 128 T120 128 T160 128 T200 128 T240 128 T280 128 T320 128" stroke="#bfefff" stroke-width="3" fill="none"/>
<path d="M10 160 q8 -5 16 0 M70 150 q8 -5 16 0 M250 162 q8 -5 16 0 M290 148 q8 -5 16 0" stroke="#bfefff" stroke-width="2.5" fill="none"/>
<path d="M30 132 Q80 100 160 100 Q250 98 292 132 Q250 152 160 154 Q70 152 30 132Z" fill="#f2dc9b" stroke="#2b1d3a" stroke-width="4"/>
<path d="M56 126 Q100 96 160 98 Q230 96 268 126 Q225 138 160 140 Q95 138 56 126Z" fill="#7bc96f" stroke="#2b1d3a" stroke-width="3.5"/>
${inner}</svg>`;

const SCENES = {
  sheep: `<g stroke="#2b1d3a" stroke-width="3.5">${[100, 150, 205].map((x, i) => `<g transform="translate(${x} ${108 - (i === 1 ? 8 : 0)})"><ellipse rx="24" ry="17" fill="#fff"/><circle cx="-12" cy="-12" r="9" fill="#fff"/><circle cx="8" cy="-14" r="10" fill="#fff"/><ellipse cx="22" cy="-4" rx="9" ry="8" fill="#3b2d4a"/><path d="M-12 16v10M10 16v10" /><path d="M18 6 l6 14 l-10 0z" fill="${['#ff5d5d', '#4ecdc4', '#ffd23f'][i]}"/></g>`).join('')}</g><rect x="232" y="78" width="40" height="28" rx="4" fill="#fff4dc" stroke="#2b1d3a" stroke-width="3"/><text x="252" y="97" font-family="Lilita One" font-size="11" text-anchor="middle" fill="#2b1d3a">TAXE</text>`,
  volcano: `<path d="M110 120 L150 52 Q160 44 170 52 L212 120Z" fill="#8c6b5a" stroke="#2b1d3a" stroke-width="4"/><path d="M146 58 Q160 70 174 58 L170 52 Q160 44 150 52Z" fill="#ff7a3c" stroke="#2b1d3a" stroke-width="3"/><path d="M140 86 Q152 78 160 86 Q168 78 180 86" fill="none" stroke="#2b1d3a" stroke-width="5" stroke-linecap="round"/><circle cx="150" cy="74" r="3.5" fill="#2b1d3a"/><circle cx="170" cy="74" r="3.5" fill="#2b1d3a"/><g fill="#ff9f1c" stroke="#2b1d3a" stroke-width="2.5"><circle cx="130" cy="30" r="6"/><circle cx="196" cy="24" r="5"/><circle cx="160" cy="18" r="7"/></g>`,
  pirates: `<path d="M98 104 L222 104 L208 124 L112 124Z" fill="#7a4521" stroke="#2b1d3a" stroke-width="4"/><path d="M160 104 V40" stroke="#2b1d3a" stroke-width="5"/><path d="M162 44 Q200 56 162 92Z" fill="#fff" stroke="#2b1d3a" stroke-width="3.5"/><path d="M158 44 L128 50 L158 58Z" fill="#3b2d4a" stroke="#2b1d3a" stroke-width="3"/><g transform="translate(176 66)"><path d="M-6 -8 Q0 -16 6 -8 L3 8 L-3 8Z" fill="#ff9f1c" stroke="#2b1d3a" stroke-width="2.5"/><path d="M-4 -12 l-4 -6 M0 -14 v-7 M4 -12 l4 -6" stroke="#3ecf6b" stroke-width="3"/></g>`,
  gull: `<path d="M120 122 Q160 96 200 122Z" fill="#9a8aa6" stroke="#2b1d3a" stroke-width="4"/><g transform="translate(160 92)" stroke="#2b1d3a" stroke-width="3.5"><ellipse rx="22" ry="20" fill="#fff"/><circle cx="0" cy="-24" r="14" fill="#fff"/><path d="M-20 -8 Q0 6 20 -8 L22 6 Q0 18 -22 6Z" fill="#c77dff"/><path d="M10 -24 l14 4 l-14 4z" fill="#ffb347"/><circle cx="-4" cy="-28" r="6" fill="none"/><circle cx="8" cy="-28" r="6" fill="none"/></g><path d="M196 96 Q240 110 268 92" stroke="#ff5d5d" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M196 96 Q240 110 268 92" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="4 6"/>`,
  troll: `<path d="M70 114 Q160 70 250 114" fill="none" stroke="#8c7b8f" stroke-width="16"/><path d="M70 114 Q160 70 250 114" fill="none" stroke="#2b1d3a" stroke-width="3" stroke-dasharray="10 8"/><g transform="translate(160 78)" stroke="#2b1d3a" stroke-width="3.5"><ellipse rx="30" ry="34" fill="#7bb661"/><ellipse cx="-30" cy="-6" rx="8" ry="12" fill="#7bb661"/><ellipse cx="30" cy="-6" rx="8" ry="12" fill="#7bb661"/><circle cx="-10" cy="-8" r="4" fill="#2b1d3a"/><circle cx="10" cy="-8" r="4" fill="#2b1d3a"/><path d="M-12 12 Q0 2 12 12" fill="none"/><path d="M-8 12 v6 M8 12 v6" stroke="#fff"/><path d="M-12 0 q-2 10 -6 14" stroke="#9bd3ff" fill="none"/></g>`,
  crash: `<g transform="translate(160 112) rotate(-14)"><path d="M-56 -6 L56 -6 Q48 22 22 26 L-22 26 Q-48 22 -56 -6Z" fill="#8a4f2a" stroke="#2b1d3a" stroke-width="4"/><path d="M0 -6 V-60" stroke="#2b1d3a" stroke-width="5"/><path d="M2 -58 Q40 -40 4 -20Z" fill="#fff6e6" stroke="#2b1d3a" stroke-width="3.5"/><path d="M-30 -2 l10 -10 l10 10 l10 -10" stroke="#2b1d3a" stroke-width="3" fill="none"/></g><g fill="#ff6b47" stroke="#2b1d3a" stroke-width="2.5"><ellipse cx="96" cy="118" rx="9" ry="7"/><ellipse cx="236" cy="122" rx="9" ry="7"/></g>`,
  boss: `<g transform="translate(160 84)" stroke="#2b1d3a" stroke-width="4"><path d="M-20 0 Q-70 -40 -110 -10 Q-70 6 -20 14Z" fill="#e9edf5"/><path d="M20 0 Q70 -40 110 -10 Q70 6 20 14Z" fill="#e9edf5"/><ellipse rx="26" ry="32" fill="#fff"/><path d="M-22 -24 Q0 -46 22 -24Z" fill="#28306b"/><circle cx="0" cy="-32" r="4" fill="#ffd23f" stroke-width="2"/><path d="M-6 -4 L0 12 L6 -4Z" fill="#ffb347" stroke-width="3"/><path d="M-14 -16 l10 4 M14 -16 l-10 4" stroke-width="4"/></g>`,
  egg: `<g transform="translate(160 96)" stroke="#2b1d3a" stroke-width="4"><ellipse cx="0" cy="34" rx="60" ry="16" fill="#c9a05a"/><ellipse rx="36" ry="46" fill="#fff4dc"/><circle cx="-12" cy="-14" r="7" fill="#9ad1d4" stroke="none"/><circle cx="14" cy="6" r="9" fill="#9ad1d4" stroke="none"/><path d="M-30 -4 L-12 6 L0 -8 L12 4 L30 -6" fill="none" stroke-width="3.5"/><circle cx="2" cy="-2" r="4" fill="#ffd23f" stroke-width="2"/></g>`,
  port: `<path d="M120 118 v30 M160 118 v30 M200 118 v30" stroke="#5b3520" stroke-width="6"/><path d="M60 110 h200" stroke="#7a4521" stroke-width="10"/><g stroke="#2b1d3a" stroke-width="3.5"><rect x="90" y="70" width="40" height="40" fill="#c98b4b"/><path d="M90 70 l20 -20 l20 20z" fill="#ff7a59"/><rect x="180" y="60" width="50" height="50" fill="#d9955a"/><path d="M180 60 l25 -22 l25 22z" fill="#4ecdc4"/></g><g transform="translate(205 80)"><circle r="9" fill="#c9c9d6" stroke="#2b1d3a" stroke-width="3"/><circle r="3" fill="#2b1d3a"/></g>`
};

export function islandSVG(scene, sky) {
  return S(SCENES[scene] || '', sky || ['#a0c4ff', '#ffd6e8']);
}

export function logoShipSVG() {
  return `<svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<path d="M0 132 Q25 122 50 132 T100 132 T150 132 T200 132 V170 H0Z" fill="#2a9fd8"/>
<g stroke="#2b1d3a" stroke-width="5" stroke-linejoin="round">
<path d="M100 120 V18" />
<path d="M104 22 Q170 50 108 104Z" fill="#fff6e6"/><path d="M118 34 L132 44 L132 88 L118 98Z" fill="#ff7a59" stroke-width="0"/>
<path d="M96 30 Q50 60 92 104Z" fill="#fff6e6"/>
<path d="M26 112 H174 Q164 146 132 150 H68 Q36 146 26 112Z" fill="#8a4f2a"/>
<path d="M34 124 H166 M42 137 H158" stroke="#5b3520" stroke-width="3"/>
<path d="M100 18 l22 6 l-22 8Z" fill="#4ecdc4" stroke-width="3"/>
</g>
<path d="M10 152 q10 -6 20 0 M160 156 q10 -6 20 0" stroke="#bfefff" stroke-width="3" fill="none"/></svg>`;
}

export const ROLE_ICON = {
  b: `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#2b1d3a" stroke-width="4" fill="none"><circle cx="32" cy="32" r="18" fill="#d9955a"/><circle cx="32" cy="32" r="7" fill="#ffcf3f"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M${32 + Math.cos(a * Math.PI / 180) * 18} ${32 + Math.sin(a * Math.PI / 180) * 18} L${32 + Math.cos(a * Math.PI / 180) * 28} ${32 + Math.sin(a * Math.PI / 180) * 28}" stroke-linecap="round"/>`).join('')}</g></svg>`,
  m: `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#2b1d3a" stroke-width="4" stroke-linejoin="round"><path d="M14 50 L36 28 A12 12 0 1 1 44 36 L22 58 Q16 60 12 56 Q8 52 14 50Z" fill="#c9c9d6"/><path d="M40 16 l-6 6 l8 8 l6 -6" fill="#4ecdc4"/></g></svg>`
};
