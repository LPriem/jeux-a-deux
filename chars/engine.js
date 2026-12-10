// Moteur des Chars Râleurs : terrain destructible en grille, physique, résolution d'un tour.
// Le téléphone du joueur actif calcule tout le tour et l'enregistre (trajectoires + événements),
// l'autre téléphone se contente de rejouer l'enregistrement : pas de désynchronisation possible.
import { WW, WH, CELL, GW, GH, WEAPONS, TANKS, ENEMIES, MAPS } from './data.js?v=1796907809';

export const G = 420, SHOT_V = 800, JUMP_V = 500, WIND_A = 100, DT = 1 / 60;
export const LAVA_Y = WH - 34;
const TANK_R = 20;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const r1 = v => Math.round(v * 10) / 10;

// ---------- génération du terrain (sur le téléphone de l'hôte, puis partagée) ----------
export function genTerrain(mapId, seed, spawnXs) {
  const R = rng(seed), m = MAPS[mapId];
  const heights = new Array(GW).fill(GH);
  const shapes = [];
  const ph = [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28];
  const wave = (i, base, amps, freqs) => base + amps.reduce((a, A, k) => a + A * Math.sin(i * freqs[k] + ph[k]), 0);
  if (m.gen === 'hills' || m.gen === 'candy') {
    for (let i = 0; i < GW; i++) heights[i] = wave(i, GH * 0.6, [GH * 0.12, GH * 0.06, GH * 0.025], [0.012, 0.031, 0.09]);
    if (m.gen === 'candy') for (let k = 0; k < 4; k++) { const cx = Math.floor(GW * (0.25 + k * 0.17 + (R() - 0.5) * 0.05)); shapes.push({ t: 'rect', x0: cx - 2, y0: Math.floor(heights[cx] - 26 - R() * 18), x1: cx + 2, y1: Math.floor(heights[cx]) + 2 }, { t: 'ell', cx, cy: Math.floor(heights[cx] - 32 - R() * 14), rx: 8, ry: 8, full: true }); }
  } else if (m.gen === 'dunes') {
    for (let i = 0; i < GW; i++) heights[i] = wave(i, GH * 0.64, [GH * 0.1, GH * 0.05, GH * 0.01], [0.009, 0.022, 0.12]);
  } else if (m.gen === 'ice') {
    for (let i = 0; i < GW; i++) heights[i] = wave(i, GH * 0.62, [GH * 0.08, GH * 0.03], [0.014, 0.05]);
    for (let k = 0; k < 3; k++) { const cx = Math.floor(GW * (0.32 + k * 0.18)); shapes.push({ t: 'rect', x0: cx - 4, y0: Math.floor(heights[cx] - 30 - R() * 20), x1: cx + 4, y1: Math.floor(heights[cx]) + 2 }); }
  } else if (m.gen === 'city') {
    for (let i = 0; i < GW; i++) heights[i] = GH * 0.8 + Math.sin(i * 0.05 + ph[0]) * 2;
    let x = Math.floor(GW * 0.24);
    while (x < GW * 0.76) { const w = 12 + Math.floor(R() * 12), h = 20 + Math.floor(R() * 38); shapes.push({ t: 'rect', x0: x, y0: Math.floor(GH * 0.8 - h), x1: x + w, y1: Math.floor(GH * 0.8) + 2, b: 1 }); x += w + 6 + Math.floor(R() * 10); }
  } else if (m.gen === 'volcano') {
    for (let i = 0; i < GW; i++) { const d = (i - GW / 2) / (GW * 0.18); heights[i] = GH * 0.7 - GH * 0.32 * Math.exp(-d * d) + Math.sin(i * 0.07 + ph[0]) * 3; }
    shapes.push({ t: 'hole', cx: GW / 2, cy: Math.floor(GH * 0.4), rx: 9, ry: 7 });
  } else if (m.gen === 'moon') {
    for (let i = 0; i < GW; i++) heights[i] = wave(i, GH * 0.62, [GH * 0.08, GH * 0.04], [0.01, 0.04]);
    for (let k = 0; k < 4; k++) { const cx = Math.floor(GW * (0.3 + k * 0.14 + (R() - 0.5) * 0.05)); shapes.push({ t: 'hole', cx, cy: Math.floor(heights[cx]) - 2, rx: 12 + Math.floor(R() * 8), ry: 6 + Math.floor(R() * 4) }); }
  } else if (m.gen === 'islands') {
    const xs = (spawnXs || []).slice();
    for (let k = 0; k < 4; k++) xs.push(0.3 + k * 0.14 + (R() - 0.5) * 0.06);
    for (const fx of xs) { const cx = Math.floor(GW * fx); shapes.push({ t: 'ell', cx, cy: Math.floor(GH * (0.5 + (R() - 0.5) * 0.25)), rx: 22 + Math.floor(R() * 14), ry: 14 + Math.floor(R() * 8) }); }
  }
  for (let i = 0; i < GW; i++) heights[i] = Math.round(Math.max(GH * 0.15, Math.min(GH - 3, heights[i])));
  // garde de la place au sol pour les chars au départ (pas dans un immeuble)
  if (m.gen === 'city' && spawnXs) for (const fx of spawnXs) { const cx = Math.floor(GW * fx); for (const s of shapes) if (s.b && cx >= s.x0 - 6 && cx <= s.x1 + 6) s.dead = 1; }
  return { map: mapId, heights, shapes: shapes.filter(s => !s.dead) };
}

