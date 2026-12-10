// IA des Chars Râleurs.
// 1) balaye des centaines de trajectoires (angle × puissance) pour chaque arme disponible,
// 2) affine les meilleures, 3) les vérifie avec le vrai moteur, 4) vise avec une erreur qui dépend
// de l'adresse du char et qui diminue tir après tir sur la même cible (comme un humain qui ajuste).
import { WW, WH, ENEMIES, MAPS } from './data.js?v=1796911551';
import { G, WIND_A, DT, LAVA_Y, rng, aimVector, barrel, simulateTurn } from './engine.js?v=1796911551';

const TANK_R = 20;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// [dégâts, rayon] comme dans le moteur
const SPL = { obus: [32, 32], gros: [48, 50], tri: [22, 26], rebond: [28, 28], frag: [20, 26], missile: [34, 30], foreuse: [34, 34], napalm: [12, 20], trounoir: [15, 70], poule: [42, 45], pluie: [18, 26] };
// « prix » d'une munition rare : l'IA ne la gaspille pas pour un gain minuscule
const COST = { obus: 0, gros: 5, triple: 5, rebond: 3, frag: 6, missile: 7, foreuse: 5, laser: 7, mine: 6, napalm: 6, pluie: 10, trounoir: 10, poule: 9 };
const USABLE = ['gros', 'triple', 'rebond', 'frag', 'missile', 'foreuse', 'laser', 'mine', 'napalm', 'pluie', 'trounoir', 'poule'];
// mode de vol utilisé par chaque arme
const FLIGHT = { obus: 'b1', gros: 'b1', triple: 'b1', missile: 'mis', rebond: 'reb', frag: 'b0', foreuse: 'b0', mine: 'b0', napalm: 'b0', pluie: 'b0', trounoir: 'b0', poule: 'b0' };

export function skillOf(t) {
  if (t.sk != null) return t.sk;
  const E = ENEMIES[t.type];
  return E ? clamp(1 - E.err * 3.2, 0.1, 0.95) : 0.5;
}

function normalAt(ter, x, y) {
  let nx = 0, ny = 0;
  for (let a = 0; a < 16; a++) { const ang = a / 16 * 6.283, px = x + Math.cos(ang) * 10, py = y + Math.sin(ang) * 10; if (ter.solid(px, py)) { nx -= Math.cos(ang); ny -= Math.sin(ang); } }
  const n = Math.hypot(nx, ny) || 1; return [nx / n, ny / n];
}

// vol rapide d'un obus (copie fidèle de la physique du moteur, sans effets)
function fly(C, x, y, vx, vy, mode) {
  const { ter, map, me } = C;
  const bounces = mode === 'reb' ? 3 : (map.bouncy && (mode === 'b1' || mode === 'mis') ? 1 : 0);
  const damp = mode === 'reb' ? 0.72 : 0.6;
  let t = 0, b = 0;
  for (let s = 0; s < 480; s++) {
    t += DT;
    if (mode === 'mis' && t > 0.5 && vy > -80) {
      let tg = null, bd = 1e9;
      for (const f of C.foes) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; tg = f; } }
      if (tg) { const sp = Math.max(320, Math.hypot(vx, vy)); const want = Math.atan2(tg.y - 11 - y, tg.x - x); let cur = Math.atan2(vy, vx); let d = want - cur; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; cur += clamp(d, -3 * DT, 3 * DT); vx = Math.cos(cur) * sp; vy = Math.sin(cur) * sp; }
    } else { vy += C.g * DT; vx += C.wa * DT; }
    const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) * DT / 4));
    for (let k = 0; k < n; k++) {
      x += vx * DT / n; y += vy * DT / n;
      if (x < -160 || x > WW + 160 || y > WH + 60) return null;
      if (map.lava && y > LAVA_Y) return null;
      for (const o of C.alive) if (!(o.id === me.id && t < 0.25) && Math.abs(o.x - x) < TANK_R && Math.hypot(o.x - x, o.y - 11 - y) < TANK_R) return { x, y, vx, vy, tank: o };
      if (ter.solid(x, y)) {
        if (b < bounces) {
          b++;
          const [nx, ny] = normalAt(ter, x, y), dot = vx * nx + vy * ny;
          vx = (vx - 2 * dot * nx) * damp; vy = (vy - 2 * dot * ny) * damp;
          let q = 0; while (ter.solid(x, y) && q < 20) { x += nx * 2; y += ny * 2; q++; }
          continue;
        }
        return { x, y, vx, vy };
      }
    }
  }
  return null;
}

