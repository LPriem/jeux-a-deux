import { createNet, deviceId, store, makeCode, unlockAudio, sfx, buzz, isLocal } from '../net.js?v=1796855286';
import * as A from './art.js?v=1796855286';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = a => a[Math.floor(Math.random() * a.length)];

const ING = ['frog', 'mandra', 'chili', 'shroom', 'eye', 'feather'];
const ING_NAME = { frog: 'Grenouille', mandra: 'Mandragore', chili: 'Piment', shroom: 'Champignon', eye: 'Œil', feather: 'Plume' };
const CURSES = {
  apesanteur: { name: 'Apesanteur', desc: 'Les ingrédients lancés flottent et mettent une éternité à retomber.', good: false },
  geant: { name: 'Ingrédients géants', desc: 'Tout est une fois et demie plus gros. Ça déborde.', good: false },
  presse: { name: 'Clients pressés', desc: 'Ils perdent patience presque deux fois plus vite.', good: false },
  glissant: { name: 'Étagère glissante', desc: 'Les ingrédients glissent tout seuls sur l’étagère.', good: false },
  pluie: { name: 'Pluie de pièces', desc: 'Chaque potion rapporte le double !', good: true },
  calme: { name: 'Clients zen', desc: 'Ils ont tout leur temps. Profitez-en.', good: true }
};
const ROUND_MS = 75000;
const SPAWN = [1.6, 1.35, 1.15];
const OLEN = [[2, 2], [2, 3], [3, 3]];
const CUST = ['gob', 'ghost', 'witch', 'knight', 'cat'];

const G = { net: null, code: null, pid: deviceId(), slot: null, isHost: false, players: {}, phase: null, ready: {}, cfg: { left: 0 }, stats: {}, best: 0, round: null, advancedN: 0 };

function show(id) {
  document.querySelectorAll('.screen').forEach(s => {
    const on = s.id === id;
    if (!on && s.classList.contains('on') && (s.id === 's-lobby' || s.id === 's-card')) s.querySelector('.wrap').innerHTML = '';
    s.classList.toggle('on', on);
  });
  $('#rotate').classList.toggle('need', id === 's-game');
}
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const other = () => 1 - G.slot;
function nameOf(slot) { const p = Object.values(G.players).find(p => p.slot === slot); return p ? p.name : '…'; }
function partner() { return Object.values(G.players).find(p => p.slot === other()); }
const sideOf = slot => (G.cfg.left === slot ? 'L' : 'R');

function readyBlock(label, cls) {
  const n = G.phase.n;
  const me = G.ready['s' + G.slot] === n, them = G.ready['s' + other()] === n;
  const pn = esc(nameOf(other()));
  const status = me && !them ? `En attente de ${pn}…` : !me && them ? `${pn} est prêt. À toi !` : '';
  return `<button class="btn ${me ? 'waiting' : (cls || '')}" id="rdy" ${me ? 'disabled' : ''}>${me ? 'C’est noté !' : label}</button><div class="status">${status}</div>`;
}
function bindReady() {
  const b = $('.screen.on #rdy');
  if (b) b.onclick = () => { unlockAudio(); keepAwake(); G.net.set('ready/s' + G.slot, G.phase.n); sfx('tap'); };
}
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G.net) keepAwake(); });

