// Dessins des Chars Râleurs
import { WW, WH, CELL, GW, GH, MAPS, TANKS, ENEMIES, COLORS } from './data.js?v=1796911551';
export const INK = '#231a33';
function st(c, w, col) { c.lineWidth = w; c.strokeStyle = col || INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; r = Math.max(0, Math.min(255, r * k)); g = Math.max(0, Math.min(255, g * k)); b = Math.max(0, Math.min(255, b * k)); return `rgb(${r | 0},${g | 0},${b | 0})`; }

// ---------- chars ----------
// x, y : bas-centre ; a : angle du canon (degrés, 0 = droite) ; s : échelle (1 = taille normale)
export function drawTank(c, x, y, tank, a, t, o = {}) {
  const type = tank.type, en = ENEMIES[type];
  const shape = en ? en.shape : (TANKS[type] ? TANKS[type].shape : 'tortue');
  const col = en ? { body: en.color, dark: shade(en.color, 0.7) } : (COLORS[tank.color] || COLORS.bleu);
  const big = en ? (en.big || 1) : shape === 'mammouth' ? 1.15 : shape === 'furet' ? 0.9 : 1;
  const box = shape === 'mammouth' || (en && en.body === 'box');
  const s = (o.s || 1) * big;
  const facing = Math.cos(a * Math.PI / 180) >= 0 ? 1 : -1;
  c.save(); c.translate(x, y); c.scale(s, s);
  if (o.alpha != null) c.globalAlpha = o.alpha;
  // chenilles
  c.beginPath(); c.roundRect(-21, -9, 42, 10, 5); c.fillStyle = '#3b3b48'; c.fill(); st(c, 2.5);
  c.fillStyle = '#8b8b9c';
  for (let i = 0; i < 5; i++) { const wx = -16 + i * 8; c.beginPath(); c.arc(wx, -4, 2.6, 0, 7); c.fill(); }
  // caisse
  c.beginPath();
  if (box) { c.moveTo(-20, -9); c.lineTo(-18, -20); c.lineTo(18, -20); c.lineTo(20, -9); }
  else if (shape === 'furet') { c.moveTo(-18, -9); c.lineTo(-13, -16); c.lineTo(17, -15); c.lineTo(19, -9); }
  else { c.moveTo(-19, -9); c.quadraticCurveTo(-19, -18, -12, -18); c.lineTo(12, -18); c.quadraticCurveTo(19, -18, 19, -9); }
  c.closePath(); c.fillStyle = col.body; c.fill(); st(c, 2.5);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-13, -17, 20, 3);
  if (box) { c.fillStyle = col.dark; for (const px of [-14, -4, 6]) { c.beginPath(); c.arc(px, -14, 2, 0, 7); c.fill(); } }
  if (shape === 'furet') { c.beginPath(); c.moveTo(-17 * facing, -15); c.lineTo(-22 * facing, -22); c.lineTo(-12 * facing, -18); c.fillStyle = col.dark; c.fill(); st(c, 2); }
  // canon
  c.save(); c.translate(0, -19); c.rotate(-a * Math.PI / 180);
  const L = shape === 'heron' || shape === 'sniper' ? 30 : box || (en && en.boss) ? 22 : 24, Wd = box || (en && en.boss) ? 8 : 6;
  c.beginPath(); c.roundRect(0, -Wd / 2, L, Wd, 2); c.fillStyle = col.dark; c.fill(); st(c, 2.2);
  c.beginPath(); c.roundRect(L - 4, -Wd / 2 - 1.5, 6, Wd + 3, 2); c.fillStyle = '#5a5a6a'; c.fill(); st(c, 2);
  c.restore();
  // tourelle (tête)
  c.beginPath(); c.arc(0, -19, 10, Math.PI, 0); c.closePath(); c.fillStyle = col.body; c.fill(); st(c, 2.5);
  // yeux râleurs
  const ex = facing * 2.5, angry = en || o.angry;
  c.fillStyle = '#fff';
  c.beginPath(); c.ellipse(ex - 3.5, -23, 2.6, 3, 0, 0, 7); c.ellipse(ex + 3.5, -23, 2.6, 3, 0, 0, 7); c.fill();
  c.fillStyle = INK;
  c.beginPath(); c.arc(ex - 3 + facing, -22.5, 1.4, 0, 7); c.arc(ex + 4 + facing, -22.5, 1.4, 0, 7); c.fill();
  c.lineWidth = 1.8; c.strokeStyle = INK; c.beginPath();
  if (angry) { c.moveTo(ex - 6, -27.5); c.lineTo(ex - 1.5, -26); c.moveTo(ex + 6, -27.5); c.lineTo(ex + 1.5, -26); }
  else { c.moveTo(ex - 6, -26.5); c.lineTo(ex - 1.5, -27); c.moveTo(ex + 6, -26.5); c.lineTo(ex + 1.5, -27); }
  c.stroke();
  // accessoires
  if (shape === 'castor') { c.beginPath(); c.arc(0, -29, 7, Math.PI, 0); c.fillStyle = '#ffd23f'; c.fill(); st(c, 2); c.fillRect(-9, -29.5, 18, 2); }
  if (shape === 'raton') { const sp = t * 12; c.beginPath(); c.moveTo(0, -29); c.lineTo(0, -34); st(c, 2); c.beginPath(); c.ellipse(Math.cos(sp) * 6, -35, 6 * Math.abs(Math.cos(sp)) + 1, 1.8, 0, 0, 7); c.fillStyle = '#ff5fa2'; c.fill(); c.beginPath(); c.arc(facing * 9, -21, 2.2, 0, 7); c.fillStyle = '#ff3b3b'; c.fill(); }
  if (shape === 'heron') { c.beginPath(); c.moveTo(-facing * 6, -28); c.quadraticCurveTo(-facing * 12, -36, -facing * 4, -38); st(c, 2.2, '#fff'); }
  if (shape === 'roi' || shape === 'yeti') {
    if (shape === 'roi') { c.beginPath(); c.moveTo(-8, -28); c.lineTo(-8, -35); c.lineTo(-4, -31); c.lineTo(0, -37); c.lineTo(4, -31); c.lineTo(8, -35); c.lineTo(8, -28); c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); st(c, 1.8); }
    else { c.fillStyle = '#fff'; for (const k of [-7, -2, 3]) { c.beginPath(); c.arc(k, -29, 3, 0, 7); c.fill(); } }
  }
  if (en && en.acc) drawAcc(c, en.acc, facing, t, col);
  if (tank.shield > 0) { c.beginPath(); c.arc(0, -14, 27, 0, 7); c.fillStyle = 'rgba(120,200,255,.18)'; c.fill(); st(c, 2, 'rgba(120,220,255,.85)'); }
  if (o.flash) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-30, -45, 60, 50); }
  c.restore();
}

