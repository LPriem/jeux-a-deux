// La traversée : Barreur et Mécano, chacun maître de son "domaine".
// Le Barreur simule le ciel (position, dangers, ferraille) ; le Mécano simule la cale
// (coque, eau, fuites, feux, hamster). Ils s'échangent des instantanés et des événements.
import { LEGS, MAMIE_LINES, PARROT_LINES } from './data.js?v=1796855286';
import * as A from './art.js?v=1796855286';
import { sfx, buzz } from '../net.js?v=1796855286';

const BASE = 0.32 * (Number(new URLSearchParams(location.search).get('fast')) || 1); // écrans/seconde
const SPOTS = {
  L0: [0.075, 0.30, 'L'], L1: [0.075, 0.46, 'L'], L2: [0.095, 0.63, 'L'],
  R0: [0.925, 0.30, 'R'], R1: [0.925, 0.46, 'R'], R2: [0.905, 0.63, 'R'],
  C0: [0.3, 0.17, 'C'], C1: [0.7, 0.17, 'C']
};
const FIRES = { F0: [0.25, 0.33], F1: [0.75, 0.33], F2: [0.27, 0.69], F3: [0.73, 0.69] };
const FIRE_NEIGH = { F0: ['F1', 'F2'], F1: ['F0', 'F3'], F2: ['F0', 'F3'], F3: ['F1', 'F2'] };
const WHEEL = [0.5, 0.47], SACK = [0.24, 0.865], EGG = [0.5, 0.895], PILE = [0.76, 0.875], HATCH = [0.5, 0.245], PUMP = [0.5, 0.72];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cnt = o => (o ? Object.keys(o).length : 0);

export function genLeg(step, seed) {
  const L = LEGS[step], r = A.rng((seed ^ (step * 7919)) >>> 0);
  const obs = [];
  let id = 0, d = 1.7, lastBig = -10;
  const types = Object.entries(L.w).filter(([, v]) => v > 0);
  const tot = types.reduce((a, [, v]) => a + v, 0);
  while (d < L.len - 1.2) {
    const k = d / L.len;
    const gap = L.gapA + (L.gapB - L.gapA) * k;
    let roll = r() * tot, type = 'rock';
    for (const [t, v] of types) { roll -= v; if (roll <= 0) { type = t; break; } }
    if ((type === 'whale' || type === 'storm') && d - lastBig < 3) type = 'rock';
    const o = { id: 'o' + (id++), type, d, x0: 0.14 + r() * 0.72, ph: r() * 6.28, seed: Math.floor(r() * 1e6) };
    if (type === 'rock') { o.r = 0.062 + r() * 0.045; o.mv = r() < L.moving ? 0.1 + r() * 0.12 : 0; }
    if (type === 'bird') { o.r = 0.08; o.vx = (r() < 0.5 ? -1 : 1) * (0.22 + r() * 0.18); }
    if (type === 'storm') { o.r = 0.2; o.x0 = 0.22 + r() * 0.56; lastBig = d; }
    if (type === 'whale') { o.r = 0.2; o.x0 = 0.28 + r() * 0.44; lastBig = d; }
    obs.push(o);
    if (type === 'rock' && r() < 0.2 + k * 0.35) {
      let x2 = o.x0 + (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.2);
      if (x2 < 0.1 || x2 > 0.9) x2 = 1 - x2;
      obs.push({ id: 'o' + (id++), type: 'rock', d: d + (r() - 0.5) * 0.25, x0: clamp(x2, 0.1, 0.9), ph: r() * 6.28, seed: Math.floor(r() * 1e6), r: 0.06 + r() * 0.035, mv: 0 });
    }
    d += gap * (0.75 + r() * 0.5) + (type === 'whale' || type === 'storm' ? 0.7 : 0);
  }
  for (let i = 0; i < L.crates; i++) {
    obs.push({ id: 'o' + (id++), type: 'crate', d: 2.2 + (L.len - 3.5) * (i + r() * 0.8) / L.crates, x0: 0.12 + r() * 0.76, ph: r() * 6.28, seed: 0, r: 0.04 });
  }
  obs.sort((a, b) => a.d - b.d);
  return obs;
}

function obsX(o, d) {
  if (o.type === 'rock') return o.x0 + (o.mv ? o.mv * Math.sin((d - o.d) * 1.8 + o.ph) : 0);
  if (o.type === 'bird') return o.x0 + o.vx * (o.d - d);
  if (o.type === 'whale') return o.x0 + 0.12 * Math.sin(d * 0.8 + o.ph);
  return o.x0;
}

export class Crossing {
  constructor(opts) {
    this.o = opts;
    this.net = opts.net;
    this.cid = opts.phase.n;
    this.step = opts.phase.step;
    this.leg = LEGS[this.step];
    this.mods = opts.save.modules || {};
    this.pass = opts.save.passengers || {};
    this.save = opts.save;
    this.slot = opts.slot;
    this.role = opts.save.roles.b === opts.slot ? 'b' : 'm';
    this.obs = genLeg(this.step, opts.phase.seed || 1);
    this.sky = null; this.inside = null;
    this.evs = [];
    this.swapK = 0;
    this.paused = false; this.partnerOnline = true; this.ended = null;
    this.state = 'load';
    this.t = 0; this.pubT = 0; this.shake = 0;
    this.parts = []; this.bolts = []; this.msgs = [];
    this.ptrs = new Map();
    this.touchX = null;
    this.keys = { l: 0, r: 0 };
    this.bellT = 0; this.fireCd = 0; this.loadCd = 0;
    this.warned = new Set();
    this.sideFlash = null;
    this.cv = document.getElementById('cv');
    this.c = this.cv.getContext('2d');
    this.ov = document.getElementById('h-ov');
    this.bind();
    this.resize();
    this.init();
  }