// ---------- accueil ----------
function initHome() {
  $('#logo').insertAdjacentHTML('afterbegin', A.POT_SVG);
  $('#name').value = store('potion.name') || store('rafiot.name') || '';
  const qc = (new URLSearchParams(location.search).get('code') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (qc) $('#joincode').value = qc;
  $('#joincode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
  $('#b-create').onclick = () => go(makeCode(), true);
  $('#b-join').onclick = () => { const c = $('#joincode').value.trim(); if (c.length !== 4) return toast('Le code fait 4 lettres.'); go(c, false); };
}
async function go(code, creating) {
  unlockAudio();
  const name = ($('#name').value || '').trim().slice(0, 14);
  if (!name) { toast('Choisis d’abord un nom de sorcier !'); return; }
  store('potion.name', name);
  document.querySelectorAll('#s-home .btn').forEach(b => b.disabled = true);
  try { await enterRoom(code, creating, name); } catch (e) { console.error(e); toast('Connexion impossible. Vérifie le réseau.'); }
  document.querySelectorAll('#s-home .btn').forEach(b => b.disabled = false);
}
async function enterRoom(code, creating, name, tries = 0) {
  if (tries > 6) throw new Error('codes');
  const net = await createNet('potion/' + code);
  let room = await net.get('');
  if (creating) {
    if (room) { net.close(); return enterRoom(makeCode(), true, name, tries + 1); }
    await net.set('', { meta: { v: 1, created: net.now() }, cfg: { left: 0 }, phase: { name: 'lobby', n: 1 }, best: 0 });
    room = { players: {} };
  } else if (!room || !room.phase) { net.close(); toast(`Aucune échoppe avec le code ${code}.`); return; }
  const players = room.players || {};
  let slot;
  if (players[G.pid]) slot = players[G.pid].slot;
  else {
    const taken = {};
    for (const [k, p] of Object.entries(players)) taken[p.slot] = [k, p];
    if (!taken[0]) slot = 0; else if (!taken[1]) slot = 1;
    else { const off = Object.values(taken).find(([, p]) => !p.online); if (!off) { net.close(); toast('Cette échoppe a déjà deux sorciers.'); return; } slot = off[1].slot; await net.remove('players/' + off[0]); }
  }
  G.net = net; G.code = code; G.slot = slot; G.isHost = slot === 0;
  await net.update('players/' + G.pid, { name, slot, online: true });
  net.onConn(c => { if (c) { net.onDisconnectSet('players/' + G.pid + '/online', false); net.update('players/' + G.pid, { online: true }); } });
  net.on('players', v => { G.players = v || {}; if (G.round) { const p = partner(); G.round.partnerOnline = !!(p && p.online); } rerender(); });
  net.on('cfg', v => { G.cfg = v || { left: 0 }; rerender(); });
  net.on('ready', v => { G.ready = v || {}; rerender(); hostCheckReady(); });
  net.on('stats', v => { G.stats = v || {}; hostCheckStats(); });
  net.on('best', v => { G.best = v || 0; });
  net.on('phase', v => { if (v) onPhase(v); });
  window.addEventListener('beforeunload', () => { try { net.update('players/' + G.pid, { online: false }); } catch (e) {} });
  const keep = new URLSearchParams(location.search); keep.set('code', code);
  history.replaceState(null, '', location.pathname + '?' + keep.toString());
}

function onPhase(ph) {
  const prev = G.phase;
  G.phase = ph;
  if (G.round && (ph.name !== 'round' || (prev && prev.n !== ph.n))) { G.round.stop(); G.round = null; }
  if (ph.name === 'round') { if (!G.round) startRound(); return; }
  rerender();
}

function rerender() {
  const ph = G.phase;
  if (!ph || G.slot == null) return;
  if (ph.name === 'lobby') renderLobby();
  else if (ph.name === 'curse') renderCurse();
  else if (ph.name === 'end') renderEnd();
}

function renderLobby() {
  show('s-lobby');
  const both = [0, 1].every(sl => Object.values(G.players).some(p => p.slot === sl && p.online));
  const phone = slot => {
    const p = Object.values(G.players).find(q => q.slot === slot);
    if (!p) return `<div class="phone empty"><div class="nm">…</div><div class="sd">en attente</div></div>`;
    return `<div class="phone"><div class="nm">${esc(p.name)}</div><div class="sd">${slot === G.slot ? 'toi' : ''}</div></div>`;
  };
  const L = G.cfg.left, R = 1 - L;
  $('#lobby').innerHTML = `
    <div class="card center"><h2 style="font-size:28px">Votre échoppe</h2>
      <div class="tiles">${G.code.split('').map(l => `<div class="tile">${l}</div>`).join('')}</div>
      <p class="muted" style="margin:4px 0 0">L'autre ouvre La Potion qui Vole et entre ce code.</p></div>
    <div class="card"><h3 style="font-size:20px;margin-bottom:10px">Posez vos téléphones côte à côte</h3>
      <div class="phones">${phone(L)}${phone(R)}</div>
      <div class="row muted" style="margin-top:6px;text-align:center"><span>à gauche</span><span>à droite</span></div>
      <button class="btn ghost" id="b-side" style="margin-top:10px">Inverser gauche / droite</button></div>
    <div class="card"><h3 style="font-size:20px;margin-bottom:6px">Comment jouer</h3><ul class="rules">
      <li>Tes clients veulent des potions. Mets les bons ingrédients dans un chaudron, puis <b>tourne le doigt</b> dessus pour touiller.</li>
      <li>Les ingrédients dont tu as besoin arrivent surtout… <b>chez l'autre</b>. Lancez-les d'un geste vers le téléphone voisin.</li>
      <li>Un mauvais ingrédient fait exploser le chaudron, et la fumée part chez l'autre. Frotte pour la chasser.</li>
      <li>La grenouille s'enfuit, la mandragore court, le piment brûle si on le garde trop longtemps.</li></ul></div>
    ${both ? readyBlock('Ouvrir la boutique !') : '<div class="status">Dès que l’autre a rejoint, vous pourrez commencer.</div>'}
    <a class="btn ghost" href="./${isLocal ? '?local=1' : ''}" style="text-decoration:none">Quitter</a>`;
  $('#b-side').onclick = () => G.net.set('cfg/left', 1 - G.cfg.left);
  bindReady();
}

function renderCurse() {
  show('s-card');
  const ph = G.phase, c = CURSES[ph.curse];
  const prev = ph.k > 1 ? totalUpTo(ph.k - 1) : null;
  $('#card').innerHTML = `
    <div class="card curse ${c.good ? 'good' : 'bad'}">
      <div class="big">Manche ${ph.k} sur 3</div>
      <div class="tag">${c.good ? 'Bonus' : 'Malédiction'}</div>
      <h2>${c.name}</h2><p style="margin:0">${c.desc}</p>
      ${prev != null ? `<p class="muted" style="margin:12px 0 0">Score de l'équipe jusqu'ici : <b>${prev}</b></p>` : ''}
    </div>
    <div class="card"><p style="margin:0">Tu es <b>${sideOf(G.slot) === 'L' ? 'à gauche' : 'à droite'}</b> : lance vers la <b>${sideOf(G.slot) === 'L' ? 'droite' : 'gauche'}</b> pour envoyer un ingrédient à ${esc(nameOf(other()))}.</p></div>
    ${readyBlock('C’est parti !', 'alt')}`;
  bindReady();
}

function totalUpTo(k) {
  let t = 0;
  for (let i = 1; i <= k; i++) { const r = G.stats['r' + i] || {}; t += (r.s0 ? r.s0.score : 0) + (r.s1 ? r.s1.score : 0); }
  return t;
}

function renderEnd() {
  show('s-card');
  const ph = G.phase;
  const sum = { s0: {}, s1: {} };
  for (let i = 1; i <= 3; i++) { const r = G.stats['r' + i] || {}; for (const s of ['s0', 's1']) for (const [k, v] of Object.entries(r[s] || {})) sum[s][k] = (sum[s][k] || 0) + v; }
  const tro = [
    ['served', 'Chef étoilé', 'le plus de potions servies'],
    ['throws', 'Bras d’or', 'le plus de lancers'],
    ['booms', 'Pyromane officiel', 'le plus de chaudrons explosés'],
    ['drops', 'Mains en beurre', 'le plus d’ingrédients perdus'],
    ['frogs', 'Ami des grenouilles', 'le plus de grenouilles évadées']
  ].map(([k, title, why]) => {
    const a = sum.s0[k] || 0, b = sum.s1[k] || 0;
    if (!a && !b) return '';
    const who = a === b ? `${esc(nameOf(0))} et ${esc(nameOf(1))}, ex æquo` : esc(nameOf(a > b ? 0 : 1));
    return `<div class="trophy"><div class="medal">${Math.max(a, b)}</div><div><b>${title}</b>${who} — ${why}</div></div>`;
  }).join('');
  $('#card').innerHTML = `
    <div class="card center"><h2 style="font-size:30px">Fermeture de l'échoppe !</h2>
      <div class="score-big">${ph.total}</div><p style="margin:0">points pour l'équipe</p>
      <p class="muted" style="margin:8px 0 0">${ph.newBest ? 'Nouveau record !' : `Record : ${ph.best}`}</p></div>
    ${tro ? `<div class="card"><h3 style="font-size:22px;margin-bottom:10px">Trophées</h3><div class="trophies">${tro}</div></div>` : ''}
    ${readyBlock('Rejouer')}
    <a class="btn ghost" href="../" style="text-decoration:none">Retour aux jeux</a>`;
  bindReady();
}

// ---------- hôte ----------
async function setPhase(name, extra = {}) {
  await G.net.set('phase', Object.assign({ name, n: (G.phase ? G.phase.n : 0) + 1 }, extra));
}
function pickCurse(used) {
  const keys = Object.keys(CURSES).filter(k => !used.includes(k));
  return rnd(keys);
}
async function hostCheckReady() {
  if (!G.isHost || !G.phase) return;
  const n = G.phase.n;
  if (G.ready.s0 !== n || G.ready.s1 !== n || G.advancedN === n) return;
  G.advancedN = n;
  const ph = G.phase;
  if (ph.name === 'lobby' || ph.name === 'end') {
    await G.net.set('stats', null);
    return setPhase('curse', { k: 1, curse: pickCurse([]), used: [] });
  }
  if (ph.name === 'curse') {
    await G.net.set('live', { cid: n + 1 });
    return setPhase('round', { k: ph.k, curse: ph.curse, used: (ph.used || []).concat(ph.curse), t0: G.net.now() + 4000 });
  }
}
async function hostCheckStats() {
  if (!G.isHost || !G.phase || G.phase.name !== 'round') return;
  const ph = G.phase, r = G.stats['r' + ph.k];
  if (!r || !r.s0 || !r.s1 || G.statsDone === ph.n) return;
  G.statsDone = ph.n;
  if (ph.k < 3) return setPhase('curse', { k: ph.k + 1, curse: pickCurse(ph.used || []), used: ph.used || [] });
  const total = totalUpTo(3);
  const best = Math.max(G.best || 0, total);
  await G.net.set('best', best);
  return setPhase('end', { total, best, newBest: total > (G.best || 0) && total > 0 });
}

// ---------- la manche ----------
function startRound() {
  show('s-game');
  G.round = new Round();
}

class Round {
  constructor() {
    const ph = G.phase;
    this.ph = ph; this.cid = ph.n; this.k = ph.k; this.curse = ph.curse; this.t0 = ph.t0;
    this.side = sideOf(G.slot);
    this.dir = this.side === 'L' ? 1 : -1;
    this.items = []; this.parts = []; this.msgs = []; this.smoke = [];
    this.caul = [{ ings: [], ready: false, stir: 0, boom: 0 }, { ings: [], ready: false, stir: 0, boom: 0 }];
    this.cust = [null, null]; this.custWait = [0.5, 1.8];
    this.stats = { score: 0, served: 0, booms: 0, drops: 0, frogs: 0, throws: 0, angry: 0 };
    this.pneeds = []; this.pscore = 0;
    this.spawnT = 1; this.pubT = 0; this.t = 0; this.idn = 0; this.shake = 0;
    this.ptrs = new Map();
    this.partnerOnline = true;
    this.done = false;
    this.cv = $('#cv'); this.c = this.cv.getContext('2d');
    this.ov = $('#h-ov');
    $('#h-round').textContent = `Manche ${this.k}/3`;
    $('#h-curse').textContent = CURSES[this.curse].name;
    this.h = { r: () => this.resize(), d: e => this.down(e), m: e => this.move(e), u: e => this.up(e) };
    window.addEventListener('resize', this.h.r);
    this.cv.addEventListener('pointerdown', this.h.d);
    window.addEventListener('pointermove', this.h.m);
    window.addEventListener('pointerup', this.h.u);
    window.addEventListener('pointercancel', this.h.u);
    this.resize();
    const net = G.net;
    this.unsub = [
      net.onAdded('live/ev', (k, v) => { if (v && v.cid === this.cid && v.to === G.slot) this.onEvent(v); }),
      net.on('live/needs/s' + other(), v => { this.pneeds = Array.isArray(v) ? v : (v ? Object.values(v) : []); }),
      net.on('live/score/s' + other(), v => { this.pscore = v || 0; })
    ];
    this.lt = performance.now();
    this.raf = requestAnimationFrame(() => this.loop());
  }

  get S() { return Math.min(this.W * 0.13, this.IH * 0.075) * (this.curse === 'geant' ? 1.5 : 1); }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = this.cv.getBoundingClientRect();
    this.W = r.width; this.H = r.height;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hud = $('#s-game .hud');
    this.oy = hud ? hud.getBoundingClientRect().height : 50;
    this.IH = this.H - this.oy;
    this.shelfY = this.oy + this.IH * 0.86;
    this.cr = Math.min(this.W * 0.16, this.IH * 0.095);
    this.cpos = [[this.W * 0.28, this.oy + this.IH * 0.56], [this.W * 0.72, this.oy + this.IH * 0.56]];
    this.custPos = [[this.W * 0.27, this.oy + this.IH * 0.31], [this.W * 0.73, this.oy + this.IH * 0.31]];
    this.bg = A.bgPattern(this.W, this.H);
  }

  now() { return G.net.now(); }

  // ----- clients -----
  newCustomer(i) {
    const [a, b] = OLEN[this.k - 1];
    const len = a + Math.floor(Math.random() * (b - a + 1));
    const pool = ING.slice().sort(() => Math.random() - 0.5);
    const order = pool.slice(0, len);
    const mult = this.curse === 'presse' ? 0.58 : this.curse === 'calme' ? 1.6 : 1;
    const max = (30 + len * 4) * mult;
    let type = rnd(CUST);
    if (this.cust[1 - i] && this.cust[1 - i].type === type) type = rnd(CUST);
    this.cust[i] = { type, order, pat: max, max, st: 'wait', t: 0 };
  }

  needs() {
    const n = [];
    this.cust.forEach(c => { if (c && c.st === 'wait') n.push(...c.order); });
    this.caul.forEach(cl => cl.ings.forEach(g => { const j = n.indexOf(g); if (j >= 0) n.splice(j, 1); }));
    return n;
  }

  // ----- ingrédients -----
  spawn(ing, opts = {}) {
    const S = this.S;
    const it = { id: ++this.idn, ing, x: 0, y: 0, vx: 0, vy: 0, st: 'air', t: 0, shelfT: 0, hop: 1 + Math.random(), rot: 0 };
    if (opts.incoming) {
      it.x = this.dir === 1 ? this.W + S * 0.5 : -S * 0.5;
      it.y = this.oy + clamp(opts.y, 0.2, 0.75) * this.IH;
      const sp = ing === 'feather' ? 320 : 560;
      it.vx = -this.dir * sp * (0.8 + Math.random() * 0.4);
      it.vy = opts.vy != null ? clamp(opts.vy, -700, 200) : -200;
      it.incoming = 0.4;
    } else {
      it.x = this.dir === 1 ? -S * 0.5 : this.W + S * 0.5;
      it.y = this.shelfY - S * 0.45;
      it.vx = this.dir * (260 + Math.random() * 160);
      it.vy = -120;
    }
    this.items.push(it);
    return it;
  }

  gravity(it) {
    if (it.ing === 'feather') return 260;
    return this.curse === 'apesanteur' ? 150 : 1100;
  }

  throwOut(it) {
    // l'ingrédient sort par le bord intérieur → chez l'autre
    const yf = (it.y - this.oy) / this.IH;
    G.net.push('live/ev', { cid: this.cid, to: other(), k: 'throw', ing: it.ing, y: yf, vy: Math.round(it.vy), frog: !!it.frogEsc });
    if (!it.frogEsc) this.stats.throws++;
  }

  onEvent(v) {
    if (this.done) return;
    if (v.k === 'throw') {
      this.spawn(v.ing, { incoming: true, y: v.y, vy: v.vy });
      if (v.frog) this.msg(`Une grenouille arrive de chez ${nameOf(other())} !`, 1.6);
      sfx('pop');
    }
    if (v.k === 'smoke') {
      for (let i = 0; i < 3; i++) this.smoke.push({ x: this.W * (0.2 + Math.random() * 0.6), y: this.oy + this.IH * (0.2 + Math.random() * 0.55), r: this.W * (0.22 + Math.random() * 0.08), a: 1, life: 7 });
      this.msg(`${nameOf(other())} a fait exploser un chaudron !`, 1.8);
      sfx('big'); buzz(120); this.shake = 0.4;
    }
  }

  addToCauldron(i, it) {
    const cl = this.caul[i];
    if (cl.ready) { this.dropItem(it); this.msg('Touille d’abord !', 1); return; }
    cl.ings.push(it.ing);
    this.items.splice(this.items.indexOf(it), 1);
    sfx('splash');
    const ok = this.cust.some(c => c && c.st === 'wait' && isSub(cl.ings, c.order));
    if (!ok || cl.ings.length > 3) {
      cl.ings = []; cl.boom = 0.7; this.stats.booms++;
      const [x, y] = this.cpos[i];
      this.pop(x, y - this.cr * 0.3, '#ff9f1c', 22); this.pop(x, y - this.cr * 0.3, '#7d5ba6', 14);
      sfx('big'); buzz(150); this.shake = 0.45;
      this.msg(`BOUM ! La fumée part chez ${nameOf(other())}.`, 1.6);
      G.net.push('live/ev', { cid: this.cid, to: other(), k: 'smoke' });
      return;
    }
    if (this.cust.some(c => c && c.st === 'wait' && sameSet(cl.ings, c.order))) { cl.ready = true; cl.stir = 0; sfx('ding'); this.msg('Prêt ! Tourne le doigt sur le chaudron.', 1.6); }
  }

  serve(i) {
    const cl = this.caul[i];
    const ci = this.cust.findIndex(c => c && c.st === 'wait' && sameSet(cl.ings, c.order));
    const [x, y] = this.cpos[i];
    if (ci < 0) { cl.ings = []; cl.ready = false; cl.boom = 0.7; this.msg('Plus personne ne veut ça…', 1.5); sfx('fail'); return; }
    const c = this.cust[ci];
    const pts = Math.round((10 + 10 * c.pat / c.max) * (this.curse === 'pluie' ? 2 : 1));
    this.stats.score += pts; this.stats.served++;
    c.st = 'happy'; c.t = 0;
    cl.ings = []; cl.ready = false; cl.stir = 0;
    this.pop(x, y - this.cr * 0.4, '#ffd23f', 24);
    this.msg(`+${pts} ! Client ravi.`, 1.2);
    sfx('win'); buzz(40);
  }

  dropItem(it) { it.st = 'air'; it.vx *= 0.3; it.vy = 0; }

  // ----- entrées -----
  pt(e) { const r = this.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  down(e) {
    unlockAudio();
    const p = this.pt(e);
    const ptr = { x: p.x, y: p.y, hist: [[p.x, p.y, performance.now()]], item: null, stir: null };
    this.ptrs.set(e.pointerId, ptr);
    if (this.done || this.now() < this.t0) return;
    // touiller
    for (let i = 0; i < 2; i++) {
      const cl = this.caul[i], [cx, cy] = this.cpos[i];
      if (cl.ready && Math.hypot(p.x - cx, p.y - (cy - this.cr * 0.2)) < this.cr * 1.25) { ptr.stir = { i, a: Math.atan2(p.y - cy, p.x - cx) }; return; }
    }
    // attraper
    let best = null, bd = this.S * 0.75;
    for (const it of this.items) {
      if (it.st === 'held') continue;
      const d = Math.hypot(it.x - p.x, it.y - p.y);
      if (d < bd) { bd = d; best = it; }
    }
    if (best) { best.st = 'held'; best.held = 0; ptr.item = best; ptr.ox = best.x - p.x; ptr.oy = best.y - p.y; sfx('tap'); return; }
    // fumée : frotter
    ptr.rub = true;
  }
  move(e) {
    const ptr = this.ptrs.get(e.pointerId);
    if (!ptr) return;
    const p = this.pt(e);
    const len = Math.hypot(p.x - ptr.x, p.y - ptr.y);
    ptr.x = p.x; ptr.y = p.y;
    ptr.hist.push([p.x, p.y, performance.now()]); if (ptr.hist.length > 8) ptr.hist.shift();
    if (ptr.item && ptr.item.st === 'held') { ptr.item.x = p.x + ptr.ox; ptr.item.y = p.y + ptr.oy; }
    if (ptr.stir) {
      const i = ptr.stir.i, [cx, cy] = this.cpos[i];
      const a = Math.atan2(p.y - cy, p.x - cx);
      let da = a - ptr.stir.a; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
      ptr.stir.a = a;
      const cl = this.caul[i];
      if (cl.ready) { cl.stir += Math.abs(da); if (Math.random() < 0.2) this.pop(cx, cy - this.cr * 0.2, '#ffd23f', 1); if (cl.stir >= Math.PI * 2.2) this.serve(i); }
    }
    if (len > 0) for (const s of this.smoke) if (Math.hypot(s.x - p.x, s.y - p.y) < s.r) s.a -= len / 500;
  }
  up(e) {
    const ptr = this.ptrs.get(e.pointerId);
    this.ptrs.delete(e.pointerId);
    if (!ptr || !ptr.item || ptr.item.st !== 'held') return;
    const it = ptr.item;
    const h = ptr.hist, a = h[0], b = h[h.length - 1];
    const dt = Math.max(0.016, (b[2] - a[2]) / 1000);
    const vx = (b[0] - a[0]) / dt, vy = (b[1] - a[1]) / dt;
    for (let i = 0; i < 2; i++) {
      const [cx, cy] = this.cpos[i];
      if (Math.hypot(it.x - cx, it.y - (cy - this.cr * 0.2)) < this.cr * 1.05) { this.addToCauldron(i, it); return; }
    }
    const nearInner = this.dir === 1 ? it.x > this.W * 0.86 : it.x < this.W * 0.14;
    if (vx * this.dir > 450 || (nearInner && vx * this.dir > 50)) {
      it.st = 'air'; it.vx = this.dir * clamp(Math.abs(vx), 700, 2200); it.vy = clamp(vy, -1200, 200); it.thrown = true;
      sfx('shoot');
    } else { it.st = 'air'; it.vx = clamp(vx, -400, 400) * 0.4; it.vy = clamp(vy, -400, 400) * 0.4; }
  }

  // ----- boucle -----
  loop() {
    if (this.dead) return;
    const nowp = performance.now();
    const dt = Math.min(0.05, (nowp - this.lt) / 1000); this.lt = nowp; this.t += dt;
    const now = this.now();
    if (!this.done && now >= this.t0 + ROUND_MS) this.finish();
    const run = !this.done && now >= this.t0 && this.partnerOnline;
    if (run) this.sim(dt);
    this.render(dt);
    this.hud(now);
    this.raf = requestAnimationFrame(() => this.loop());
  }

  sim(dt) {
    const S = this.S, W = this.W;
    // clients
    for (let i = 0; i < 2; i++) {
      const c = this.cust[i];
      if (!c) { this.custWait[i] -= dt; if (this.custWait[i] <= 0) this.newCustomer(i); continue; }
      if (c.st === 'wait') {
        c.pat -= dt;
        if (c.pat <= 0) { c.st = 'angry'; c.t = 0; this.stats.score = Math.max(0, this.stats.score - 3); this.stats.angry++; sfx('fail'); this.msg('Un client part furieux…', 1.4); }
      } else { c.t += dt; if (c.t > 1.3) { this.cust[i] = null; this.custWait[i] = 1.2 + Math.random(); } }
    }
    for (const cl of this.caul) cl.boom = Math.max(0, cl.boom - dt);
    // apparitions
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = SPAWN[this.k - 1] * (0.8 + Math.random() * 0.4);
      const r = Math.random(), mine = this.needs();
      let ing;
      if (r < 0.62 && this.pneeds.length) ing = rnd(this.pneeds);
      else if (r < 0.82 && mine.length) ing = rnd(mine);
      else ing = rnd(ING);
      this.spawn(ing);
    }
    // ingrédients
    const restY = this.shelfY - S * 0.45;
    let onShelf = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.t += dt;
      if (it.st === 'held') {
        it.held += dt;
        if (it.ing === 'chili' && it.held > 1.6) { it.st = 'air'; it.vx = 0; it.vy = 0; this.stats.drops++; this.msg('AÏE ! Le piment brûle !', 1.2); sfx('fail'); this.pop(it.x, it.y, '#ff4d2e', 10); for (const p of this.ptrs.values()) if (p.item === it) p.item = null; }
        continue;
      }
      if (it.st === 'air') {
        it.vy += this.gravity(it) * dt;
        if (this.curse === 'apesanteur' && it.ing !== 'feather') it.vy = Math.min(it.vy, 160);
        it.x += it.vx * dt; it.y += it.vy * dt;
        it.rot += it.vx * dt * 0.01;
        if (it.incoming) it.incoming -= dt;
        // sortie côté intérieur
        const outInner = this.dir === 1 ? it.x > W + S * 0.6 : it.x < -S * 0.6;
        if (outInner && !it.incoming) { this.throwOut(it); this.items.splice(i, 1); continue; }
        // rebond côté extérieur
        if (this.dir === 1 ? it.x < S * 0.4 : it.x > W - S * 0.4) { it.vx = Math.abs(it.vx) * 0.5 * this.dir; it.x = this.dir === 1 ? S * 0.4 : W - S * 0.4; }
        if (it.y < this.oy + S * 0.4) { it.y = this.oy + S * 0.4; it.vy = Math.abs(it.vy) * 0.3; }
        if (it.y >= restY && it.vy >= 0) {
          if (it.x > S * 0.2 && it.x < W - S * 0.2) { it.y = restY; it.vy = 0; it.st = 'shelf'; it.shelfT = 0; it.rot = 0; }
        }
        if (it.y > this.H + S) { this.items.splice(i, 1); this.stats.drops++; continue; }
        continue;
      }
      if (it.st === 'shelf') {
        onShelf++;
        it.shelfT += dt;
        it.vx *= Math.pow(0.04, dt);
        if (this.curse === 'glissant') it.vx += Math.sin(this.t * 0.7 + it.id) * 120 * dt;
        if (it.ing === 'mandra') { if (!it.run) it.run = Math.random() < 0.5 ? -1 : 1; it.vx = it.run * 75; if (Math.random() < dt * 0.4) this.msg('AAAAAH !', 0.6); }
        if (it.ing === 'frog') {
          it.hop -= dt;
          if (it.shelfT > 6) { it.st = 'air'; it.vx = this.dir * 760; it.vy = -560; it.frogEsc = true; this.stats.frogs++; this.msg('La grenouille s’échappe !', 1.2); continue; }
          if (it.hop <= 0) { it.hop = 1 + Math.random() * 0.8; it.st = 'air'; it.vx = (Math.random() - 0.5) * 260; it.vy = -380; it.y -= 2; it.shelfT += 0; continue; }
        }
        it.x += it.vx * dt;
        if (it.x < S * 0.4) { it.x = S * 0.4; if (it.run) it.run = 1; it.vx = Math.abs(it.vx); }
        if (it.x > W - S * 0.4) { it.x = W - S * 0.4; if (it.run) it.run = -1; it.vx = -Math.abs(it.vx); }
      }
    }
    if (onShelf > 8) {
      const oldest = this.items.filter(i => i.st === 'shelf').sort((a, b) => b.shelfT - a.shelfT)[0];
      if (oldest) { this.items.splice(this.items.indexOf(oldest), 1); this.stats.drops++; this.pop(oldest.x, oldest.y, '#fff', 8); this.msg('L’étagère déborde !', 1); }
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) { const s = this.smoke[i]; s.life -= dt; if (s.life < 1) s.a = Math.min(s.a, s.life); if (s.a <= 0) this.smoke.splice(i, 1); }
    this.pubT -= dt;
    if (this.pubT <= 0) {
      this.pubT = 0.8;
      G.net.set('live/needs/s' + G.slot, this.needs());
      G.net.set('live/score/s' + G.slot, this.stats.score);
    }
  }

  finish() {
    this.done = true;
    for (const p of this.ptrs.values()) if (p.item) p.item.st = 'air';
    G.net.set('live/score/s' + G.slot, this.stats.score);
    G.net.set(`stats/r${this.k}/s${G.slot}`, this.stats);
    sfx('ding');
    this.ov.innerHTML = `<div class="ov-card"><div class="ov-num small">Temps écoulé !</div><div>Tes potions : ${this.stats.served} · tes points : ${this.stats.score}</div><div class="muted">En attente de ${esc(nameOf(other()))}…</div></div>`;
    this.ov.hidden = false;
  }

  msg(text, t) { this.msgs.push({ text, t }); if (this.msgs.length > 3) this.msgs.shift(); }
  pop(x, y, col, n) { for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.8) * 300, t: 0.5 + Math.random() * 0.4, col }); }

  render(dt) {
    const c = this.c, W = this.W, H = this.H, S = this.S;
    c.save();
    this.shake = Math.max(0, this.shake - dt);
    if (this.shake > 0) c.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 14 * this.shake);
    c.drawImage(this.bg, 0, 0, W, H);
    // bord intérieur : vers le partenaire
    const ix = this.dir === 1 ? W : 0;
    const gr = c.createLinearGradient(ix, 0, ix - this.dir * 46, 0);
    gr.addColorStop(0, 'rgba(125,255,176,0.55)'); gr.addColorStop(1, 'rgba(125,255,176,0)');
    c.fillStyle = gr; c.fillRect(this.dir === 1 ? W - 46 : 0, this.oy, 46, this.IH);
    c.save(); c.translate(this.dir === 1 ? W - 16 : 16, this.oy + this.IH * 0.5); c.rotate(this.dir * Math.PI / 2);
    c.fillStyle = '#7dffb0'; c.font = '800 14px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`vers ${nameOf(other())}  ›››`, 0, 0); c.restore();
    // portail d'apparition
    const px = this.dir === 1 ? 0 : W;
    c.beginPath(); c.ellipse(px, this.shelfY - S * 0.5, S * 0.35, S * 0.6, 0, 0, 7); c.fillStyle = 'rgba(176,124,255,0.6)'; c.fill();
    // clients
    for (let i = 0; i < 2; i++) {
      const cu = this.cust[i]; if (!cu) continue;
      const [x, y] = this.custPos[i];
      const s = Math.min(W * 0.2, this.IH * 0.12);
      const off = cu.st === 'wait' ? 0 : cu.t * 200 * (i ? 1 : -1);
      A.drawCustomer(c, cu.type, x + off, y, s, this.t, cu.st === 'happy' ? 'happy' : cu.st === 'angry' ? 'angry' : (cu.pat / cu.max < 0.3 ? 'angry' : 'neutral'));
      if (cu.st === 'wait') {
        const n = cu.order.length, iw = Math.min(W * 0.11, 44);
        const bw = n * iw + 18, bh = iw + 22;
        const by = y - s * 0.62 - bh / 2;
        A.drawBubble(c, x, by, bw, bh, cu.pat / cu.max);
        cu.order.forEach((g, j) => A.drawIng(c, g, x - (n - 1) * iw / 2 + j * iw, by - 4, iw * 0.9, this.t));
      }
    }
    // étagère
    A.drawShelf(c, 0, W, this.shelfY, Math.max(14, this.IH * 0.025));
    // chaudrons
    for (let i = 0; i < 2; i++) { const cl = this.caul[i], [x, y] = this.cpos[i]; A.drawCauldron(c, x, y, this.cr, this.t, cl.ings, cl.ready, cl.boom, cl.stir); if (cl.ready) { c.fillStyle = '#ffd23f'; c.font = `${Math.round(this.cr * 0.32)}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.fillText('TOUILLE !', x, y + this.cr * 1.35); } }
    // ingrédients
    for (const it of this.items) {
      const hot = it.ing === 'chili' && it.st === 'held' && it.held > 0.8;
      if (it.st === 'held') { c.beginPath(); c.arc(it.x, it.y, S * 0.6, 0, 7); c.fillStyle = hot ? 'rgba(255,80,40,.35)' : 'rgba(255,255,255,.18)'; c.fill(); }
      A.drawIng(c, it.ing, it.x, it.y, S, this.t, { rot: it.st === 'air' ? it.rot : 0, hop: it.ing === 'frog' && it.st === 'shelf' && it.hop < 0.2, hot });
    }
    // particules
    for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.t -= dt; if (p.t <= 0) { this.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; c.globalAlpha = Math.min(1, p.t * 2); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    for (const s of this.smoke) A.drawSmoke(c, s.x, s.y, s.r, s.a, this.t);
    // messages
    let my = this.oy + this.IH * 0.45;
    for (let i = this.msgs.length - 1; i >= 0; i--) {
      const m = this.msgs[i]; m.t -= dt; if (m.t <= 0) { this.msgs.splice(i, 1); continue; }
      c.globalAlpha = Math.min(1, m.t * 3);
      c.font = `800 ${Math.round(Math.min(18, W * 0.045))}px Nunito, sans-serif`;
      const tw = c.measureText(m.text).width + 26;
      c.fillStyle = 'rgba(255,246,233,.95)'; c.strokeStyle = A.INK; c.lineWidth = 3;
      c.beginPath(); c.roundRect(W / 2 - tw / 2, my - 17, tw, 34, 17); c.fill(); c.stroke();
      c.fillStyle = A.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.text, W / 2, my);
      my -= 40;
    }
    c.globalAlpha = 1;
    c.restore();
  }

  hud(now) {
    const left = Math.max(0, this.t0 + ROUND_MS - now);
    const pre = this.t0 - now;
    const s = Math.ceil(Math.min(left, ROUND_MS) / 1000);
    $('#h-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('#h-score').textContent = String(this.stats.score + this.pscore);
    if (this.done) return;
    let html = '';
    if (pre > 0) html = `<div class="ov-card"><div>Manche ${this.k} · ${esc(CURSES[this.curse].name)}</div><div class="ov-num">${Math.ceil(pre / 1000)}</div></div>`;
    else if (!this.partnerOnline) html = `<div class="ov-card">${esc(nameOf(other()))} s'est déconnecté… on l'attend.</div>`;
    if (html !== this._ov) { this._ov = html; this.ov.innerHTML = html; this.ov.hidden = !html; }
  }

  stop() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.unsub.forEach(u => { try { u(); } catch (e) {} });
    window.removeEventListener('resize', this.h.r);
    this.cv.removeEventListener('pointerdown', this.h.d);
    window.removeEventListener('pointermove', this.h.m);
    window.removeEventListener('pointerup', this.h.u);
    window.removeEventListener('pointercancel', this.h.u);
    this.ov.hidden = true; this.ov.innerHTML = '';
  }
}

function count(a) { const m = {}; a.forEach(x => { m[x] = (m[x] || 0) + 1; }); return m; }
function isSub(a, b) { const ca = count(a), cb = count(b); return Object.keys(ca).every(k => (cb[k] || 0) >= ca[k]); }
function sameSet(a, b) { return a.length === b.length && isSub(a, b); }

if (isLocal || new URLSearchParams(location.search).has('t')) window.__P = G;
initHome();