function outlined(c, w, col) { c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w + 3; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
function drawAcc(c, acc, f, t, col) {
  switch (acc) {
    case 'cap': c.beginPath(); c.arc(0, -26, 8.5, Math.PI, 0); c.closePath(); c.fillStyle = col.dark; c.fill(); st(c, 2); c.beginPath(); c.moveTo(f * 3, -26); c.lineTo(f * 13, -25); outlined(c, 2.5, col.dark); break;
    case 'goggles': c.beginPath(); c.moveTo(-10, -28); c.lineTo(10, -28); st(c, 2.5, '#5a3a2a'); for (const gx of [-3.5, 3.5]) { c.beginPath(); c.arc(gx + f, -29, 3, 0, 7); c.fillStyle = '#9fd8ff'; c.fill(); st(c, 1.8); } break;
    case 'scope': c.beginPath(); c.roundRect(-7, -35, 14, 5, 2); c.fillStyle = '#3b3b48'; c.fill(); st(c, 1.8); c.beginPath(); c.arc(f * 8, -32.5, 2.6, 0, 7); c.fillStyle = '#ff5d5d'; c.fill(); st(c, 1.4); break;
    case 'ears': for (const [ex, rot] of [[-5, -0.25], [4, 0.2]]) { c.save(); c.translate(ex, -31); c.rotate(rot + Math.sin(t * 3 + ex) * 0.08); c.beginPath(); c.ellipse(0, -3, 2.8, 7, 0, 0, 7); c.fillStyle = col.body; c.fill(); st(c, 1.8); c.beginPath(); c.ellipse(0, -3, 1.1, 4.5, 0, 0, 7); c.fillStyle = '#ffb3c7'; c.fill(); c.restore(); } break;
    case 'flame': { const h = 12 + Math.sin(t * 14) * 2; c.beginPath(); c.moveTo(-6, -28); c.quadraticCurveTo(-5, -32 - h * 0.6, 0, -28 - h); c.quadraticCurveTo(5, -32 - h * 0.6, 6, -28); c.closePath(); c.fillStyle = '#ff7a2e'; c.fill(); st(c, 1.6); c.beginPath(); c.moveTo(-3, -28); c.quadraticCurveTo(0, -30 - h * 0.6, 3, -28); c.fillStyle = '#ffd23f'; c.fill(); break; }
    case 'lamp': c.beginPath(); c.arc(0, -27, 9, Math.PI, 0); c.closePath(); c.fillStyle = '#e8c840'; c.fill(); st(c, 2); c.beginPath(); c.arc(f * 6, -31, 2.8, 0, 7); c.fillStyle = Math.floor(t * 2) % 2 ? '#fff7a0' : '#ffe14a'; c.fill(); st(c, 1.4); break;
    case 'fuse': c.beginPath(); c.moveTo(0, -29); c.quadraticCurveTo(-f * 2, -35, f * 4, -38); st(c, 2); c.beginPath(); c.arc(f * 4, -38.5, 2.2 + Math.sin(t * 20), 0, 7); c.fillStyle = Math.floor(t * 10) % 2 ? '#ffd23f' : '#ff5d2e'; c.fill(); break;
    case 'rivets': c.fillStyle = '#d9dee3'; for (const rx of [-15, -9, -3, 3, 9, 15]) { c.beginPath(); c.arc(rx, -11, 1.4, 0, 7); c.fill(); } c.beginPath(); c.moveTo(-18, -20); c.lineTo(18, -20); st(c, 3, col.dark); break;
    case 'nose': for (const [hx, hc] of [[-9, '#ff5d5d'], [9, '#4aa3ff']]) { c.beginPath(); c.arc(hx, -25, 3.6, 0, 7); c.arc(hx * 0.8, -29, 3, 0, 7); c.fillStyle = hc; c.fill(); } c.beginPath(); c.arc(f * 10, -20, 3, 0, 7); c.fillStyle = '#ff3b3b'; c.fill(); st(c, 1.4); break;
    case 'helmet': c.beginPath(); c.arc(0, -25, 11.5, Math.PI, 0); c.closePath(); c.fillStyle = '#556b2f'; c.fill(); st(c, 2.2); c.beginPath(); c.moveTo(-13, -25); c.lineTo(13, -25); st(c, 3, '#3d4f20'); c.beginPath(); c.moveTo(f * 2 - 5, -18.5); c.quadraticCurveTo(f * 2, -20.5, f * 2 + 5, -18.5); st(c, 2.4, '#3b2a1a'); break;
    case 'stinger': { c.beginPath(); c.moveTo(-f * 16, -12); c.quadraticCurveTo(-f * 34, -28 + Math.sin(t * 3) * 2, -f * 20, -42); outlined(c, 5, col.body); c.beginPath(); c.moveTo(-f * 20, -44); c.lineTo(-f * 12, -40); c.lineTo(-f * 19, -37); c.closePath(); c.fillStyle = '#3b2a1a'; c.fill(); st(c, 1.5); break; }
    case 'blade': c.beginPath(); c.roundRect(f > 0 ? 20 : -26, -22, 6, 22, 2); c.fillStyle = '#9a9aa8'; c.fill(); st(c, 2); c.save(); c.beginPath(); c.rect(-18, -12, 36, 3); c.clip(); c.fillStyle = INK; for (let k = -20; k < 20; k += 6) { c.beginPath(); c.moveTo(k, -9); c.lineTo(k + 3, -12); c.lineTo(k + 6, -12); c.lineTo(k + 3, -9); c.fill(); } c.restore(); break;
    case 'crest': for (let k = 0; k < 4; k++) { const ang = Math.PI * (1.15 + k * 0.23), bx = Math.cos(ang) * 10, by = -19 + Math.sin(ang) * 10; c.beginPath(); c.moveTo(bx - 3, by + 1); c.lineTo(bx * 1.5, by - 7 - Math.sin(t * 8 + k) * 1.5); c.lineTo(bx + 3, by + 1); c.closePath(); c.fillStyle = k % 2 ? '#ffd23f' : '#ff7a2e'; c.fill(); st(c, 1.5); } break;
    case 'pilot': c.beginPath(); c.arc(0, -25, 10.5, Math.PI, 0); c.closePath(); c.fillStyle = '#7a4a2a'; c.fill(); st(c, 2); for (const gx of [-3.5, 3.5]) { c.beginPath(); c.arc(gx, -29, 3, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); st(c, 1.6); } c.beginPath(); c.moveTo(-f * 8, -21); c.quadraticCurveTo(-f * 18, -24 + Math.sin(t * 9) * 3, -f * 28, -20 + Math.sin(t * 9 + 1) * 3); outlined(c, 3, '#fff'); break;
    case 'antennae': for (const ax of [-4, 4]) { c.beginPath(); c.moveTo(ax, -28); c.lineTo(ax * 2.2, -38); st(c, 1.8); c.beginPath(); c.arc(ax * 2.2, -39, 2.6, 0, 7); c.fillStyle = Math.floor(t * 4 + ax) % 2 ? '#d6ff6e' : '#7ed957'; c.fill(); st(c, 1.4); } c.beginPath(); c.arc(0, -19, 13.5, Math.PI, 0); c.fillStyle = 'rgba(200,240,255,.28)'; c.fill(); st(c, 1.6, 'rgba(255,255,255,.8)'); break;
    case 'chef': c.beginPath(); c.rect(-6, -35, 12, 7); c.fillStyle = '#fff'; c.fill(); st(c, 1.8); c.beginPath(); c.arc(-5, -37, 4.5, 0, 7); c.arc(0, -40, 5, 0, 7); c.arc(5, -37, 4.5, 0, 7); c.fillStyle = '#fff'; c.fill(); st(c, 1.8); break;
    case 'crown': c.beginPath(); c.moveTo(-6, -28); c.lineTo(-6, -33); c.lineTo(-3, -30); c.lineTo(0, -35); c.lineTo(3, -30); c.lineTo(6, -33); c.lineTo(6, -28); c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); st(c, 1.6); c.beginPath(); c.arc(0, -30, 1.4, 0, 7); c.fillStyle = col.dark; c.fill(); break;
  }
}

