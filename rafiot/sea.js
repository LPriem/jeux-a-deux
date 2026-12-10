// Dessins de la vue du Barreur : l'océan vu de dessus
import { INK, rng } from './art.js?v=1796907809';

function st(c, w, col) { c.lineWidth = w; c.strokeStyle = col || INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }

// Tuile d'eau répétable (vaguelettes + reflets)
export function makeWaterTile(size, seed) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#1d8fc9'); g.addColorStop(1, '#2399d1');
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  const r = rng(seed);
  // taches plus sombres
  for (let i = 0; i < 10; i++) {
    const x = r() * size, y = r() * size, rr = size * (0.08 + r() * 0.12);
    const gg = c.createRadialGradient(x, y, 0, x, y, rr);
    gg.addColorStop(0, 'rgba(10,80,140,0.22)'); gg.addColorStop(1, 'rgba(10,80,140,0)');
    c.fillStyle = gg;
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { c.save(); c.translate(dx, dy); c.fillRect(x - rr, y - rr, rr * 2, rr * 2); c.restore(); }
  }
  // vaguelettes
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = r() * size, y = r() * size, w = size * (0.04 + r() * 0.06);
    const col = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(150,225,255,0.45)';
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      c.beginPath(); c.moveTo(x + dx - w, y + dy);
      c.quadraticCurveTo(x + dx - w / 2, y + dy - w * 0.35, x + dx, y + dy);
      c.quadraticCurveTo(x + dx + w / 2, y + dy - w * 0.35, x + dx + w, y + dy);
      c.strokeStyle = col; c.lineWidth = 2.2; c.stroke();
    }
  }
  // étincelles
  for (let i = 0; i < 14; i++) {
    const x = r() * size, y = r() * size;
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(x, y, 2, 2);
  }
  return cv;
}

export function drawSeaBase(c, W, H, tile, offY, offX, t) {
  c.save();
  const ts = tile.width;
  const oy = ((offY % ts) + ts) % ts, ox = ((offX % ts) + ts) % ts;
  for (let y = -ts + oy; y < H; y += ts) for (let x = -ts + ox; x < W; x += ts) c.drawImage(tile, x, y);
  // reflets mouvants (caustiques)
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = (Math.sin(t * 0.3 + i * 1.7) * 0.5 + 0.5) * W;
    const y = ((i * 0.23 + offY / (H * 3)) % 1) * H;
    const gr = c.createRadialGradient(x, y, 0, x, y, W * 0.35);
    gr.addColorStop(0, 'rgba(90,200,255,0.10)'); gr.addColorStop(1, 'rgba(90,200,255,0)');
    c.fillStyle = gr; c.fillRect(x - W * 0.35, y - W * 0.35, W * 0.7, W * 0.7);
  }
  c.globalCompositeOperation = 'source-over';
  // assombrissement vers le haut (profondeur)
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(8,40,90,0.35)'); g.addColorStop(0.35, 'rgba(8,40,90,0)'); g.addColorStop(1, 'rgba(255,255,255,0.06)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.restore();
}

export function foamRing(c, x, y, rx, ry, t, k) {
  c.save();
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3;
  c.setLineDash([8, 7]); c.lineDashOffset = -t * 20 * (k || 1);
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.stroke();
  c.setLineDash([]);
  c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 6;
  c.beginPath(); c.ellipse(x, y, rx * 1.12, ry * 1.12, 0, 0, 7); c.stroke();
  c.restore();
}

