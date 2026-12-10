import { createNet, deviceId, store, makeCode, unlockAudio, sfx, buzz, isLocal } from '../net.js?v=1796911551';
import * as A from './art.js?v=1796911551';
import { levelDef, WORLDS, ING_NAME, CUTTABLE, worldOf, starsNeededForWorld, starsFor } from './levels.js?v=1796911551';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const CUST = ['gob', 'ghost', 'witch', 'knight', 'cat'];
const COLNAME = { blue: 'bleue', red: 'rouge' };

const G = { net: null, code: null, pid: deviceId(), slot: null, isHost: false, players: {}, phase: null, votes: {}, cfg: { left: 0 }, prog: {}, sel: 1, res: {}, round: null, advancedN: 0, mapW: null };

// ---------- utilitaires ----------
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
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function totalStars() { return Object.values(G.prog || {}).reduce((a, p) => a + (p.s || 0), 0); }
function lvStars(n) { const p = G.prog['L' + n]; return p ? p.s || 0 : 0; }
function unlocked(n) {
  if (n < 1 || n > 100) return false;
  if (totalStars() < starsNeededForWorld(worldOf(n))) return false;
  return n === 1 || lvStars(n - 1) >= 1;
}
function highestUnlocked() { let n = 1; while (n < 100 && unlocked(n + 1)) n++; return n; }

// votes synchronisés : chacun choisit, on avance quand les deux choix concordent
function myVote() { const v = G.votes['s' + G.slot]; return v && v.n === G.phase.n ? v.c : null; }
function theirVote() { const v = G.votes['s' + other()]; return v && v.n === G.phase.n ? v.c : null; }
function vote(c) { unlockAudio(); keepAwake(); G.net.set('vote/s' + G.slot, { n: G.phase.n, c }); sfx('tap'); }
function voteBlock(label, c, cls) {
  const me = myVote() === c, th = theirVote();
  const pn = esc(nameOf(other()));
  let status = '';
  if (me && th !== c) status = th ? `${pn} a fait un autre choix…` : `En attente de ${pn}…`;
  else if (!me && th === c) status = `${pn} est prêt. À toi !`;
  return `<button class="btn ${me ? 'waiting' : (cls || '')}" data-vote="${esc(c)}" ${me ? 'disabled' : ''}>${me ? 'C’est noté !' : label}</button><div class="status">${status}</div>`;
}
function bindVotes() { document.querySelectorAll('.screen.on [data-vote]').forEach(b => { b.onclick = () => vote(isNaN(+b.dataset.vote) ? b.dataset.vote : +b.dataset.vote); }); }

let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G.net) keepAwake(); });

function ingIcons(list, size, cutSet) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = list.length * size * 1.15;
  cv.width = w * dpr; cv.height = size * 1.2 * dpr; cv.style.width = w + 'px'; cv.style.height = size * 1.2 + 'px';
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  list.forEach((g, i) => A.drawIng(c, g, size * 0.58 + i * size * 1.15, size * 0.6, size, 0.5, { cut: cutSet && cutSet.includes(g) }));
  return cv;
}