export function drawHpBar(c, x, y, hp, max, w, col) {
  const k = Math.max(0, hp / max);
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(x - w / 2, y, w, 6, 3); c.fill();
  c.fillStyle = col || (k > 0.5 ? '#7ed957' : k > 0.25 ? '#ffd23f' : '#ff5d5d'); c.beginPath(); c.roundRect(x - w / 2, y, w * k, 6, 3); c.fill();
}

// ---------- projectiles ----------
export function drawProj(c, kind, x, y, vx, vy, t) {
  const a = Math.atan2(vy, vx);
  c.save(); c.translate(x, y);
  switch (kind) {
    case 'missile': c.rotate(a); c.beginPath(); c.roundRect(-9, -3.5, 16, 7, 3); c.fillStyle = '#e8e3f0'; c.fill(); st(c, 2); c.beginPath(); c.moveTo(7, -3.5); c.lineTo(12, 0); c.lineTo(7, 3.5); c.fillStyle = '#ff5d5d'; c.fill(); c.beginPath(); c.moveTo(-9, 0); c.lineTo(-17 - Math.random() * 6, 0); st(c, 5, '#ffb347'); break;
    case 'foreuse': c.rotate(a); c.beginPath(); c.moveTo(-8, -5); c.lineTo(10, 0); c.lineTo(-8, 5); c.closePath(); c.fillStyle = '#c9c9d6'; c.fill(); st(c, 2); c.strokeStyle = '#7a7a8a'; c.lineWidth = 1.5; for (let i = -4; i < 8; i += 4) { c.beginPath(); c.moveTo(i, -4 + (i + 8) * 0.2); c.lineTo(i + 2, 4 - (i + 8) * 0.2); c.stroke(); } break;
    case 'rebond': c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fillStyle = '#7ed957'; c.fill(); st(c, 2); break;
    case 'mine': c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fillStyle = '#4a4a5a'; c.fill(); st(c, 2); break;
    case 'napalm': c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fillStyle = '#ff7a2e'; c.fill(); st(c, 2); c.beginPath(); c.arc(-2, -2, 2.5, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); break;
    case 'pluie': c.rotate(a); c.fillStyle = '#ff3b3b'; c.fillRect(-7, -2.5, 14, 5); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-7, -2.5, 14, 5); c.beginPath(); c.moveTo(-7, 0); c.lineTo(-14, Math.random() * 4 - 2); st(c, 3, '#ffd23f'); break;
    case 'trounoir': { c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fillStyle = '#1a0f2e'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#b07cff'; c.stroke(); c.rotate(t * 8); c.beginPath(); c.arc(0, 0, 12, 0, 2); c.stroke(); break; }
    case 'mur': c.fillStyle = '#b5733f'; c.fillRect(-6, -6, 12, 12); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-6, -6, 12, 12); break;
    case 'teleport': c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fillStyle = '#6ef2ff'; c.fill(); st(c, 2); c.globalAlpha = 0.5; c.beginPath(); c.arc(0, 0, 11 + Math.sin(t * 20) * 2, 0, 7); c.stroke(); break;
    case 'poule': case 'chick': drawChicken(c, 0, 0, t); break;
    case 'rock': c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fillStyle = '#5a3a2a'; c.fill(); st(c, 2); c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fillStyle = '#ff7a2e'; c.fill(); break;
    case 'crate': drawCrate(c, 0, 0, t, true); break;
    case 'gros': c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fillStyle = '#2b2b36'; c.fill(); st(c, 2); c.beginPath(); c.arc(-2.5, -2.5, 2.5, 0, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); break;
    case 'bomblet': case 'bomb': c.beginPath(); c.arc(0, 0, kind === 'bomb' ? 6 : 4, 0, 7); c.fillStyle = '#2b2b36'; c.fill(); st(c, 1.8); break;
    default: c.beginPath(); c.arc(0, 0, 5.5, 0, 7); c.fillStyle = '#2b2b36'; c.fill(); st(c, 2); c.beginPath(); c.arc(-1.8, -1.8, 1.8, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
  }
  c.restore();
}