export class Terrain {
  constructor(def) {
    this.def = def;
    this.m = new Uint8Array(GW * GH);
    const h = def.heights;
    for (let i = 0; i < GW; i++) for (let j = Math.max(0, h[i]); j < GH; j++) this.m[j * GW + i] = 1;
    for (const s of def.shapes || []) this.shape(s);
  }
  shape(s) {
    if (s.t === 'rect') this.fillRect(s.x0, s.y0, s.x1, s.y1, 1);
    else if (s.t === 'ell' || s.t === 'hole') {
      const v = s.t === 'ell' ? 1 : 0;
      for (let dy = -s.ry; dy <= s.ry; dy++) for (let dx = -s.rx; dx <= s.rx; dx++) {
        if (dx * dx * s.ry * s.ry + dy * dy * s.rx * s.rx > s.rx * s.rx * s.ry * s.ry) continue;
        if (v && !s.full && dy < -Math.floor(s.ry * 0.35)) continue;
        this.set(s.cx + dx, s.cy + dy, v);
      }
    }
  }
  set(i, j, v) { if (i >= 0 && i < GW && j >= 0 && j < GH) this.m[j * GW + i] = v; }
  fillRect(x0, y0, x1, y1, v) { for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) this.set(i, j, v); }
  circle(cx, cy, cr, v) { for (let dy = -cr; dy <= cr; dy++) for (let dx = -cr; dx <= cr; dx++) if (dx * dx + dy * dy <= cr * cr) this.set(cx + dx, cy + dy, v); }
  apply(op) {
    if (op.t === 'c') this.circle(op.x, op.y, op.r, 0);
    else if (op.t === 'ac') this.circle(op.x, op.y, op.r, 1);
    else if (op.t === 'a') this.fillRect(op.x0, op.y0, op.x1, op.y1, 1);
  }
  solid(x, y) {
    const i = Math.floor(x / CELL), j = Math.floor(y / CELL);
    if (i < 0 || i >= GW || j < 0) return false;
    if (j >= GH) return !MAPS[this.def.map].void;
    return this.m[j * GW + i] === 1;
  }
  clone() { const t = Object.create(Terrain.prototype); t.def = this.def; t.m = new Uint8Array(this.m); return t; }
  groundBelow(x, y) { for (let yy = Math.max(0, y); yy < WH + 40; yy += 2) if (this.solid(x, yy)) return yy; return null; }
}

// trajectoire prévisionnelle (aperçu de visée)
export function predictPath(ter, map, x, y, vx, vy, wind, frac, noWind, tanks, selfId) {
  const pts = [];
  const g = G * map.grav, wa = noWind ? 0 : wind * WIND_A * map.wind;
  let t = 0;
  for (let s = 0; s < 60 * 8; s++) {
    vy += g * DT; vx += wa * DT; x += vx * DT; y += vy * DT; t += DT;
    if (s % 2 === 0) pts.push([x, y]);
    if (x < -100 || x > WW + 100 || y > WH + 40) break;
    if (ter.solid(x, y)) { pts.push([x, y]); break; }
    if (tanks && Object.values(tanks).some(o => o.alive && o.id !== selfId && Math.hypot(o.x - x, o.y - 11 - y) < TANK_R)) break;
  }
  const n = Math.max(2, Math.floor(pts.length * frac));
  return pts.slice(0, n);
}

export function aimVector(theta, power, kind, tank) {
  const v = kind === 'jump' ? JUMP_V * (TANKS[tank.type] ? TANKS[tank.type].jump : 1) * power : SHOT_V * power;
  const a = theta * Math.PI / 180;
  return [Math.cos(a) * v, -Math.sin(a) * v];
}
export function barrel(tank, theta) { const a = theta * Math.PI / 180; return [tank.x + Math.cos(a) * 24, tank.y - 18 - Math.sin(a) * 24]; }

const SUB = { bomblet: { dmg: 12, r: 18 }, bomb: { dmg: 18, r: 26 }, rock: { dmg: 22, r: 30 }, tri: { dmg: 22, r: 26 } };