function splash(C, x, y, w, out, mul = 1) {
  const [dmg, r] = SPL[w], R = r * 1.5 + 6;
  for (const t of C.alive) {
    const d = Math.hypot(t.x - x, t.y - 11 - y);
    if (d >= R) continue;
    const v = dmg * C.dm * (0.35 + 0.65 * (1 - d / R)) * (1 - (t.ar || 0)) * mul;
    out.set(t.id, (out.get(t.id) || 0) + v);
  }
}
function dropY(C, x) { for (let y = -50; y < WH + 40; y += 4) { for (const t of C.alive) if (Math.hypot(t.x - x, t.y - 11 - y) < TANK_R) return y; if (C.ter.solid(x, y)) return y; } return null; }

// dégâts estimés pour une arme qui touche en h
function evalAt(C, w, h, out) {
  switch (w) {
    case 'frag':
      splash(C, h.x, h.y, 'frag', out);
      for (const t of C.alive) { const dx = Math.abs(t.x - h.x); if (dx < 110 && Math.abs(t.y - h.y) < 90) out.set(t.id, (out.get(t.id) || 0) + 16 * (1 - dx / 110) * C.dm); }
      break;
    case 'napalm':
      splash(C, h.x, h.y, 'napalm', out);
      for (const t of C.alive) if (Math.abs(t.x - h.x) < 60 && Math.abs(t.y - h.y) < 40) out.set(t.id, (out.get(t.id) || 0) + 24);
      break;
    case 'foreuse': {
      if (h.tank) { splash(C, h.x, h.y, 'foreuse', out); break; }
      const n = Math.hypot(h.vx, h.vy) || 1, dx = h.vx / n, dy = h.vy / n;
      let x = h.x, y = h.y;
      for (let l = 0; l < 140; l += 6) { x += dx * 6; y += dy * 6; if (C.alive.some(t => Math.hypot(t.x - x, t.y - 11 - y) < TANK_R)) break; }
      splash(C, x, y, 'foreuse', out);
      break;
    }
    case 'poule': {
      let tg = null, bd = 1e9;
      for (const f of C.foes) { const d = Math.abs(f.x - h.x); if (d < bd) { bd = d; tg = f; } }
      if (tg && bd < 235 && Math.abs(tg.y - h.y) < 70) splash(C, tg.x, tg.y - 8, 'poule', out, 0.9);
      else { const dir = tg ? Math.sign(tg.x - h.x) || 1 : 1; splash(C, h.x + dir * 235, h.y - 8, 'poule', out); }
      break;
    }
    case 'pluie':
      for (let i = 0; i < 6; i++) { const bx = h.x + (i - 2.5) * 42, by = dropY(C, bx); if (by != null) splash(C, bx, by, 'pluie', out); }
      break;
    case 'mine':
      for (const f of C.foes) if (Math.abs(f.x - h.x) < 45 && Math.abs(f.y - h.y) < 40) out.set(f.id, (out.get(f.id) || 0) + 14);
      break;
    case 'triple': break; // traité à part (trois trajectoires)
    default: splash(C, h.x, h.y, w === 'obus' || w === 'gros' || w === 'missile' || w === 'rebond' || w === 'trounoir' ? w : 'obus', out);
  }
  return out;
}

function value(C, dm) {
  let s = 0;
  for (const [id, v] of dm) {
    const t = C.state.tanks[id], pool = t.hp + (t.shield || 0);
    if (t.team !== C.me.team) { s += Math.min(v, pool); if (v >= pool) s += 45; }
    else s -= (id === C.me.id ? 1.8 : 1.3) * Math.min(v, pool) + (v >= pool ? 150 : 0);
  }
  return s;
}