export function drawChicken(c, x, y, t) {
  c.save(); c.translate(x, y);
  const b = Math.abs(Math.sin(t * 18)) * 2;
  c.strokeStyle = '#f5a623'; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -2); c.lineTo(-3 + Math.sin(t * 18) * 3, 2); c.moveTo(3, -2); c.lineTo(3 - Math.sin(t * 18) * 3, 2); c.stroke();
  c.beginPath(); c.ellipse(0, -9 - b, 8, 7, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); st(c, 2);
  c.beginPath(); c.arc(5, -16 - b, 4.5, 0, 7); c.fillStyle = '#fff'; c.fill(); st(c, 2);
  c.beginPath(); c.moveTo(9, -16 - b); c.lineTo(13, -15 - b); c.lineTo(9, -14 - b); c.fillStyle = '#f5a623'; c.fill();
  c.beginPath(); c.arc(4, -21 - b, 2, 0, 7); c.arc(6.5, -21.5 - b, 1.8, 0, 7); c.fillStyle = '#ff3b3b'; c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(6, -17 - b, 1, 0, 7); c.fill();
  // mèche
  c.beginPath(); c.moveTo(-7, -12 - b); c.lineTo(-11, -18 - b); st(c, 1.5); c.fillStyle = Math.floor(t * 10) % 2 ? '#ffd23f' : '#ff5d2e'; c.beginPath(); c.arc(-11, -19 - b, 2, 0, 7); c.fill();
  c.restore();
}

