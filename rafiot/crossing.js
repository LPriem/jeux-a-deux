// La traversée en mer : Barreur et Mécano, chacun maître de son "domaine".
// Le Barreur simule la mer (position, dangers, repêchage) ; le Mécano simule la cale
// (coque, eau, fuites, feux, hamster, graines, lanterne, intrus). Ils s'échangent des instantanés et des événements.
import { LEGS, MAMIE_LINES, PARROT_LINES, EVENT_NAMES } from './data.js?v=1796857593';
import * as A from './art.js?v=1796857593';
import * as S from './sea.js?v=1796857593';
import { sfx, buzz } from '../net.js?v=1796857593';

const BASE = 0.34 * (Number(new URLSearchParams(location.search).get('fast')) || 1); // écrans/seconde
const SPOTS = {
  L0: [0.075, 0.30, 'L'], L1: [0.075, 0.46, 'L'], L2: [0.095, 0.63, 'L'],
  R0: [0.925, 0.30, 'R'], R1: [0.925, 0.46, 'R'], R2: [0.905, 0.63, 'R'],
  C0: [0.3, 0.17, 'C'], C1: [0.7, 0.17, 'C']
};
const FIRES = { F0: [0.27, 0.34], F1: [0.73, 0.34], F2: [0.28, 0.69], F3: [0.72, 0.69] };
const FIRE_NEIGH = { F0: ['F1', 'F2'], F1: ['F0', 'F3'], F2: ['F0', 'F3'], F3: ['F1', 'F2'] };
const WHEEL = [0.5, 0.47], SACK = [0.22, 0.865], EGG = [0.5, 0.9], PILE = [0.78, 0.875], HATCH = [0.5, 0.245], PUMP = [0.5, 0.72];
const LANTERN = [0.17, 0.215], GULL = [0.83, 0.2], TENT = [0.36, 0.8], PORTS = [[0.16, 0.555], [0.84, 0.555]];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cnt = o => (o ? Object.keys(o).length : 0);

export function genLeg(step, seed) {
  const L = LEGS[step], r = A.rng((seed ^ (step * 7919)) >>> 0);
  const obs = [], deco = [];
  let id = 0, d = 1.8, lastBig = -10;
  const types = Object.entries(L.w).filter(([, v]) => v > 0);
  const tot = types.reduce((a, [, v]) => a + v, 0);
  const add = o => { o.id = 'o' + (id++); o.ph = o.ph ?? r() * 6.28; o.seed = o.seed ?? Math.floor(r() * 1e6); obs.push(o); return o; };
  const big = { whale: 1, whirl: 1, shoal: 1, tentacle: 1 };
  while (d < L.len - 1.3) {
    const k = d / L.len;
    const gap = L.gapA + (L.gapB - L.gapA) * k;
    let roll = r() * tot, type = 'reef';
    for (const [t, v] of types) { roll -= v; if (roll <= 0) { type = t; break; } }
    if (big[type] && d - lastBig < 2.4) type = 'reef';
    const x0 = 0.13 + r() * 0.74;
    if (type === 'reef') {
      add({ type, d, x0, r: 0.06 + r() * 0.04 });
      if (r() < 0.25 + k * 0.35) { let x2 = x0 + (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.2); if (x2 < 0.1 || x2 > 0.9) x2 = 1 - x2; add({ type: 'reef', d: d + (r() - 0.5) * 0.3, x0: clamp(x2, 0.1, 0.9), r: 0.055 + r() * 0.035 }); }
    } else if (type === 'shark') add({ type, d, x0: 0.25 + r() * 0.5, r: 0.055, amp: 0.18 + r() * 0.15 + (r() < L.moving ? 0.1 : 0) });
    else if (type === 'shoal') { add({ type, d, x0: 0.18 + r() * 0.64, rx: 0.15 + r() * 0.09, ry: 0.22 + r() * 0.12 }); lastBig = d; }
    else if (type === 'whirl') { add({ type, d, x0: 0.2 + r() * 0.6, r: 0.13 }); lastBig = d; }
    else if (type === 'mine') add({ type, d, x0, r: 0.05 });
    else if (type === 'whale') { add({ type, d, x0: 0.25 + r() * 0.5, r: 0.1 }); lastBig = d; }
    else if (type === 'tentacle') { add({ type, d, x0: 0.2 + r() * 0.6, r: 0.065 }); lastBig = d; }
    else if (type === 'gulls') add({ type, d, x0, r: 0.075, vx: (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.15) });
    else if (type === 'crabs') add({ type, d, x0, r: 0.07 });
    d += gap * (0.75 + r() * 0.5) + (big[type] ? 0.6 : 0);
  }
  for (const ev of L.events || []) {
    if (ev.type === 'waves') for (let wd = ev.at + 0.5; wd < ev.at + ev.len; wd += 1.9) add({ type: 'wave', d: wd, gx: 0.2 + r() * 0.6, gw: 0.3 });
    if (ev.type === 'kraken') for (let kd = ev.at + 0.4; kd < ev.at + ev.len; kd += 0.65) add({ type: 'tentacle', d: kd, x0: 0.12 + r() * 0.76, r: 0.065 });
  }
  const it = L.items || {};
  for (const [type, n] of Object.entries(it)) for (let i = 0; i < n; i++) add({ type, d: 2.4 + (L.len - 3.6) * (i + r() * 0.8) / n, x0: 0.12 + r() * 0.76, r: 0.045 });
  obs.sort((a, b) => a.d - b.d);
  for (let dd = 1; dd < L.len + 3; dd += 2.5 + r() * 3) deco.push({ t: r() < 0.55 ? 'islet' : 'fish', d: dd, x: r() < 0.5 ? -0.02 - r() * 0.06 : 1.02 + r() * 0.06, r: 0.09 + r() * 0.07, seed: Math.floor(r() * 1e6) });
  for (let dd = 0.5; dd < L.len + 3; dd += 1.2 + r() * 2) deco.push({ t: 'fish', d: dd, x: 0.1 + r() * 0.8, r: 0.05, seed: Math.floor(r() * 1e6) });
  return { obs, deco };
}