  async init() {
    const [sky, inside, swap] = await Promise.all([this.net.get('live/sky'), this.net.get('live/inside'), this.net.get('live/swap')]);
    if (sky && sky.cid === this.cid) this.sky = sky;
    if (inside && inside.cid === this.cid) this.inside = inside;
    if (swap && swap.cid === this.cid) { this.swapK = swap.k; this.role = swap.roles.b === this.slot ? 'b' : 'm'; }
    const unsub = [];
    unsub.push(this.net.on('live/sky', v => { if (v && v.cid === this.cid) this.sky = v; }));
    unsub.push(this.net.on('live/inside', v => { if (v && v.cid === this.cid) this.inside = v; }));
    unsub.push(this.net.onAdded('live/ev', (k, v) => { if (v && v.cid === this.cid) this.evs.push([k, v]); }));
    unsub.push(this.net.on('live/swap', v => this.onSwap(v)));
    unsub.push(this.net.on('live/pause', v => { this.paused = !!(v && v.on); this.renderOverlay(); }));
    unsub.push(this.net.on('live/end', v => { if (v && v.cid === this.cid) { this.ended = v; this.renderOverlay(); } }));
    this.unsub = unsub;
    this.loadDomain();
    const resumed = (this.role === 'b' ? this.sky : this.inside);
    this.state = 'count';
    this.countEnd = performance.now() + (resumed ? 1500 : 3200);
    this.lt = performance.now();
    this.renderHUDStatic();
    this.renderOverlay();
    this.raf = requestAnimationFrame(() => this.loop());
  }

  // ------- domaines -------
  loadDomain() {
    if (this.role === 'b') {
      const s = this.sky;
      this.B = {
        d: s ? s.d : 0, x: s ? s.x : 0.5, vx: 0, scrap: s ? s.scrap || 0 : 0, ammo: s ? s.ammo || 0 : 0,
        removed: (s && s.removed) || {}, bombs: (s && s.bombs) ? Object.values(s.bombs) : [],
        boss: s && s.boss ? s.boss : (this.leg.boss ? { x: 0.5, hp: 10, next: 2.5, n: 0 } : null),
        turboT: s ? s.turboT || 0 : 0, turboCd: s ? s.turboCd || 0 : 0, evLast: (s && s.evLast) || '', st: (s && s.st) || {}, inv: 0, shots: []
      };
      this.g0 = (window.__tilt && window.__tilt.g) || 0;
    } else {
      const s = this.inside;
      this.M = {
        hull: s ? s.hull : this.save.hull, water: s ? s.water || 0 : 0,
        leaks: (s && s.leaks) || {}, fires: (s && s.fires) || {},
        hunger: s ? s.hunger : 100, nap: s ? s.nap || 0 : 0, evLast: (s && s.evLast) || '',
        trollT: s ? s.trollT || 0 : 0, parrotT: 12 + Math.random() * 8, pumpAct: 0
      };
    }
  }

  publish(final) {
    if (this.role === 'b') {
      const B = this.B;
      const bombs = {};
      B.bombs.forEach(b => { bombs[b.id] = b; });
      return this.net.set('live/sky', {
        cid: this.cid, swapK: this.swapK, d: B.d, x: B.x, scrap: B.scrap, ammo: B.ammo, removed: B.removed,
        bombs, boss: B.boss, turboT: B.turboT, turboCd: B.turboCd, evLast: B.evLast, st: B.st, final: !!final
      });
    } else {
      const M = this.M;
      return this.net.set('live/inside', {
        cid: this.cid, swapK: this.swapK, hull: M.hull, hullMax: this.save.hullMax, water: M.water, leaks: M.leaks, fires: M.fires,
        hunger: M.hunger, nap: M.nap, spd: this.speedFactor(), evLast: M.evLast, trollT: M.trollT, final: !!final
      });
    }
  }

  speedFactor() {
    const M = this.M;
    if (!M) return 1;
    const hf = M.nap > 0 ? 0.28 : M.hunger > 55 ? 1 : M.hunger > 25 ? 0.78 : M.hunger > 0 ? 0.58 : 0.42;
    const wf = 1 - Math.max(0, M.water - 0.4) * 0.6;
    return hf * wf * (this.pass.troll ? 0.9 : 1);
  }

  // ------- échange de poste -------
  onSwap(v) {
    if (!v || v.cid !== this.cid || v.k <= this.swapK) return;
    if (this.state === 'load') { this.swapK = v.k; this.role = v.roles.b === this.slot ? 'b' : 'm'; return; }
    this.swapK = v.k;
    if (this.B || this.M) this.publish(true);
    this.pendingRole = v.roles.b === this.slot ? 'b' : 'm';
    this.state = 'swap';
    this.swapEnd = performance.now() + 2800;
    sfx('ding'); buzz([60, 60, 60]);
    this.touchX = null;
    this.renderOverlay();
  }

  finishSwap() {
    this.role = this.pendingRole;
    this.B = null; this.M = null;
    this.loadDomain();
    this.state = 'run';
    this.renderHUDStatic();
    this.renderOverlay();
  }

  // ------- événements -------
  processEvents() {
    const dom = this.role === 'b' ? this.B : this.M;
    for (const [k, v] of this.evs) {
      if (k <= dom.evLast || v.to !== this.role) continue;
      dom.evLast = k;
      if (this.role === 'm' && v.k === 'hit') this.applyHit(v);
      if (this.role === 'b' && v.k === 'load') { this.B.ammo = Math.min(3, this.B.ammo + 1); sfx('tap'); this.msg('Boulet chargé !', 1.2); }
    }
  }

  emit(to, k, extra) {
    this.net.push('live/ev', Object.assign({ cid: this.cid, to, k }, extra || {}));
  }