export function drawCrate(c, x, y, t, falling) {
  c.save(); c.translate(x, y);
  if (falling) {
    c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-8, -14); c.lineTo(-14, -36); c.moveTo(8, -14); c.lineTo(14, -36); c.stroke();
    c.beginPath(); c.moveTo(-20, -36); c.quadraticCurveTo(0, -60, 20, -36); c.closePath(); c.fillStyle = '#ff6b5b'; c.fill(); st(c, 2);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-6, -36); c.quadraticCurveTo(0, -56, 6, -36); c.fill();
  }
  c.rotate(Math.sin(t * 2) * (falling ? 0.15 : 0));
  c.fillStyle = '#c98b4b'; c.fillRect(-9, -18, 18, 18); c.strokeStyle = INK; c.lineWidth = 2.2; c.strokeRect(-9, -18, 18, 18);
  c.fillStyle = '#ffd23f'; c.font = 'bold 13px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, -8.5);
  c.restore();
}

export function drawMine(c, x, y, t) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.ellipse(0, -3, 9, 4.5, 0, 0, 7); c.fillStyle = '#4a4a5a'; c.fill(); st(c, 2);
  c.beginPath(); c.arc(0, -6, 2.2, 0, 7); c.fillStyle = Math.floor(t * 3) % 2 ? '#ff3b3b' : '#661111'; c.fill();
  c.restore();
}

export function drawFire(c, fi, t) {
  for (let x = fi.x0; x < fi.x1; x += 14) {
    const h = 10 + Math.sin(t * 12 + x) * 4 + (fi.turns || 1) * 2;
    c.beginPath(); c.moveTo(x - 6, fi.y); c.quadraticCurveTo(x, fi.y - h * 2, x + 6, fi.y); c.fillStyle = 'rgba(255,120,40,.85)'; c.fill();
    c.beginPath(); c.moveTo(x - 3, fi.y); c.quadraticCurveTo(x, fi.y - h, x + 3, fi.y); c.fillStyle = 'rgba(255,220,80,.9)'; c.fill();
  }
}