// ---------- Bateau vu de dessus ----------
export function drawBoat(c, x, y, w, tilt, t, o = {}) {
  const L = w * 2.05;
  c.save(); c.translate(x, y); c.rotate(tilt * 0.28);
  // écume autour
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.beginPath(); c.ellipse(0, L * 0.02, w * 0.62, L * 0.55, 0, 0, 7); c.fill();
  // coque
  const hull = () => {
    c.beginPath();
    c.moveTo(0, -L * 0.52);
    c.bezierCurveTo(w * 0.55, -L * 0.3, w * 0.55, L * 0.2, w * 0.42, L * 0.44);
    c.lineTo(-w * 0.42, L * 0.44);
    c.bezierCurveTo(-w * 0.55, L * 0.2, -w * 0.55, -L * 0.3, 0, -L * 0.52);
    c.closePath();
  };
  hull(); c.fillStyle = '#8a4f2a'; c.fill(); st(c, 3.5);
  // pont
  c.save(); hull(); c.clip();
  c.fillStyle = '#c98b52';
  c.beginPath(); c.moveTo(0, -L * 0.44);
  c.bezierCurveTo(w * 0.44, -L * 0.26, w * 0.44, L * 0.18, w * 0.33, L * 0.38);
  c.lineTo(-w * 0.33, L * 0.38);
  c.bezierCurveTo(-w * 0.44, L * 0.18, -w * 0.44, -L * 0.26, 0, -L * 0.44); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,50,25,0.45)'; c.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * w * 0.1, -L * 0.5); c.lineTo(i * w * 0.1, L * 0.5); c.stroke(); }
  c.restore();
  // tonneaux et caisse
  c.fillStyle = '#9c6236';
  c.beginPath(); c.arc(-w * 0.2, L * 0.2, w * 0.09, 0, 7); c.fill(); st(c, 2);
  c.beginPath(); c.arc(-w * 0.2, L * 0.03, w * 0.08, 0, 7); c.fill(); st(c, 2);
  c.fillStyle = '#d9a35c'; c.fillRect(w * 0.1, L * 0.08, w * 0.18, w * 0.18); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(w * 0.1, L * 0.08, w * 0.18, w * 0.18);
  // roue à aubes du hamster (poupe)
  c.save(); c.translate(0, L * 0.5);
  c.fillStyle = '#5b3520'; c.fillRect(-w * 0.3, -L * 0.04, w * 0.6, L * 0.08); c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(-w * 0.3, -L * 0.04, w * 0.6, L * 0.08);
  const sp = t * (o.spin || 8);
  for (let i = 0; i < 6; i++) { const yy = Math.sin(sp + i * 1.047) * L * 0.06; c.fillStyle = Math.cos(sp + i * 1.047) > 0 ? '#e8d4b0' : '#a8906a'; c.fillRect(-w * 0.28, yy - 2, w * 0.56, 4); }
  c.restore();
  // barreur à la poupe et hublot du hamster
  c.beginPath(); c.arc(0, L * 0.33, w * 0.11, 0, 7); c.fillStyle = '#ffd1a1'; c.fill(); st(c, 2);
  c.beginPath(); c.ellipse(0, L * 0.33, w * 0.15, w * 0.07, 0, 0, 7); c.fillStyle = '#2b1d3a'; c.fill();
  c.beginPath(); c.arc(0, L * 0.33, w * 0.05, 0, 7); c.fillStyle = '#c0392b'; c.fill();
  c.strokeStyle = '#5b3520'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, L * 0.25, w * 0.09, 0, 7); c.stroke();
  for (let i = 0; i < 4; i++) { const a = i * 0.785 + tilt; c.beginPath(); c.moveTo(Math.cos(a) * w * 0.05, L * 0.25 + Math.sin(a) * w * 0.05); c.lineTo(Math.cos(a) * w * 0.13, L * 0.25 + Math.sin(a) * w * 0.13); c.stroke(); }
  // mât + voile
  c.save(); c.translate(0, -L * 0.08);
  c.rotate(-tilt * 0.6);
  c.beginPath(); c.moveTo(-w * 0.62, 0); c.quadraticCurveTo(0, -L * 0.2 - Math.abs(tilt) * L * 0.05, w * 0.62, 0); c.quadraticCurveTo(0, -L * 0.06, -w * 0.62, 0); c.closePath();
  c.fillStyle = o.sail || '#fff6e6'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#ff7a59'; c.fillRect(-w * 0.2, -L * 0.3, w * 0.14, L * 0.3); c.fillRect(w * 0.08, -L * 0.3, w * 0.14, L * 0.3); c.restore();
  c.beginPath(); c.moveTo(-w * 0.62, 0); c.quadraticCurveTo(0, -L * 0.2 - Math.abs(tilt) * L * 0.05, w * 0.62, 0); c.quadraticCurveTo(0, -L * 0.06, -w * 0.62, 0); c.closePath(); st(c, 2.5);
  c.beginPath(); c.moveTo(-w * 0.64, 0); c.lineTo(w * 0.64, 0); st(c, 3.5);
  c.restore();
  c.beginPath(); c.arc(0, -L * 0.08, w * 0.07, 0, 7); c.fillStyle = '#5b3520'; c.fill(); st(c, 2);
  // fanion de proue
  c.beginPath(); c.moveTo(0, -L * 0.5); c.lineTo(w * 0.14 + Math.sin(t * 9) * 2, -L * 0.56); c.lineTo(0, -L * 0.6); c.closePath(); c.fillStyle = '#4ecdc4'; c.fill(); st(c, 1.8);
  if (o.flash) { hull(); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill(); }
  c.restore();
}