// vrai résultat d'une action, calculé par le moteur
function realScore(C, action, seed) {
  const res = simulateTurn(C.state, C.ter, action, seed);
  const A = res.after.tanks;
  let s = 0, best = null, bestV = 0;
  for (const t0 of Object.values(C.state.tanks)) {
    if (!t0.alive) continue;
    const t1 = A[t0.id];
    const lost = Math.max(0, (t0.hp + (t0.shield || 0)) - (t1.hp + (t1.shield || 0)));
    if (t0.team !== C.me.team) { const v = lost + (t1.alive ? 0 : 45); s += v; if (v > bestV) { bestV = v; best = t0; } }
    else s -= (t0.id === C.me.id ? 1.8 : 1.3) * lost + (t1.alive ? 0 : 150);
  }
  // effets qui dureront (feu, mines) près des ennemis
  for (const fi of res.after.fires) if (!C.state.fires.some(f => f.id === fi.id)) for (const f of C.foes) if (f.x > fi.x0 && f.x < fi.x1) s += 12;
  for (const mi of res.after.mines) if (!C.state.mines.some(m => m.id === mi.id)) for (const f of C.foes) if (Math.abs(f.x - mi.x) < 40) s += 12;
  return { s, target: best, after: res.after };
}

function ctxFor(state, ter, id) {
  const me = state.tanks[id], map = MAP(state);
  const alive = Object.values(state.tanks).filter(t => t.alive);
  return { state, ter, map, me, alive, foes: alive.filter(t => t.team !== me.team), g: G * map.grav, wa: state.wind * WIND_A * map.wind, dm: me.dm != null ? me.dm : 1 };
}
const MAP = st => MAPS[st.map];

// balayage grossier pour un mode de vol
function sweep(C, mode, a0, a1, da, p0, p1, dp, from) {
  const me = from || C.me, out = [];
  for (let a = a0; a <= a1 + 1e-6; a += da) {
    const [bx, by] = barrel(me, a);
    for (let p = p0; p <= p1 + 1e-6; p += dp) {
      const [vx, vy] = aimVector(a, p, 'shoot', me);
      out.push({ a: Math.round(a * 100) / 100, p: Math.round(p * 1000) / 1000, h: fly(C, bx, by, vx, vy, mode) });
    }
  }
  return out;
}
function candValue(C, w, a, p, cache) {
  if (w === 'triple') {
    const dm = new Map();
    for (const da of [-6, 0, 6]) { const h = hitAt(C, 'b1', a + da, p, cache); if (h) splash(C, h.x, h.y, 'tri', dm); }
    return value(C, dm);
  }
  const h = hitAt(C, FLIGHT[w] || 'b1', a, p, cache);
  return h ? value(C, evalAt(C, w, h, new Map())) : -1;
}
function hitAt(C, mode, a, p, cache) {
  const k = mode + ':' + Math.round(a * 100) + ':' + Math.round(p * 1000);
  if (cache && cache.has(k)) return cache.get(k);
  const [bx, by] = barrel(C.me, a), [vx, vy] = aimVector(a, p, 'shoot', C.me);
  const h = fly(C, bx, by, vx, vy, mode);
  if (cache) cache.set(k, h);
  return h;
}

function gauss(R) { let u = 0, v = 0; while (u === 0) u = R(); v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * v); }