// ---------- décors ----------
export function drawSky(c, mapId, W, H, seed) {
  const m = MAPS[mapId];
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, m.sky[0]); g.addColorStop(1, m.sky[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  let sd = seed || 3; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const sil = (col, base, amp, f, ph) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, base + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph) * amp * 0.3); c.lineTo(W, H); c.closePath(); c.fillStyle = col; c.fill(); };
  switch (mapId) {
    case 'collines': c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(W * 0.82, H * 0.15, 40, 0, 7); c.fill(); sil('rgba(90,150,120,.35)', H * 0.5, 40, 0.004, 1); sil('rgba(70,130,90,.35)', H * 0.6, 30, 0.007, 3); break;
    case 'desert': c.fillStyle = '#fff1c1'; c.beginPath(); c.arc(W * 0.2, H * 0.18, 50, 0, 7); c.fill(); sil('rgba(200,140,80,.35)', H * 0.55, 30, 0.003, 2); for (let i = 0; i < 3; i++) { const x = W * (0.3 + i * 0.25), y = H * 0.55; c.fillStyle = 'rgba(160,110,60,.35)'; c.beginPath(); c.moveTo(x - 40, y + 30); c.lineTo(x, y - 40); c.lineTo(x + 40, y + 30); c.fill(); } break;
    case 'banquise': sil('rgba(255,255,255,.6)', H * 0.5, 50, 0.005, 1); for (let i = 0; i < 4; i++) { const x = R() * W; c.fillStyle = 'rgba(200,230,255,.7)'; c.beginPath(); c.moveTo(x - 50, H * 0.58); c.lineTo(x - 10, H * 0.38); c.lineTo(x + 30, H * 0.45); c.lineTo(x + 60, H * 0.58); c.fill(); } break;
    case 'ville': for (let i = 0; i < 18; i++) { const w = 40 + R() * 50, h = 80 + R() * 180, x = R() * W; c.fillStyle = 'rgba(80,90,120,.35)'; c.fillRect(x, H * 0.65 - h, w, h + 200); c.fillStyle = 'rgba(255,230,150,.35)'; for (let k = 0; k < 6; k++) c.fillRect(x + 6 + (k % 2) * (w / 2 - 4), H * 0.65 - h + 10 + Math.floor(k / 2) * 24, 8, 10); } break;
    case 'volcan': c.fillStyle = 'rgba(40,10,10,.5)'; c.beginPath(); c.moveTo(W * 0.3, H); c.lineTo(W * 0.46, H * 0.2); c.lineTo(W * 0.54, H * 0.2); c.lineTo(W * 0.7, H); c.fill(); c.fillStyle = 'rgba(255,120,40,.5)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(W * (0.47 + R() * 0.06), H * (0.05 + R() * 0.12), 10 + R() * 14, 0, 7); c.fill(); } break;
    case 'lune': c.fillStyle = '#fff'; for (let i = 0; i < 120; i++) { c.globalAlpha = 0.3 + R() * 0.7; c.fillRect(R() * W, R() * H * 0.8, 2, 2); } c.globalAlpha = 1; c.fillStyle = '#4aa3ff'; c.beginPath(); c.arc(W * 0.15, H * 0.2, 46, 0, 7); c.fill(); c.fillStyle = '#7ed957'; c.beginPath(); c.arc(W * 0.14, H * 0.18, 18, 0, 7); c.arc(W * 0.18, H * 0.25, 12, 0, 7); c.fill(); break;
    case 'iles': for (let i = 0; i < 5; i++) { const x = R() * W, y = H * (0.2 + R() * 0.5); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x, y, 60, 18, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(120,170,120,.4)'; c.beginPath(); c.ellipse(x + 100, y + 40, 40, 12, 0, 0, 7); c.fill(); } break;
    case 'bonbons': for (let i = 0; i < 6; i++) { const x = R() * W, y = H * (0.3 + R() * 0.3); c.fillStyle = ['rgba(255,140,200,.4)', 'rgba(140,200,255,.4)', 'rgba(255,220,120,.4)'][i % 3]; c.beginPath(); c.arc(x, y, 30 + R() * 30, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(W * 0.45, H * 0.25, 120, 140); for (let k = 0; k < 4; k++) c.fillRect(W * 0.45 + k * 34, H * 0.22, 18, 18); break;
  }
  // nuages
  if (mapId !== 'lune') { c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const x = R() * W, y = H * (0.06 + R() * 0.25), r = 16 + R() * 18; c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r, y + 4, r * 0.8, 0, 7); c.arc(x - r, y + 6, r * 0.7, 0, 7); c.fill(); } }
}