// ---------- résolution d'un tour ----------
export function simulateTurn(state0, terrain0, action, seed) {
  const S = JSON.parse(JSON.stringify(state0));
  const ter = terrain0.clone();
  const map = MAPS[S.map];
  const R = rng(seed);
  const g = G * map.grav;
  const tl = { tracks: [], ev: [] };
  const ops = [];
  let step = 0;
  const F = () => step >> 1;
  const ev = (o) => { o.f = F(); tl.ev.push(o); };
  const tanks = S.tanks;
  const projs = [], bodies = new Map(), chicks = [], fcrates = [];
  let pid = 0;
  const track = (id, kind, x, y) => { const t = { id, kind, f0: F(), pts: [[r1(x), r1(y)]] }; tl.tracks.push(t); return t; };
  const self = tanks[action.by];
  const dmgMul = t => (t && TANKS[t.type] ? TANKS[t.type].dmg : 1);
  S.dmgBy = S.dmgBy || {};

  const carve = (x, y, r) => {
    if (r <= 0) return;
    const op = { t: 'c', x: Math.round(x / CELL), y: Math.round(y / CELL), r: Math.max(1, Math.round(r / CELL)) };
    ter.apply(op); ops.push(op); ev({ e: 'op', op });
  };
  const addOp = op => { ter.apply(op); ops.push(op); ev({ e: 'op', op }); unstick(); };
  const unstick = () => { for (const t of Object.values(tanks)) if (t.alive && ter.solid(t.x, t.y - 4)) { let k = 0; while (ter.solid(t.x, t.y - 4) && k < 60) { t.y -= 2; k++; } ev({ e: 'pos', id: t.id, x: r1(t.x), y: r1(t.y) }); } };

  const damage = (t, v, owner) => {
    if (!t.alive || v <= 0) return;
    v = Math.round(v);
    if (t.shield > 0) { const a = Math.min(t.shield, v); t.shield -= a; v -= a; ev({ e: 'shield', id: t.id, v: t.shield }); }
    if (v <= 0) return;
    t.hp = Math.max(0, t.hp - v);
    const o = tanks[owner];
    if (o && o.team !== t.team) S.dmgBy[owner] = (S.dmgBy[owner] || 0) + v;
    ev({ e: 'dmg', id: t.id, v, hp: t.hp, x: r1(t.x), y: r1(t.y - 30) });
    if (t.hp <= 0) kill(t, owner);
  };
  const kill = (t, why) => {
    if (!t.alive) return;
    t.alive = false; t.hp = 0;
    bodies.delete(t.id);
    ev({ e: 'die', id: t.id, x: r1(t.x), y: r1(t.y) });
    if (t.y < WH) ev({ e: 'boom', x: r1(t.x), y: r1(t.y - 10), r: 34, big: 1 });
  };
  const launch = (t, vx, vy) => {
    if (!t.alive) return;
    let b = bodies.get(t.id);
    if (!b) { b = { id: t.id, vx: 0, vy: 0, top: t.y, tr: track(t.id, 'tank', t.x, t.y) }; bodies.set(t.id, b); }
    b.vx += vx; b.vy += vy; b.top = Math.min(b.top, t.y);
  };
  const explode = (x, y, r, dmg, owner, opts = {}) => {
    const inLava = map.lava && y > LAVA_Y;
    if (!opts.noCarve && !inLava) carve(x, y, r);
    ev({ e: 'boom', x: r1(x), y: r1(y), r, big: r > 40 ? 1 : 0 });
    for (const t of Object.values(tanks)) {
      if (!t.alive) continue;
      const d = Math.hypot(t.x - x, t.y - 11 - y);
      if (d < r * 1.5 + 6) {
        const k = Math.max(0, 1 - d / (r * 1.5 + 6));
        damage(t, dmg * dmgMul(tanks[owner]) * (0.35 + 0.65 * k), owner);
        if (t.alive && r > 10) { const dx = (t.x - x) || (R() - 0.5), dy = (t.y - 11 - y); const n = Math.hypot(dx, dy) || 1; launch(t, dx / n * 185 * k, -95 - 110 * k + dy / n * 48 * k); }
      }
    }
    for (const mi of S.mines.slice()) if (Math.hypot(mi.x - x, mi.y - y) < r * 1.2 + 10) mineBoom(mi);
    for (const c of S.crates.slice()) if (Math.hypot(c.x - x, c.y - 10 - y) < r + 16) pickCrate(c, tanks[owner]);
  };
  const mineBoom = mi => {
    const i = S.mines.indexOf(mi); if (i < 0) return;
    S.mines.splice(i, 1); ev({ e: 'mineGone', id: mi.id });
    explode(mi.x, mi.y - 4, WEAPONS.mine.r, WEAPONS.mine.dmg, mi.owner);
  };
  const pickCrate = (c, t) => {
    const i = S.crates.indexOf(c); if (i < 0) return;
    S.crates.splice(i, 1);
    const fc = fcrates.find(o => o.c === c); if (fc) fcrates.splice(fcrates.indexOf(fc), 1);
    let what = c.content;
    if (t && t.alive) {
      if (what === 'heal') { t.hp = Math.min(t.max, t.hp + 25); ev({ e: 'heal', id: t.id, hp: t.hp }); }
      else if (t.inv) { t.inv[what] = (t.inv[what] || 0) + (what === 'obus' ? 0 : 1); }
      ev({ e: 'crateGone', id: c.id, by: t.id, what, x: r1(c.x), y: r1(c.y) });
    } else ev({ e: 'crateGone', id: c.id, by: null, what, x: r1(c.x), y: r1(c.y) });
  };
  const nearestEnemy = (x, y, owner) => {
    let best = null, bd = 1e9;
    const team = tanks[owner] ? tanks[owner].team : null;
    for (const t of Object.values(tanks)) if (t.alive && t.team !== team) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; best = t; } }
    return best;
  };
  const surfaceUp = (x, y) => { let k = 0; while (ter.solid(x, y) && k < 80) { y -= 2; k++; } return y; };
  const normalAt = (x, y) => {
    let nx = 0, ny = 0;
    for (let a = 0; a < 16; a++) { const ang = a / 16 * 6.283, px = x + Math.cos(ang) * 10, py = y + Math.sin(ang) * 10; if (ter.solid(px, py)) { nx -= Math.cos(ang); ny -= Math.sin(ang); } }
    const n = Math.hypot(nx, ny) || 1; return [nx / n, ny / n];
  };
  const newProj = (kind, x, y, vx, vy, owner, extra) => { const p = Object.assign({ id: 'q' + (pid++), kind, x, y, vx, vy, owner, t: 0, b: 0 }, extra || {}); p.tr = track(p.id, kind, x, y); projs.push(p); return p; };

  const impact = (p, hitTank) => {
    const W = WEAPONS[p.kind] || {};
    const owner = p.owner;
    switch (p.kind) {
      case 'rebond':
        if (!hitTank && p.b < 3) { bounce(p, 0.72); p.b++; ev({ e: 'bump', x: r1(p.x), y: r1(p.y) }); return false; }
        explode(p.x, p.y, W.r, W.dmg, owner); return true;
      case 'frag':
        explode(p.x, p.y, W.r, W.dmg, owner);
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.45 + (R() - 0.5) * 0.3, sp = 180 + R() * 110; newProj('bomblet', p.x, p.y - 8, Math.cos(a) * sp, Math.sin(a) * sp, owner); }
        return true;
      case 'foreuse':
        if (hitTank) { explode(p.x, p.y, W.r, W.dmg, owner); return true; }
        if (!p.drill) { p.drill = 140; p.dl = 0; const n = Math.hypot(p.vx, p.vy) || 1; p.vx = p.vx / n * 330; p.vy = p.vy / n * 330; ev({ e: 'drill', x: r1(p.x), y: r1(p.y) }); }
        return false;
      case 'mine': {
        const y = surfaceUp(p.x, p.y);
        const mi = { id: 'm' + (S.mineN = (S.mineN || 0) + 1), x: r1(p.x), y: r1(y), owner };
        S.mines.push(mi); ev({ e: 'mine', mine: mi }); return true;
      }
      case 'napalm': {
        explode(p.x, p.y, W.r, W.dmg, owner);
        const y = surfaceUp(p.x, p.y);
        const fi = { id: 'f' + (S.fireN = (S.fireN || 0) + 1), x0: r1(p.x - 60), x1: r1(p.x + 60), y: r1(y), turns: 3, owner };
        S.fires.push(fi); ev({ e: 'fire', fire: fi }); return true;
      }
      case 'pluie':
        ev({ e: 'flare', x: r1(p.x), y: r1(p.y) });
        for (let i = 0; i < 6; i++) newProj('bomb', p.x + (i - 2.5) * 42 + (R() - 0.5) * 16, -50 - i * 28, (R() - 0.5) * 16, 130, owner);
        return true;
      case 'trounoir': {
        ev({ e: 'hole', x: r1(p.x), y: r1(p.y) });
        for (const t of Object.values(tanks)) if (t.alive) { const dx = p.x - t.x, dy = p.y - (t.y - 11), d = Math.hypot(dx, dy); if (d < 190 && d > 1) launch(t, dx / d * Math.min(260, 470 - d), -140); }
        explode(p.x, p.y, W.r, W.dmg, owner); return true;
      }
      case 'mur': {
        const cx = Math.round(p.x / CELL), cy = Math.round(surfaceUp(p.x, p.y) / CELL);
        addOp({ t: 'a', x0: cx - 3, y0: cy - 30, x1: cx + 3, y1: cy + 2 });
        ev({ e: 'wall', x: r1(p.x), y: r1(p.y) }); return true;
      }
      case 'teleport': {
        const t = tanks[owner];
        if (t && t.alive) { const y = surfaceUp(p.x, p.y); t.x = Math.max(16, Math.min(WW - 16, p.x)); t.y = y; bodies.delete(t.id); ev({ e: 'tp', id: t.id, x: r1(t.x), y: r1(t.y) }); settleCheck(t); }
        return true;
      }
      case 'poule': {
        const y = surfaceUp(p.x, p.y);
        const tg = nearestEnemy(p.x, y, owner);
        const c = { id: 'c' + (pid++), x: p.x, y, vy: 0, dir: tg ? Math.sign(tg.x - p.x) || 1 : 1, t: 0, owner };
        c.tr = track(c.id, 'chick', c.x, c.y); chicks.push(c); return true;
      }
      default: {
        const sub = SUB[p.kind] || W;
        if (map.bouncy && !hitTank && !p.b && p.kind !== 'rock') { bounce(p, 0.6); p.b = 1; return false; }
        explode(p.x, p.y, sub.r, sub.dmg, owner); return true;
      }
    }
  };
  const bounce = (p, damp) => {
    const [nx, ny] = normalAt(p.x, p.y);
    const dot = p.vx * nx + p.vy * ny;
    p.vx = (p.vx - 2 * dot * nx) * damp; p.vy = (p.vy - 2 * dot * ny) * damp;
    let k = 0; while (ter.solid(p.x, p.y) && k < 20) { p.x += nx * 2; p.y += ny * 2; k++; }
  };

  const settleCheck = t => {
    if (!t.alive || bodies.has(t.id)) return;
    if (!(ter.solid(t.x, t.y + 2) || ter.solid(t.x - 9, t.y + 2) || ter.solid(t.x + 9, t.y + 2))) launch(t, 0, 0);
  };
  const landed = (t, b) => {
    const fall = t.y - b.top;
    if (fall > 120) damage(t, (fall - 120) * 0.24, b.pusher || t.id);
    for (const mi of S.mines.slice()) if (t.alive && Math.hypot(mi.x - t.x, mi.y - t.y) < 30) mineBoom(mi);
  };

  // ---- action ----
  if (self && self.alive) {
    if (action.item && self.inv && self.inv[action.item] > 0) {
      self.inv[action.item]--;
      if (action.item === 'repair') { self.hp = Math.min(self.max, self.hp + 30); ev({ e: 'heal', id: self.id, hp: self.hp }); }
      if (action.item === 'shield') { self.shield = 50; ev({ e: 'shield', id: self.id, v: 50 }); }
    }
    if (action.type === 'jump') {
      const [vx, vy] = aimVector(action.a, action.p, 'jump', self);
      ev({ e: 'jump', id: self.id });
      launch(self, vx, vy);
      bodies.get(self.id).jump = 1;
    } else if (action.type === 'shoot') {
      const w = action.w || 'obus';
      if (w !== 'obus' && self.inv) { if (!(self.inv[w] > 0)) action.w = 'obus'; else self.inv[w]--; }
      const kind = action.w || 'obus';
      const [bx, by] = barrel(self, action.a);
      const [vx, vy] = aimVector(action.a, action.p, 'shoot', self);
      ev({ e: 'shot', id: self.id, a: action.a, w: kind });
      if (kind === 'triple') for (const da of [-6, 0, 6]) { const [vx2, vy2] = aimVector(action.a + da, action.p, 'shoot', self); newProj('tri', bx, by, vx2, vy2, self.id); }
      else if (kind === 'laser') {
        const a = action.a * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a);
        let x = bx, y = by, len = 0; const hit = new Set();
        while (len < 1800 && x > -20 && x < WW + 20 && y > -400 && y < WH + 20) {
          x += dx * 8; y += dy * 8; len += 8;
          if (len % 24 === 0 && ter.solid(x, y)) carve(x, y, 9);
          for (const t of Object.values(tanks)) if (t.alive && t.id !== self.id && !hit.has(t.id) && Math.hypot(t.x - x, t.y - 11 - y) < 20) { hit.add(t.id); damage(t, WEAPONS.laser.dmg * dmgMul(self), self.id); }
        }
        ev({ e: 'beam', x1: r1(bx), y1: r1(by), x2: r1(x), y2: r1(y) });
        step += 30;
      } else newProj(kind, bx, by, vx, vy, self.id);
    }
  }

  // ---- boucle physique ----
  const run = () => {
    let guard = 0;
    while ((projs.length || bodies.size || chicks.length || fcrates.length) && guard++ < 60 * 16) {
      step++;
      const rec = step % 2 === 0;
      // obus
      for (let i = projs.length - 1; i >= 0; i--) {
        const p = projs[i];
        p.t += DT;
        let done = false;
        if (p.drill) {
          const n = Math.ceil(330 * DT / 3);
          for (let s = 0; s < n && !done; s++) {
            p.x += p.vx * DT / n; p.y += p.vy * DT / n; p.dl += 330 * DT / n; p.drill -= 330 * DT / n;
            if (p.dl > 11) { p.dl = 0; carve(p.x, p.y, 10); }
            for (const t of Object.values(tanks)) if (t.alive && Math.hypot(t.x - p.x, t.y - 11 - p.y) < TANK_R) { explode(p.x, p.y, WEAPONS.foreuse.r, WEAPONS.foreuse.dmg, p.owner); done = true; break; }
            if (!done && (p.drill <= 0 || p.y > WH + 30)) { explode(p.x, p.y, WEAPONS.foreuse.r, WEAPONS.foreuse.dmg, p.owner); done = true; }
          }
        } else {
          if (p.kind === 'missile' && p.t > 0.5 && p.vy > -80) {
            const tg = nearestEnemy(p.x, p.y, p.owner);
            if (tg) { const sp = Math.max(320, Math.hypot(p.vx, p.vy)); const want = Math.atan2(tg.y - 11 - p.y, tg.x - p.x); let cur = Math.atan2(p.vy, p.vx); let d = want - cur; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; cur += Math.max(-3 * DT, Math.min(3 * DT, d)); p.vx = Math.cos(cur) * sp; p.vy = Math.sin(cur) * sp; }
          } else if (p.kind !== 'bomb' || true) {
            p.vy += g * DT;
            if (p.kind !== 'bomb' && p.kind !== 'rock') p.vx += S.wind * WIND_A * map.wind * DT;
          }
          const sp = Math.hypot(p.vx, p.vy), n = Math.max(1, Math.ceil(sp * DT / 3));
          for (let s = 0; s < n && !done; s++) {
            p.x += p.vx * DT / n; p.y += p.vy * DT / n;
            if (p.x < -160 || p.x > WW + 160 || p.y > WH + 60) { done = true; ev({ e: 'lost', x: r1(Math.max(0, Math.min(WW, p.x))), y: r1(Math.min(WH, p.y)) }); break; }
            if (map.lava && p.y > LAVA_Y) { ev({ e: 'sizzle', x: r1(p.x), y: r1(LAVA_Y) }); done = true; break; }
            let ht = null;
            for (const t of Object.values(tanks)) if (t.alive && !(t.id === p.owner && p.t < 0.25) && Math.hypot(t.x - p.x, t.y - 11 - p.y) < TANK_R) { ht = t; break; }
            if (ht || ter.solid(p.x, p.y)) { if (impact(p, ht)) done = true; else if (p.drill) break; }
          }
        }
        if (rec) p.tr.pts.push([r1(p.x), r1(p.y)]);
        if (done) projs.splice(projs.indexOf(p), 1);
      }
      // chars en mouvement
      for (const [id, b] of [...bodies]) {
        const t = tanks[id];
        if (!t || !t.alive) { bodies.delete(id); continue; }
        if (b.slide) {
          const nx = Math.max(14, Math.min(WW - 14, t.x + b.vx * DT));
          let ny = t.y;
          if (ter.solid(nx, ny)) { let k = 0; while (ter.solid(nx, ny) && k < 5) { ny -= 2; k++; } if (ter.solid(nx, ny)) b.vx = 0; }
          if (b.vx) { t.x = nx; t.y = ny; if (!ter.solid(t.x, t.y + 3)) { let k = 0; while (!ter.solid(t.x, t.y + 2) && k < 5) { t.y += 2; k++; } if (!ter.solid(t.x, t.y + 2)) { b.slide = false; b.top = t.y; } } }
          b.vx *= 0.965;
          if (Math.abs(b.vx) < 10 && b.slide) { bodies.delete(id); landed(t, b); }
        } else {
          b.vy += g * DT;
          const sp = Math.hypot(b.vx, b.vy), n = Math.max(1, Math.ceil(sp * DT / 3));
          for (let s = 0; s < n; s++) {
            let nx = t.x + b.vx * DT / n, ny = t.y + b.vy * DT / n;
            if (nx < 14 || nx > WW - 14) { nx = Math.max(14, Math.min(WW - 14, nx)); b.vx = -b.vx * 0.3; }
            if (b.vy < 0 && ter.solid(nx, ny - 22)) { b.vy = 0; ny = t.y; }
            if (ter.solid(nx, ny)) {
              let up = 0, yy = ny; while (ter.solid(nx, yy) && up < 14) { yy -= 2; up += 2; }
              if (!ter.solid(nx, yy) && b.vy >= -40) {
                t.x = nx; t.y = yy;
                if (map.ice && Math.abs(b.vx) > 30) { b.slide = true; b.vy = 0; b.vx *= 0.7; }
                else { bodies.delete(id); landed(t, b); }
                break;
              } else { nx = t.x; b.vx = -b.vx * 0.25; if (ter.solid(nx, ny)) { b.vy = Math.min(0, b.vy); ny = t.y; } }
            }
            t.x = nx; t.y = ny; b.top = Math.min(b.top, t.y);
            if ((map.void && t.y > WH + 40) || (map.lava && t.y > LAVA_Y + 8) || t.y > WH + 200) { ev({ e: map.lava ? 'sizzle' : 'fall', x: r1(t.x), y: r1(Math.min(t.y, WH)) }); kill(t); break; }
          }
        }
        if (rec && b.tr) b.tr.pts.push([r1(t.x), r1(t.y)]);
        if (!bodies.has(id) && b.tr) b.tr.pts.push([r1(t.x), r1(t.y)]);
        for (const c of S.crates.slice()) if (t.alive && Math.hypot(c.x - t.x, c.y - t.y) < 32) pickCrate(c, t);
      }
      // poules
      for (let i = chicks.length - 1; i >= 0; i--) {
        const c = chicks[i];
        c.t += DT;
        const tg = nearestEnemy(c.x, c.y, c.owner);
        if (tg) c.dir = Math.sign(tg.x - c.x) || c.dir;
        let nx = c.x + c.dir * 85 * DT;
        if (ter.solid(nx, c.y)) { let k = 0, yy = c.y; while (ter.solid(nx, yy) && k < 6) { yy -= 2; k++; } if (ter.solid(nx, yy)) { c.vy = -230; nx = c.x; } else c.y = yy; }
        c.x = Math.max(4, Math.min(WW - 4, nx));
        if (!ter.solid(c.x, c.y + 2)) { c.vy += g * DT; c.y += c.vy * DT; if (ter.solid(c.x, c.y)) { c.y = surfaceUp(c.x, c.y); c.vy = 0; } } else if (c.vy < 0) { c.y += c.vy * DT; c.vy += g * DT; }
        if (rec) c.tr.pts.push([r1(c.x), r1(c.y)]);
        const close = tg && Math.hypot(tg.x - c.x, tg.y - c.y) < 26;
        if ((map.void && c.y > WH + 20) || (map.lava && c.y > LAVA_Y)) { ev({ e: 'fall', x: r1(c.x), y: r1(Math.min(WH, c.y)) }); chicks.splice(i, 1); continue; }
        if (c.t > 2.8 || close) { explode(c.x, c.y - 8, WEAPONS.poule.r, WEAPONS.poule.dmg, c.owner); chicks.splice(i, 1); }
      }
      // caisses parachutées
      for (let i = fcrates.length - 1; i >= 0; i--) {
        const fc = fcrates[i], c = fc.c;
        c.y += 95 * DT;
        if (rec) fc.tr.pts.push([r1(c.x), r1(c.y)]);
        if (ter.solid(c.x, c.y)) { c.y = surfaceUp(c.x, c.y); c.x = r1(c.x); c.y = r1(c.y); fc.tr.pts.push([c.x, c.y]); fcrates.splice(i, 1); ev({ e: 'crateLand', id: c.id, x: c.x, y: c.y }); }
        else if (c.y > WH + 20 || (map.lava && c.y > LAVA_Y)) { fcrates.splice(i, 1); S.crates.splice(S.crates.indexOf(c), 1); ev({ e: 'crateGone', id: c.id, by: null, x: r1(c.x), y: r1(c.y) }); }
        else for (const t of Object.values(tanks)) if (t.alive && Math.hypot(c.x - t.x, c.y - t.y + 10) < 30) { pickCrate(c, t); break; }
      }
      if (step % 4 === 0) for (const t of Object.values(tanks)) settleCheck(t);
    }
    for (const t of Object.values(tanks)) settleCheck(t);
    if (bodies.size && depth < 3) { depth++; run(); }
  };
  let depth = 0;
  run();

  // ---- fin de tour ----
  const turnNo = (S.turnCount || 0) + 1;
  for (const fi of S.fires.slice()) {
    for (const t of Object.values(tanks)) if (t.alive && t.x > fi.x0 && t.x < fi.x1 && Math.abs(t.y - fi.y) < 40) damage(t, 10, fi.owner);
    fi.turns--;
    if (fi.turns <= 0) { S.fires.splice(S.fires.indexOf(fi), 1); ev({ e: 'fireGone', id: fi.id }); }
  }
  if (map.erupt && turnNo % 4 === 0) {
    ev({ e: 'txt', s: 'ÉRUPTION !', x: WW / 2, y: 200 });
    for (let i = 0; i < 4; i++) newProj('rock', WW / 2 + (R() - 0.5) * 50, WH * 0.35, (R() - 0.5) * 540, -320 - R() * 190, 'volcan');
    run();
  }
  if (turnNo % 3 === 0 && S.crates.length < 3) {
    let x = 0;
    for (let k = 0; k < 10; k++) { x = 60 + R() * (WW - 120); if (Object.values(tanks).every(t => !t.alive || Math.abs(t.x - x) > 70)) break; }
    const pool = S.cratePool && S.cratePool.length ? S.cratePool : ['gros', 'triple', 'rebond', 'frag', 'mur', 'repair', 'shield'];
    const content = R() < 0.25 ? 'heal' : pool[Math.floor(R() * pool.length)];
    const c = { id: 'k' + (S.crateN = (S.crateN || 0) + 1), x: r1(x), y: -20, content };
    S.crates.push(c);
    ev({ e: 'crate', id: c.id, x: c.x });
    fcrates.push({ c, tr: track(c.id, 'crate', c.x, c.y) });
    run();
  }
  // état final
  S.turnCount = turnNo;
  for (const t of Object.values(tanks)) { t.x = r1(t.x); t.y = r1(t.y); }
  const alive = team => Object.values(tanks).filter(t => t.alive && t.team === team).length;
  const a = alive('A'), b = alive('B');
  if (a === 0 || b === 0) { S.over = true; S.winner = a > 0 ? 'A' : b > 0 ? 'B' : 'draw'; }
  else {
    const ord = S.order, idx = ord.indexOf(S.active);
    for (let i = 1; i <= ord.length; i++) { const c = ord[(idx + i) % ord.length]; if (tanks[c] && tanks[c].alive) { S.active = c; break; } }
  }
  S.wind = Math.round((R() * 2 - 1) * 10) / 10;
  S.k = (S.k || 0) + 1;
  tl.len = (step >> 1) + 1;
  return { ops, tl, after: S };
}