export function planAI(state, ter, id, seed) {
  const R = rng(seed);
  const C = ctxFor(state, ter, id);
  const me = C.me, sk = skillOf(me), E = ENEMIES[me.type] || {};
  if (!C.foes.length) return { type: 'shoot', by: id, a: 90, p: 0.3, w: 'obus' };
  const inv = me.inv || {};
  const weapons = ['obus'].concat(USABLE.filter(w => inv[w] > 0));
  const costW = 0.4 + sk;
  // côté des ennemis
  const right = C.foes.some(f => f.x > me.x + 10), left = C.foes.some(f => f.x < me.x - 10);
  const a0 = right && !left ? 4 : 30, a1 = left && !right ? 176 : 150;
  const A0 = right ? 4 : 80, A1 = left ? 176 : 100;
  const lo = Math.min(a0, A0), hi = Math.max(a1, A1);
  const cache = new Map();
  // 1) balayage grossier
  const modes = new Set(weapons.filter(w => w !== 'laser').map(w => FLIGHT[w] || 'b1'));
  for (const mode of modes) for (const r of sweep(C, mode, lo, hi, 2, 0.2, 1, 0.025)) cache.set(mode + ':' + Math.round(r.a * 100) + ':' + Math.round(r.p * 1000), r.h);
  let cands = [];
  for (const w of weapons) {
    if (w === 'laser') continue;
    const list = [];
    for (let a = lo; a <= hi + 1e-6; a += 2) for (let p = 0.2; p <= 1.0001; p += 0.025) {
      const v = candValue(C, w, a, Math.round(p * 1000) / 1000, cache);
      if (v > 0) list.push({ w, a, p: Math.round(p * 1000) / 1000, v });
    }
    list.sort((x, y) => y.v - x.v);
    const keep = [];
    for (const c of list) { if (keep.length >= 3) break; if (keep.every(k => Math.abs(k.a - c.a) >= 8 || Math.abs(k.p - c.p) >= 0.1)) keep.push(c); }
    cands.push(...keep);
  }
  // aucun tir utile : viser au plus près d'un ennemi (sans se toucher soi-même)
  if (!cands.length) {
    let near = null;
    for (const [k, h] of cache) {
      if (!h || !k.startsWith('b1:') || Math.hypot(h.x - me.x, h.y - me.y) < 70) continue;
      const d = Math.min(...C.foes.map(f => Math.hypot(f.x - h.x, f.y - 11 - h.y)));
      if (!near || d < near.d) { const [, a, p] = k.split(':'); near = { w: 'obus', a: +a / 100, p: +p / 1000, v: 0.5, d }; }
    }
    if (near) cands.push(near);
  }
  // laser : visée directe sur chaque ennemi
  if (weapons.includes('laser')) for (const f of C.foes) {
    const a = (Math.atan2(-(f.y - 11 - (me.y - 18)), f.x - me.x) * 180 / Math.PI + 360) % 360;
    cands.push({ w: 'laser', a: Math.round(a * 10) / 10, p: 1, v: 30 });
  }
  cands.sort((x, y) => (y.v - COST[y.w] * costW) - (x.v - COST[x.w] * costW));
  cands = cands.slice(0, 8);
  // 2) affinage local
  for (const c of cands) {
    if (c.w === 'laser') continue;
    let best = c;
    for (let da = -1.75; da <= 1.76; da += 0.5) for (let dp = -0.03; dp <= 0.0301; dp += 0.0075) {
      const a = c.a + da, p = clamp(c.p + dp, 0.05, 1);
      const v = candValue(C, c.w, a, p, null);
      if (v > best.v) best = { w: c.w, a, p, v };
    }
    Object.assign(c, best);
  }
  cands.sort((x, y) => (y.v - COST[y.w] * costW) - (x.v - COST[x.w] * costW));
  // 3) vérification avec le vrai moteur
  const vs = Math.floor(R() * 1e9);
  let chosen = null;
  const checked = [];
  for (const c of cands.slice(0, 5)) {
    const act = { type: 'shoot', by: id, a: c.a, p: c.p, w: c.w };
    const r = realScore(C, act, vs);
    checked.push(Object.assign({}, c, { real: r.s, target: r.target, adj: r.s - COST[c.w] * costW }));
  }
  checked.sort((x, y) => y.adj - x.adj);
  chosen = checked[0] || null;
  // les maladroits choisissent parfois une autre arme
  if (checked.length > 1 && R() < (1 - sk) * 0.35) chosen = checked[1 + Math.floor(R() * (checked.length - 1))];
  // 4) sauter si aucun bon tir (ou par tempérament)
  const bestReal = chosen ? chosen.real : -1;
  const wantJump = bestReal < 10 || (E.jumpy && bestReal < 30 && R() < 0.35);
  let item = null;
  if (inv.repair > 0 && me.hp <= me.max * 0.55) item = 'repair';
  else if (inv.shield > 0 && !me.shield && (me.hp < me.max * 0.8 || E.boss) && R() < 0.65) item = 'shield';
  if (wantJump) {
    const jump = planJump(C, R, bestReal);
    if (jump) { if (item) jump.item = item; return jump; }
  }
  if (!chosen) {
    // rien de mieux : un tir haut vers l'ennemi le plus proche
    const f = C.foes.reduce((a, b) => (Math.abs(a.x - me.x) < Math.abs(b.x - me.x) ? a : b));
    chosen = { w: 'obus', a: f.x > me.x ? 60 : 120, p: 0.6, target: f };
  }
  // 5) erreur de visée, qui se réduit tir après tir sur la même cible
  const tg = chosen.target || C.foes[0];
  const prev = me.lock;
  const same = prev && prev.tg === tg.id && Math.abs(prev.x - tg.x) < 40 && Math.abs(prev.y - tg.y) < 40;
  const n = same ? prev.n + 1 : 0;
  const errMul = same ? Math.max(0.35, 1 - 0.3 * n) : (prev && prev.tg === tg.id ? 1.15 : 1.45);
  const sa = (3.2 * (1 - sk) + 0.15) * errMul, sp = (0.045 * (1 - sk) + 0.003) * errMul;
  const a = chosen.a + gauss(R) * sa * (chosen.w === 'laser' ? 0.6 : 1);
  const p = chosen.w === 'laser' ? 1 : clamp(chosen.p * (1 + gauss(R) * sp), 0.05, 1);
  const action = { type: 'shoot', by: id, a: Math.round(a * 10) / 10, p: Math.round(p * 1000) / 1000, w: chosen.w, lock: { tg: tg.id, n, x: Math.round(tg.x), y: Math.round(tg.y) } };
  if (item) action.item = item;
  return action;
}