  applyHit(ev) {
    const M = this.M;
    const side = ev.side || 'C';
    switch (ev.kind) {
      case 'rock': this.addLeak(side); M.hull -= 3; break;
      case 'whale': this.addLeak(side); this.addLeak(null); M.hull -= 8; this.msg('BALEINE ! Deux fuites !', 2); break;
      case 'bird': M.hunger = Math.max(0, M.hunger - 25); M.hull -= 1; this.msg('Des mouettes dans l’hélice : le hamster a eu peur !', 2.2); break;
      case 'bolt': this.addFire(); M.hull -= 2; this.msg('La foudre ! Le feu prend !', 1.8); break;
      case 'bomb': this.addLeak(side); this.addFire(); M.hull -= 4; break;
    }
    this.sideFlash = { side, t: 0.6 };
    this.shake = ev.kind === 'whale' ? 0.5 : 0.3;
    sfx(ev.kind === 'whale' ? 'big' : 'hit'); buzz(ev.kind === 'whale' ? 200 : 80);
  }

  addLeak(side) {
    const M = this.M;
    let free = Object.keys(SPOTS).filter(s => !(s in M.leaks) && (!side || SPOTS[s][2] === side));
    if (!free.length) free = Object.keys(SPOTS).filter(s => !(s in M.leaks));
    if (!free.length) { M.water = Math.min(1, M.water + 0.1); return; }
    M.leaks[free[Math.floor(Math.random() * free.length)]] = 0;
    sfx('splash');
  }

  addFire(spot) {
    const M = this.M;
    const free = Object.keys(FIRES).filter(s => !(s in M.fires) && !this.submerged(FIRES[s][1]));
    const id = spot && free.includes(spot) ? spot : free[Math.floor(Math.random() * free.length)];
    if (!id) return;
    M.fires[id] = { I: 0.15, tf: 0 };
    sfx('fire');
  }

  waterTop(level) { const H = this.IH; return H * 0.975 - level * (H * 0.975 - H * 0.155); }
  submerged(fy) { return this.M && this.waterTop(this.M.water) < fy * this.IH; }