// Terrain : image lisse à la résolution de l'écran, mise à jour à chaque cratère
export class TerrainView {
  constructor(def, scale) {
    this.def = def; this.m = MAPS[def.map]; this.scale = scale;
    this.cv = document.createElement('canvas');
    this.cv.width = Math.ceil(WW * scale); this.cv.height = Math.ceil(WH * scale);
    this.c = this.cv.getContext('2d');
    this.c.setTransform(scale, 0, 0, scale, 0, 0);
    this.pat = this.makePattern();
    this.drawBase();
  }
  makePattern() {
    const p = document.createElement('canvas'); p.width = p.height = 32;
    const c = p.getContext('2d'); const gr = this.m.ground;
    c.fillStyle = gr.dirt; c.fillRect(0, 0, 32, 32);
    c.fillStyle = gr.dark;
    for (let i = 0; i < 7; i++) { c.beginPath(); c.arc((i * 13) % 32, (i * 7 + 5) % 32, 1.6 + (i % 3) * 0.6, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, 10, 32, 2);
    return this.c.createPattern(p, 'repeat');
  }
  drawBase() {
    const c = this.c, def = this.def, gr = this.m.ground, h = def.heights;
    c.save();
    c.beginPath(); c.moveTo(0, WH + 10);
    for (let i = 0; i < GW; i++) c.lineTo(i * CELL + CELL / 2, h[i] * CELL);
    c.lineTo(WW, WH + 10); c.closePath();
    c.fillStyle = this.pat; c.fill();
    // herbe / neige / sable sur le dessus
    c.beginPath(); for (let i = 0; i < GW; i++) { const x = i * CELL + CELL / 2, y = h[i] * CELL; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    if (h.some(v => v < GH)) { c.strokeStyle = gr.top; c.lineWidth = 12; c.stroke(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); }
    for (const s of def.shapes || []) {
      if (s.t === 'rect') {
        const x = s.x0 * CELL, y = s.y0 * CELL, w = (s.x1 - s.x0 + 1) * CELL, hh = (s.y1 - s.y0 + 1) * CELL;
        c.fillStyle = s.b ? '#7d8494' : this.m.gen === 'candy' ? '#fff' : this.m.gen === 'ice' ? '#d8f0ff' : this.pat; c.fillRect(x, y, w, hh);
        if (s.b) { c.fillStyle = 'rgba(255,230,150,.55)'; for (let yy = y + 10; yy < y + hh - 14; yy += 22) for (let xx = x + 8; xx < x + w - 10; xx += 18) c.fillRect(xx, yy, 8, 11); }
        if (this.m.gen === 'candy') { c.strokeStyle = '#ff5fa2'; c.lineWidth = 4; for (let yy = y; yy < y + hh; yy += 14) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy + 8); c.stroke(); } }
        c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(x, y, w, hh);
      } else if (s.t === 'ell') {
        c.save(); c.beginPath(); c.ellipse(s.cx * CELL, s.cy * CELL, s.rx * CELL, s.ry * CELL, 0, 0, 7);
        if (!s.full) { c.rect(0, 0, WW, (s.cy - Math.floor(s.ry * 0.35)) * CELL); }
        c.restore();
        c.save(); c.beginPath(); c.rect(0, (s.cy - Math.floor(s.ry * 0.35)) * CELL * (s.full ? 0 : 1), WW, WH); c.clip();
        c.beginPath(); c.ellipse(s.cx * CELL, s.cy * CELL, s.rx * CELL, s.ry * CELL, 0, 0, 7);
        c.fillStyle = s.full ? (['#ff8fc8', '#7cc6ff', '#ffd23f'][s.cx % 3]) : this.pat; c.fill(); st(c, 2.5);
        c.restore();
        if (!s.full) { const yt = (s.cy - Math.floor(s.ry * 0.35)) * CELL, half = Math.sqrt(1 - Math.pow(Math.floor(s.ry * 0.35) / s.ry, 2)) * s.rx * CELL; c.beginPath(); c.moveTo(s.cx * CELL - half, yt); c.lineTo(s.cx * CELL + half, yt); c.strokeStyle = gr.top; c.lineWidth = 10; c.stroke(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); }
      } else if (s.t === 'hole') {
        c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(s.cx * CELL, s.cy * CELL, s.rx * CELL, s.ry * CELL, 0, 0, 7); c.fill(); c.restore();
        if (this.m.gen === 'volcano') { c.save(); c.beginPath(); c.ellipse(s.cx * CELL, s.cy * CELL + 6, s.rx * CELL * 0.8, s.ry * CELL * 0.5, 0, 0, 7); c.fillStyle = '#ff7a2e'; c.fill(); c.restore(); }
      }
    }
    c.restore();
  }
  apply(op) {
    const c = this.c;
    if (op.t === 'c') {
      const x = op.x * CELL, y = op.y * CELL, r = op.r * CELL;
      c.save();
      c.globalCompositeOperation = 'source-atop'; c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.fillStyle = 'rgba(40,25,15,.55)'; c.fill();
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.restore();
    } else if (op.t === 'a' || op.t === 'ac') {
      c.save();
      if (op.t === 'a') { const x = op.x0 * CELL, y = op.y0 * CELL, w = (op.x1 - op.x0 + 1) * CELL, h = (op.y1 - op.y0 + 1) * CELL; c.fillStyle = '#b5733f'; c.fillRect(x, y, w, h); c.strokeStyle = '#7a4521'; c.lineWidth = 2; for (let yy = y + 8; yy < y + h; yy += 10) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); } c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(x, y, w, h); }
      else { c.beginPath(); c.arc(op.x * CELL, op.y * CELL, op.r * CELL, 0, 7); c.fillStyle = this.pat; c.fill(); }
      c.restore();
    }
  }
}