// cherche un saut qui mène à une meilleure position de tir
function planJump(C, R, bestReal) {
  const me = C.me, f0 = C.foes.reduce((a, b) => (Math.abs(a.x - me.x) < Math.abs(b.x - me.x) ? a : b));
  const toward = f0.x > me.x ? 1 : -1;
  const opts = [];
  for (const ang of [55, 70, 85]) for (const p of [0.55, 0.9]) { opts.push([toward > 0 ? ang : 180 - ang, p]); }
  for (const p of [0.6, 0.95]) opts.push([toward > 0 ? 115 : 65, p]);
  let best = null;
  for (const [a, p] of opts) {
    const r = simulateTurn(C.state, C.ter, { type: 'jump', by: me.id, a, p }, Math.floor(R() * 1e9));
    const m1 = r.after.tanks[me.id];
    if (!m1.alive) continue;
    const fall = Math.max(0, me.hp - m1.hp);
    // potentiel de tir depuis la nouvelle position
    const C2 = ctxFor(r.after, C.ter, me.id);
    C2.wa = C.wa; C2.state = C.state; C2.alive = C.alive.map(t => (t.id === me.id ? m1 : t)); C2.foes = C.foes; C2.me = m1;
    let pot = 0;
    for (const s of sweep(C2, 'b1', toward > 0 ? 10 : 95, toward > 0 ? 85 : 170, 5, 0.3, 1, 0.05, m1)) if (s.h) { const v = value(C2, evalAt(C2, 'obus', s.h, new Map())); if (v > pot) pot = v; }
    const sc = pot * 0.8 - fall * 2 + (R() - 0.5) * 4;
    if (!best || sc > best.sc) best = { sc, a, p };
  }
  if (best && best.sc > Math.max(8, bestReal)) return { type: 'jump', by: me.id, a: best.a, p: best.p };
  return null;
}