// ---------- accueil ----------
function initHome() {
  $('#logo').insertAdjacentHTML('afterbegin', A.POT_SVG);
  $('#name').value = store('potion.name') || store('rafiot.name') || '';
  const qc = (new URLSearchParams(location.search).get('code') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (qc) $('#joincode').value = qc;
  const last = store('potion.code');
  if (last && last !== qc) { const b = document.createElement('button'); b.className = 'btn sun'; b.textContent = `Reprendre l'échoppe ${last}`; b.onclick = () => go(last, false); $('#b-join').closest('.card').appendChild(b); }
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
    await net.set('', { meta: { v: 2, created: net.now() }, cfg: { left: 0 }, phase: { name: 'lobby', n: 1 }, sel: 1 });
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
  store('potion.code', code);
  await net.update('players/' + G.pid, { name, slot, online: true });
  net.onConn(c => { if (c) { net.onDisconnectSet('players/' + G.pid + '/online', false); net.update('players/' + G.pid, { online: true }); } });
  net.on('players', v => { G.players = v || {}; if (G.round) { const p = partner(); G.round.partnerOnline = !!(p && p.online); } rerender(); });
  net.on('cfg', v => { G.cfg = v || { left: 0 }; rerender(); });
  net.on('vote', v => { G.votes = v || {}; rerender(); hostCheckVotes(); });
  net.on('prog', v => { G.prog = v || {}; rerender(); });
  net.on('sel', v => { G.sel = v || 1; rerender(); });
  net.on('res', v => { G.res = v || {}; hostCheckRes(); });
  net.on('phase', v => { if (v) onPhase(v); });
  window.addEventListener('beforeunload', () => { try { net.update('players/' + G.pid, { online: false }); } catch (e) {} });
  const keep = new URLSearchParams(location.search); keep.set('code', code);
  history.replaceState(null, '', location.pathname + '?' + keep.toString());
}

function onPhase(ph) {
  const prev = G.phase;
  G.phase = ph;
  if (G.round && (ph.name !== 'level' || (prev && prev.n !== ph.n))) { G.round.stop(); G.round = null; }
  if (ph.name === 'level') { if (!G.round) startLevel(); return; }
  if (ph.name === 'map' && (!prev || prev.name !== 'map')) G.mapW = null;
  rerender();
}

function rerender() {
  const ph = G.phase;
  if (!ph || G.slot == null) return;
  if (ph.name === 'lobby') renderLobby();
  else if (ph.name === 'map') renderMap();
  else if (ph.name === 'brief') renderBrief();
  else if (ph.name === 'result') renderResult();
}

// ---------- écrans ----------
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
      <p class="muted" style="margin:4px 0 0">L'autre ouvre La Potion qui Vole et entre ce code. Votre progression est liée à ce code.</p></div>
    <div class="card"><h3 style="font-size:20px;margin-bottom:10px">Posez vos téléphones côte à côte</h3>
      <div class="phones">${phone(L)}${phone(R)}</div>
      <div class="row muted" style="margin-top:6px;text-align:center"><span>à gauche</span><span>à droite</span></div>
      <button class="btn ghost" id="b-side" style="margin-top:10px">Inverser gauche / droite</button></div>
    <div class="card"><h3 style="font-size:20px;margin-bottom:6px">Comment jouer</h3><ul class="rules">
      <li>Mettez les ingrédients d'une commande dans un chaudron, <b>tournez le doigt</b> dessus pour touiller, puis <b>glissez le flacon</b> jusqu'au client.</li>
      <li>Les ingrédients utiles arrivent surtout <b>chez l'autre</b> : lancez-les d'un geste vers son téléphone.</li>
      <li>Servez vite : pourboires et bonus de série. 100 niveaux, jusqu'à 3 étoiles chacun.</li></ul></div>
    ${both ? voteBlock('Ouvrir la boutique !', 'go') : '<div class="status">Dès que l’autre a rejoint, vous pourrez commencer.</div>'}
    <a class="btn ghost" href="./${isLocal ? '?local=1' : ''}" style="text-decoration:none">Quitter</a>`;
  $('#b-side').onclick = () => G.net.set('cfg/left', 1 - G.cfg.left);
  bindVotes();
}

function renderMap() {
  show('s-card');
  const sel = clamp(G.sel || 1, 1, 100);
  if (G.mapW == null || G.lastSel !== sel) G.mapW = worldOf(sel);
  G.lastSel = sel;
  const w = G.mapW, W = WORLDS[w - 1];
  const tot = totalStars();
  const need = starsNeededForWorld(w);
  const worldLocked = tot < need;
  const tabs = WORLDS.map((wd, k) => { const lk = tot < starsNeededForWorld(k + 1); return `<button class="wtab ${k + 1 === w ? 'on' : ''} ${lk ? 'lk' : ''}" data-w="${k + 1}">${k + 1}</button>`; }).join('');
  const grid = Array.from({ length: 10 }, (_, k) => {
    const n = (w - 1) * 10 + k + 1, s = lvStars(n), ok = unlocked(n);
    const best = G.prog['L' + n] ? G.prog['L' + n].b : null;
    return `<button class="lvl ${n === sel ? 'sel' : ''} ${ok ? '' : 'lk'} ${k === 9 ? 'boss' : ''}" data-n="${n}" ${ok ? '' : 'disabled'}><b>${n}</b><span class="st">${ok ? starStr(s) : 'verrouillé'}</span>${best != null ? `<span class="bs">${best}</span>` : ''}</button>`;
  }).join('');
  const th = theirVote();
  $('#card').innerHTML = `
    <div class="card"><div class="row" style="align-items:center"><h2 style="font-size:26px;flex:2">Carte des niveaux</h2><div class="pill-star">★ ${tot} / 300</div></div>
      <div class="wtabs">${tabs}</div></div>
    <div class="card world" style="background:linear-gradient(${W.col[0]},${W.col[1]});color:#fff6e9">
      <div class="muted" style="opacity:.85">Monde ${w}</div><h2 style="font-size:28px;margin-bottom:8px">${W.name}</h2>
      ${worldLocked ? `<p style="margin:0">Il faut ${need} étoiles pour ouvrir ce monde (vous en avez ${tot}).</p>` : `<div class="lvls">${grid}</div>`}
    </div>
    <div class="card"><p style="margin:0">Niveau choisi : <b>${sel}</b> · ${WORLDS[worldOf(sel) - 1].name}${th && th !== sel ? `<br><span class="muted">${esc(nameOf(other()))} veut jouer le niveau ${th}.</span>` : ''}</p></div>
    ${unlocked(sel) ? voteBlock(`Jouer le niveau ${sel}`, sel, 'alt') : '<div class="status">Choisissez un niveau débloqué.</div>'}
    <a class="btn ghost" href="../" style="text-decoration:none">Retour aux jeux</a>`;
  document.querySelectorAll('.wtab').forEach(b => b.onclick = () => { G.mapW = +b.dataset.w; renderMap(); });
  document.querySelectorAll('.lvl[data-n]').forEach(b => b.onclick = () => { sfx('tap'); G.net.set('sel', +b.dataset.n); });
  bindVotes();
}

function renderBrief() {
  show('s-card');
  const L = levelDef(G.phase.lvl), W = L.world;
  const cut = L.mech.chop ? CUTTABLE : [];
  const first = L.n === 1 || L.newMech;
  const lines = [];
  if (L.boss) lines.push('<b>Niveau de boss</b> : des clients VIP aux commandes géantes (points ×3).');
  if (L.mech.colors) lines.push(`Ton chaudron coloré : <b>${sideOf(G.slot) === 'L' ? 'bleu' : 'rouge'}</b>.`);
  if (L.cust === 3) lines.push('Trois clients à la fois !');
  const mechNames = { chop: 'découpe', fire: 'feu de bois', burn: 'potions qui brûlent', conveyor: 'tapis roulant', colors: 'chaudrons de couleur', dir: 'sens de rotation', wind: 'rafales', sneaky: 'ingrédients farceurs', slide: 'étagère glissante' };
  const active = Object.entries(L.mech).filter(([k, v]) => v && mechNames[k]).map(([k]) => mechNames[k]);
  $('#card').innerHTML = `
    <div class="card world" style="background:linear-gradient(${W.col[0]},${W.col[1]});color:#fff6e9">
      <div class="muted" style="opacity:.85">Monde ${L.w} · ${W.name}</div>
      <h2 style="font-size:40px">Niveau ${L.n}</h2>
      <div class="stars-t"><span>★ ${L.thr[0]}</span><span>★★ ${L.thr[1]}</span><span>★★★ ${L.thr[2]}</span></div>
      <p style="margin:8px 0 0">${Math.round(L.dur / 60 * 10) / 10} min · recettes de ${L.rlen[0] === L.rlen[1] ? L.rlen[0] : L.rlen[0] + ' à ' + L.rlen[1]} ingrédients${lvStars(L.n) ? ` · votre record : ${G.prog['L' + L.n].b} (${starStr(lvStars(L.n))})` : ''}</p>
    </div>
    ${first ? `<div class="card"><h3 style="font-size:20px;margin-bottom:6px">${L.newMech ? 'Nouveau !' : 'Les bases'}</h3><p style="margin:0">${W.intro}</p></div>` : ''}
    <div class="card"><h3 style="font-size:18px;margin-bottom:8px">Ingrédients du niveau</h3><div id="ings" class="ings"></div>
      ${active.length ? `<p class="muted" style="margin:8px 0 0">Mécaniques : ${active.join(', ')}.</p>` : ''}
      ${lines.map(l => `<p style="margin:6px 0 0">${l}</p>`).join('')}
      <p style="margin:8px 0 0">Tu es <b>${sideOf(G.slot) === 'L' ? 'à gauche' : 'à droite'}</b> : lance vers la <b>${sideOf(G.slot) === 'L' ? 'droite' : 'gauche'}</b>.</p></div>
    ${voteBlock('C’est parti !', 'go', 'alt')}
    <button class="btn ghost" id="b-map">Retour à la carte</button>`;
  $('#ings').appendChild(ingIcons(L.ings, 34, cut));
  $('#b-map').onclick = () => vote('map');
  bindVotes();
}

function renderResult() {
  show('s-card');
  const ph = G.phase, L = levelDef(ph.lvl);
  const S0 = ph.s.s0 || {}, S1 = ph.s.s1 || {};
  const tro = [
    ['served', 'Chef étoilé', 'le plus de potions servies'], ['throws', 'Bras d’or', 'le plus de lancers'],
    ['tips', 'Roi du pourboire', 'le plus de pourboires'], ['booms', 'Pyromane officiel', 'le plus de chaudrons explosés'],
    ['drops', 'Mains en beurre', 'le plus d’ingrédients perdus'], ['frogs', 'Ami des grenouilles', 'le plus de grenouilles évadées']
  ].map(([k, title, why]) => {
    const a = S0[k] || 0, b = S1[k] || 0;
    if (!a && !b) return '';
    const who = a === b ? `${esc(nameOf(0))} et ${esc(nameOf(1))}, ex æquo` : esc(nameOf(a > b ? 0 : 1));
    return `<div class="trophy"><div class="medal">${Math.max(a, b)}</div><div><b>${title}</b>${who} — ${why}</div></div>`;
  }).join('');
  const nextOk = ph.lvl < 100 && unlocked(ph.lvl + 1);
  const pct = Math.min(1, ph.total / L.thr[2]);
  $('#card').innerHTML = `
    <div class="card center"><div class="muted">Niveau ${ph.lvl}</div>
      <div class="bigstars">${[1, 2, 3].map(k => `<span class="${ph.stars >= k ? 'on' : ''}" style="animation-delay:${k * 0.25}s">★</span>`).join('')}</div>
      <div class="score-big">${ph.total}</div><p style="margin:0">points pour l'équipe</p>
      <div class="sbar"><div style="width:${pct * 100}%"></div>${L.thr.map(t => `<i style="left:${Math.min(100, t / L.thr[2] * 100)}%"></i>`).join('')}</div>
      <p class="muted" style="margin:8px 0 0">${ph.stars === 0 ? `Il faut ${L.thr[0]} points pour la première étoile.` : ph.newBest ? 'Nouveau record sur ce niveau !' : `Record : ${ph.best}`}</p></div>
    <div class="card"><div class="row center"><div><b>${esc(nameOf(0))}</b><br>${S0.served || 0} potions · ${S0.score || 0} pts</div><div><b>${esc(nameOf(1))}</b><br>${S1.served || 0} potions · ${S1.score || 0} pts</div></div></div>
    ${tro ? `<div class="card"><h3 style="font-size:20px;margin-bottom:10px">Trophées</h3><div class="trophies">${tro}</div></div>` : ''}
    ${nextOk ? voteBlock(`Niveau suivant (${ph.lvl + 1})`, 'next', 'alt') : ''}
    ${voteBlock('Rejouer ce niveau', 'retry', nextOk ? 'sun' : 'alt')}
    ${voteBlock('Carte des niveaux', 'map', 'ghost')}`;
  bindVotes();
}

// ---------- hôte ----------
async function setPhase(name, extra = {}) {
  await G.net.set('phase', Object.assign({ name, n: (G.phase ? G.phase.n : 0) + 1 }, extra));
}
async function hostCheckVotes() {
  if (!G.isHost || !G.phase) return;
  const n = G.phase.n;
  const a = G.votes.s0, b = G.votes.s1;
  if (!a || !b || a.n !== n || b.n !== n || a.c !== b.c || G.advancedN === n) return;
  const c = a.c, ph = G.phase;
  if (ph.name === 'lobby') { G.advancedN = n; await G.net.set('sel', highestUnlocked()); return setPhase('map'); }
  if (ph.name === 'map') { if (!unlocked(c)) return; G.advancedN = n; return setPhase('brief', { lvl: c }); }
  if (ph.name === 'brief') {
    G.advancedN = n;
    if (c === 'map') return setPhase('map');
    await G.net.set('res', null);
    await G.net.set('live', { cid: n + 1 });
    return setPhase('level', { lvl: ph.lvl, t0: G.net.now() + 4000 });
  }
  if (ph.name === 'result') {
    G.advancedN = n;
    if (c === 'next' && unlocked(ph.lvl + 1)) { await G.net.set('sel', ph.lvl + 1); return setPhase('brief', { lvl: ph.lvl + 1 }); }
    if (c === 'retry') return setPhase('brief', { lvl: ph.lvl });
    await G.net.set('sel', Math.min(100, unlocked(ph.lvl + 1) ? ph.lvl + 1 : ph.lvl));
    return setPhase('map');
  }
}
async function hostCheckRes() {
  if (!G.isHost || !G.phase || G.phase.name !== 'level') return;
  const ph = G.phase, r = G.res;
  if (!r || !r.s0 || !r.s1 || G.resDone === ph.n) return;
  G.resDone = ph.n;
  const L = levelDef(ph.lvl);
  const total = Math.max(0, (r.s0.score || 0) + (r.s1.score || 0));
  const stars = starsFor(total, L.thr);
  const old = G.prog['L' + ph.lvl] || { s: 0, b: 0 };
  const rec = { s: Math.max(old.s || 0, stars), b: Math.max(old.b || 0, total) };
  await G.net.set('prog/L' + ph.lvl, rec);
  return setPhase('result', { lvl: ph.lvl, total, stars, best: rec.b, newBest: total > (old.b || 0) && total > 0, s: { s0: r.s0, s1: r.s1 } });
}

// ---------- le niveau ----------
function startLevel() { show('s-game'); G.round = new Level(); }

function count(a) { const m = {}; a.forEach(x => { m[x] = (m[x] || 0) + 1; }); return m; }
function isSub(a, b) { const ca = count(a), cb = count(b); return Object.keys(ca).every(k => (cb[k] || 0) >= ca[k]); }
function sameSet(a, b) { return a.length === b.length && isSub(a, b); }

class Level {
  constructor() {
    const ph = G.phase;
    this.L = levelDef(ph.lvl);
    this.cid = ph.n; this.t0 = ph.t0; this.dur = this.L.dur * 1000;
    this.side = sideOf(G.slot); this.dir = this.side === 'L' ? 1 : -1;
    this.myCol = this.L.mech.colors ? (this.side === 'L' ? 'blue' : 'red') : 'n';
    this.items = []; this.parts = []; this.msgs = []; this.smoke = [];
    this.caul = [0, 1].map(i => ({ ings: [], col: i === 1 ? this.myCol : 'n', ready: null, stir: 0, wrong: 0, boom: 0, fuel: 1, bottle: null }));
    this.board = { item: null, prog: 0 };
    this.cust = Array(this.L.cust).fill(null); this.custWait = this.cust.map((_, i) => 0.6 + i * 1.4);
    this.stats = { score: 0, served: 0, booms: 0, drops: 0, frogs: 0, throws: 0, angry: 0, tips: 0, burns: 0 };
    this.mult = 1;
    this.pneeds = []; this.porders = []; this.pscore = 0;
    this.spawnT = 0.8; this.pubT = 0; this.t = 0; this.idn = 0; this.oid = 0; this.shake = 0;
    this.wind = { t: 6 + Math.random() * 3, on: 0, dir: 1 };
    this.ptrs = new Map();
    this.partnerOnline = true; this.done = false;
    this.cv = $('#cv'); this.c = this.cv.getContext('2d'); this.ov = $('#h-ov');
    $('#h-round').textContent = `Niv. ${this.L.n}`;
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
      net.on('live/orders/s' + other(), v => { this.porders = Array.isArray(v) ? v : (v ? Object.values(v) : []); this.porders.forEach(o => { if (!Array.isArray(o.rec)) o.rec = Object.values(o.rec || {}); }); }),
      net.on('live/score/s' + other(), v => { this.pscore = v || 0; })
    ];
    this.lt = performance.now();
    this.raf = requestAnimationFrame(() => this.loop());
  }

  get S() { return Math.min(this.W * 0.12, this.IH * 0.068) * (this.L.boss ? 1 : 1); }
  needsCut(g) { return this.L.mech.chop && CUTTABLE.includes(g); }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = this.cv.getBoundingClientRect();
    this.W = r.width; this.H = r.height;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hud = $('#s-game .hud');
    this.oy = hud ? hud.getBoundingClientRect().height : 50;
    this.IH = this.H - this.oy;
    const W = this.W, oy = this.oy, IH = this.IH;
    this.shelfY = oy + IH * 0.875;
    this.cr = Math.min(W * 0.15, IH * 0.085);
    this.cpos = [[W * 0.27, oy + IH * 0.57], [W * 0.73, oy + IH * 0.57]];
    const xs = this.L.cust === 3 ? [0.18, 0.5, 0.82] : [0.27, 0.73];
    this.custPos = xs.map(x => [W * x, oy + IH * 0.29]);
    this.counterY = oy + IH * 0.355;
    this.boardPos = [W * 0.5, oy + IH * 0.745]; this.boardW = W * 0.26; this.boardH = IH * 0.075;
    const bg = A.bgWorld(this.L.world.bg, this.L.world.col, W, this.H);
    this.bg = bg.cv; this.candles = bg.candles;
  }
  now() { return G.net.now(); }

  // ----- commandes -----
  newCustomer(i) {
    const L = this.L;
    const vip = L.boss && Math.random() < 0.35;
    const [a, b] = L.rlen;
    let len = a + Math.floor(Math.random() * (b - a + 1));
    if (vip) len = Math.min(5, len + 1);
    const pool = L.ings.slice().sort(() => Math.random() - 0.5);
    const rec = [];
    for (let k = 0; k < len; k++) rec.push(pool[k % pool.length]);
    let col = 'n';
    if (L.colorRate && Math.random() < L.colorRate) col = Math.random() < 0.5 ? 'blue' : 'red';
    const dir = L.dirRate && Math.random() < L.dirRate ? (Math.random() < 0.5 ? 'cw' : 'ccw') : null;
    const max = L.pat * (vip ? 1.5 : 1) * (col !== 'n' ? 1.15 : 1);
    let type = rnd(CUST);
    this.cust[i] = { id: G.slot + '-' + (++this.oid), type, rec, col, dir, pat: max, max, st: 'wait', t: 0, vip };
  }

  // commandes que je peux préparer : les miennes (si couleur compatible) + celles de l'autre dans MA couleur
  targets() {
    const t = [];
    this.cust.forEach(c => { if (c && c.st === 'wait') t.push({ id: c.id, rec: c.rec, col: c.col, dir: c.dir, mine: true }); });
    if (this.myCol !== 'n') this.porders.forEach(o => { if (o.col === this.myCol) t.push({ id: o.id, rec: o.rec, col: o.col, dir: o.dir, mine: false }); });
    return t;
  }
  colorOk(order, cl) { return order.col === 'n' || order.col === cl.col; }

  needs() {
    const n = [];
    this.targets().forEach(o => { if (o.mine && o.col !== 'n' && o.col !== this.myCol) return; n.push(...o.rec); });
    this.caul.forEach(cl => cl.ings.forEach(e => { const j = n.indexOf(e.ing); if (j >= 0) n.splice(j, 1); }));
    return n;
  }

  // ----- objets -----
  spawn(kind, ing, opts = {}) {
    const S = this.S;
    const it = { id: ++this.idn, kind, ing, cut: !!opts.cut, bottle: opts.bottle || null, x: 0, y: 0, vx: 0, vy: 0, st: 'air', t: 0, shelfT: 0, hop: 1 + Math.random(), rot: 0, held: 0 };
    if (opts.incoming) {
      it.x = this.dir === 1 ? this.W + S * 0.5 : -S * 0.5;
      it.y = this.oy + clamp(opts.y, 0.2, 0.78) * this.IH;
      const sp = ing === 'feather' ? 320 : 560;
      it.vx = -this.dir * sp * (0.8 + Math.random() * 0.4);
      it.vy = opts.vy != null ? clamp(opts.vy, -700, 200) : -200;
      it.incoming = 0.4;
    } else if (opts.at) { it.x = opts.at[0]; it.y = opts.at[1]; it.vy = -200; }
    else {
      it.x = this.dir === 1 ? -S * 0.5 : this.W + S * 0.5;
      it.y = this.shelfY - S * 0.45;
      it.vx = this.dir * (260 + Math.random() * 160); it.vy = -120;
    }
    this.items.push(it);
    return it;
  }
  gravity(it) {
    if (it.ing === 'feather') return 260;
    return this.L.mech.float ? 190 : 1100;
  }
  throwOut(it) {
    const yf = (it.y - this.oy) / this.IH;
    G.net.push('live/ev', { cid: this.cid, to: other(), k: 'throw', kind: it.kind, ing: it.ing || null, cut: !!it.cut, bottle: it.bottle || null, y: yf, vy: Math.round(it.vy), frog: !!it.frogEsc });
    if (!it.frogEsc) this.stats.throws++;
  }
  onEvent(v) {
    if (this.done) return;
    if (v.k === 'throw') {
      const b = v.bottle ? { rec: Array.isArray(v.bottle.rec) ? v.bottle.rec : Object.values(v.bottle.rec || {}), col: v.bottle.col } : null;
      this.spawn(v.kind || 'ing', v.ing, { incoming: true, y: v.y, vy: v.vy, cut: v.cut, bottle: b });
      if (v.frog) this.msg(`Une grenouille arrive de chez ${nameOf(other())} !`, 1.6);
      if (b) this.msg(`Un flacon de ${nameOf(other())} ! Sers-le au bon client.`, 1.8);
      sfx('pop');
    }
    if (v.k === 'smoke') this.addSmoke(3, `${nameOf(other())} a fait exploser un chaudron !`);
  }
  addSmoke(n, text) {
    for (let i = 0; i < n; i++) this.smoke.push({ x: this.W * (0.2 + Math.random() * 0.6), y: this.oy + this.IH * (0.2 + Math.random() * 0.55), r: this.W * (0.22 + Math.random() * 0.08), a: 1, life: 7 });
    if (text) this.msg(text, 1.8);
    sfx('big'); buzz(120); this.shake = 0.4;
  }

  boom(cl, i, text) {
    cl.ings = []; cl.ready = null; cl.stir = 0; cl.wrong = 0; cl.boom = 0.7; this.stats.booms++;
    const [x, y] = this.cpos[i];
    this.pop(x, y - this.cr * 0.3, '#ff9f1c', 22); this.pop(x, y - this.cr * 0.3, '#7d5ba6', 14);
    sfx('big'); buzz(150); this.shake = 0.45;
    this.msg(text || `BOUM ! La fumée part chez ${nameOf(other())}.`, 1.6);
    G.net.push('live/ev', { cid: this.cid, to: other(), k: 'smoke' });
  }

  addToCauldron(i, it) {
    const cl = this.caul[i];
    if (it.kind === 'log') {
      if (!this.L.mech.fire) { this.dropItem(it); return; }
      cl.fuel = 1; this.items.splice(this.items.indexOf(it), 1); sfx('fire'); this.msg('Le feu repart !', 1); return;
    }
    if (it.kind === 'bottle') { this.dropItem(it); return; }
    if (cl.bottle) { this.dropItem(it); this.msg('Prends d’abord le flacon !', 1.2); return; }
    if (cl.ready) { this.dropItem(it); this.msg('Touille d’abord !', 1); return; }
    cl.ings.push({ ing: it.ing, cut: it.cut });
    this.items.splice(this.items.indexOf(it), 1);
    sfx('splash');
    const ids = cl.ings.map(e => e.ing);
    const cutOk = cl.ings.every(e => !this.needsCut(e.ing) || e.cut);
    if (!cutOk) return this.boom(cl, i, 'BOUM ! Il fallait le découper d’abord.');
    const tg = this.targets().filter(o => this.colorOk(o, cl));
    if (!tg.some(o => isSub(ids, o.rec))) return this.boom(cl, i);
    const match = tg.find(o => sameSet(ids, o.rec));
    if (match) {
      if (this.L.mech.fire && cl.fuel <= 0) this.msg('Le feu est éteint : ajoute une bûche !', 1.6);
      cl.ready = { rec: match.rec.slice(), col: match.col !== 'n' ? match.col : 'n', dir: match.dir || null };
      cl.stir = 0; cl.wrong = 0; sfx('ding');
      this.msg(match.dir ? `Prêt ! Touille dans le sens ${match.dir === 'cw' ? 'des aiguilles d’une montre' : 'inverse'}.` : 'Prêt ! Tourne le doigt sur le chaudron.', 1.8);
    }
  }

  finishBrew(i) {
    const cl = this.caul[i], [x, y] = this.cpos[i];
    cl.bottle = { rec: cl.ready.rec, col: cl.ready.col, t: this.L.mech.burn ? 9 : null };
    cl.ings = []; cl.ready = null; cl.stir = 0; cl.wrong = 0;
    this.pop(x, y - this.cr * 0.4, '#ffd23f', 18); sfx('win');
    this.msg('Potion prête ! Glisse le flacon jusqu’au client.', 1.6);
  }

  serve(ci, it) {
    const c = this.cust[ci];
    const b = it.bottle;
    if (!c || c.st !== 'wait' || !sameSet(b.rec, c.rec) || (c.col || 'n') !== (b.col || 'n')) return false;
    const frac = c.pat / c.max;
    const base = (20 + 8 * (c.rec.length - 2)) * (c.vip ? 3 : 1);
    const tip = frac >= 0.66 ? 8 : frac >= 0.33 ? 5 : 2;
    const pts = base + tip * this.mult;
    this.stats.score += pts; this.stats.served++;
    if (frac >= 0.33) { this.stats.tips++; this.mult = Math.min(4, this.mult + 1); } else this.mult = 1;
    c.st = 'happy'; c.t = 0;
    const [x, y] = this.custPos[ci];
    this.pop(x, y, '#ffd23f', 24);
    this.msg(`+${pts} ! ${frac >= 0.33 ? 'Pourboire ×' + this.mult : 'Client servi.'}`, 1.4);
    sfx('win'); buzz(40);
    return true;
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
    const S = this.S;
    // flacons prêts sur les chaudrons
    for (let i = 0; i < 2; i++) {
      const cl = this.caul[i], [cx, cy] = this.cpos[i];
      if (cl.bottle && Math.hypot(p.x - cx, p.y - (cy - this.cr * 1.05)) < S * 0.8) {
        const it = this.spawn('bottle', null, { at: [cx, cy - this.cr * 1.05], bottle: { rec: cl.bottle.rec, col: cl.bottle.col } });
        cl.bottle = null; it.st = 'held'; it.held = 0; ptr.item = it; ptr.ox = it.x - p.x; ptr.oy = it.y - p.y; sfx('tap');
        return;
      }
    }
    // touiller
    for (let i = 0; i < 2; i++) {
      const cl = this.caul[i], [cx, cy] = this.cpos[i];
      if (cl.ready && Math.hypot(p.x - cx, p.y - (cy - this.cr * 0.2)) < this.cr * 1.25) {
        if (this.L.mech.fire && cl.fuel <= 0) { this.msg('Le feu est éteint : ajoute une bûche !', 1.4); return; }
        ptr.stir = { i, a: Math.atan2(p.y - cy, p.x - cx) }; return;
      }
    }
    // planche à découper
    if (this.L.mech.chop && this.board.item) {
      const [bx, by] = this.boardPos;
      if (Math.abs(p.x - bx) < this.boardW / 2 + 10 && Math.abs(p.y - by) < this.boardH / 2 + 14) {
        const bi = this.board.item;
        if (bi.cut) { this.board.item = null; bi.x = bx; bi.y = by - 6; bi.st = 'held'; bi.held = 0; this.items.push(bi); ptr.item = bi; ptr.ox = 0; ptr.oy = 0; sfx('tap'); }
        else { this.board.prog += 0.2; sfx('chomp'); this.pop(bx, by, '#fff', 4); if (this.board.prog >= 0.99) { bi.cut = true; this.board.prog = 0; sfx('pop'); this.msg('Découpé !', 0.8); } }
        return;
      }
    }
    // attraper un objet
    let best = null, bd = S * 0.75;
    for (const it of this.items) {
      if (it.st === 'held') continue;
      const d = Math.hypot(it.x - p.x, it.y - p.y);
      if (d < bd) { bd = d; best = it; }
    }
    if (best) { best.st = 'held'; best.held = 0; ptr.item = best; ptr.ox = best.x - p.x; ptr.oy = best.y - p.y; sfx('tap'); return; }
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
      if (cl.ready) {
        const want = cl.ready.dir;
        if (want && ((want === 'cw' && da < 0) || (want === 'ccw' && da > 0))) { cl.wrong += Math.abs(da); if (cl.wrong > Math.PI * 1.6) { ptr.stir = null; this.boom(cl, i, 'BOUM ! Mauvais sens de rotation.'); return; } }
        else { cl.stir += Math.abs(da); cl.spin = (cl.spin || 0) + da; }
        if (Math.random() < 0.2) this.pop(cx, cy - this.cr * 0.2, '#ffd23f', 1);
        if (cl.stir >= Math.PI * 2.2) { ptr.stir = null; this.finishBrew(i); }
      }
    }
    if (len > 0) for (const s of this.smoke) if (Math.hypot(s.x - p.x, s.y - p.y) < s.r) s.a -= len / 500;
  }
  up(e) {
    const ptr = this.ptrs.get(e.pointerId);
    this.ptrs.delete(e.pointerId);
    if (!ptr || !ptr.item || ptr.item.st !== 'held') return;
    const it = ptr.item, S = this.S;
    const h = ptr.hist, a = h[0], b = h[h.length - 1];
    const dt = Math.max(0.016, (b[2] - a[2]) / 1000);
    const vx = (b[0] - a[0]) / dt, vy = (b[1] - a[1]) / dt;
    // servir un client
    if (it.kind === 'bottle') {
      for (let ci = 0; ci < this.cust.length; ci++) {
        const [x, y] = this.custPos[ci];
        if (Math.hypot(it.x - x, it.y - y) < S * 1.3) {
          if (this.serve(ci, it)) { this.items.splice(this.items.indexOf(it), 1); return; }
          this.msg('Ce client ne veut pas ça !', 1.2); sfx('fail'); break;
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      const [cx, cy] = this.cpos[i];
      if (it.kind !== 'bottle' && Math.hypot(it.x - cx, it.y - (cy - this.cr * 0.2)) < this.cr * 1.05) { this.addToCauldron(i, it); return; }
    }
    if (this.L.mech.chop && it.kind === 'ing' && !it.cut && this.needsCut(it.ing) && !this.board.item) {
      const [bx, by] = this.boardPos;
      if (Math.abs(it.x - bx) < this.boardW / 2 + 6 && Math.abs(it.y - by) < this.boardH / 2 + 18) { this.items.splice(this.items.indexOf(it), 1); it.st = 'board'; this.board.item = it; this.board.prog = 0; sfx('tap'); this.msg('Tapote la planche pour découper.', 1.2); return; }
    }
    const nearInner = this.dir === 1 ? it.x > this.W * 0.86 : it.x < this.W * 0.14;
    if (vx * this.dir > 450 || (nearInner && vx * this.dir > 50)) {
      it.st = 'air'; it.vx = this.dir * clamp(Math.abs(vx), 700, 2200); it.vy = clamp(vy, -1200, 200); sfx('shoot');
    } else { it.st = 'air'; it.vx = clamp(vx, -400, 400) * 0.4; it.vy = clamp(vy, -400, 400) * 0.4; }
  }

  // ----- boucle -----
  loop() {
    if (this.dead) return;
    const nowp = performance.now();
    const dt = Math.min(0.05, (nowp - this.lt) / 1000); this.lt = nowp; this.t += dt;
    const now = this.now();
    if (!this.done && now >= this.t0 + this.dur) this.finish();
    if (!this.done && now >= this.t0 && this.partnerOnline) this.sim(dt);
    this.render(dt);
    this.hud(now);
    this.raf = requestAnimationFrame(() => this.loop());
  }

  sim(dt) {
    const S = this.S, W = this.W, L = this.L, mech = L.mech;
    for (let i = 0; i < this.cust.length; i++) {
      const c = this.cust[i];
      if (!c) { this.custWait[i] -= dt; if (this.custWait[i] <= 0) this.newCustomer(i); continue; }
      if (c.st === 'wait') {
        c.pat -= dt;
        if (c.pat <= 0) { c.st = 'angry'; c.t = 0; this.stats.score -= 10; this.stats.angry++; this.mult = 1; sfx('fail'); this.msg('Un client part furieux… −10', 1.4); }
      } else { c.t += dt; if (c.t > 1.3) { this.cust[i] = null; this.custWait[i] = 1.2 + Math.random(); } }
    }
    for (let i = 0; i < 2; i++) {
      const cl = this.caul[i];
      cl.boom = Math.max(0, cl.boom - dt);
      if (mech.fire) cl.fuel = Math.max(0, cl.fuel - dt / 38);
      if (cl.bottle && cl.bottle.t != null) {
        cl.bottle.t -= dt;
        if (cl.bottle.t <= 0) { cl.bottle = null; this.stats.burns++; this.addSmoke(2, 'La potion a brûlé !'); const [x, y] = this.cpos[i]; this.pop(x, y - this.cr, '#555', 16); }
      }
    }
    // apparitions
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = L.spawn * (0.8 + Math.random() * 0.4);
      const lowFuel = mech.fire && this.caul.some(c => c.fuel < 0.45);
      if (mech.fire && Math.random() < (lowFuel ? 0.22 : 0.07)) this.spawn('log', 'log');
      else {
        const r = Math.random(), mine = this.needs();
        let ing;
        if (r < 0.6 && this.pneeds.length) ing = rnd(this.pneeds);
        else if (r < 0.82 && mine.length) ing = rnd(mine);
        else ing = rnd(L.ings);
        this.spawn('ing', ing);
      }
    }
    // rafales
    if (mech.wind) {
      const w = this.wind;
      if (w.on > 0) { w.on -= dt; } else { w.t -= dt; if (w.t <= 0) { w.on = 2.5; w.t = 7 + Math.random() * 3; w.dir = Math.random() < 0.5 ? -1 : 1; this.msg(w.dir > 0 ? 'Rafale vers la droite !' : 'Rafale vers la gauche !', 1.4); } }
    }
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
        if (mech.float && it.ing !== 'feather') it.vy = Math.min(it.vy, 170);
        if (mech.wind && this.wind.on > 0) it.vx += this.wind.dir * 480 * dt;
        it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vx * dt * 0.01;
        if (it.incoming) it.incoming -= dt;
        const outInner = this.dir === 1 ? it.x > W + S * 0.6 : it.x < -S * 0.6;
        if (outInner && !it.incoming) { this.throwOut(it); this.items.splice(i, 1); continue; }
        if (this.dir === 1 ? it.x < S * 0.4 : it.x > W - S * 0.4) { it.vx = Math.abs(it.vx) * 0.5 * this.dir; it.x = this.dir === 1 ? S * 0.4 : W - S * 0.4; }
        if (it.y < this.oy + S * 0.4) { it.y = this.oy + S * 0.4; it.vy = Math.abs(it.vy) * 0.3; }
        if (it.y >= restY && it.vy >= 0 && it.x > S * 0.2 && it.x < W - S * 0.2) { it.y = restY; it.vy = 0; it.st = 'shelf'; it.shelfT = 0; it.rot = 0; }
        if (it.y > this.H + S) { this.items.splice(i, 1); this.stats.drops++; continue; }
        continue;
      }
      if (it.st === 'shelf') {
        onShelf++;
        it.shelfT += dt;
        it.vx *= Math.pow(0.04, dt);
        if (mech.slide) it.vx += Math.sin(this.t * 0.7 + it.id) * 130 * dt;
        if (mech.conveyor) it.x += this.dir * 52 * dt;
        if (it.ing === 'mandra' && !it.cut) { if (!it.run) it.run = Math.random() < 0.5 ? -1 : 1; it.vx = it.run * 75; if (Math.random() < dt * 0.4) this.msg('AAAAAH !', 0.6); }
        if (it.ing === 'eye' && mech.sneaky) { it.tp = (it.tp ?? 2.5) - dt; if (it.tp <= 0) { it.tp = 2.5; this.pop(it.x, it.y, '#c9a0ff', 6); it.x = S + Math.random() * (W - 2 * S); } }
        if (it.ing === 'frog') {
          it.hop -= dt;
          if (it.shelfT > (mech.sneaky ? 4 : 6)) { it.st = 'air'; it.vx = this.dir * 760; it.vy = -560; it.frogEsc = true; this.stats.frogs++; this.msg('La grenouille s’échappe !', 1.2); continue; }
          if (it.hop <= 0) { it.hop = 1 + Math.random() * 0.8; it.st = 'air'; it.vx = (Math.random() - 0.5) * 260; it.vy = -380; it.y -= 2; continue; }
        }
        it.x += it.vx * dt;
        if (mech.conveyor && (this.dir === 1 ? it.x > W - S * 0.3 : it.x < S * 0.3)) { this.items.splice(i, 1); this.stats.drops++; this.pop(it.x, it.y, '#fff', 6); continue; }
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
      this.pubT = 0.7;
      G.net.set('live/needs/s' + G.slot, this.needs());
      G.net.set('live/orders/s' + G.slot, this.cust.filter(c => c && c.st === 'wait').map(c => ({ id: c.id, rec: c.rec, col: c.col, dir: c.dir || null })));
      G.net.set('live/score/s' + G.slot, this.stats.score);
    }
  }

  finish() {
    this.done = true;
    for (const p of this.ptrs.values()) if (p.item) p.item.st = 'air';
    G.net.set('live/score/s' + G.slot, this.stats.score);
    G.net.set('res/s' + G.slot, this.stats);
    sfx('ding');
    this.ov.innerHTML = `<div class="ov-card"><div class="ov-num small">Temps écoulé !</div><div>Tes potions : ${this.stats.served} · tes points : ${this.stats.score}</div><div class="muted">En attente de ${esc(nameOf(other()))}…</div></div>`;
    this.ov.hidden = false;
  }

  msg(text, t) { this.msgs.push({ text, t }); if (this.msgs.length > 3) this.msgs.shift(); }
  pop(x, y, col, n) { for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.8) * 300, t: 0.5 + Math.random() * 0.4, col }); }

  render(dt) {
    const c = this.c, W = this.W, H = this.H, S = this.S, L = this.L;
    c.save();
    this.shake = Math.max(0, this.shake - dt);
    if (this.shake > 0) c.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 14 * this.shake);
    c.drawImage(this.bg, 0, 0, W, H);
    for (const [x, y] of this.candles) A.drawCandle(c, x, y, 18, this.t);
    // bord intérieur
    const gr = c.createLinearGradient(this.dir === 1 ? W : 0, 0, this.dir === 1 ? W - 46 : 46, 0);
    gr.addColorStop(0, 'rgba(125,255,176,0.5)'); gr.addColorStop(1, 'rgba(125,255,176,0)');
    c.fillStyle = gr; c.fillRect(this.dir === 1 ? W - 46 : 0, this.oy, 46, this.IH);
    c.save(); c.translate(this.dir === 1 ? W - 14 : 14, this.oy + this.IH * 0.68); c.rotate(this.dir * Math.PI / 2);
    c.fillStyle = '#7dffb0'; c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`vers ${nameOf(other())}  ›››`, 0, 0); c.restore();
    // comptoir et clients
    for (let i = 0; i < this.cust.length; i++) {
      const cu = this.cust[i]; if (!cu) continue;
      const [x, y] = this.custPos[i];
      const s = Math.min(W * (L.cust === 3 ? 0.16 : 0.19), this.IH * 0.11);
      const off = cu.st === 'wait' ? 0 : cu.t * 200 * (x < W / 2 ? -1 : 1);
      A.drawCustomer(c, cu.type, x + off, y, s, this.t, cu.st === 'happy' ? 'happy' : cu.st === 'angry' ? 'angry' : (cu.pat / cu.max < 0.3 ? 'angry' : 'neutral'));
      if (cu.vip) { c.fillStyle = '#ffd23f'; c.strokeStyle = A.INK; c.lineWidth = 2.5; c.beginPath(); const cx = x + off, cy = y - s * 0.5; c.moveTo(cx - s * 0.22, cy); c.lineTo(cx - s * 0.22, cy - s * 0.2); c.lineTo(cx - s * 0.1, cy - s * 0.1); c.lineTo(cx, cy - s * 0.26); c.lineTo(cx + s * 0.1, cy - s * 0.1); c.lineTo(cx + s * 0.22, cy - s * 0.2); c.lineTo(cx + s * 0.22, cy); c.closePath(); c.fill(); c.stroke(); }
      if (cu.st === 'wait') {
        const n = cu.rec.length, iw = Math.min(W * (L.cust === 3 ? 0.075 : 0.095), 40, (W / L.cust - 24) / (n + (cu.dir ? 1 : 0)));
        const extra = cu.dir ? iw : 0;
        const bw = n * iw + 16 + extra, bh = iw + 22;
        const by = y - s * 0.62 - bh / 2;
        A.drawBubble(c, x, by, bw, bh, cu.pat / cu.max);
        if (cu.col !== 'n') { c.strokeStyle = A.POT_COL[cu.col]; c.lineWidth = 4; c.beginPath(); c.roundRect(x - bw / 2 + 3, by - bh / 2 + 3, bw - 6, bh - 6, 11); c.stroke(); }
        cu.rec.forEach((g, j) => A.drawIng(c, g, x - (n - 1) * iw / 2 - extra / 2 + j * iw, by - 4, iw * 0.88, this.t, { cut: this.needsCut(g) }));
        if (cu.dir) A.drawStirArrow(c, x + bw / 2 - iw * 0.6, by - 4, iw * 0.28, cu.dir, this.t);
      }
    }
    c.fillStyle = '#6b3f26'; c.fillRect(0, this.counterY, W, this.IH * 0.035);
    c.fillStyle = '#8f5a36'; c.fillRect(0, this.counterY, W, this.IH * 0.012);
    c.strokeStyle = A.INK; c.lineWidth = 3; c.strokeRect(-3, this.counterY, W + 6, this.IH * 0.035);
    // étagère / tapis
    if (L.mech.conveyor) A.drawConveyor(c, 0, W, this.shelfY, Math.max(16, this.IH * 0.03), this.t, this.dir);
    else A.drawShelf(c, 0, W, this.shelfY, Math.max(14, this.IH * 0.025));
    const px = this.dir === 1 ? 0 : W;
    c.beginPath(); c.ellipse(px, this.shelfY - S * 0.5, S * 0.35, S * 0.6, 0, 0, 7); c.fillStyle = 'rgba(176,124,255,0.6)'; c.fill();
    // planche
    if (L.mech.chop) {
      const [bx, by] = this.boardPos;
      A.drawBoard(c, bx, by, this.boardW, this.boardH, this.board.prog);
      if (this.board.item) A.drawIng(c, this.board.item.ing, bx, by - 4, S * 0.95, this.t, { cut: this.board.item.cut });
    }
    // chaudrons
    for (let i = 0; i < 2; i++) {
      const cl = this.caul[i], [x, y] = this.cpos[i];
      A.drawCauldron(c, x, y, this.cr, this.t, cl.ings, !!cl.ready, cl.boom, cl.spin || 0, cl.col, !L.mech.fire || cl.fuel > 0);
      if (L.mech.fire) A.drawFuel(c, x, y + this.cr * 1.18, this.cr * 1.3, cl.fuel, this.t);
      if (cl.ready) {
        c.fillStyle = '#ffd23f'; c.font = `${Math.round(this.cr * 0.3)}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('TOUILLE !', x, y - this.cr * 0.95);
        if (cl.ready.dir) A.drawStirArrow(c, x, y - this.cr * 0.18, this.cr * 0.55, cl.ready.dir, this.t);
      }
      if (cl.bottle) A.drawBottle(c, x, y - this.cr * 1.05 + Math.sin(this.t * 3) * 3, S * 1.05, this.t, cl.bottle.col, cl.bottle.rec, cl.bottle.t != null ? cl.bottle.t / 9 : null);
    }
    // objets
    for (const it of this.items) {
      if (it.st === 'held') { c.beginPath(); c.arc(it.x, it.y, S * 0.6, 0, 7); c.fillStyle = it.ing === 'chili' && it.held > 0.8 ? 'rgba(255,80,40,.35)' : 'rgba(255,255,255,.18)'; c.fill(); }
      if (it.kind === 'bottle') A.drawBottle(c, it.x, it.y, S, this.t, it.bottle.col, it.bottle.rec, null);
      else A.drawIng(c, it.ing, it.x, it.y, S, this.t, { rot: it.st === 'air' ? it.rot : 0, hop: it.ing === 'frog' && it.st === 'shelf' && it.hop < 0.2, hot: it.ing === 'chili' && it.st === 'held' && it.held > 0.8, cut: it.cut });
    }
    // particules, fumée, vent
    for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.t -= dt; if (p.t <= 0) { this.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; c.globalAlpha = Math.min(1, p.t * 2); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    if (L.mech.wind && this.wind.on > 0) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = this.oy + ((i * 61) % this.IH), x = ((this.t * 600 * this.wind.dir + i * 113) % (W + 80) + W + 80) % (W + 80) - 40; c.beginPath(); c.moveTo(x, y); c.lineTo(x - this.wind.dir * 40, y); c.stroke(); } }
    for (const s of this.smoke) A.drawSmoke(c, s.x, s.y, s.r, s.a, this.t);
    if (this.mult > 1) { c.font = `${Math.round(Math.min(22, W * 0.055))}px "Lilita One", sans-serif`; c.fillStyle = '#ffd23f'; c.strokeStyle = A.INK; c.lineWidth = 4; c.textAlign = 'left'; c.textBaseline = 'top'; c.strokeText(`Pourboire ×${this.mult}`, 10, this.oy + 6); c.fillText(`Pourboire ×${this.mult}`, 10, this.oy + 6); }
    let my = this.oy + this.IH * (this.L.mech.chop ? 0.655 : 0.7);
    for (let i = this.msgs.length - 1; i >= 0; i--) {
      const m = this.msgs[i]; m.t -= dt; if (m.t <= 0) { this.msgs.splice(i, 1); continue; }
      c.globalAlpha = Math.min(1, m.t * 3);
      c.font = `800 ${Math.round(Math.min(17, W * 0.043))}px Nunito, sans-serif`;
      const tw = Math.min(W - 12, c.measureText(m.text).width + 26);
      c.fillStyle = 'rgba(255,246,233,.95)'; c.strokeStyle = A.INK; c.lineWidth = 3;
      c.beginPath(); c.roundRect(W / 2 - tw / 2, my - 17, tw, 34, 17); c.fill(); c.stroke();
      c.fillStyle = A.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.text, W / 2, my, W - 26);
      my += 38;
    }
    c.globalAlpha = 1;
    c.restore();
  }

  hud(now) {
    const left = Math.max(0, this.t0 + this.dur - now);
    const pre = this.t0 - now;
    const s = Math.ceil(Math.min(left, this.dur) / 1000);
    $('#h-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const team = this.stats.score + this.pscore;
    $('#h-score').textContent = String(Math.max(0, team));
    const st = starsFor(team, this.L.thr);
    if (st !== this._st) { this._st = st; $('#h-curse').innerHTML = [1, 2, 3].map(k => `<span style="color:${st >= k ? '#b8860b' : 'rgba(36,21,54,.25)'}">★</span>`).join(''); }
    if (this.done) return;
    let html = '';
    if (pre > 0) html = `<div class="ov-card"><div>Niveau ${this.L.n} · objectif ★ ${this.L.thr[0]}</div><div class="ov-num">${Math.ceil(pre / 1000)}</div></div>`;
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

if (isLocal || new URLSearchParams(location.search).has('t')) window.__P = G;
initHome();
const qc0 = new URLSearchParams(location.search).get('code');
if (qc0 && store('potion.name') && store('potion.code') === qc0.toUpperCase()) go(qc0.toUpperCase(), false);