  // ------- simulation Barreur -------
  simB(dt) {
    const B = this.B, W = this.W, H = this.H;
    const ins = this.inside;
    const spd = (ins ? ins.spd : 1) * (B.turboT > 0 ? 1.6 : 1);
    B.turboT = Math.max(0, B.turboT - dt);
    B.turboCd = Math.max(0, B.turboCd - dt);
    B.inv = Math.max(0, B.inv - dt);
    B.d += BASE * spd * dt;
    const maxV = this.mods.gouvernail ? 1.15 : 0.85, resp = this.mods.gouvernail ? 12 : 7;
    let target = 0, hasInput = false;
    const tl = window.__tilt;
    if (tl && tl.ok) { const g = tl.g - this.g0; target = Math.abs(g) < 2 ? 0 : clamp(g / 20, -1, 1); hasInput = true; }
    if (this.keys.l || this.keys.r) { target = this.keys.r - this.keys.l; hasInput = true; }
    if (this.touchX != null) B.vx = clamp((this.touchX - B.x) * 10, -maxV * 1.4, maxV * 1.4);
    else if (hasInput) B.vx += (target * maxV - B.vx) * Math.min(1, dt * resp);
    else B.vx *= 0.85;
    B.x = clamp(B.x + B.vx * dt, 0.08, 0.92);

    const sx = B.x * W, sy = this.shipY - this.shipW * 0.35;
    const hw = this.shipW * 0.42, hh = this.shipW * 0.55;
    const ahead = this.shipY / this.ppu;
    for (const o of this.obs) {
      const rel = o.d - B.d;
      if (rel > ahead + 2.7) break;
      if (B.removed[o.id]) continue;
      const x = obsX(o, B.d);
      if (this.pass.mamie && rel > ahead && rel < ahead + 1.6 && (o.type === 'whale' || o.type === 'storm' || o.type === 'bird') && !this.warned.has(o.id)) {
        this.warned.add(o.id); this.mamie = { text: MAMIE_LINES[o.type], x, t: 2.2 };
      }
      if (rel < -0.5 || rel > 0.6) continue;
      const ox = x * W, oy = this.shipY - rel * this.ppu;
      if (o.type === 'storm') {
        const under = Math.abs(ox - sx) < W * 0.17 && rel > -0.35 && rel < 0.15;
        let st = B.st[o.id] || 0;
        if (under) {
          st += dt;
          if (st > 0.5) { st = -0.7; this.bolts.push({ x1: ox, y1: oy + W * 0.08, x2: sx, y2: this.shipY - this.shipW * 0.6, t: 0.25, seed: Math.random() * 1e6 }); this.onHit('bolt', 'C'); }
        } else if (st > 0) st = 0;
        B.st[o.id] = st;
        continue;
      }
      if (o.type === 'crate') {
        const pr = (this.mods.filet ? 0.17 : 0.07) * W;
        if (Math.hypot(ox - sx, oy - sy) < pr + hw) { B.removed[o.id] = 1; B.scrap += 3; sfx('coin'); this.pop(ox, oy, '#ffd23f', 8); this.msg('+3 ferraille', 0.8); }
        continue;
      }
      if (B.inv > 0) continue;
      let hit = false;
      if (o.type === 'whale') {
        const rx = 0.2 * W + hw * 0.8, ry = 0.096 * W + hh * 0.8;
        hit = ((ox - sx) / rx) ** 2 + ((oy - sy) / ry) ** 2 < 1;
      } else {
        const rp = o.r * W;
        const dx = Math.max(Math.abs(ox - sx) - hw, 0), dy = Math.max(Math.abs(oy - sy) - hh, 0);
        hit = dx * dx + dy * dy < rp * rp;
      }
      if (hit) {
        const dxs = ox - sx;
        const side = dxs < -hw * 0.3 ? 'L' : dxs > hw * 0.3 ? 'R' : 'C';
        B.removed[o.id] = o.type === 'whale' ? 2 : 1;
        this.onHit(o.type, side);
        this.pop(ox, oy, o.type === 'bird' ? '#ffffff' : '#9a8aa6', 12);
      }
    }
    // boss
    if (B.boss && B.boss.hp > 0) {
      const bs = B.boss;
      bs.x += clamp(B.x - bs.x, -1, 1) * dt * 0.9 + Math.sin(this.t * 1.7) * dt * 0.15;
      bs.x = clamp(bs.x, 0.15, 0.85);
      bs.next -= dt;
      if (bs.next <= 0) {
        bs.n = (bs.n || 0) + 1;
        B.bombs.push({ id: 'b' + bs.n, x: bs.x, d: B.d + 0.85 });
        bs.next = 1.0 + 0.9 * (bs.hp / 10) + Math.random() * 0.4;
      }
      bs.hitT = Math.max(0, (bs.hitT || 0) - dt);
    }
    for (let i = B.bombs.length - 1; i >= 0; i--) {
      const b = B.bombs[i];
      b.d -= 0.3 * dt;
      const rel = b.d - B.d;
      if (rel < -0.4) { B.bombs.splice(i, 1); continue; }
      if (B.inv <= 0) {
        const ox = b.x * W, oy = this.shipY - rel * this.ppu, rp = 0.05 * W;
        const dx = Math.max(Math.abs(ox - sx) - hw, 0), dy = Math.max(Math.abs(oy - sy) - hh, 0);
        if (dx * dx + dy * dy < rp * rp) {
          B.bombs.splice(i, 1);
          this.onHit('bomb', ox - sx < -hw * 0.3 ? 'L' : ox - sx > hw * 0.3 ? 'R' : 'C');
          this.pop(ox, oy, '#ff9f1c', 14);
        }
      }
    }
    // tirs du canon
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i];
      s.d += 2.4 * dt;
      const rel = s.d - B.d;
      const px = s.x * W, py = this.shipY - rel * this.ppu;
      let gone = rel > ahead + 0.2;
      for (const o of this.obs) {
        if (gone) break;
        if (o.d - B.d > ahead + 0.3) break;
        if (B.removed[o.id] || !(o.type === 'rock' || o.type === 'bird')) continue;
        const ox = obsX(o, B.d) * W, oy = this.shipY - (o.d - B.d) * this.ppu;
        if (Math.hypot(ox - px, oy - py) < o.r * W + 10) { B.removed[o.id] = 1; B.scrap += 1; this.pop(ox, oy, '#ff5fa2', 18); sfx('pop'); gone = true; }
      }
      for (let j = B.bombs.length - 1; j >= 0 && !gone; j--) {
        const b = B.bombs[j], ox = b.x * W, oy = this.shipY - (b.d - B.d) * this.ppu;
        if (Math.hypot(ox - px, oy - py) < 0.06 * W) { B.bombs.splice(j, 1); this.pop(ox, oy, '#ff5fa2', 14); gone = true; }
      }
      if (!gone && B.boss && B.boss.hp > 0) {
        const by = this.shipY - 0.85 * this.ppu;
        if (Math.abs(py - by) < 0.08 * W && Math.abs(px - B.boss.x * W) < 0.18 * W) {
          B.boss.hp -= 1; B.boss.hitT = 0.25; gone = true; sfx('hit'); this.pop(px, py, '#ff5fa2', 16);
          if (B.boss.hp <= 0) { B.scrap += 20; this.msg('Le Goéland abandonne !', 2.5); this.finish('arrive'); }
        }
      }
      if (gone) B.shots.splice(i, 1);
    }
    if (this.mamie) this.mamie.t -= dt;
    if (B.d >= this.leg.len) this.finish('arrive');
  }

  onHit(kind, side) {
    this.B.inv = 0.9;
    this.emit('m', 'hit', { kind, side });
    this.shake = kind === 'whale' ? 0.5 : 0.3;
    this.flashT = 0.3;
    sfx(kind === 'whale' ? 'big' : 'hit'); buzz(kind === 'whale' ? 200 : 70);
  }

  // ------- simulation Mécano -------
  simM(dt) {
    const M = this.M;
    M.hunger = Math.max(0, M.hunger - (this.mods.hamster2 ? 1.2 : 2.3) * dt);
    M.nap = Math.max(0, M.nap - dt);
    M.pumpAct = Math.max(0, M.pumpAct - dt);
    const nl = cnt(M.leaks);
    M.water = clamp(M.water + (0.028 * nl - 0.012) * dt, 0, 1);
    let heat = 0;
    for (const [id, f] of Object.entries(M.fires)) {
      if (this.submerged(FIRES[id][1])) { delete M.fires[id]; this.msg('Pschhh… l’eau a éteint un feu.', 1.5); continue; }
      f.I = Math.min(1, f.I + dt / 7);
      heat += f.I;
      if (f.I >= 1) {
        f.tf += dt;
        if (f.tf > 6) { f.tf = 0; const n = FIRE_NEIGH[id].find(s => !(s in M.fires)); if (n) this.addFire(n); }
      }
    }
    M.hull -= (heat * 0.55 + Math.max(0, M.water - 0.65) * 9) * dt;
    if (this.pass.troll) {
      M.trollT += dt;
      if (M.trollT >= 12 && nl) { M.trollT = 0; const k = Object.keys(M.leaks)[0]; delete M.leaks[k]; this.msg('Gérard colmate une fuite avec son pouce !', 2); sfx('pop'); }
    }
    if (this.pass.perroquet) {
      M.parrotT -= dt;
      if (M.parrotT <= 0) { M.parrotT = 14 + Math.random() * 10; this.parrot = { text: PARROT_LINES[Math.floor(Math.random() * PARROT_LINES.length)], t: 2.8 }; }
    }
    if (this.parrot) this.parrot.t -= dt;
    if (M.hull <= 0) { M.hull = 0; this.finish('crash'); }
  }

  async finish(type) {
    if (this.finishing) return;
    this.finishing = true;
    try { await this.publish(); } catch (e) {}
    await this.net.txn('live/end', cur => cur && cur.cid === this.cid ? undefined : { type, cid: this.cid });
  }

  // ------- entrées -------
  bind() {
    this.h = {
      resize: () => this.resize(),
      down: e => this.onDown(e), move: e => this.onMove(e), up: e => this.onUp(e),
      key: e => this.onKey(e, 1), keyup: e => this.onKey(e, 0)
    };
    window.addEventListener('resize', this.h.resize);
    this.cv.addEventListener('pointerdown', this.h.down);
    window.addEventListener('pointermove', this.h.move);
    window.addEventListener('pointerup', this.h.up);
    window.addEventListener('pointercancel', this.h.up);
    window.addEventListener('keydown', this.h.key);
    window.addEventListener('keyup', this.h.keyup);
    const $ = id => document.getElementById(id);
    $('h-bell').onclick = () => this.ringBell();
    $('h-pause').onclick = () => this.net.set('live/pause', { on: !this.paused });
    $('h-turbo').onclick = () => { if (this.role === 'b' && this.B && this.B.turboCd <= 0 && this.state === 'run') { this.B.turboT = 3; this.B.turboCd = 15; sfx('shoot'); this.msg('TURBO !', 1); } };
    $('h-fire').onclick = () => this.shoot();
  }

  onKey(e, v) {
    if (e.key === 'ArrowLeft') this.keys.l = v;
    if (e.key === 'ArrowRight') this.keys.r = v;
    if (v && e.key === ' ') this.shoot();
  }

  shoot() {
    const B = this.B;
    if (this.role !== 'b' || !B || B.ammo <= 0 || this.state !== 'run' || this.fireCd > 0) return;
    B.ammo -= 1; this.fireCd = 0.25;
    B.shots.push({ x: B.x, d: B.d + 0.1 });
    sfx('shoot');
  }

  ringBell() {
    if (this.state !== 'run') return;
    this.bellT = 2.5;
    this.net.set('live/bell/s' + this.slot, this.net.now());
    sfx('ding');
    this.renderHUDStatic();
  }

  pt(e) { const r = this.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top - (this.role === 'm' ? this.oy : 0) }; }

  onDown(e) {
    const p = this.pt(e);
    const ptr = { x: p.x, y: p.y, sx: p.x, drag: null };
    this.ptrs.set(e.pointerId, ptr);
    if (this.state !== 'run' || this.paused) return;
    if (this.role === 'b') { this.touchX = this.B.x; ptr.bx = this.B.x; return; }
    const M = this.M, W = this.W, H = this.IH, R = this.R;
    for (const [id, f] of Object.entries(M.fires)) {
      const [fx, fy] = FIRES[id];
      if (Math.hypot(p.x - fx * W, p.y - (fy * H - R * 0.3)) < R * 1.05) {
        f.I -= this.mods.grenouille ? 0.42 : 0.22;
        this.pop(p.x, p.y, '#7cc6ff', 6); sfx('splash');
        if (f.I <= 0) { delete M.fires[id]; sfx('pop'); }
        return;
      }
    }
    if (Math.hypot(p.x - SACK[0] * W, p.y - SACK[1] * H) < R * 1.2) { ptr.drag = 'seed'; return; }
    if (this.mods.canon && Math.hypot(p.x - PILE[0] * W, p.y - PILE[1] * H) < R * 1.1) { ptr.drag = 'ball'; return; }
    if (this.mods.pompe && Math.hypot(p.x - PUMP[0] * W, p.y - PUMP[1] * H) < R * 1.0) { M.water = Math.max(0, M.water - 0.07); M.pumpAct = 0.15; sfx('pump'); return; }
  }

  onMove(e) {
    const ptr = this.ptrs.get(e.pointerId);
    if (!ptr) return;
    const p = this.pt(e);
    const len = Math.hypot(p.x - ptr.x, p.y - ptr.y);
    ptr.x = p.x; ptr.y = p.y;
    if (this.state !== 'run' || this.paused) return;
    if (this.role === 'b') { if (ptr.bx != null) this.touchX = clamp(ptr.bx + (p.x - ptr.sx) / this.W * 1.25, 0.08, 0.92); return; }
    if (ptr.drag) return;
    const M = this.M;
    for (const id of Object.keys(M.leaks)) {
      const [lx, ly] = SPOTS[id];
      if (Math.hypot(p.x - lx * this.W, p.y - ly * this.IH) < this.R * 1.15) {
        M.leaks[id] += len / (this.W * 0.85);
        if (Math.random() < 0.3) this.pop(p.x, p.y, '#cfe3ff', 1);
        if (M.leaks[id] >= 1) { delete M.leaks[id]; sfx('pop'); this.pop(p.x, p.y, '#7dffb0', 10); }
        break;
      }
    }
  }

  onUp(e) {
    const ptr = this.ptrs.get(e.pointerId);
    this.ptrs.delete(e.pointerId);
    if (this.role === 'b') { if (![...this.ptrs.values()].some(q => q.bx != null)) this.touchX = null; return; }
    if (!ptr || !ptr.drag || this.state !== 'run' || !this.M) return;
    const W = this.W, H = this.IH, R = this.R, M = this.M;
    if (ptr.drag === 'seed' && Math.hypot(ptr.x - WHEEL[0] * W, ptr.y - WHEEL[1] * H) < R * 2) {
      if (M.hunger > 85) { M.nap = 3.5; this.msg('Trop mangé ! Sieste digestive…', 2); sfx('fail'); }
      else { M.hunger = Math.min(100, M.hunger + 30); sfx('chomp'); this.pop(ptr.x, ptr.y, '#ffd23f', 6); }
    }
    if (ptr.drag === 'ball' && Math.hypot(ptr.x - HATCH[0] * W, ptr.y - HATCH[1] * H) < R * 1.6) {
      const ammo = this.sky ? this.sky.ammo || 0 : 0;
      if (ammo >= 3) this.msg('Le canon est plein !', 1.2);
      else if (this.loadCd <= 0) { this.loadCd = 0.4; this.emit('b', 'load'); sfx('tap'); this.msg('Boulet envoyé au Barreur !', 1.2); }
    }
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = this.cv.getBoundingClientRect();
    this.W = r.width; this.H = r.height;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hud = document.querySelector('#s-cross .hud');
    this.oy = hud ? Math.min(hud.getBoundingClientRect().height, this.H * 0.2) : 0;
    this.IH = this.H - this.oy;
    this.ppu = this.H * 0.6;
    this.shipY = this.H * 0.8;
    this.shipW = Math.min(this.W * 0.2, this.H * 0.115);
    this.R = Math.min(this.W * 0.1, this.H * 0.06);
    this.bgM = null;
    const tint = ['rgba(255,255,255,0.92)', 'rgba(255,225,240,0.9)', 'rgba(255,255,255,0.7)'];
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      const w = this.W * (0.35 + Math.random() * 0.4);
      this.clouds.push({ spr: A.makeCloudSprite(w, w * 0.45, i * 31 + 7, tint[i % 3]), x: Math.random() * this.W - w * 0.3, y: Math.random() * this.H, k: 0.3 + (i % 3) * 0.25 });
    }
  }

  msg(text, t) { this.msgs.push({ text, t: t || 1.5, max: t || 1.5 }); if (this.msgs.length > 3) this.msgs.shift(); }
  pop(x, y, col, n) { for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.8) * 260, t: 0.6 + Math.random() * 0.4, col }); }

  // ------- boucle -------
  loop() {
    if (this.dead) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lt) / 1000);
    this.lt = now; this.t += dt;
    if (this.state === 'count' && now >= this.countEnd) { this.state = 'run'; this.renderOverlay(); sfx('ding'); }
    if (this.state === 'swap' && now >= this.swapEnd) this.finishSwap();
    const frozen = this.state !== 'run' || this.paused || !this.partnerOnline || this.ended;
    if (!frozen) {
      this.processEvents();
      if (this.role === 'b') this.simB(dt); else this.simM(dt);
      this.pubT -= dt;
      if (this.pubT <= 0) { this.pubT = this.role === 'b' ? 0.15 : 0.2; this.publish(); }
    }
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.loadCd = Math.max(0, this.loadCd - dt);
    if (this.bellT > 0) { this.bellT -= dt; if (this.bellT <= 0) this.renderHUDStatic(); }
    this.shake = Math.max(0, this.shake - dt);
    this.flashT = Math.max(0, (this.flashT || 0) - dt);
    if (this.sideFlash) { this.sideFlash.t -= dt; if (this.sideFlash.t <= 0) this.sideFlash = null; }
    this.render(dt);
    this.updateHUD();
    if (this.state === 'count') this.renderOverlay(true);
    this.raf = requestAnimationFrame(() => this.loop());
  }

  render(dt) {
    const c = this.c, W = this.W, H = this.H;
    c.save();
    if (this.shake > 0) c.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 14 * this.shake);
    if (this.role === 'b') this.renderB(c, W, H, dt); else this.renderM(c, W, H, dt);
    // particules
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.t -= dt; if (p.t <= 0) { this.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt;
      c.globalAlpha = Math.min(1, p.t * 2); c.fillStyle = p.col;
      c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    // messages
    let my = H * 0.22;
    for (let i = this.msgs.length - 1; i >= 0; i--) {
      const m = this.msgs[i];
      m.t -= dt; if (m.t <= 0) { this.msgs.splice(i, 1); continue; }
      c.globalAlpha = Math.min(1, m.t * 3);
      c.font = `800 ${Math.round(Math.min(20, W * 0.05))}px Nunito, sans-serif`;
      const tw = c.measureText(m.text).width + 28;
      c.fillStyle = 'rgba(43,29,58,0.82)';
      c.beginPath(); c.roundRect(W / 2 - tw / 2, my - 18, tw, 36, 18); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(m.text, W / 2, my);
      my += 42;
    }
    c.globalAlpha = 1;
    c.restore();
  }

  renderB(c, W, H, dt) {
    const B = this.B || { d: this.sky ? this.sky.d : 0, x: 0.5, vx: 0, removed: {}, bombs: [], shots: [], inv: 0 };
    let g = this.skyGrad;
    if (!g || this.skyGradH !== H) { g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7cc8f7'); g.addColorStop(0.6, '#bfe3ff'); g.addColorStop(1, '#ffd6e8'); this.skyGrad = g; this.skyGradH = H; }
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    const dist = B.d * this.ppu;
    for (const cl of this.clouds) {
      const h = cl.spr.height;
      const y = ((cl.y + dist * cl.k) % (H + h)) - h;
      c.drawImage(cl.spr, cl.x, y);
    }
    const ahead = this.shipY / this.ppu;
    for (const o of this.obs) {
      const rel = o.d - B.d;
      if (rel > ahead + 0.4) break;
      if (rel < -0.6) continue;
      const rm = B.removed[o.id];
      if (rm === 1) continue;
      const x = obsX(o, B.d) * W, y = this.shipY - rel * this.ppu;
      if (o.type === 'rock') A.drawRock(c, x, y, o.r * W, o.seed, this.t);
      else if (o.type === 'bird') { const s = W * 0.04; [[0, 0], [-1.6, 0.9], [1.6, 0.9], [-0.8, 1.9]].forEach(([a, b], i) => A.drawGull(c, x + a * s, y + b * s * 0.8, s, this.t, i + o.ph)); }
      else if (o.type === 'storm') { const st = B.st && B.st[o.id] || 0; A.drawStorm(c, x, y, o.r * W, this.t, st > 0.25); }
      else if (o.type === 'whale') { c.globalAlpha = rm === 2 ? 0.6 : 1; A.drawWhale(c, x, y, W * 0.48, this.t); c.globalAlpha = 1; }
      else if (o.type === 'crate') A.drawCrate(c, x, y, W * 0.07, this.t);
    }
    for (const b of B.bombs || []) A.drawBomb(c, b.x * W, this.shipY - (b.d - B.d) * this.ppu, W * 0.07, this.t);
    for (const s of B.shots || []) { const y = this.shipY - (s.d - B.d) * this.ppu; c.beginPath(); c.arc(s.x * W, y, 7, 0, 7); c.fillStyle = '#ff5fa2'; c.fill(); c.strokeStyle = A.INK; c.lineWidth = 2.5; c.stroke(); }
    if (B.boss && B.boss.hp > 0) A.drawBoss(c, B.boss.x * W, this.shipY - 0.85 * this.ppu, Math.min(W * 0.42, 200), this.t, B.boss.hp, (B.boss.hitT || 0) > 0);
    for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t -= dt; if (b.t <= 0) { this.bolts.splice(i, 1); continue; } A.drawBolt(c, b.x1, b.y1, b.x2, b.y2, b.seed); }
    const spd = this.inside ? this.inside.spd : 1;
    const blink = B.inv > 0 && Math.floor(this.t * 12) % 2 === 0;
    A.drawShip(c, B.x * W, this.shipY, this.shipW, B.vx / 1.2, this.t, { flash: blink || this.flashT > 0, spin: 4 + spd * 14 });
    if (B.turboT > 0) { c.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 5; i++) { const yy = this.shipY + this.shipW * 0.4 + ((this.t * 400 + i * 30) % 90); c.fillRect(B.x * W - this.shipW * 0.3 + i * this.shipW * 0.15, yy, 3, 16); } }
    if (this.mamie && this.mamie.t > 0) {
      const mx = clamp(this.mamie.x * W, 70, W - 70), my = H * 0.17;
      c.font = `800 ${Math.round(Math.min(18, W * 0.045))}px Nunito, sans-serif`;
      const tw = c.measureText(this.mamie.text).width + 24;
      c.fillStyle = '#fff'; c.strokeStyle = A.INK; c.lineWidth = 3;
      c.beginPath(); c.roundRect(mx - tw / 2, my - 16, tw, 32, 10); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(mx - 8, my + 16); c.lineTo(mx, my + 30); c.lineTo(mx + 8, my + 16); c.fill(); c.stroke();
      c.fillStyle = '#c0392b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(this.mamie.text, mx, my);
    }
  }

  renderM(c, W, H0, dt) {
    const H = this.IH;
    c.fillStyle = '#2c1a12'; c.fillRect(-20, -20, W + 40, H0 + 40);
    c.save(); c.translate(0, this.oy);
    const M = this.M || { hull: 100, water: 0, leaks: {}, fires: {}, hunger: 100, nap: 0, pumpAct: 0 };
    if (!this.bgM) {
      const off = document.createElement('canvas');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      off.width = Math.round(W * dpr); off.height = Math.round(H * dpr);
      const oc = off.getContext('2d'); oc.setTransform(dpr, 0, 0, dpr, 0, 0);
      A.drawInteriorBg(oc, W, H);
      this.bgM = off;
    }
    c.drawImage(this.bgM, 0, 0, W, H);
    const R = this.R;
    for (const [id, [fx, fy]] of Object.entries(FIRES)) A.drawBarrel(c, fx * W, fy * H, R * 1.2);
    const spd = this.speedFactor();
    A.drawWheel(c, WHEEL[0] * W, WHEEL[1] * H, Math.min(W * 0.13, H * 0.075), this.t, spd, M.nap, M.hunger);
    A.drawSack(c, SACK[0] * W, SACK[1] * H, R * 1.6);
    const wetEgg = M.water > 0.22;
    A.drawEgg(c, EGG[0] * W, EGG[1] * H, R * 1.2, this.t, wetEgg, (this.save.egg || 0) > 0);
    if (this.mods.canon) { A.drawBalls(c, PILE[0] * W, PILE[1] * H, R * 1.4, 5); A.drawHatch(c, HATCH[0] * W, HATCH[1] * H, R * 2, this.sky ? this.sky.ammo || 0 : 0); }
    if (this.mods.pompe) A.drawPump(c, PUMP[0] * W, PUMP[1] * H, R * 1.4, this.t, M.pumpAct);
    for (const [id, prog] of Object.entries(M.leaks)) { const [lx, ly, side] = SPOTS[id]; A.drawLeak(c, lx * W, ly * H, R * 1.1, side, this.t, prog); }
    for (const [id, f] of Object.entries(M.fires)) { const [fx, fy] = FIRES[id]; A.drawFire(c, fx * W, fy * H - R * 0.3, R * 1.6, f.I, this.t); }
    A.drawWater(c, W, H, M.water, this.t);
    if (this.pass.perroquet) {
      A.drawParrot(c, W * 0.13, H * 0.075, R * 1.3, this.t);
      if (this.parrot && this.parrot.t > 0) {
        c.font = `800 ${Math.round(Math.min(16, W * 0.04))}px Nunito, sans-serif`;
        const tw = c.measureText(this.parrot.text).width + 20;
        c.fillStyle = '#fff'; c.strokeStyle = A.INK; c.lineWidth = 3;
        c.beginPath(); c.roundRect(W * 0.2, H * 0.05, tw, 30, 10); c.fill(); c.stroke();
        c.fillStyle = A.INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(this.parrot.text, W * 0.2 + 10, H * 0.05 + 15);
      }
    }
    for (const ptr of this.ptrs.values()) {
      if (ptr.drag === 'seed') A.drawSeed(c, ptr.x, ptr.y - 30, R * 0.8);
      if (ptr.drag === 'ball') A.drawBalls(c, ptr.x, ptr.y - 30, R * 1.4, 1);
    }
    if (this.sideFlash) {
      const s = this.sideFlash.side, a = this.sideFlash.t;
      const gx = s === 'L' ? 0 : s === 'R' ? W : W / 2;
      const gr = c.createRadialGradient(gx, s === 'C' ? 0 : H * 0.45, 0, gx, s === 'C' ? 0 : H * 0.45, W * 0.7);
      gr.addColorStop(0, `rgba(255,80,60,${a * 0.7})`); gr.addColorStop(1, 'rgba(255,80,60,0)');
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.font = `${Math.round(W * 0.09)}px "Lilita One", sans-serif`; c.fillStyle = '#fff'; c.strokeStyle = A.INK; c.lineWidth = 5; c.textAlign = 'center';
      const tx = s === 'L' ? W * 0.28 : s === 'R' ? W * 0.72 : W / 2, ty = s === 'C' ? H * 0.25 : H * 0.4;
      c.strokeText('BOUM !', tx, ty); c.fillText('BOUM !', tx, ty);
    }
    c.restore();
  }

  // ------- HUD -------
  renderHUDStatic() {
    const $ = id => document.getElementById(id);
    const isB = this.role === 'b';
    $('h-role').innerHTML = `${A.ROLE_ICON[this.role]}<span>${isB ? 'Barreur' : 'Mécano'}</span>`;
    $('h-role').className = 'role-chip ' + (isB ? 'rb' : 'rm');
    $('h-turbo').hidden = !(isB && this.mods.voile);
    $('h-fire').hidden = !(isB && this.mods.canon);
    $('h-actions').hidden = !isB || !(this.mods.voile || this.mods.canon);
    const bell = $('h-bell');
    bell.classList.toggle('ringing', this.bellT > 0);
    bell.textContent = this.bellT > 0 ? 'Dring… à l’autre !' : 'Cloche';
    document.getElementById('s-cross').dataset.role = this.role;
  }

  updateHUD() {
    const $ = id => document.getElementById(id);
    const d = this.role === 'b' ? (this.B ? this.B.d : 0) : (this.sky ? this.sky.d : 0);
    const p = clamp(d / this.leg.len, 0, 1);
    $('h-prog').style.width = (p * 100).toFixed(1) + '%';
    $('h-progship').style.left = (p * 100).toFixed(1) + '%';
    const hull = this.role === 'm' ? (this.M ? this.M.hull : this.save.hull) : (this.inside ? this.inside.hull : this.save.hull);
    const hp = clamp(hull / this.save.hullMax, 0, 1);
    const hb = $('h-hull');
    hb.style.width = (hp * 100).toFixed(1) + '%';
    hb.style.background = hp > 0.5 ? '#7dffb0' : hp > 0.25 ? '#ffd23f' : '#ff5d5d';
    $('h-hullv').textContent = Math.max(0, Math.round(hull));
    const spd = this.role === 'm' ? this.speedFactor() : (this.inside ? this.inside.spd : 1);
    $('h-spd').textContent = 'Vitesse ' + Math.round(spd * 100) + '%';
    $('h-spd').className = 'stat ' + (spd > 0.9 ? 'ok' : spd > 0.6 ? 'mid' : 'bad');
    const scrap = this.role === 'b' ? (this.B ? this.B.scrap : 0) : (this.sky ? this.sky.scrap || 0 : 0);
    $('h-scrap').textContent = '+' + scrap + ' ferraille';
    if (this.role === 'b' && this.B) {
      const t = $('h-turbo');
      t.disabled = this.B.turboCd > 0;
      t.textContent = this.B.turboCd > 0 ? Math.ceil(this.B.turboCd) + ' s' : 'Turbo';
      const f = $('h-fire');
      f.disabled = this.B.ammo <= 0;
      f.textContent = 'Feu ! (' + this.B.ammo + ')';
    }
  }

  renderOverlay(countOnly) {
    const ov = this.ov;
    let html = '';
    if (this.ended) html = `<div class="ov-card big">${this.ended.type === 'arrive' ? 'Terre en vue !' : 'CRASH !'}</div>`;
    else if (this.state === 'load') html = `<div class="ov-card">Chargement…</div>`;
    else if (this.state === 'count') {
      const n = Math.max(1, Math.ceil((this.countEnd - performance.now()) / 1000));
      if (countOnly && this._lastN === n) return;
      this._lastN = n;
      html = `<div class="ov-card"><div class="ov-sub">Tu es ${this.role === 'b' ? 'Barreur' : 'Mécano'}</div><div class="ov-num">${n}</div></div>`;
    } else if (this.state === 'swap') html = `<div class="ov-card swap"><div class="ov-num small">ÉCHANGE !</div><div class="ov-sub">Tu deviens ${this.pendingRole === 'b' ? 'Barreur' : 'Mécano'}</div></div>`;
    else if (!this.partnerOnline) html = `<div class="ov-card">${this.o.partnerName || 'Ton partenaire'} s'est déconnecté… le bateau l'attend.</div>`;
    else if (this.paused) html = `<div class="ov-card"><div class="ov-num small">Pause</div><button class="btn" id="ov-resume">Reprendre</button></div>`;
    if (countOnly && this.state !== 'count') return;
    ov.innerHTML = html;
    ov.hidden = !html;
    const rb = document.getElementById('ov-resume');
    if (rb) rb.onclick = () => this.net.set('live/pause', { on: false });
  }

  setPartnerOnline(v, name) {
    if (this.partnerOnline === v) return;
    this.partnerOnline = v; this.o.partnerName = name;
    this.renderOverlay();
  }

  stop() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    (this.unsub || []).forEach(u => { try { u(); } catch (e) {} });
    window.removeEventListener('resize', this.h.resize);
    this.cv.removeEventListener('pointerdown', this.h.down);
    window.removeEventListener('pointermove', this.h.move);
    window.removeEventListener('pointerup', this.h.up);
    window.removeEventListener('pointercancel', this.h.up);
    window.removeEventListener('keydown', this.h.key);
    window.removeEventListener('keyup', this.h.keyup);
    this.ov.hidden = true;
  }
}