export function drawWake(c, pts, W, shipY, ppu, d, w) {
  if (pts.length < 2) return;
  c.save();
  for (const side of [-1, 1]) {
    c.beginPath();
    pts.forEach((p, i) => {
      const age = d - p.d;
      const y = shipY + age * ppu + w * 0.9;
      const x = p.x * W + side * (w * 0.35 + age * ppu * 0.32);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 5; c.stroke();
  }
  c.beginPath();
  pts.forEach((p, i) => { const y = shipY + (d - p.d) * ppu + w * 0.9; i ? c.lineTo(p.x * W, y) : c.moveTo(p.x * W, y); });
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = w * 0.5; c.stroke();
  c.restore();
}

// ---------- Dangers ----------
export function drawReef(c, x, y, r, seed, t) {
  const R = rng(seed);
  foamRing(c, x, y, r * 1.25, r * 1.05, t, 1);
  c.fillStyle = 'rgba(160,230,220,0.35)'; c.beginPath(); c.ellipse(x, y, r * 1.2, r, 0, 0, 7); c.fill();
  const n = 3 + Math.floor(R() * 2);
  for (let k = 0; k < n; k++) {
    const ox = (R() - 0.5) * r * 0.9, oy = (R() - 0.5) * r * 0.6, rr = r * (0.35 + R() * 0.35);
    c.beginPath();
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, kk = 0.75 + R() * 0.35; const px = x + ox + Math.cos(a) * rr * kk, py = y + oy + Math.sin(a) * rr * kk * 0.85; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); c.fillStyle = k % 2 ? '#8d8197' : '#a596ae'; c.fill(); st(c, 2.5);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x + ox - rr * 0.25, y + oy - rr * 0.25, rr * 0.25, rr * 0.15, -0.5, 0, 7); c.fill();
  }
  // algues
  c.strokeStyle = '#3f9e5a'; c.lineWidth = 3;
  for (let i = 0; i < 3; i++) { const a = R() * 6.28; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.7); c.quadraticCurveTo(x + Math.cos(a) * r * 1.1 + Math.sin(t * 2 + i) * 4, y + Math.sin(a) * r, x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.05); c.stroke(); }
}

export function drawShoal(c, x, y, rx, ry, seed, t) {
  const R = rng(seed);
  c.save();
  c.fillStyle = 'rgba(120,220,230,0.55)'; c.beginPath(); c.ellipse(x, y, rx * 1.15, ry * 1.2, 0, 0, 7); c.fill();
  c.fillStyle = '#f2dc9b'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(230,200,130,0.8)';
  for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x + (R() - 0.5) * rx * 1.4, y + (R() - 0.5) * ry * 1.2, rx * 0.12, ry * 0.08, R() * 3, 0, 7); c.fill(); }
  c.fillStyle = '#ff9fb2';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + (R() - 0.5) * rx, y + (R() - 0.5) * ry, 3, 0, 7); c.fill(); }
  foamRing(c, x, y, rx * 1.05, ry * 1.1, t, 0.5);
  c.restore();
}