function obsX(o, d) {
  if (o.type === 'shark') return o.x0 + o.amp * Math.sin((d - o.d) * 2.3 + o.ph);
  if (o.type === 'gulls') return o.x0 + o.vx * (o.d - d);
  if (o.type === 'whale') return o.x0 + 0.08 * Math.sin(d * 0.8 + o.ph);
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
    const g = genLeg(this.step, opts.phase.seed || 1);
    this.obs = g.obs; this.deco = g.deco;
    this.sky = null; this.inside = null;
    this.evs = [];
    this.swapK = 0;
    this.paused = false; this.partnerOnline = true; this.ended = null;
    this.state = 'load';
    this.t = 0; this.pubT = 0; this.shake = 0;
    this.parts = []; this.bolts = []; this.msgs = []; this.splashes = []; this.flying = [];
    this.ptrs = new Map();
    this.touchX = null;
    this.keys = { l: 0, r: 0 };
    this.bellT = 0; this.fireCd = 0; this.loadCd = 0;
    this.warned = new Set();
    this.sideFlash = null; this.banner = null; this.fogA = 0;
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
    this.unsub = [
      this.net.on('live/sky', v => { if (v && v.cid === this.cid) this.sky = v; }),
      this.net.on('live/inside', v => { if (v && v.cid === this.cid) this.inside = v; }),
      this.net.onAdded('live/ev', (k, v) => { if (v && v.cid === this.cid) this.evs.push([k, v]); }),
      this.net.on('live/swap', v => this.onSwap(v)),
      this.net.on('live/pause', v => { this.paused = !!(v && v.on); this.renderOverlay(); }),
      this.net.on('live/end', v => { if (v && v.cid === this.cid) { this.ended = v; this.renderOverlay(); } })
    ];
    this.loadDomain();
    const resumed = (this.role === 'b' ? this.sky : this.inside);
    this.state = 'count';
    this.countEnd = performance.now() + (resumed ? 1500 : 3200);
    this.lt = performance.now();
    this.renderHUDStatic();
    this.renderOverlay();
    this.raf = requestAnimationFrame(() => this.loop());
  }

  get seedMax() { return this.mods.grenier ? 25 : 12; }

  // ------- domaines -------
  loadDomain() {
    if (this.role === 'b') {
      const s = this.sky;
      this.B = {
        d: s ? s.d : 0, x: s ? s.x : 0.5, vx: 0, scrap: s ? s.scrap || 0 : 0, ammo: s ? s.ammo || 0 : 0,
        removed: (s && s.removed) || {}, dyn: (s && s.dyn) ? Object.values(s.dyn) : [],
        boss: s && s.boss ? s.boss : (this.leg.boss ? { x: 0.5, hp: 10, next: 2.5, n: 0 } : null),
        pirate: (s && s.pirate) || null, dn: (s && s.dn) || 0,
        turboT: s ? s.turboT || 0 : 0, turboCd: s ? s.turboCd || 0 : 0, evLast: (s && s.evLast) || '', st: (s && s.st) || {},
        zones: (s && s.zones) || {}, stormT: 1.5, inv: 0, shots: [], wake: [], slow: 1, shoalMsg: 0
      };
      this.g0 = (window.__tilt && window.__tilt.g) || 0;
    } else {
      const s = this.inside;
      this.M = {
        hull: s ? s.hull : this.save.hull, water: s ? s.water || 0 : 0,
        leaks: (s && s.leaks) || {}, fires: (s && s.fires) || {},
        hunger: s ? s.hunger : 100, nap: s ? s.nap || 0 : 0, evLast: (s && s.evLast) || '',
        trollT: s ? s.trollT || 0 : 0, parrotT: 12 + Math.random() * 8, pumpAct: 0,
        seeds: s ? (s.seeds ?? 8) : 8, lantern: s ? (s.lantern ?? 0.6) : 0.6,
        crabs: (s && s.crabs) || {}, gull: (s && s.gull) || null, tent: (s && s.tent) || null, cn: (s && s.cn) || 0, lampAct: 0
      };
    }
  }

  publish(final) {
    if (this.role === 'b') {
      const B = this.B, dyn = {};
      B.dyn.forEach(o => { dyn[o.id] = o; });
      return this.net.set('live/sky', {
        cid: this.cid, swapK: this.swapK, d: B.d, x: B.x, scrap: B.scrap, ammo: B.ammo, removed: B.removed, dyn, dn: B.dn,
        boss: B.boss, pirate: B.pirate, turboT: B.turboT, turboCd: B.turboCd, evLast: B.evLast, st: B.st, zones: B.zones,
        fog: !!this.zone('fog'), final: !!final
      });
    }
    const M = this.M;
    return this.net.set('live/inside', {
      cid: this.cid, swapK: this.swapK, hull: M.hull, hullMax: this.save.hullMax, water: M.water, leaks: M.leaks, fires: M.fires,
      hunger: M.hunger, nap: M.nap, spd: this.speedFactor(), evLast: M.evLast, trollT: M.trollT, seeds: M.seeds, lantern: M.lantern,
      crabs: M.crabs, gull: M.gull, tent: M.tent, cn: M.cn, final: !!final
    });
  }

  speedFactor() {
    const M = this.M;
    if (!M) return 1;
    const hf = M.nap > 0 ? 0.28 : M.hunger > 55 ? 1 : M.hunger > 25 ? 0.78 : M.hunger > 0 ? 0.58 : 0.42;
    const wf = 1 - Math.max(0, M.water - 0.4) * 0.6;
    const jam = Object.values(M.crabs || {}).filter(c => c.at === 'wheel').length;
    return hf * wf * (this.pass.troll ? 0.9 : 1) * Math.pow(0.82, jam) * (M.tent ? 0.35 : 1);
  }

  zone(type, d) {
    d = d ?? (this.B ? this.B.d : (this.sky ? this.sky.d : 0));
    return (this.leg.events || []).find(e => e.type === type && d >= e.at && d <= e.at + e.len) || null;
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
    this.bgM = null;
    this.renderHUDStatic();
    this.renderOverlay();
  }

  // ------- événements -------
  processEvents() {
    const dom = this.role === 'b' ? this.B : this.M;
    for (const [k, v] of this.evs) {
      if (k <= dom.evLast || v.to !== this.role) continue;
      dom.evLast = k;
      if (this.role === 'm') {
        if (v.k === 'hit') this.applyHit(v);
        else if (v.k === 'seeds') { const add = this.mods.grenier ? 8 : 5; this.M.seeds = Math.min(this.seedMax, this.M.seeds + add); this.msg(`+${add} graines repêchées !`, 1.5); sfx('coin'); }
        else if (v.k === 'repair') { this.M.hull = Math.min(this.save.hullMax, this.M.hull + 10); this.msg('Une bouteille de colle magique : +10 coque', 1.8); sfx('coin'); }
        else if (v.k === 'banner') this.showBanner(v.text);
      } else if (v.k === 'load') { this.B.ammo = Math.min(3, this.B.ammo + 1); sfx('tap'); this.msg('Boulet chargé !', 1.2); }
    }
  }

  emit(to, k, extra) { this.net.push('live/ev', Object.assign({ cid: this.cid, to, k }, extra || {})); }
  showBanner(text) { this.banner = { text, t: 2.6 }; sfx('ding'); buzz([40, 40]); }

  applyHit(ev) {
    const M = this.M;
    const side = ev.side || 'C';
    let big = false;
    switch (ev.kind) {
      case 'reef': this.addLeak(side); M.hull -= 5; break;
      case 'shark': this.addLeak(side); M.hull -= 4; this.msg('Un requin a mordu la coque !', 1.6); break;
      case 'whale': this.addLeak(side); this.addLeak(null); M.hull -= 12; big = true; this.msg('BALEINE ! Deux fuites !', 2); break;
      case 'mine': this.addFire(); this.addFire(); M.hull -= 7; big = true; this.msg('KABOUM ! Le baril a explosé !', 2); break;
      case 'bolt': this.addFire(); M.hull -= 4; this.msg('La foudre ! Le feu prend !', 1.8); break;
      case 'ball': case 'bomb': this.addLeak(side); this.addFire(); M.hull -= 5; break;
      case 'wave': M.water = Math.min(1, M.water + 0.22); M.hull -= 3; big = true; this.msg('Une vague déferle dans la cale !', 2); break;
      case 'whirl': M.nap = Math.max(M.nap, 2.5); M.hull -= 4; this.msg('Le tourbillon ! Le hamster a le tournis.', 2); break;
      case 'tentacle': M.hull -= 8; big = true; M.tent = { hp: 10 }; this.msg('UN TENTACULE DANS LA CALE ! Tapote-le !', 2.4); break;
      case 'gull': M.gull = { t: 0, steal: 2.5 }; this.msg('Une mouette vole les graines ! Chasse-la !', 2); break;
      case 'crab': for (let i = 0; i < 3; i++) this.addCrab(); this.msg('Abordage de crabes ! Tapote-les !', 2.2); break;
    }
    this.sideFlash = { side, t: 0.6 };
    this.shake = big ? 0.5 : 0.3;
    sfx(big ? 'big' : 'hit'); buzz(big ? 200 : 80);
  }

  addCrab() {
    const M = this.M;
    const id = 'k' + (++M.cn);
    const fromLeft = Math.random() < 0.5;
    M.crabs[id] = { x: fromLeft ? 0.15 : 0.85, y: 0.6 + Math.random() * 0.1, at: null, goal: Math.random() < 0.5 ? 'sack' : 'wheel', eat: 0 };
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
    M.fires[id] = { I: 0.2, tf: 0 };
    sfx('fire');
  }

  waterTop(level) { const H = this.IH; return H * 0.975 - level * (H * 0.975 - H * 0.155); }
  submerged(fy) { return this.M && this.waterTop(this.M.water) < fy * this.IH; }

  // ------- simulation Barreur -------
  simB(dt) {
    const B = this.B, W = this.W;
    const ins = this.inside;
    // zones / péripéties
    for (const ev of this.leg.events || []) {
      const key = 'z' + ev.at;
      if (!B.zones[key] && B.d >= ev.at - 0.6) { B.zones[key] = 1; const t = EVENT_NAMES[ev.type]; this.showBanner(t); this.emit('m', 'banner', { text: t }); }
    }
    B.slow = 1;
    const cur = this.zone('current');
    const spd = (ins ? ins.spd : 1) * (B.turboT > 0 ? 1.6 : 1);
    B.turboT = Math.max(0, B.turboT - dt);
    B.turboCd = Math.max(0, B.turboCd - dt);
    B.inv = Math.max(0, B.inv - dt);
    const maxV = this.mods.gouvernail ? 1.15 : 0.9, resp = this.mods.gouvernail ? 12 : 7;
    let target = 0, hasInput = false;
    const tl = window.__tilt;
    if (tl && tl.ok) { const g = tl.g - this.g0; target = Math.abs(g) < 2 ? 0 : clamp(g / 20, -1, 1); hasInput = true; }
    if (this.keys.l || this.keys.r) { target = this.keys.r - this.keys.l; hasInput = true; }
    if (this.touchX != null) B.vx = clamp((this.touchX - B.x) * 10, -maxV * 1.4, maxV * 1.4);
    else if (hasInput) B.vx += (target * maxV - B.vx) * Math.min(1, dt * resp);
    else B.vx *= 0.85;
    B.x += B.vx * dt;
    if (cur) B.x += cur.dir * 0.32 * dt;

    const sx = B.x * W, sy = this.shipY;
    const hw = this.shipW * 0.45, hh = this.shipW * 2.05 * 0.46;
    const ahead = this.shipY / this.ppu;
    for (const o of this.obs) {
      const rel = o.d - B.d;
      if (rel > ahead + 2) break;
      if (B.removed[o.id]) continue;
      const x = obsX(o, B.d);
      if (this.pass.mamie && rel > ahead && rel < ahead + 1.5 && MAMIE_LINES[o.type] && !this.warned.has(o.id)) { this.warned.add(o.id); this.mamie = { text: MAMIE_LINES[o.type], x, t: 2.2 }; }
      if (rel < -0.6 || rel > 0.7) continue;
      const ox = x * W, oy = this.shipY - rel * this.ppu;
      if (o.type === 'shoal') {
        const rx = o.rx * W + hw * 0.5, ry = o.ry * this.ppu + hh * 0.5;
        if (((ox - sx) / rx) ** 2 + ((oy - sy) / ry) ** 2 < 1) { B.slow = 0.45; if (B.shoalMsg <= 0) { this.msg('Ensablés ! On avance au ralenti…', 1.5); B.shoalMsg = 4; } }
        continue;
      }
      if (o.type === 'whirl') {
        const dist = Math.hypot(ox - sx, oy - sy), pr = W * 0.27;
        if (dist < pr) {
          B.x += Math.sign(ox - sx) * Math.min(Math.abs(ox - sx) / W, 0.5 * dt) * 1.0;
          if (dist < W * 0.06 && B.inv <= 0) { B.removed[o.id] = 1; this.onHit('whirl', 'C'); this.splash(x, o.d, true); }
        }
        continue;
      }
      if (o.type === 'wave') {
        if (rel <= 0 && rel > -0.15) {
          B.removed[o.id] = 1;
          const inGap = Math.abs(B.x - o.gx) < o.gw / 2 - 0.03;
          if (inGap) this.msg('Pile dans la brèche !', 1); else this.onHit('wave', 'C');
        }
        continue;
      }
      if (o.type === 'crate' || o.type === 'seeds' || o.type === 'bottle' || o.type === 'castaway') {
        const pr = (this.mods.filet ? 0.16 : 0.06) * W;
        if (Math.hypot(ox - sx, oy - sy) < pr + hw + o.r * W) { B.removed[o.id] = 1; this.collect(o, ox, oy); }
        continue;
      }
      if (B.inv > 0) continue;
      let hit = false;
      if (o.type === 'whale') {
        if (rel > 0.45 || rel < -0.4) continue;
        const rx = 0.1 * W + hw, ry = 0.22 * W + hh * 0.6;
        hit = ((ox - sx) / rx) ** 2 + ((oy - sy) / ry) ** 2 < 1;
      } else if (o.type === 'tentacle') {
        if (rel > 0.55) continue;
        const rp = o.r * W;
        const dx = Math.max(Math.abs(ox - sx) - hw, 0), dy = Math.max(Math.abs(oy - sy) - hh, 0);
        hit = dx * dx + dy * dy < rp * rp;
      } else {
        const rp = o.r * W;
        const dx = Math.max(Math.abs(ox - sx) - hw, 0), dy = Math.max(Math.abs(oy - sy) - hh, 0);
        hit = dx * dx + dy * dy < rp * rp;
      }
      if (hit) {
        const dxs = ox - sx;
        const side = dxs < -hw * 0.3 ? 'L' : dxs > hw * 0.3 ? 'R' : 'C';
        B.removed[o.id] = o.type === 'whale' ? 2 : 1;
        const kind = { gulls: 'gull', crabs: 'crab' }[o.type] || o.type;
        this.onHit(kind, side);
        this.pop(ox, oy, o.type === 'mine' ? '#ff9f1c' : o.type === 'gulls' ? '#fff' : '#cfeeff', 14);
        if (o.type === 'mine') this.splash(x, o.d, true);
      }
    }
    // tempête : éclairs ciblés
    if (this.zone('storm')) {
      B.stormT -= dt;
      if (B.stormT <= 0) { B.stormT = 0.9 + Math.random() * 0.7; this.addTarget('bolt', clamp(B.x + B.vx * 0.5 + (Math.random() - 0.5) * 0.25, 0.08, 0.92), B.d + 0.32 + Math.random() * 0.2, 1.15); }
    }
    // pirates
    const pz = this.zone('pirate');
    if (pz && !B.pirate) B.pirate = { x: 0.5, hp: 6, next: 2, out: 0 };
    if (B.pirate) {
      const P = B.pirate;
      if (!pz || P.hp <= 0) P.out += dt;
      if (P.out > 2.5) B.pirate = null;
      else {
        P.x += clamp(B.x - P.x, -1, 1) * dt * 0.7 + Math.sin(this.t * 1.3) * dt * 0.1;
        P.x = clamp(P.x, 0.15, 0.85);
        P.next -= dt; P.hitT = Math.max(0, (P.hitT || 0) - dt);
        if (P.next <= 0 && !P.out) { P.next = 1.2 + Math.random() * 0.6; this.addTarget('ball', clamp(B.x + B.vx * 0.7 + (Math.random() - 0.5) * 0.15, 0.08, 0.92), B.d + 0.3, 1.25); sfx('shoot'); }
      }
    }
    // boss
    if (B.boss && B.boss.hp > 0) {
      const bs = B.boss;
      bs.x += clamp(B.x - bs.x, -1, 1) * dt * 0.9 + Math.sin(this.t * 1.7) * dt * 0.15;
      bs.x = clamp(bs.x, 0.15, 0.85);
      bs.next -= dt;
      if (bs.next <= 0) { bs.n = (bs.n || 0) + 1; this.addTarget('egg', clamp(bs.x + (Math.random() - 0.5) * 0.1, 0.08, 0.92), B.d + 0.35, 1.2); bs.next = 0.8 + 0.8 * (bs.hp / 10) + Math.random() * 0.3; }
      bs.hitT = Math.max(0, (bs.hitT || 0) - dt);
    }
    // cibles (éclairs, boulets, œufs)
    for (let i = B.dyn.length - 1; i >= 0; i--) {
      const o = B.dyn[i];
      o.t -= dt;
      if (o.t <= 0) {
        B.dyn.splice(i, 1);
        const ox = o.x * W, oy = this.shipY - (o.d - B.d) * this.ppu, rr = W * 0.085;
        if (o.kind === 'bolt') this.bolts.push({ x1: ox + 30, y1: -10, x2: ox, y2: oy, t: 0.25, seed: Math.random() * 1e6 });
        this.splash(o.x, o.d, o.kind !== 'bolt');
        const dx = Math.max(Math.abs(ox - sx) - hw, 0), dy = Math.max(Math.abs(oy - sy) - hh, 0);
        if (dx * dx + dy * dy < rr * rr && B.inv <= 0) this.onHit(o.kind === 'bolt' ? 'bolt' : o.kind === 'ball' ? 'ball' : 'bomb', ox - sx < -hw * 0.3 ? 'L' : ox - sx > hw * 0.3 ? 'R' : 'C');
        else if (o.kind === 'bolt') sfx('hit');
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
        if (B.removed[o.id] || !['reef', 'shark', 'mine', 'gulls', 'crabs', 'tentacle'].includes(o.type)) continue;
        const ox = obsX(o, B.d) * W, oy = this.shipY - (o.d - B.d) * this.ppu;
        if (Math.hypot(ox - px, oy - py) < o.r * W + 12) { B.removed[o.id] = 1; B.scrap += o.type === 'mine' ? 2 : 1; this.pop(ox, oy, '#ff5fa2', 18); sfx('pop'); gone = true; }
      }
      if (!gone && B.pirate && B.pirate.hp > 0) {
        const py2 = this.shipY - 1.0 * this.ppu;
        if (Math.abs(py - py2) < 0.1 * W && Math.abs(px - B.pirate.x * W) < 0.14 * W) {
          B.pirate.hp -= 1; B.pirate.hitT = 0.25; gone = true; sfx('hit'); this.pop(px, py, '#ff5fa2', 16);
          if (B.pirate.hp <= 0) { B.scrap += 15; this.msg('Navire pirate coulé ! +15 ferraille', 2.2); sfx('win'); }
        }
      }
      if (!gone && B.boss && B.boss.hp > 0) {
        const by = this.shipY - 0.95 * this.ppu;
        if (Math.abs(py - by) < 0.08 * W && Math.abs(px - B.boss.x * W) < 0.18 * W) {
          B.boss.hp -= 1; B.boss.hitT = 0.25; gone = true; sfx('hit'); this.pop(px, py, '#ff5fa2', 16);
          if (B.boss.hp <= 0) { B.scrap += 20; this.msg('Le Goéland abandonne !', 2.5); this.finish('arrive'); }
        }
      }
      if (gone) B.shots.splice(i, 1);
    }
    const prevD = B.d;
    B.d += BASE * spd * B.slow * dt;
    if (!B.wake.length || B.d - B.wake[B.wake.length - 1].d > 0.04) { B.wake.push({ x: B.x, d: prevD }); if (B.wake.length > 34) B.wake.shift(); }
    B.x = clamp(B.x, 0.07, 0.93);
    B.shoalMsg -= dt;
    if (this.mamie) this.mamie.t -= dt;
    if (B.d >= this.leg.len) this.finish('arrive');
  }

  addTarget(kind, x, d, T) { const B = this.B; B.dn = (B.dn || 0) + 1; B.dyn.push({ id: 't' + B.dn, kind, x, d, t: T, T }); }
  splash(x, d, big) { this.splashes.push({ x, d, t: 0, big }); sfx('splash'); }

  collect(o, ox, oy) {
    const B = this.B;
    if (o.type === 'crate') { B.scrap += 4; sfx('coin'); this.pop(ox, oy, '#ffd23f', 10); this.msg('+4 ferraille', 0.9); }
    else if (o.type === 'seeds') { this.emit('m', 'seeds'); sfx('coin'); this.pop(ox, oy, '#c8e26b', 10); this.msg('Sac de graines repêché !', 1.2); }
    else if (o.type === 'castaway') { B.scrap += 8; sfx('win'); this.msg('Un naufragé vous paie 8 ferrailles pour le déposer… un peu plus loin.', 2.4); }
    else if (o.type === 'bottle') {
      const r = Math.random();
      if (r < 0.35) { B.scrap += 12; this.msg('Bouteille : une carte au trésor ! +12', 2); }
      else if (r < 0.6) { this.emit('m', 'repair'); this.msg('Bouteille : de la colle magique pour la coque !', 2); }
      else if (r < 0.8 && this.mods.canon) { B.ammo = Math.min(3, B.ammo + 2); this.msg('Bouteille : deux boulets de confettis !', 2); }
      else { B.scrap += 5; this.msg('« Au secours, je suis coincé dans une bouteille. » +5', 2.2); }
      sfx('coin');
    }
  }

  onHit(kind, side) {
    this.B.inv = 0.9;
    this.emit('m', 'hit', { kind, side });
    const big = ['whale', 'mine', 'tentacle', 'wave'].includes(kind);
    this.shake = big ? 0.5 : 0.3;
    this.flashT = 0.3;
    sfx(big ? 'big' : 'hit'); buzz(big ? 200 : 70);
  }

  // ------- simulation Mécano -------
  simM(dt) {
    const M = this.M;
    M.hunger = Math.max(0, M.hunger - (this.mods.hamster2 ? 1.3 : 2.5) * dt);
    M.nap = Math.max(0, M.nap - dt);
    M.pumpAct = Math.max(0, M.pumpAct - dt);
    M.lampAct = Math.max(0, M.lampAct - dt);
    M.lantern = Math.max(0, M.lantern - (this.mods.phare ? 0.03 : 0.06) * dt);
    const nl = cnt(M.leaks);
    M.water = clamp(M.water + (0.032 * nl - 0.008) * dt, 0, 1);
    let heat = 0;
    for (const [id, f] of Object.entries(M.fires)) {
      if (this.submerged(FIRES[id][1])) { delete M.fires[id]; this.msg('Pschhh… l’eau a éteint un feu.', 1.5); continue; }
      f.I = Math.min(1, f.I + dt / 6);
      heat += f.I;
      if (f.I >= 1) { f.tf += dt; if (f.tf > 5) { f.tf = 0; const n = FIRE_NEIGH[id].find(s => !(s in M.fires)); if (n) this.addFire(n); } }
    }
    M.hull -= (heat * 0.6 + Math.max(0, M.water - 0.6) * 10 + (M.tent ? 1.2 : 0)) * dt;
    // crabes
    for (const [id, cb] of Object.entries(M.crabs)) {
      const goal = cb.goal === 'sack' ? SACK : WHEEL;
      const gy = cb.goal === 'sack' ? SACK[1] - 0.03 : WHEEL[1] + 0.1;
      const dx = goal[0] - cb.x, dy = gy - cb.y, dist = Math.hypot(dx, dy * 0.6);
      if (dist > 0.03) { cb.x += dx / dist * 0.09 * dt; cb.y += dy / dist * 0.09 * dt; cb.at = null; }
      else {
        cb.at = cb.goal;
        if (cb.goal === 'sack') { cb.eat += dt; if (cb.eat > 2.2) { cb.eat = 0; if (M.seeds > 0) { M.seeds--; this.msg('Un crabe mange une graine !', 1); } } }
      }
    }
    if (M.gull) {
      M.gull.t += dt; M.gull.steal -= dt;
      if (M.gull.steal <= 0) { M.gull.steal = 2.5; if (M.seeds > 0) { M.seeds--; this.msg('La mouette a volé une graine !', 1); } }
      if (M.gull.t > 14) { M.gull = null; this.msg('La mouette repart, repue.', 1.2); }
    }
    if (this.pass.troll) {
      M.trollT += dt;
      if (M.trollT >= 12) {
        const ck = Object.keys(M.crabs)[0];
        if (nl) { M.trollT = 0; const k = Object.keys(M.leaks)[0]; delete M.leaks[k]; this.msg('Gérard colmate une fuite avec son pouce !', 2); sfx('pop'); }
        else if (ck) { M.trollT = 0; delete M.crabs[ck]; this.msg('Gérard croque un crabe. Miam.', 2); sfx('chomp'); }
      }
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
    B.shots.push({ x: B.x, d: B.d + 0.15 });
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
    const near = (pos, k) => Math.hypot(p.x - pos[0] * W, p.y - pos[1] * H) < R * k;
    if (M.gull && near(GULL, 1.3)) { M.gull = null; sfx('pop'); this.pop(p.x, p.y, '#fff', 10); this.msg('Ouste, la mouette !', 1); return; }
    if (M.tent && near(TENT, 1.6)) {
      M.tent.hp -= 1; this.pop(p.x, p.y, '#c89cff', 6); sfx('tap');
      if (M.tent.hp <= 0) { M.tent = null; sfx('pop'); this.msg('Le tentacule lâche prise !', 1.6); }
      return;
    }
    for (const [id, cb] of Object.entries(M.crabs)) {
      if (Math.hypot(p.x - cb.x * W, p.y - cb.y * H) < R * 0.9) {
        delete M.crabs[id]; sfx('pop');
        this.flying.push({ x: cb.x * W, y: cb.y * H, vx: (cb.x < 0.5 ? -1 : 1) * 260, vy: -420, t: 0.9, r: 0 });
        return;
      }
    }
    for (const [id, f] of Object.entries(M.fires)) {
      const [fx, fy] = FIRES[id];
      if (Math.hypot(p.x - fx * W, p.y - (fy * H - R * 0.3)) < R * 1.05) {
        f.I -= this.mods.grenouille ? 0.42 : 0.2;
        this.pop(p.x, p.y, '#7cc6ff', 6); sfx('splash');
        if (f.I <= 0) { delete M.fires[id]; sfx('pop'); }
        return;
      }
    }
    if (near(LANTERN, 1.2)) { M.lantern = Math.min(1, M.lantern + 0.2); M.lampAct = 0.15; sfx('tap'); return; }
    if (near(SACK, 1.2)) { if (M.seeds > 0) ptr.drag = 'seed'; else this.msg('Plus de graines ! Le Barreur doit en repêcher.', 1.8); return; }
    if (this.mods.canon && near(PILE, 1.1)) { ptr.drag = 'ball'; return; }
    if (this.mods.pompe && near(PUMP, 1.0)) { M.water = Math.max(0, M.water - 0.07); M.pumpAct = 0.15; sfx('pump'); return; }
  }

  onMove(e) {
    const ptr = this.ptrs.get(e.pointerId);
    if (!ptr) return;
    const p = this.pt(e);
    const len = Math.hypot(p.x - ptr.x, p.y - ptr.y);
    ptr.x = p.x; ptr.y = p.y;
    if (this.state !== 'run' || this.paused) return;
    if (this.role === 'b') { if (ptr.bx != null) this.touchX = clamp(ptr.bx + (p.x - ptr.sx) / this.W * 1.25, 0.07, 0.93); return; }
    if (ptr.drag) return;
    const M = this.M;
    for (const id of Object.keys(M.leaks)) {
      const [lx, ly] = SPOTS[id];
      if (Math.hypot(p.x - lx * this.W, p.y - ly * this.IH) < this.R * 1.15) {
        M.leaks[id] += len / (this.W * 0.9);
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
      if (M.seeds <= 0) return;
      M.seeds--;
      if (M.hunger > 85) { M.nap = 3.5; this.msg('Trop mangé ! Sieste digestive…', 2); sfx('fail'); }
      else { M.hunger = Math.min(100, M.hunger + 28); sfx('chomp'); this.pop(ptr.x, ptr.y, '#ffd23f', 6); }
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
    this.ppu = this.H * 0.55;
    this.shipY = this.H * 0.79;
    this.shipW = Math.min(this.W * 0.15, this.H * 0.075);
    this.R = Math.min(this.W * 0.1, this.H * 0.06);
    this.bgM = null;
    this.tile = S.makeWaterTile(Math.round(Math.max(200, this.W * 0.6)), 7);
  }

  msg(text, t) { this.msgs.push({ text, t: t || 1.5 }); if (this.msgs.length > 3) this.msgs.shift(); }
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
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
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
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.t -= dt; if (p.t <= 0) { this.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt;
      c.globalAlpha = Math.min(1, p.t * 2); c.fillStyle = p.col;
      c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (this.banner) {
      const b = this.banner, k = Math.min(1, b.t * 2, (2.6 - b.t) * 4);
      c.globalAlpha = k;
      c.font = `${Math.round(Math.min(34, W * 0.085))}px "Lilita One", sans-serif`;
      const tw = c.measureText(b.text).width + 40, by = H * 0.3;
      c.fillStyle = '#ffcf3f'; c.strokeStyle = A.INK; c.lineWidth = 4;
      c.beginPath(); c.roundRect(W / 2 - tw / 2, by - 30, tw, 60, 18); c.fill(); c.stroke();
      c.fillStyle = A.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.text, W / 2, by + 2);
      c.globalAlpha = 1;
    }
    let my = H * 0.4;
    for (let i = this.msgs.length - 1; i >= 0; i--) {
      const m = this.msgs[i];
      m.t -= dt; if (m.t <= 0) { this.msgs.splice(i, 1); continue; }
      c.globalAlpha = Math.min(1, m.t * 3);
      c.font = `800 ${Math.round(Math.min(18, W * 0.045))}px Nunito, sans-serif`;
      const tw = Math.min(W - 16, c.measureText(m.text).width + 28);
      c.fillStyle = 'rgba(43,29,58,0.85)';
      c.beginPath(); c.roundRect(W / 2 - tw / 2, my - 18, tw, 36, 18); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(m.text, W / 2, my, W - 30);
      my += 42;
    }
    c.globalAlpha = 1;
    c.restore();
  }

  renderB(c, W, H, dt) {
    const B = this.B || { d: this.sky ? this.sky.d : 0, x: 0.5, vx: 0, removed: {}, dyn: [], shots: [], inv: 0, wake: [], st: {} };
    const ppu = this.ppu, sy = this.shipY;
    S.drawSeaBase(c, W, H, this.tile, B.d * ppu, Math.sin(this.t * 0.4) * 10, this.t);
    const ahead = sy / ppu;
    const Y = d => sy - (d - B.d) * ppu;
    for (const o of this.deco) {
      const rel = o.d - B.d; if (rel < -1 || rel > ahead + 1) continue;
      if (o.t === 'islet') S.drawIslet(c, o.x * W, Y(o.d), o.r * W, o.seed, this.t);
      else S.drawFishShadow(c, o.x * W + Math.sin(this.t + o.seed) * 20, Y(o.d), o.r * W * 1.5, this.t + o.seed);
    }
    const cur = (this.leg.events || []).filter(e => e.type === 'current');
    for (const z of cur) { const y0 = Y(z.at), y1 = Y(z.at + z.len); if (y0 < -50 || y1 > H + 50) continue; S.drawCurrent(c, W, y0, y1, z.dir, this.t); }
    // objets au ras de l'eau
    const flyers = [];
    for (const o of this.obs) {
      const rel = o.d - B.d;
      if (rel > ahead + 0.5) break;
      if (rel < -0.7) continue;
      const rm = B.removed[o.id];
      if (rm === 1 && o.type !== 'wave') continue;
      const x = obsX(o, B.d) * W, y = Y(o.d);
      switch (o.type) {
        case 'reef': S.drawReef(c, x, y, o.r * W, o.seed, this.t); break;
        case 'shoal': S.drawShoal(c, x, y, o.rx * W, o.ry * ppu, o.seed, this.t); break;
        case 'whirl': S.drawWhirl(c, x, y, o.r * W * 1.4, this.t); break;
        case 'mine': S.drawMine(c, x, y, o.r * W * 2.2, this.t); break;
        case 'shark': S.drawShark(c, x, y, W * 0.09, this.t, Math.cos((B.d - o.d) * 2.3 + o.ph) >= 0 ? 1 : -1); break;
        case 'whale': { const surf = rel <= 0.45 && rel >= -0.4; c.globalAlpha = rm === 2 ? 0.6 : 1; S.drawWhaleTop(c, x, y, W * 0.42, this.t, surf, clamp(0.45 - rel, 0, 1)); c.globalAlpha = 1; break; }
        case 'crate': S.drawCrateSea(c, x, y, W * 0.065, this.t); break;
        case 'seeds': S.drawSeedBag(c, x, y, W * 0.075, this.t); break;
        case 'bottle': S.drawBottle(c, x, y, W * 0.07, this.t); break;
        case 'castaway': S.drawCastaway(c, x, y, W * 0.08, this.t); break;
        case 'crabs': S.drawCrabRaft(c, x, y, W * 0.1, this.t); break;
        case 'wave': if (!rm) S.drawWaveBand(c, W, y, o.gx * W, o.gw * W, this.t, H); break;
        case 'tentacle': case 'gulls': flyers.push([o, x, y, rel]); break;
      }
    }
    S.drawWake(c, B.wake, W, sy, ppu, B.d, this.shipW);
    for (const o of B.dyn || []) S.drawTarget(c, o.x * W, Y(o.d), W * 0.085, 1 - o.t / o.T, o.kind === 'bolt' ? 'rgba(255,240,90,0.95)' : 'rgba(255,90,90,0.95)');
    const spd = this.inside ? this.inside.spd : 1;
    const blink = B.inv > 0 && Math.floor(this.t * 12) % 2 === 0;
    S.drawBoat(c, B.x * W, sy, this.shipW, B.vx / 1.2, this.t, { flash: blink || this.flashT > 0, spin: 3 + spd * 12 });
    if (B.turboT > 0) { c.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 6; i++) { const yy = sy + this.shipW * 1.1 + ((this.t * 400 + i * 30) % 90); c.fillRect(B.x * W - this.shipW * 0.4 + i * this.shipW * 0.16, yy, 3, 18); } }
    for (const [o, x, y, rel] of flyers) {
      if (o.type === 'tentacle') S.drawTentacle(c, x, y, W * 0.12, this.t, clamp((0.75 - rel) / 0.35, 0, 1));
      else { const s = W * 0.035; [[0, 0], [-1.7, 1], [1.7, 1], [-0.9, 2.1]].forEach(([a, b], i) => S.drawGullTop(c, x + a * s, y + b * s, s, this.t, i + o.ph)); }
    }
    for (const s of B.shots || []) { const y = Y(s.d); c.beginPath(); c.arc(s.x * W, y, 7, 0, 7); c.fillStyle = '#ff5fa2'; c.fill(); c.strokeStyle = A.INK; c.lineWidth = 2.5; c.stroke(); }
    for (let i = this.splashes.length - 1; i >= 0; i--) { const s = this.splashes[i]; s.t += dt * 1.6; if (s.t >= 1) { this.splashes.splice(i, 1); continue; } S.drawSplash(c, s.x * W, Y(s.d), s.t, s.big); }
    if (B.pirate) S.drawPirate(c, B.pirate.x * W, sy - 1.0 * ppu - (B.pirate.out || 0) * 80, W * 0.12, this.t, (B.pirate.hitT || 0) > 0);
    if (B.boss && B.boss.hp > 0) A.drawBoss(c, B.boss.x * W, sy - 0.95 * ppu, Math.min(W * 0.42, 200), this.t, B.boss.hp, (B.boss.hitT || 0) > 0);
    for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t -= dt; if (b.t <= 0) { this.bolts.splice(i, 1); continue; } A.drawBolt(c, b.x1, b.y1, b.x2, b.y2, b.seed); }
    // tempête
    const storm = this.zone('storm', B.d);
    if (storm) {
      c.fillStyle = 'rgba(20,20,50,0.28)'; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(200,220,255,0.5)'; c.lineWidth = 1.5;
      for (let i = 0; i < 40; i++) { const x = (i * 97 + this.t * 300) % W, y = (i * 53 + this.t * 900) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 16); c.stroke(); }
    }
    // brouillard
    const inFog = this.zone('fog', B.d);
    this.fogA += ((inFog ? 0.96 : 0) - this.fogA) * Math.min(1, dt * 2);
    if (this.fogA > 0.02) {
      const lan = this.inside ? this.inside.lantern ?? 0.5 : 0.5;
      const rad = H * (0.13 + 0.42 * lan + (this.mods.phare ? 0.07 : 0));
      S.drawFog(c, W, H, B.x * W, sy - this.shipW * 0.6, rad, this.fogA);
      if (lan < 0.3 && inFog) { c.fillStyle = '#2b1d3a'; c.font = '800 16px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('La lanterne faiblit ! Préviens le Mécano', W / 2, H * 0.22); }
    }
    if (this.mamie && this.mamie.t > 0) {
      const mx = clamp(this.mamie.x * W, 70, W - 70), my = H * 0.2;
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
    const rock = Math.sin(this.t * 0.9) * 0.022;
    c.translate(W / 2, H / 2); c.rotate(rock); c.translate(-W / 2, -H / 2);
    const M = this.M || { hull: 100, water: 0, leaks: {}, fires: {}, hunger: 100, nap: 0, pumpAct: 0, seeds: 0, lantern: 0.5, crabs: {}, lampAct: 0 };
    if (!this.bgM) {
      const off = document.createElement('canvas');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      off.width = Math.round(W * dpr); off.height = Math.round(H * dpr);
      const oc = off.getContext('2d'); oc.setTransform(dpr, 0, 0, dpr, 0, 0);
      A.drawInteriorBg(oc, W, H);
      A.drawInteriorDecor(oc, W, H);
      this.bgM = off;
    }
    c.drawImage(this.bgM, -12, -12, W + 24, H + 24);
    const R = this.R;
    for (const [px, py] of PORTS) A.drawPorthole(c, px * W, py * H, R * 0.85, this.t, M.water > (0.975 - py) / 0.82);
    for (const [, [fx, fy]] of Object.entries(FIRES)) A.drawBarrel(c, fx * W, fy * H, R * 1.2);
    const spd = this.speedFactor();
    A.drawWheel(c, WHEEL[0] * W, WHEEL[1] * H, Math.min(W * 0.13, H * 0.075), this.t, spd, M.nap, M.hunger);
    A.drawSack(c, SACK[0] * W, SACK[1] * H, R * 1.6, M.seeds, this.seedMax);
    A.drawEgg(c, EGG[0] * W, EGG[1] * H, R * 1.2, this.t, M.water > 0.22, (this.save.egg || 0) > 0);
    if (this.mods.canon) { A.drawBalls(c, PILE[0] * W, PILE[1] * H, R * 1.4, 5); A.drawHatch(c, HATCH[0] * W, HATCH[1] * H, R * 2, this.sky ? this.sky.ammo || 0 : 0); }
    if (this.mods.pompe) A.drawPump(c, PUMP[0] * W, PUMP[1] * H, R * 1.4, this.t, M.pumpAct);
    for (const [id, prog] of Object.entries(M.leaks)) { const [lx, ly, side] = SPOTS[id]; A.drawLeak(c, lx * W, ly * H, R * 1.1, side, this.t, prog); }
    for (const [id, f] of Object.entries(M.fires)) { const [fx, fy] = FIRES[id]; A.drawFire(c, fx * W, fy * H - R * 0.3, R * 1.6, f.I, this.t); }
    for (const cb of Object.values(M.crabs || {})) S.drawCrab(c, cb.x * W, cb.y * H, R * 1.1, this.t);
    if (M.tent) A.drawTentacleIn(c, TENT[0] * W, TENT[1] * H, R * 2.2, this.t, M.tent.hp);
    A.drawWater(c, W, H, M.water, this.t);
    const fog = this.sky && this.sky.fog;
    A.drawLantern(c, LANTERN[0] * W, LANTERN[1] * H, R * 1.1, this.t, M.lantern, fog, M.lampAct);
    if (M.gull) S.drawGullTop(c, GULL[0] * W, GULL[1] * H + Math.sin(this.t * 6) * 3, R * 0.9, this.t, 0);
    for (let i = this.flying.length - 1; i >= 0; i--) { const f = this.flying[i]; f.t -= dt; if (f.t <= 0) { this.flying.splice(i, 1); continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 900 * dt; f.r += dt * 10; c.save(); c.translate(f.x, f.y); c.rotate(f.r); S.drawCrab(c, 0, 0, R * 1.1, this.t); c.restore(); }
    if (this.pass.perroquet) {
      A.drawParrot(c, W * 0.33, H * 0.075, R * 1.3, this.t);
      if (this.parrot && this.parrot.t > 0) {
        c.font = `800 ${Math.round(Math.min(16, W * 0.04))}px Nunito, sans-serif`;
        const tw = c.measureText(this.parrot.text).width + 20;
        const bx = Math.min(W * 0.4, W - tw - 6);
        c.fillStyle = '#fff'; c.strokeStyle = A.INK; c.lineWidth = 3;
        c.beginPath(); c.roundRect(bx, H * 0.04, tw, 30, 10); c.fill(); c.stroke();
        c.fillStyle = A.INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(this.parrot.text, bx + 10, H * 0.04 + 15);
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
    const seeds = this.role === 'm' ? (this.M ? this.M.seeds : 0) : (this.inside ? this.inside.seeds ?? 8 : 8);
    const sd = $('h-seeds');
    sd.textContent = 'Graines ' + seeds;
    sd.className = 'stat ' + (seeds > 4 ? 'ok' : seeds > 1 ? 'mid' : 'bad');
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
    if (this.ended) html = `<div class="ov-card big">${this.ended.type === 'arrive' ? 'Terre en vue !' : 'NAUFRAGE !'}</div>`;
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