export function drawLava(c, W, t) {
  const y = WH - 34;
  c.beginPath(); c.moveTo(0, WH);
  for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x * 0.03 + t * 2) * 4);
  c.lineTo(W, WH); c.closePath();
  const g = c.createLinearGradient(0, y, 0, WH); g.addColorStop(0, '#ffb347'); g.addColorStop(1, '#ff3b1e');
  c.fillStyle = g; c.fill();
  c.fillStyle = 'rgba(255,240,150,.7)'; for (let i = 0; i < 8; i++) { const x = (i * 211 + t * 30) % W; c.beginPath(); c.arc(x, y + 12, 3 + Math.sin(t * 3 + i) * 1.5, 0, 7); c.fill(); }
}

export const WEAPON_ICON_COLORS = { obus: '#2b2b36', gros: '#2b2b36', triple: '#2b2b36', rebond: '#7ed957', frag: '#5a5a6a', mur: '#b5733f', repair: '#7ed957', shield: '#6ec6ff', missile: '#e8e3f0', foreuse: '#c9c9d6', laser: '#ff5fa2', mine: '#4a4a5a', napalm: '#ff7a2e', pluie: '#ff3b3b', trounoir: '#1a0f2e', teleport: '#6ef2ff', poule: '#fff' };

export function weaponIcon(c, w, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s / 24, s / 24);
  switch (w) {
    case 'triple': for (const dx of [-7, 0, 7]) { c.beginPath(); c.arc(dx, dx === 0 ? -4 : 2, 4.5, 0, 7); c.fillStyle = '#2b2b36'; c.fill(); st(c, 1.5); } break;
    case 'frag': c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fillStyle = '#5a5a6a'; c.fill(); st(c, 1.8); for (let i = 0; i < 5; i++) { const a = i * 1.256; c.beginPath(); c.arc(Math.cos(a) * 10, Math.sin(a) * 10, 2.4, 0, 7); c.fillStyle = '#2b2b36'; c.fill(); } break;
    case 'repair': c.fillStyle = '#7ed957'; c.fillRect(-3, -9, 6, 18); c.fillRect(-9, -3, 18, 6); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(-3, -9, 6, 18); c.strokeRect(-9, -3, 18, 6); break;
    case 'shield': c.beginPath(); c.moveTo(0, -10); c.lineTo(9, -6); c.quadraticCurveTo(8, 6, 0, 11); c.quadraticCurveTo(-8, 6, -9, -6); c.closePath(); c.fillStyle = '#6ec6ff'; c.fill(); st(c, 1.8); break;
    case 'laser': c.beginPath(); c.moveTo(-10, 6); c.lineTo(10, -6); st(c, 4, '#ff5fa2'); c.beginPath(); c.moveTo(-10, 6); c.lineTo(10, -6); st(c, 1.5, '#fff'); break;
    case 'mine': drawMine(c, 0, 5, t); break;
    case 'obus': default: drawProj(c, w === 'obus' ? 'shell' : w, 0, 0, 1, -0.6, t);
  }
  c.restore();
}