export function drawWhirl(c, x, y, r, t) {
  c.save(); c.translate(x, y);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, 'rgba(5,30,70,0.9)'); g.addColorStop(0.5, 'rgba(15,70,130,0.5)'); g.addColorStop(1, 'rgba(30,140,200,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.rotate(t * 2.5);
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    for (let i = 0; i < 40; i++) { const a = i * 0.25 + k * 2.09, rr = r * (1 - i / 42); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.stroke();
  }
  c.restore();
}

export function drawWhaleTop(c, x, y, w, t, surfaced, k) {
  c.save(); c.translate(x, y);
  if (!surfaced) {
    c.globalAlpha = 0.45 + 0.1 * Math.sin(t * 3);
    c.fillStyle = '#0b3d66';
    c.beginPath(); c.ellipse(0, 0, w * 0.18, w * 0.42, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(0, w * 0.4); c.lineTo(-w * 0.16, w * 0.56); c.lineTo(w * 0.16, w * 0.56); c.closePath(); c.fill();
    c.restore(); return;
  }
  // éclaboussure
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(0, 0, w * 0.3 + k * 8, w * 0.52 + k * 8, 0, 0, 7); c.stroke();
  const lw = 3;
  c.beginPath(); c.moveTo(0, w * 0.4); c.quadraticCurveTo(-w * 0.22, w * 0.5, -w * 0.24, w * 0.62); c.quadraticCurveTo(0, w * 0.52, w * 0.24, w * 0.62); c.quadraticCurveTo(w * 0.22, w * 0.5, 0, w * 0.4);
  c.fillStyle = '#3f6fc4'; c.fill(); st(c, lw);
  c.beginPath(); c.ellipse(0, 0, w * 0.2, w * 0.45, 0, 0, 7); c.fillStyle = '#4d7fd1'; c.fill(); st(c, lw);
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(-w * 0.06, -w * 0.12, w * 0.06, w * 0.2, 0, 0, 7); c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * w * 0.22, w * 0.02, w * 0.1, w * 0.04, s * 0.5, 0, 7); c.fillStyle = '#3f6fc4'; c.fill(); st(c, 2); }
  c.fillStyle = INK; c.beginPath(); c.arc(-w * 0.1, -w * 0.28, 3, 0, 7); c.arc(w * 0.1, -w * 0.28, 3, 0, 7); c.fill();
  // jet
  c.fillStyle = 'rgba(220,240,255,0.9)';
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.4; const rr = w * (0.12 + Math.abs(Math.sin(t * 5 + i)) * 0.1); c.beginPath(); c.arc(Math.cos(a) * rr, -w * 0.32 + Math.sin(a) * rr, w * 0.035, 0, 7); c.fill(); }
  c.restore();
}

export function drawShark(c, x, y, s, t, dir) {
  c.save(); c.translate(x, y);
  // sillage en V
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-dir * s * 0.1, 0); c.lineTo(-dir * s * 1.1, -s * 0.35); c.moveTo(-dir * s * 0.1, 0); c.lineTo(-dir * s * 1.1, s * 0.35); c.stroke();
  c.fillStyle = 'rgba(40,60,90,0.35)'; c.beginPath(); c.ellipse(-dir * s * 0.3, 0, s * 0.9, s * 0.22, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(dir * s * 0.35, 0); c.quadraticCurveTo(0, -s * 0.12, -dir * s * 0.35, -s * 0.05); c.lineTo(-dir * s * 0.3, s * 0.05); c.closePath();
  c.fillStyle = '#6c7a8f'; c.fill(); st(c, 2.5);
  c.beginPath(); c.moveTo(dir * s * 0.3, 0); c.lineTo(-dir * s * 0.25, -s * 0.02); st(c, 1.5, 'rgba(255,255,255,0.6)');
  c.restore();
}