// ---------- IA des chars ennemis ----------
export function planAI(state, ter, id, seed) {
  const R = rng(seed);
  const me = state.tanks[id], map = MAPS[state.map], E = ENEMIES[me.type];
  const foes = Object.values(state.tanks).filter(t => t.alive && t.team !== me.team);
  if (!foes.length) return { type: 'shoot', by: id, a: 90, p: 0.3, w: 'obus' };
  foes.sort((a, b) => (a.hp - b.hp) * 0.5 + (Math.abs(a.x - me.x) - Math.abs(b.x - me.x)) * 0.1);
  const tg = R() < 0.7 ? foes[0] : foes[Math.floor(R() * foes.length)];
  const ws = E.weapons;
  let w = ws[Math.floor(R() * ws.length)];
  if (w === 'pluie' && R() < 0.4) w = 'obus';
  const g = G * map.grav, wa = state.wind * WIND_A * map.wind;
  const sim = (a, p) => {
    const [bx, by] = barrel(me, a);
    let [vx, vy] = aimVector(a, p, 'shoot', me);
    let x = bx, y = by, t = 0;
    for (let s = 0; s < 60 * 8; s++) {
      vy += g * DT; vx += wa * DT; t += DT;
      const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) * DT / 4));
      for (let k = 0; k < n; k++) {
        x += vx * DT / n; y += vy * DT / n;
        if (x < -100 || x > WW + 100 || y > WH + 40) return 1e6;
        if (t > 0.2 && Math.hypot(tg.x - x, tg.y - 11 - y) < 20) return 0;
        if (ter.solid(x, y)) {
          for (const f of foes) if (f.team === tg.team && Math.hypot(f.x - x, f.y - 11 - y) < 22) return 1;
          const own = Object.values(state.tanks).some(o => o.alive && o.team === me.team && Math.hypot(o.x - x, o.y - 11 - y) < 45);
          return Math.hypot(tg.x - x, tg.y - 11 - y) + (own ? 400 : 0);
        }
      }
    }
    return 1e6;
  };
  let best = { d: 1e9, a: 90, p: 0.5 };
  const dir = tg.x > me.x ? 1 : -1;
  for (let a = 8; a <= 172; a += 3) {
    if ((dir > 0 && a > 100) || (dir < 0 && a < 80)) continue;
    for (let p = 0.25; p <= 1.001; p += 0.025) { const d = sim(a, p); if (d < best.d) best = { d, a, p }; }
  }
  if (best.d > 160 && R() < 0.5) return { type: 'jump', by: id, a: dir > 0 ? 62 : 118, p: 0.75 };
  const gauss = () => (R() + R() + R() - 1.5) / 1.5;
  const err = E.err * (best.d < 30 ? 1 : 0.6);
  return { type: 'shoot', by: id, a: Math.round((best.a + gauss() * err * 14) * 10) / 10, p: Math.max(0.2, Math.min(1, best.p * (1 + gauss() * err * 0.18))), w };
}