export function drawTentacle(c, x, y, s, t, phase) {
  c.save(); c.translate(x, y);
  // ondes
  for (let i = 0; i < 3; i++) { const k = ((t * 1.2 + i / 3) % 1); c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, s * (0.3 + k * 0.9), s * (0.2 + k * 0.6), 0, 0, 7); c.stroke(); }
  if (phase > 0) {
    const h = s * 1.3 * phase;
    c.fillStyle = 'rgba(30,10,60,0.35)'; c.beginPath(); c.ellipse(0, 0, s * 0.4, s * 0.25, 0, 0, 7); c.fill();
    const sw = Math.sin(t * 4) * s * 0.25;
    c.beginPath(); c.moveTo(-s * 0.22, 0);
    c.bezierCurveTo(-s * 0.25, -h * 0.4, sw - s * 0.1, -h * 0.7, sw, -h);
    c.bezierCurveTo(sw + s * 0.12, -h * 0.75, s * 0.15, -h * 0.4, s * 0.2, 0); c.closePath();
    c.fillStyle = '#9b4fd1'; c.fill(); st(c, 3);
    c.fillStyle = '#e8c6ff';
    for (let i = 1; i < 5; i++) { const k = i / 5; c.beginPath(); c.arc(sw * k * k - s * 0.02, -h * k, s * 0.05 * (1 - k * 0.5), 0, 7); c.fill(); }
  }
  c.restore();
}

export function drawMine(c, x, y, s, t) {
  c.save(); c.translate(x, y + Math.sin(t * 3 + x) * 2);
  foamRing(c, 0, 0, s * 0.6, s * 0.5, t, 0.6);
  c.beginPath(); c.ellipse(0, 0, s * 0.38, s * 0.32, 0, 0, 7); c.fillStyle = '#7a4a2e'; c.fill(); st(c, 3);
  c.strokeStyle = '#3d3d4a'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 0, s * 0.38, s * 0.12, 0, 0, 7); c.stroke();
  // tête de mort
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -s * 0.02, s * 0.13, 0, 7); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(-s * 0.05, -s * 0.04, s * 0.03, 0, 7); c.arc(s * 0.05, -s * 0.04, s * 0.03, 0, 7); c.fill();
  // mèche
  c.beginPath(); c.moveTo(s * 0.2, -s * 0.25); c.quadraticCurveTo(s * 0.35, -s * 0.45, s * 0.3, -s * 0.55); st(c, 2.5);
  c.fillStyle = Math.floor(t * 8) % 2 ? '#ffd23f' : '#ff5d2e'; c.beginPath(); c.arc(s * 0.3, -s * 0.57, s * 0.07, 0, 7); c.fill();
  c.restore();
}

export function drawTarget(c, x, y, r, k, col) {
  c.save();
  c.strokeStyle = col || 'rgba(255,240,90,0.95)'; c.lineWidth = 3; c.setLineDash([7, 6]);
  c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]);
  c.fillStyle = (col || 'rgba(255,240,90,0.95)').replace(/[\d.]+\)$/, '0.25)');
  c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); c.closePath(); c.fill();
  c.restore();
}

export function drawWaveBand(c, W, y, gx, gw, t, H) {
  c.save();
  const h = H * 0.05;
  for (const [x0, x1] of [[-10, gx - gw / 2], [gx + gw / 2, W + 10]]) {
    if (x1 <= x0) continue;
    c.beginPath(); c.moveTo(x0, y + h);
    for (let x = x0; x <= x1; x += 8) c.lineTo(x, y - h * 0.5 + Math.sin(x * 0.07 + t * 6) * h * 0.25);
    c.lineTo(x1, y + h); c.closePath();
    const g = c.createLinearGradient(0, y - h, 0, y + h);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#bfefff'); g.addColorStop(1, 'rgba(40,160,220,0.2)');
    c.fillStyle = g; c.fill();
    c.beginPath(); for (let x = x0; x <= x1; x += 8) { const yy = y - h * 0.5 + Math.sin(x * 0.07 + t * 6) * h * 0.25; x === x0 ? c.moveTo(x, yy) : c.lineTo(x, yy); } st(c, 3);
  }
  c.restore();
}

export function drawCurrent(c, W, y0, y1, dir, t) {
  c.save();
  c.fillStyle = 'rgba(120,230,255,0.12)'; c.fillRect(0, y1, W, y0 - y1);
  c.strokeStyle = 'rgba(220,250,255,0.75)'; c.lineWidth = 3;
  const sp = (t * 120 * dir) % 80;
  for (let y = y1 + 20; y < y0; y += 46) for (let x = -80 + sp; x < W + 80; x += 80) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + dir * 22, y); c.lineTo(x + dir * 14, y - 7); c.moveTo(x + dir * 22, y); c.lineTo(x + dir * 14, y + 7); c.stroke();
  }
  c.restore();
}

export function drawFog(c, W, H, sx, sy, rad, alpha) {
  if (alpha <= 0) return;
  c.save();
  const g = c.createRadialGradient(sx, sy, rad * 0.55, sx, sy, rad);
  g.addColorStop(0, `rgba(225,232,240,0)`); g.addColorStop(1, `rgba(225,232,240,${alpha})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.restore();
}

export function drawPirate(c, x, y, w, t, hit) {
  c.save(); c.translate(x, y); c.rotate(Math.PI + Math.sin(t * 1.3) * 0.08);
  const L = w * 2;
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(0, 0, w * 0.6, L * 0.55, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0, -L * 0.52); c.bezierCurveTo(w * 0.55, -L * 0.3, w * 0.55, L * 0.2, w * 0.42, L * 0.44); c.lineTo(-w * 0.42, L * 0.44); c.bezierCurveTo(-w * 0.55, L * 0.2, -w * 0.55, -L * 0.3, 0, -L * 0.52); c.closePath();
  c.fillStyle = hit ? '#ff9b9b' : '#3b2a2a'; c.fill(); st(c, 3.5);
  c.fillStyle = '#6b4a3a'; c.fillRect(-w * 0.3, -L * 0.3, w * 0.6, L * 0.6);
  for (const yy of [-0.18, 0.12]) {
    c.beginPath(); c.moveTo(-w * 0.7, L * yy); c.quadraticCurveTo(0, L * yy - L * 0.16, w * 0.7, L * yy); c.quadraticCurveTo(0, L * yy - L * 0.05, -w * 0.7, L * yy); c.closePath();
    c.fillStyle = '#1e1e26'; c.fill(); st(c, 2.5);
  }
  c.rotate(Math.PI);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, L * 0.18, w * 0.12, 0, 7); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(-w * 0.04, L * 0.17, w * 0.03, 0, 7); c.arc(w * 0.04, L * 0.17, w * 0.03, 0, 7); c.fill();
  for (const s of [-1, 1]) { c.fillStyle = '#2b2b33'; c.fillRect(s * w * 0.5 - w * 0.06, -L * 0.05, w * 0.12, w * 0.2); }
  c.restore();
}

export function drawCrateSea(c, x, y, s, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2.5 + x) * 2); c.rotate(Math.sin(t * 1.5 + x) * 0.2);
  foamRing(c, 0, 0, s * 0.85, s * 0.75, t, 0.4);
  c.fillStyle = '#c98b4b'; c.fillRect(-s / 2, -s / 2, s, s);
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-s / 2, -s / 2); c.lineTo(s / 2, s / 2); c.moveTo(s / 2, -s / 2); c.lineTo(-s / 2, s / 2); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-s / 2, -s / 2, s, s);
  c.fillStyle = '#c9c9d6'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { c.beginPath(); c.arc(a * s * 0.36, b * s * 0.36, s * 0.07, 0, 7); c.fill(); });
  c.restore();
}

export function drawSeedBag(c, x, y, s, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2.8 + x) * 2);
  foamRing(c, 0, 0, s * 0.8, s * 0.7, t, 0.5);
  c.beginPath(); c.moveTo(-s * 0.4, s * 0.4); c.quadraticCurveTo(-s * 0.5, -s * 0.1, -s * 0.22, -s * 0.32); c.lineTo(s * 0.22, -s * 0.32); c.quadraticCurveTo(s * 0.5, -s * 0.1, s * 0.4, s * 0.4); c.closePath();
  c.fillStyle = '#e1c98f'; c.fill(); st(c, 2.5);
  c.beginPath(); c.moveTo(-s * 0.18, -s * 0.32); c.lineTo(0, -s * 0.48); c.lineTo(s * 0.18, -s * 0.32); st(c, 2.5);
  c.fillStyle = '#6b8e23'; c.beginPath(); c.ellipse(0, s * 0.05, s * 0.16, s * 0.1, 0.3, 0, 7); c.fill();
  c.restore();
}

export function drawBottle(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.rotate(0.8 + Math.sin(t * 2 + x) * 0.3);
  foamRing(c, 0, 0, s * 0.7, s * 0.5, t, 0.4);
  c.beginPath(); c.roundRect(-s * 0.18, -s * 0.35, s * 0.36, s * 0.6, 6); c.fillStyle = 'rgba(140,220,170,0.85)'; c.fill(); st(c, 2.5);
  c.fillStyle = '#8a5a2b'; c.fillRect(-s * 0.08, -s * 0.5, s * 0.16, s * 0.16);
  c.fillStyle = '#fff6dc'; c.fillRect(-s * 0.1, -s * 0.2, s * 0.2, s * 0.32);
  c.restore();
}

export function drawCastaway(c, x, y, s, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + x) * 2);
  foamRing(c, 0, 0, s * 0.9, s * 0.55, t, 0.4);
  c.fillStyle = '#a9773f'; c.fillRect(-s * 0.7, -s * 0.18, s * 1.4, s * 0.36); c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(-s * 0.7, -s * 0.18, s * 1.4, s * 0.36);
  c.beginPath(); c.arc(0, -s * 0.05, s * 0.2, 0, 7); c.fillStyle = '#ffd1a1'; c.fill(); st(c, 2.5);
  c.beginPath(); c.arc(0, -s * 0.1, s * 0.2, Math.PI, 0); c.fillStyle = '#5b3520'; c.fill();
  const wv = Math.sin(t * 10) * 0.6;
  c.beginPath(); c.moveTo(s * 0.15, 0); c.lineTo(s * 0.4 + Math.cos(wv) * s * 0.1, -s * 0.35); st(c, 4, '#ffd1a1'); c.beginPath(); c.moveTo(s * 0.15, 0); c.lineTo(s * 0.4 + Math.cos(wv) * s * 0.1, -s * 0.35); st(c, 1.5);
  c.restore();
}

export function drawCrabRaft(c, x, y, s, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + x) * 2);
  foamRing(c, 0, 0, s * 0.9, s * 0.6, t, 0.5);
  c.fillStyle = '#9c6a3a'; c.beginPath(); c.roundRect(-s * 0.7, -s * 0.35, s * 1.4, s * 0.7, 6); c.fill(); st(c, 2.5);
  for (let i = 0; i < 3; i++) drawCrab(c, (i - 1) * s * 0.42, Math.sin(t * 6 + i) * 3, s * 0.45, t + i);
  c.restore();
}

export function drawCrab(c, x, y, s, t) {
  c.save(); c.translate(x, y);
  c.strokeStyle = INK; c.lineWidth = 2;
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(k * s * 0.25, (i - 1) * s * 0.12); c.lineTo(k * s * 0.5, (i - 1) * s * 0.2 + Math.sin(t * 15 + i) * 2); c.stroke(); }
  for (const k of [-1, 1]) { c.beginPath(); c.arc(k * s * 0.42, -s * 0.3, s * 0.15, 0, 7); c.fillStyle = '#ff5a3c'; c.fill(); st(c, 2); }
  c.beginPath(); c.ellipse(0, 0, s * 0.32, s * 0.24, 0, 0, 7); c.fillStyle = '#ff6b47'; c.fill(); st(c, 2.5);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.1, -s * 0.2, s * 0.07, 0, 7); c.arc(s * 0.1, -s * 0.2, s * 0.07, 0, 7); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(-s * 0.1, -s * 0.2, s * 0.035, 0, 7); c.arc(s * 0.1, -s * 0.2, s * 0.035, 0, 7); c.fill();
  c.restore();
}

export function drawGullTop(c, x, y, s, t, ph) {
  const f = Math.sin(t * 12 + ph);
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,30,60,0.2)'; c.beginPath(); c.ellipse(s * 0.4, s * 0.6, s * 0.8, s * 0.25, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0, -s * 0.3); c.quadraticCurveTo(-s * 0.6, -s * 0.2 - f * s * 0.3, -s * 1.1, f * s * 0.1); c.quadraticCurveTo(-s * 0.5, s * 0.1, 0, s * 0.15);
  c.quadraticCurveTo(s * 0.5, s * 0.1, s * 1.1, f * s * 0.1); c.quadraticCurveTo(s * 0.6, -s * 0.2 - f * s * 0.3, 0, -s * 0.3);
  c.fillStyle = '#fff'; c.fill(); st(c, 2);
  c.beginPath(); c.moveTo(-s * 0.05, -s * 0.3); c.lineTo(0, -s * 0.48); c.lineTo(s * 0.05, -s * 0.3); c.fillStyle = '#ffb347'; c.fill();
  c.restore();
}

export function drawIslet(c, x, y, r, seed, t) {
  const R = rng(seed);
  c.save();
  c.fillStyle = 'rgba(130,230,230,0.5)'; c.beginPath(); c.ellipse(x, y, r * 1.35, r * 1.15, 0, 0, 7); c.fill();
  foamRing(c, x, y, r * 1.2, r * 1.02, t, 0.3);
  c.fillStyle = '#f2dc9b'; c.beginPath(); c.ellipse(x, y, r * 1.08, r * 0.92, 0, 0, 7); c.fill(); st(c, 2.5);
  c.fillStyle = '#6cc46b'; c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.05, r * 0.75, r * 0.6, 0.3, 0, 7); c.fill(); st(c, 2.5);
  for (let i = 0; i < 2; i++) {
    const px = x + (R() - 0.5) * r * 0.8, py = y + (R() - 0.5) * r * 0.6;
    c.fillStyle = '#3f9e5a';
    for (let k = 0; k < 5; k++) { c.save(); c.translate(px, py); c.rotate(k * 1.256 + Math.sin(t + i) * 0.05); c.beginPath(); c.ellipse(r * 0.22, 0, r * 0.24, r * 0.08, 0, 0, 7); c.fill(); st(c, 1.5); c.restore(); }
    c.fillStyle = '#8a5a2b'; c.beginPath(); c.arc(px, py, r * 0.06, 0, 7); c.fill();
  }
  c.restore();
}

export function drawFishShadow(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t) * 0.3);
  c.fillStyle = 'rgba(5,40,80,0.25)';
  c.beginPath(); c.ellipse(0, 0, s * 0.2, s * 0.5, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0, s * 0.45); c.lineTo(-s * 0.18, s * 0.7); c.lineTo(s * 0.18, s * 0.7); c.closePath(); c.fill();
  c.restore();
}

export function drawSplash(c, x, y, k, big) {
  c.save();
  c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = big ? 5 : 3;
  c.beginPath(); c.ellipse(x, y, (big ? 50 : 26) * (0.3 + k), (big ? 30 : 16) * (0.3 + k), 0, 0, 7); c.stroke();
  c.restore();
}
