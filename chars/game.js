import { createNet, createMemNet, deviceId, store, makeCode, unlockAudio, sfx, buzz, isLocal } from '../net.js?v=1796911551';
import { WW, WH, TANKS, WEAPONS, COLORS, MAPS, MAP_ORDER, ENEMIES, MISSIONS, START_UNLOCKED, DUEL_WINS } from './data.js?v=1796911551';
import { genTerrain, Terrain, simulateTurn, predictPath, aimVector, barrel, LAVA_Y } from './engine.js?v=1796911551';
import { planAI } from './ai.js?v=1796911551';
import { CHAPTERS, LEVELS, MODS, UPGRADES, UP_MAX, chapterOf, isBoss, levelName, levelDef, buildSolo, starsFor, rewardFor, defaultSave } from './solo.js?v=1796911551';
import * as A from './art.js?v=1796911551';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TURN_MS = 30000;

const G = { net: null, code: null, pid: deviceId(), slot: null, isHost: false, players: {}, phase: null, votes: {}, prog: {}, camp: {}, maps: {}, sel: {}, tab: 'duel', battle: null, advancedN: 0, solo: false, save: null, stab: 'carte', ssel: null, schap: null };
const myId = () => 'p' + G.slot;
const other = () => 1 - G.slot;
function nameOf(slot) { const p = Object.values(G.players).find(p => p.slot === slot); return p ? p.name : '…'; }
function partner() { return Object.values(G.players).find(p => p.slot === other()); }
function show(id) {
  document.querySelectorAll('.screen').forEach(s => { const on = s.id === id; if (!on && s.classList.contains('on') && s.querySelector('.wrap') && s.id !== 's-home') s.querySelector('.wrap').innerHTML = ''; s.classList.toggle('on', on); });
  $('#rotate').classList.toggle('need', id === 's-game');
}
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

function myProg(slot = G.slot) {
  const p = G.prog['s' + slot] || {};
  return { coins: p.coins || 0, tanks: Object.assign({}, ...START_UNLOCKED.tanks.map(k => ({ [k]: 1 })), p.tanks || {}), colors: Object.assign({}, ...START_UNLOCKED.colors.map(k => ({ [k]: 1 })), p.colors || {}), weapons: p.weapons || {}, pick: p.pick || (slot === 0 ? 'tortue' : 'mammouth'), color: p.color || (slot === 0 ? 'bleu' : 'rouge'), wins: p.wins || 0, played: p.played || 0 };
}
function mapUnlocked(id) { if (id === 'collines' || G.maps[id]) return true; return MISSIONS.some((m, i) => m.unlock === id && (G.camp['m' + (i + 1)] || 0) > 0); }
function missionUnlocked(n) { return n === 1 || (G.camp['m' + (n - 1)] || 0) > 0; }

// votes
function myVote() { const v = G.votes['s' + G.slot]; return v && v.n === G.phase.n ? v.c : null; }
function theirVote() { const v = G.votes['s' + other()]; return v && v.n === G.phase.n ? v.c : null; }
function vote(c) { unlockAudio(); keepAwake(); G.net.set('vote/s' + G.slot, { n: G.phase.n, c }); sfx('tap'); }
function voteBlock(label, c, cls) {
  const me = myVote() === c, th = theirVote(), pn = esc(nameOf(other()));
  let status = '';
  if (me && th !== c) status = th ? `${pn} a choisi autre chose…` : `En attente de ${pn}…`;
  else if (!me && th === c) status = `${pn} est prêt. À toi !`;
  return `<button class="btn ${me ? 'waiting' : (cls || '')}" data-vote="${esc(c)}" ${me ? 'disabled' : ''}>${me ? 'C’est noté !' : label}</button><div class="status">${status}</div>`;
}
function bindVotes() { document.querySelectorAll('.screen.on [data-vote]').forEach(b => { b.onclick = () => vote(b.dataset.vote); }); }
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G.net) keepAwake(); });

function tankThumb(type, color, w, h, a) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = w * dpr; cv.height = h * dpr;
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe3ff'); g.addColorStop(1, '#e8f6ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#7ed957'; c.fillRect(0, h * 0.8, w, h * 0.2);
  const en = ENEMIES[type];
  A.drawTank(c, w / 2, h * 0.82, { type, color, shield: 0 }, a ?? 35, 0.3, { s: h / 52 / (en && en.big ? en.big * 0.85 : 1) });
  return cv;
}

// ---------- accueil ----------
function initHome() {
  $('#logo').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 200 120" aria-hidden="true"><g stroke="#231a33" stroke-width="5" stroke-linejoin="round"><rect x="30" y="80" width="140" height="28" rx="14" fill="#3b3b48"/><path d="M38 80 Q38 56 60 56 H140 Q162 56 162 80Z" fill="#ff6b5b"/><path d="M100 54 L170 30" stroke-width="12"/><path d="M100 54 L170 30" stroke="#c43a2e" stroke-width="6"/><path d="M72 56 A28 28 0 0 1 128 56Z" fill="#ff6b5b"/></g><g fill="#fff" stroke="#231a33" stroke-width="3"><ellipse cx="90" cy="44" rx="7" ry="8"/><ellipse cx="110" cy="44" rx="7" ry="8"/></g><g fill="#231a33"><circle cx="92" cy="46" r="3"/><circle cx="112" cy="46" r="3"/></g><path d="M80 30 L96 36 M120 30 L104 36" stroke="#231a33" stroke-width="5" stroke-linecap="round"/><g fill="#8b8b9c">${[50, 75, 100, 125, 150].map(x => `<circle cx="${x}" cy="94" r="7"/>`).join('')}</g></svg>`);
  $('#name').value = store('chars.name') || store('rafiot.name') || '';
  const qc = (new URLSearchParams(location.search).get('code') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (qc) $('#joincode').value = qc;
  const last = store('chars.code');
  if (last && last !== qc) { const b = document.createElement('button'); b.className = 'btn sun'; b.textContent = `Reprendre la partie ${last}`; b.onclick = () => go(last, false); $('#b-join').closest('.card').appendChild(b); }
  $('#joincode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
  $('#b-create').onclick = () => go(makeCode(), true);
  $('#b-solo').onclick = () => startSolo();
  $('#pause').onclick = () => openPause();
  $('#pmenu').onclick = e => { if (e.target.id === 'pmenu') { $('#pmenu').hidden = true; if (G.battle) G.battle.paused = false; } };
  $('#b-join').onclick = () => { const c = $('#joincode').value.trim(); if (c.length !== 4) return toast('Le code fait 4 lettres.'); go(c, false); };
}
async function go(code, creating) {
  unlockAudio();
  const name = ($('#name').value || '').trim().slice(0, 14);
  if (!name) { toast('Choisis d’abord un nom de pilote !'); return; }
  store('chars.name', name);
  G.solo = false;
  document.querySelectorAll('#s-home .btn').forEach(b => b.disabled = true);
  try { await enterRoom(code, creating, name); } catch (e) { console.error(e); toast('Connexion impossible. Vérifie le réseau.'); }
  document.querySelectorAll('#s-home .btn').forEach(b => b.disabled = false);
}
async function enterRoom(code, creating, name, tries = 0) {
  if (tries > 6) throw new Error('codes');
  const net = await createNet('chars/' + code);
  let room = await net.get('');
  if (creating) {
    if (room) { net.close(); return enterRoom(makeCode(), true, name, tries + 1); }
    await net.set('', { meta: { v: 1, created: net.now() }, phase: { name: 'lobby', n: 1 }, sel: { map: 'collines', mission: 1 } });
    room = { players: {} };
  } else if (!room || !room.phase) { net.close(); toast(`Aucune partie avec le code ${code}.`); return; }
  const players = room.players || {};
  let slot;
  if (players[G.pid]) slot = players[G.pid].slot;
  else {
    const taken = {};
    for (const [k, p] of Object.entries(players)) taken[p.slot] = [k, p];
    if (!taken[0]) slot = 0; else if (!taken[1]) slot = 1;
    else { const off = Object.values(taken).find(([, p]) => !p.online); if (!off) { net.close(); toast('Cette partie a déjà deux pilotes.'); return; } slot = off[1].slot; await net.remove('players/' + off[0]); }
  }
  G.net = net; G.code = code; G.slot = slot; G.isHost = slot === 0;
  store('chars.code', code);
  await net.update('players/' + G.pid, { name, slot, online: true });
  net.onConn(c => { if (c) { net.onDisconnectSet('players/' + G.pid + '/online', false); net.update('players/' + G.pid, { online: true }); } });
  net.on('players', v => { G.players = v || {}; rerender(); });
  net.on('vote', v => { G.votes = v || {}; rerender(); hostCheckVotes(); });
  net.on('prog', v => { G.prog = v || {}; rerender(); });
  net.on('camp', v => { G.camp = v || {}; rerender(); });
  net.on('maps', v => { G.maps = v || {}; rerender(); });
  net.on('sel', v => { G.sel = v || {}; rerender(); });
  net.on('phase', v => { if (v) onPhase(v); });
  window.addEventListener('beforeunload', () => { try { net.update('players/' + G.pid, { online: false }); } catch (e) {} });
  const keep = new URLSearchParams(location.search); keep.set('code', code);
  history.replaceState(null, '', location.pathname + '?' + keep.toString());
  if (G.isHost && !G.tickI) G.tickI = setInterval(hostTick, 1000);
}

function onPhase(ph) {
  const prev = G.phase;
  G.phase = ph;
  if (G.battle && (ph.name !== 'match' || (prev && prev.mid !== ph.mid))) { G.battle.stop(); G.battle = null; }
  if (ph.name === 'match') { if (!G.battle) startBattle(); return; }
  rerender();
}
function rerender() {
  const ph = G.phase;
  if (!ph || G.slot == null) return;
  if (ph.name === 'lobby') renderLobby();
  else if (ph.name === 'menu') renderMenu();
  else if (ph.name === 'end') renderEnd();
  else if (ph.name === 'match' && G.battle) G.battle.renderHud();
}

// ---------- écrans ----------
function renderLobby() {
  show('s-lobby');
  const both = [0, 1].every(sl => Object.values(G.players).some(p => p.slot === sl && p.online));
  $('#lobby').innerHTML = `
    <div class="card center"><h2 style="font-size:28px">Votre partie</h2>
      <div class="tiles">${G.code.split('').map(l => `<div class="tile">${l}</div>`).join('')}</div>
      <p class="muted" style="margin:4px 0 0">L'autre ouvre Les Chars Râleurs et entre ce code. Pièces, chars et campagne sont liés à ce code.</p></div>
    <div class="card"><div class="row center">${[0, 1].map(sl => { const p = Object.values(G.players).find(q => q.slot === sl); return `<div><b>${p ? esc(p.name) : '…'}</b><br><span class="muted">${p ? (p.online ? 'en ligne' : 'hors ligne') : 'en attente'}</span></div>`; }).join('')}</div></div>
    ${both ? voteBlock('Au garage !', 'go') : '<div class="status">Dès que l’autre a rejoint, vous pourrez commencer.</div>'}
    <a class="btn ghost" href="./${isLocal ? '?local=1' : ''}" style="text-decoration:none">Quitter</a>`;
  bindVotes();
}

function renderMenu() {
  show('s-menu');
  const P = myProg(), O = myProg(other());
  const tab = G.tab;
  let body = '';
  if (tab === 'duel') {
    const sel = G.sel.map || 'collines';
    body = `<div class="card"><h3 style="font-size:20px;margin-bottom:8px">Choisissez le champ de bataille</h3><div class="grid">${MAP_ORDER.map(id => { const m = MAPS[id], ok = mapUnlocked(id); return `<button class="pick ${sel === id ? 'on' : ''} ${ok ? '' : 'lk'}" data-map="${id}" style="background:linear-gradient(${m.sky[0]},${m.sky[1]} 70%,${m.ground.top} 70%,${m.ground.dirt})">${ok ? '' : '<span class="tag">100 pièces</span>'}<h3 style="color:#fff;-webkit-text-stroke:1px #231a33;paint-order:stroke fill">${m.name}</h3><div class="d" style="background:rgba(255,247,232,.85);border-radius:8px;padding:3px 6px">${m.desc}</div></button>`; }).join('')}</div>
      <p class="muted" style="margin:8px 0 0">Duel : le premier à ${DUEL_WINS} manches gagne. Les autres cartes se débloquent en campagne, ou s'achètent.</p></div>
      ${mapUnlocked(sel) ? voteBlock(`Lancer le duel : ${MAPS[sel].name}`, 'duel:' + sel, 'alt') : ''}`;
  } else if (tab === 'camp') {
    const sel = +(G.sel.mission || 1);
    body = `<div class="card"><h3 style="font-size:20px;margin-bottom:8px">Campagne en coopération</h3><div style="display:flex;flex-direction:column;gap:8px">${MISSIONS.map((m, i) => { const n = i + 1, ok = missionUnlocked(n), s = G.camp['m' + n] || 0; return `<button class="mission ${sel === n ? 'on' : ''} ${ok ? '' : 'lk'} ${m.boss ? 'boss' : ''}" data-mi="${n}" ${ok ? '' : 'disabled'}><b class="n">${n}</b><span class="t">${esc(m.name)}<small>${MAPS[m.map].name} · ${m.enemies.length} ennemi${m.enemies.length > 1 ? 's' : ''}${m.boss ? ' · BOSS' : ''}</small></span><span class="s">${ok ? '★'.repeat(s) + '☆'.repeat(3 - s) : 'verrouillée'}</span></button>`; }).join('')}</div>
      ${MISSIONS[sel - 1].tip ? `<p style="margin:10px 0 0"><b>Mission ${sel}</b> : ${MISSIONS[sel - 1].tip}</p>` : ''}
      <p class="muted" style="margin:6px 0 0">Étoiles : victoire, aucun char perdu, victoire rapide.</p></div>
      ${missionUnlocked(sel) ? voteBlock(`Lancer la mission ${sel}`, 'camp:' + sel, 'alt') : ''}`;
  } else body = garageHtml(P, { otherPick: O.pick, otherName: nameOf(other()) });
  $('#menu').innerHTML = `
    <div class="tabs"><button class="tab ${tab === 'duel' ? 'on' : ''}" data-tab="duel">Duel</button><button class="tab ${tab === 'camp' ? 'on' : ''}" data-tab="camp">Campagne</button><button class="tab ${tab === 'garage' ? 'on' : ''}" data-tab="garage">Garage</button></div>
    <div class="card" style="padding:10px 14px"><div class="row" style="align-items:center"><span><b>${esc(nameOf(G.slot))}</b> · ${TANKS[P.pick].name}</span><span style="text-align:right"><b>${esc(nameOf(other()))}</b> · ${TANKS[O.pick].name}</span></div></div>
    ${body}
    <a class="btn ghost" href="../" style="text-decoration:none">Retour aux jeux</a>`;
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { G.tab = b.dataset.tab; sfx('tap'); renderMenu(); });
  document.querySelectorAll('[data-map]').forEach(b => b.onclick = () => { const id = b.dataset.map; if (!mapUnlocked(id)) return buyMap(id); G.net.update('sel', { map: id }); sfx('tap'); });
  document.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => { G.net.update('sel', { mission: +b.dataset.mi }); sfx('tap'); });
  bindGarage(P, { pickTank: id => G.net.update('prog/s' + G.slot, { pick: id }), pickColor: id => G.net.update('prog/s' + G.slot, { color: id }), buy });
  bindVotes();
}

async function buy(kind, id, price, name) {
  if (!confirmBuy(name, price)) return;
  const r = await G.net.txn('prog/s' + G.slot, cur => {
    cur = cur || {}; const coins = cur.coins || 0;
    if (coins < price) return undefined;
    cur.coins = coins - price; cur[kind] = Object.assign({}, cur[kind] || {}, { [id]: 1 });
    if (kind === 'tanks') cur.pick = id; if (kind === 'colors') cur.color = id;
    return cur;
  });
  if (r.committed) { sfx('coin'); toast(`Débloqué : ${name} !`); } else toast(`Pas assez de pièces (il en faut ${price}).`);
}
async function buyMap(id) {
  const price = 100;
  if (!confirmBuy(MAPS[id].name, price)) return;
  const r = await G.net.txn('prog/s' + G.slot, cur => { cur = cur || {}; if ((cur.coins || 0) < price) return undefined; cur.coins -= price; return cur; });
  if (r.committed) { await G.net.update('maps', { [id]: 1 }); sfx('coin'); toast(`Carte débloquée : ${MAPS[id].name}`); } else toast('Pas assez de pièces (100).');
}
let lastBuyAsk = 0;
function confirmBuy(name, price) {
  // double tap pour confirmer (pas de boîte de dialogue système)
  const now = Date.now();
  if (now - lastBuyAsk < 2500 && confirmBuy.last === name) { lastBuyAsk = 0; return true; }
  lastBuyAsk = now; confirmBuy.last = name;
  toast(`Touche encore pour acheter ${name} (${price} pièces)`);
  return false;
}

function renderEnd() {
  show('s-end');
  const ph = G.phase;
  const meA = G.slot === 0 ? 'A' : (ph.mode === 'duel' ? 'B' : 'A');
  let title, sub = '';
  if (ph.mode === 'duel') { const w = ph.winner === 'A' ? 0 : 1; title = `${esc(nameOf(w))} gagne le duel !`; sub = `${ph.wins.A} – ${ph.wins.B} · ${MAPS[ph.map].name}`; }
  else { title = ph.winner === 'A' ? 'Mission accomplie !' : 'Défaite…'; sub = `Mission ${ph.mission} · ${esc(MISSIONS[ph.mission - 1].name)}`; }
  $('#end').innerHTML = `
    <div class="card center"><h2 style="font-size:34px">${title}</h2><p class="muted" style="margin:6px 0">${sub}</p>
      ${ph.mode === 'camp' && ph.winner === 'A' ? `<div style="font-size:44px;color:#c9930a">${'★'.repeat(ph.stars)}${'☆'.repeat(3 - ph.stars)}</div>` : ''}
      <div class="row" style="margin-top:8px">${[0, 1].map(sl => `<div><b>${esc(nameOf(sl))}</b><br><span class="coins">+${ph.coins['s' + sl] || 0}</span> pièces<br><span class="muted">${ph.dmg['p' + sl] || 0} dégâts infligés</span></div>`).join('')}</div></div>
    ${voteBlock(ph.mode === 'duel' ? 'Revanche !' : (ph.winner === 'A' && ph.mission < MISSIONS.length ? 'Mission suivante' : 'Recommencer'), 'again', 'alt')}
    ${voteBlock('Retour au garage', 'menu', 'ghost')}`;
  bindVotes();
}

// ---------- hôte : flux de la partie ----------
async function setPhase(name, extra = {}) { await G.net.set('phase', Object.assign({ name, n: (G.phase ? G.phase.n : 0) + 1 }, extra)); }
async function hostCheckVotes() {
  if (!G.isHost || !G.phase) return;
  const n = G.phase.n, a = G.votes.s0, b = G.votes.s1;
  if (!a || !b || a.n !== n || b.n !== n || a.c !== b.c || G.advancedN === n) return;
  G.advancedN = n;
  const c = a.c, ph = G.phase;
  if (ph.name === 'lobby') return setPhase('menu');
  if (ph.name === 'menu') { const [mode, arg] = c.split(':'); return startMatch(mode, mode === 'camp' ? +arg : arg); }
  if (ph.name === 'end') {
    if (c === 'menu') return setPhase('menu');
    if (ph.mode === 'duel') return startMatch('duel', ph.map);
    const next = ph.winner === 'A' && ph.mission < MISSIONS.length ? ph.mission + 1 : ph.mission;
    await G.net.update('sel', { mission: next });
    return startMatch('camp', next);
  }
}

function buildRound(m) {
  const seed = Math.floor(Math.random() * 1e9);
  const P0 = myProg(0), P1 = myProg(1);
  let xs = [], enemies = [];
  if (m.mode === 'duel') { const left = 0.1 + Math.random() * 0.14, right = 0.76 + Math.random() * 0.14; xs = m.round % 2 ? [left, right] : [right, left]; }
  else { const mi = MISSIONS[m.mission - 1]; xs = mi.players.slice(); enemies = mi.enemies; }
  const terrain = genTerrain(m.map, seed, xs.concat(enemies.map(e => e[1])));
  const T = new Terrain(terrain);
  const pool = new Set(Object.keys(WEAPONS).filter(k => WEAPONS[k].base && k !== 'obus'));
  [P0, P1].forEach(P => Object.keys(P.weapons).forEach(k => pool.add(k)));
  const tanks = {};
  [P0, P1].forEach((P, i) => {
    const t = TANKS[P.pick] ? P.pick : 'tortue', x = xs[i] * WW;
    const inv = Object.assign({}, TANKS[t].kit);
    const extra = Object.keys(P.weapons);
    if (extra.length) { const w = extra[Math.floor(Math.random() * extra.length)]; inv[w] = (inv[w] || 0) + 1; }
    tanks['p' + i] = { id: 'p' + i, team: m.mode === 'duel' ? (i ? 'B' : 'A') : 'A', type: t, color: P.color, name: nameOf(i), x, y: T.groundBelow(x, 0) ?? WH * 0.6, hp: TANKS[t].hp, max: TANKS[t].hp, alive: true, shield: 0, inv };
  });
  enemies.forEach(([type, fx], i) => { const x = fx * WW; tanks['e' + i] = { id: 'e' + i, team: 'B', type, name: ENEMIES[type].name, x, y: T.groundBelow(x, 0) ?? WH * 0.6, hp: ENEMIES[type].hp, max: ENEMIES[type].hp, alive: true, shield: 0, ai: 1, inv: Object.assign({}, ENEMIES[type].inv || {}), ar: ENEMIES[type].ar || 0 }; });
  const order = m.mode === 'duel' ? (m.round % 2 ? ['p0', 'p1'] : ['p1', 'p0']) : ['p0', 'p1', ...enemies.map((_, i) => 'e' + i)];
  const state = { map: m.map, tanks, mines: [], fires: [], crates: [], wind: Math.round((Math.random() * 2 - 1) * 10) / 10, order, active: order[0], k: 0, turnCount: 0, cratePool: [...pool], dmgBy: {}, deadline: G.net.now() + TURN_MS + 4000 };
  return { terrain, state };
}
async function startMatch(mode, arg) {
  const m = { id: Date.now().toString(36), mode, round: 1, wins: { A: 0, B: 0 }, dmg: {} };
  if (mode === 'duel') m.map = arg; else { m.mission = arg; m.map = MISSIONS[arg - 1].map; }
  const { terrain, state } = buildRound(m);
  await G.net.set('match', Object.assign(m, { terrain, state, claim: 0, rid: m.id + '-1' }));
  await setPhase('match', { mid: m.id, mode });
}

function hostTick() {
  const b = G.battle;
  if (!G.isHost || !b || !b.state || b.playing || b.state.over || b.busy) return;
  const st = b.state, act = st.tanks[st.active];
  if (!act) return;
  if (act.ai) { if (!b.aiPending) { b.aiPending = true; setTimeout(() => { b.aiPending = false; b.doAI(); }, 700); } return; }
  if (G.solo) return;
  if (G.net.now() > (st.deadline || 0) + 1200) b.commit({ type: 'skip', by: st.active });
}

async function hostRoundOver(b) {
  if (G.solo) return soloRoundOver(b);
  if (b.roundHandled === b.rid) return;
  b.roundHandled = b.rid;
  const st = b.state, m = await G.net.get('match');
  if (!m) return;
  const dmg = Object.assign({}, m.dmg || {});
  for (const [k, v] of Object.entries(st.dmgBy || {})) dmg[k] = (dmg[k] || 0) + v;
  const wins = Object.assign({ A: 0, B: 0 }, m.wins);
  if (st.winner === 'A' || st.winner === 'B') wins[st.winner]++;
  await G.net.update('match', { wins, dmg, roundEnd: { rid: b.rid, winner: st.winner, wins } });
  setTimeout(async () => {
    const done = m.mode === 'camp' || wins.A >= DUEL_WINS || wins.B >= DUEL_WINS;
    if (!done) {
      const m2 = Object.assign({}, m, { wins, dmg, round: m.round + 1 });
      const { terrain, state } = buildRound(m2);
      await G.net.set('match', Object.assign(m2, { terrain, state, claim: 0, ops: null, turn: null, aim: null, roundEnd: null, rid: m.id + '-' + m2.round }));
      return;
    }
    // récompenses
    const coins = { s0: 0, s1: 0 };
    let stars = 0;
    const winner = m.mode === 'duel' ? (wins.A > wins.B ? 'A' : 'B') : st.winner;
    if (m.mode === 'duel') { coins.s0 = (winner === 'A' ? 60 : 30) + Math.round((dmg.p0 || 0) / 4); coins.s1 = (winner === 'B' ? 60 : 30) + Math.round((dmg.p1 || 0) / 4); }
    else if (winner === 'A') {
      const lost = ['p0', 'p1'].some(id => !st.tanks[id].alive);
      const par = MISSIONS[m.mission - 1].enemies.length * 3 + 6;
      stars = 1 + (lost ? 0 : 1) + (st.turnCount <= par * 2 ? 1 : 0);
      const first = !(G.camp['m' + m.mission] > 0);
      const c = 40 + stars * 15 + (first ? 50 : 0);
      coins.s0 = coins.s1 = c;
      await G.net.update('camp', { ['m' + m.mission]: Math.max(stars, G.camp['m' + m.mission] || 0) });
    } else coins.s0 = coins.s1 = 15;
    for (const sl of [0, 1]) await G.net.txn('prog/s' + sl, cur => { cur = cur || {}; cur.coins = (cur.coins || 0) + coins['s' + sl]; cur.played = (cur.played || 0) + 1; if (m.mode === 'duel' && ((winner === 'A' && sl === 0) || (winner === 'B' && sl === 1))) cur.wins = (cur.wins || 0) + 1; return cur; });
    await setPhase('end', { mode: m.mode, winner, wins, map: m.map, mission: m.mission || null, coins, dmg, stars });
  }, 3600);
}

// ---------- garage (commun au jeu à deux et au solo) ----------
function garageHtml(P, o = {}) {
  return `<div class="card"><div class="row" style="align-items:center"><h3 style="font-size:20px;flex:2">Ton char</h3><span class="coins" style="text-align:right">${P.coins} pièces</span></div>
      <div class="grid" style="margin-top:8px" id="tanks">${Object.entries(TANKS).map(([id, t]) => { const own = P.tanks[id]; return `<button class="pick ${P.pick === id ? 'on' : ''} ${own ? '' : 'lk'}" data-tank="${id}">${own ? (o.otherPick === id ? `<span class="tag">${esc(o.otherName)}</span>` : '') : `<span class="tag">${t.price} pièces</span>`}<span data-thumb="${id}"></span><h3>${t.name}</h3><div class="d">${t.desc}</div>
        <div class="stat">Vie<i><b style="width:${t.hp / 1.4}%"></b></i></div><div class="stat">Saut<i><b style="width:${t.jump / 1.45 * 100}%"></b></i></div><div class="stat">Visée<i><b style="width:${t.preview / 0.85 * 100}%"></b></i></div>
        <div class="d">Départ : ${Object.entries(t.kit).map(([w, n]) => `${WEAPONS[w].name} ×${n}`).join(', ')}</div></button>`; }).join('')}</div></div>
      <div class="card"><h3 style="font-size:20px;margin-bottom:8px">Couleur</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${Object.entries(COLORS).map(([id, cl]) => { const own = P.colors[id]; return `<button class="pick ${P.color === id ? 'on' : ''} ${own ? '' : 'lk'}" data-color="${id}" style="align-items:center"><span style="width:34px;height:34px;border-radius:50%;background:${cl.body};border:3px solid #231a33"></span><span class="d" style="text-align:center">${cl.name}${own ? '' : `<br><b>${cl.price} p.</b>`}</span></button>`; }).join('')}</div></div>
      <div class="card"><h3 style="font-size:20px;margin-bottom:4px">Armurerie</h3><p class="muted" style="margin:0 0 8px">${o.weaponsNote || 'Une arme débloquée peut tomber dans les caisses, et tu en emportes une au hasard au début de chaque manche.'}</p><div class="grid">${Object.entries(WEAPONS).map(([id, w]) => { const own = w.base || P.weapons[id]; return `<button class="pick ${own ? '' : 'lk'}" data-weapon="${id}" ${own ? 'disabled' : ''}>${own ? '<span class="tag" style="background:#4a9e2e">OK</span>' : `<span class="tag">${w.price} p.</span>`}<h3>${w.name}</h3><div class="d">${w.desc}</div></button>`; }).join('')}</div></div>`;
}
function bindGarage(P, h) {
  document.querySelectorAll('.screen.on [data-thumb]').forEach(s => s.replaceWith(tankThumb(s.dataset.thumb, P.color, 150, 60)));
  document.querySelectorAll('.screen.on [data-tank]').forEach(b => b.onclick = () => { const id = b.dataset.tank; if (P.tanks[id]) { h.pickTank(id); sfx('tap'); } else h.buy('tanks', id, TANKS[id].price, TANKS[id].name); });
  document.querySelectorAll('.screen.on [data-color]').forEach(b => b.onclick = () => { const id = b.dataset.color; if (P.colors[id]) { h.pickColor(id); sfx('tap'); } else h.buy('colors', id, COLORS[id].price, COLORS[id].name); });
  document.querySelectorAll('.screen.on [data-weapon]').forEach(b => b.onclick = () => { const id = b.dataset.weapon; h.buy('weapons', id, WEAPONS[id].price, WEAPONS[id].name); });
}

// ---------- IA en arrière-plan ----------
let _aiw = null, aiTag = 0, aiFallback = null;
function aiWorker() {
  if (_aiw === false) return null;
  if (_aiw) return _aiw;
  try {
    _aiw = new Worker(new URL('./aiworker.js?v=1796911551', import.meta.url), { type: 'module' });
    _aiw.addEventListener('error', e => { console.warn('IA : calcul sur le fil principal', e.message || ''); _aiw = false; if (aiFallback) aiFallback(); });
  } catch (e) { _aiw = false; }
  return _aiw || null;
}

// ---------- campagne solo ----------
function loadSolo() { try { return Object.assign(defaultSave(), JSON.parse(store('chars.solo') || 'null') || {}); } catch (e) { return defaultSave(); } }
function saveSolo() { store('chars.solo', JSON.stringify(G.save)); }
function soloProg() {
  const s = G.save;
  return { coins: s.coins, tanks: Object.assign({}, ...START_UNLOCKED.tanks.map(k => ({ [k]: 1 })), s.tanks), colors: Object.assign({}, ...START_UNLOCKED.colors.map(k => ({ [k]: 1 })), s.colors), weapons: s.weapons || {}, pick: s.pick, color: s.color };
}
const lvStars = n => G.save.lv[n] || 0;
const lvOpen = n => n === 1 || lvStars(n - 1) > 0;
const chapOpen = c => c === 0 || lvStars(c * 10) > 0;
function firstOpenLevel() { for (let n = 1; n <= LEVELS; n++) if (!lvStars(n)) return n; return LEVELS; }

function startSolo() {
  unlockAudio(); keepAwake();
  const name = (($('#name').value || '').trim().slice(0, 14)) || 'Toi';
  if ($('#name').value.trim()) store('chars.name', name);
  if (G.net && !G.solo && G.net.close) { try { G.net.update('players/' + G.pid, { online: false }); } catch (e) {} }
  G.solo = true; G.slot = 0; G.isHost = true; G.net = createMemNet(); G.code = null;
  G.players = { [G.pid]: { name, slot: 0, online: true } };
  G.save = loadSolo();
  if (!G.ssel) G.ssel = firstOpenLevel();
  G.schap = chapterOf(G.ssel);
  if (!G.tickI) G.tickI = setInterval(hostTick, 1000);
  G.phase = { name: 'solo', n: 1 };
  renderSolo();
}

function renderSolo() {
  if (G.battle) { G.battle.stop(); G.battle = null; }
  G.phase = { name: 'solo', n: 1 };
  show('s-solo');
  const P = soloProg(), tab = G.stab;
  const totalStars = Object.values(G.save.lv).reduce((a, b) => a + b, 0);
  let body = '';
  if (tab === 'carte') {
    const c = G.schap ?? 0, ch = CHAPTERS[c];
    const n = G.ssel, L = levelDef(n), st = lvStars(n), open = lvOpen(n);
    body = `<div class="chaps">${CHAPTERS.map((cc, k) => { const ok = chapOpen(k), got = Array.from({ length: 10 }, (_, j) => lvStars(k * 10 + j + 1)).reduce((a, b) => a + b, 0); return `<button class="chap ${k === c ? 'on' : ''} ${ok ? '' : 'lk'}" data-chap="${k}" ${ok ? '' : 'disabled'}><b>${k + 1}</b><span>${ok ? `${got}/30 ★` : 'verrouillé'}</span></button>`; }).join('')}</div>
      <div class="card"><h3 style="font-size:22px">Chapitre ${c + 1} · ${esc(ch.name)}</h3><p class="muted" style="margin:4px 0 10px">${esc(ch.intro)}</p>
        <div class="lvgrid">${Array.from({ length: 10 }, (_, j) => { const m = c * 10 + j + 1, s = lvStars(m), ok = lvOpen(m); return `<button class="lv ${m === n ? 'on' : ''} ${ok ? '' : 'lk'} ${isBoss(m) ? 'boss' : ''}" data-lv="${m}" ${ok ? '' : 'disabled'}><b>${isBoss(m) ? 'BOSS' : m}</b><span>${ok ? '★'.repeat(s) + '☆'.repeat(3 - s) : '🔒'}</span></button>`; }).join('')}</div></div>
      <div class="card"><div class="row" style="align-items:flex-start"><div style="flex:3"><p class="muted" style="margin:0">Niveau ${n} · ${MAPS[L.map].name}</p><h3 style="font-size:24px">${esc(L.name)}</h3></div><div style="flex:1;text-align:right;color:#c9930a;font-size:22px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div></div>
        <div class="foes">${L.enemies.map(([t]) => `<div class="foe"><span data-ethumb="${t}"></span><b>${esc(ENEMIES[t].name)}</b><small>${L.hpOf(t)} PV${ENEMIES[t].boss ? ' · boss' : ''}</small></div>`).join('')}</div>
        ${L.mods.length ? `<div class="mods">${L.mods.map(m => `<span class="mod"><b>${MODS[m].name}</b> ${MODS[m].desc}</span>`).join('')}</div>` : ''}
        <p style="margin:8px 0 0;font-size:14px"><b>Étoiles</b> : ★ gagner · ★ finir avec au moins la moitié de ta vie · ★ gagner en ${L.par} tours maximum.</p>
        <p class="muted" style="margin:4px 0 0">Adresse des ennemis : ${skillWord(L.sk)} · ${TANKS[P.pick].name}${Object.values(G.save.up).some(v => v) ? ' amélioré' : ''}</p></div>
      ${open ? `<button class="btn alt" id="s-play">Jouer le niveau ${n}</button>` : ''}`;
  } else if (tab === 'atelier') {
    body = `<div class="card"><div class="row" style="align-items:center"><h3 style="font-size:22px;flex:2">L’atelier</h3><span class="coins" style="text-align:right">${P.coins} pièces</span></div><p class="muted" style="margin:4px 0 10px">Les améliorations valent pour tous tes chars, en solo uniquement. Touche deux fois pour acheter.</p>
      <div class="grid">${Object.entries(UPGRADES).map(([id, u]) => { const l = G.save.up[id] || 0, max = l >= UP_MAX; return `<button class="pick up ${max ? 'on' : ''}" data-up="${id}" ${max ? 'disabled' : ''}><h3>${u.name}</h3><div class="d">${u.desc}</div><div class="pips">${Array.from({ length: UP_MAX }, (_, k) => `<i class="${k < l ? 'f' : ''}"></i>`).join('')}</div><span class="d"><b>${max ? 'Niveau maximum' : `Niveau ${l + 1} : ${u.costs[l]} pièces`}</b></span></button>`; }).join('')}</div></div>`;
  } else {
    body = garageHtml(P, { weaponsNote: 'Une arme débloquée peut tomber dans les caisses, et la Soute de l’atelier en emporte au départ.' });
  }
  $('#solo').innerHTML = `
    <div class="card" style="padding:10px 14px"><div class="row" style="align-items:center"><h2 style="font-size:24px;flex:2">Campagne solo</h2><span style="text-align:right;flex:2"><span class="coins">${P.coins} pièces</span> · <b>${totalStars}/300 ★</b></span></div></div>
    <div class="tabs"><button class="tab ${tab === 'carte' ? 'on' : ''}" data-stab="carte">Niveaux</button><button class="tab ${tab === 'atelier' ? 'on' : ''}" data-stab="atelier">Atelier</button><button class="tab ${tab === 'garage' ? 'on' : ''}" data-stab="garage">Garage</button></div>
    ${body}
    <button class="btn ghost" id="s-back">Retour à l’accueil</button>`;
  document.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { G.stab = b.dataset.stab; sfx('tap'); renderSolo(); });
  document.querySelectorAll('[data-chap]').forEach(b => b.onclick = () => { const k = +b.dataset.chap; G.schap = k; let m = k * 10 + 1; for (let j = 1; j <= 10; j++) { const q = k * 10 + j; if (lvOpen(q)) m = q; if (lvOpen(q) && !lvStars(q)) { m = q; break; } } G.ssel = m; sfx('tap'); renderSolo(); });
  document.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { G.ssel = +b.dataset.lv; sfx('tap'); renderSolo(); });
  document.querySelectorAll('[data-ethumb]').forEach(s => s.replaceWith(tankThumb(s.dataset.ethumb, 'bleu', 96, 44, 150)));
  document.querySelectorAll('[data-up]').forEach(b => b.onclick = () => buyUpgrade(b.dataset.up));
  const pl = $('#s-play'); if (pl) pl.onclick = () => soloStart(G.ssel);
  $('#s-back').onclick = () => { G.solo = false; G.phase = null; show('s-home'); sfx('tap'); };
  if (tab === 'garage') bindGarage(P, { pickTank: id => { G.save.pick = id; saveSolo(); renderSolo(); }, pickColor: id => { G.save.color = id; saveSolo(); renderSolo(); }, buy: soloBuy });
  const on = document.querySelector('.chap.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function skillWord(sk) { return sk < 0.45 ? 'débutante' : sk < 0.58 ? 'correcte' : sk < 0.7 ? 'redoutable' : sk < 0.8 ? 'experte' : 'diabolique'; }
function soloBuy(kind, id, price, name) {
  if (!confirmBuy(name, price)) return;
  if (G.save.coins < price) return toast(`Pas assez de pièces (il en faut ${price}).`);
  G.save.coins -= price; G.save[kind] = Object.assign({}, G.save[kind], { [id]: 1 });
  if (kind === 'tanks') G.save.pick = id; if (kind === 'colors') G.save.color = id;
  saveSolo(); sfx('coin'); toast(`Débloqué : ${name} !`); renderSolo();
}
function buyUpgrade(id) {
  const l = G.save.up[id] || 0; if (l >= UP_MAX) return;
  const u = UPGRADES[id], price = u.costs[l];
  if (!confirmBuy(`${u.name} niveau ${l + 1}`, price)) return;
  if (G.save.coins < price) return toast(`Pas assez de pièces (il en faut ${price}).`);
  G.save.coins -= price; G.save.up = Object.assign({}, G.save.up, { [id]: l + 1 });
  saveSolo(); sfx('coin'); toast(`${u.name} : niveau ${l + 1} !`); renderSolo();
}

async function soloStart(n) {
  if (G.battle) { G.battle.stop(); G.battle = null; }
  const name = nameOf(0);
  const seed = Math.floor(Math.random() * 1e9);
  const { terrain, state } = buildSolo(n, G.save, name, seed);
  const id = Date.now().toString(36);
  G.ssel = n; G.schap = chapterOf(n);
  await G.net.set('match', { id, mode: 'solo', level: n, round: 1, wins: { A: 0, B: 0 }, dmg: {}, terrain, state, claim: 0, rid: id + '-1' });
  G.phase = { name: 'match', n: 1, mid: id, mode: 'solo' };
  startBattle();
}

function soloRoundOver(b) {
  if (b.roundHandled === b.rid) return;
  b.roundHandled = b.rid;
  const st = b.state, n = b.level, L = levelDef(n);
  const won = st.winner === 'A';
  const sr = starsFor(L, st);
  const prev = lvStars(n);
  const coins = rewardFor(n, sr.stars, prev, won, (st.dmgBy || {}).p0);
  G.save.coins += coins;
  if (won) G.save.lv = Object.assign({}, G.save.lv, { [n]: Math.max(prev, sr.stars) });
  G.save.played = (G.save.played || 0) + 1;
  saveSolo();
  b.roundEnd = { rid: b.rid, winner: st.winner }; b.renderOverlay();
  const res = { n, won, stars: sr.stars, s2: sr.s2, s3: sr.s3, coins, prev, turns: (st.tb || {}).p0 || 0, par: L.par };
  setTimeout(() => { if (G.battle === b) { b.stop(); G.battle = null; } renderSoloEnd(res); }, 2800);
}
function renderSoloEnd(r) {
  G.phase = { name: 'solo', n: 1 };
  show('s-end');
  const L = levelDef(r.n);
  const newChap = r.won && isBoss(r.n) && !r.prev && r.n < LEVELS;
  const finale = r.won && r.n === LEVELS;
  $('#end').innerHTML = `
    <div class="card center"><p class="muted" style="margin:0">Niveau ${r.n} · ${esc(L.name)}</p>
      <h2 style="font-size:36px">${finale ? 'Le Roi Ronchon est vaincu !' : r.won ? 'Victoire !' : 'Défaite…'}</h2>
      ${r.won ? `<div style="font-size:44px;color:#c9930a">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>` : '<p style="margin:6px 0">Améliore ton char à l’atelier, ou change d’arme, et retente ta chance !</p>'}
      <div class="obj"><span class="${r.won ? 'ok' : ''}">★ Gagner</span><span class="${r.s2 ? 'ok' : ''}">★ Finir avec la moitié de ta vie</span><span class="${r.s3 ? 'ok' : ''}">★ En ${r.par} tours max (${r.turns})</span></div>
      <p style="margin:8px 0 0"><span class="coins">+${r.coins}</span> pièces · total ${G.save.coins}</p>
      ${newChap ? `<p style="margin:8px 0 0"><b>Chapitre ${chapterOf(r.n) + 2} débloqué : ${esc(CHAPTERS[chapterOf(r.n) + 1].name)} !</b></p>` : ''}
      ${finale ? '<p style="margin:8px 0 0"><b>Campagne terminée. Il reste des étoiles à aller chercher…</b></p>' : ''}</div>
    ${r.won && r.n < LEVELS ? '<button class="btn alt" id="e-next">Niveau suivant</button>' : ''}
    <button class="btn ${r.won ? 'sun' : 'alt'}" id="e-retry">Rejouer ce niveau</button>
    <button class="btn ghost" id="e-map">Retour aux niveaux</button>`;
  const nx = $('#e-next'); if (nx) nx.onclick = () => soloStart(r.n + 1);
  $('#e-retry').onclick = () => soloStart(r.n);
  $('#e-map').onclick = () => { if (r.won && r.n < LEVELS) G.ssel = r.n + 1; G.schap = chapterOf(G.ssel); G.stab = 'carte'; renderSolo(); };
  sfx(r.won ? 'win' : 'fail');
}
function openPause() {
  const b = G.battle; if (!b || !G.solo) return;
  b.paused = true;
  $('#pmenu').innerHTML = `<div class="dpanel" style="max-width:380px;display:flex;flex-direction:column;gap:10px"><h3 style="font-size:24px;text-align:center">Pause</h3><button class="btn alt" id="pm-go">Reprendre</button><button class="btn sun" id="pm-retry">Recommencer le niveau</button><button class="btn" id="pm-quit">Abandonner</button></div>`;
  $('#pmenu').hidden = false;
  $('#pm-go').onclick = () => { $('#pmenu').hidden = true; b.paused = false; };
  $('#pm-retry').onclick = () => { $('#pmenu').hidden = true; soloStart(b.level); };
  $('#pm-quit').onclick = () => { $('#pmenu').hidden = true; G.stab = 'carte'; renderSolo(); };
}

// ---------- la bataille ----------
function startBattle() { show('s-game'); G.battle = new Battle(); }

class Battle {
  constructor() {
    this.cv = $('#cv'); this.c = this.cv.getContext('2d');
    this.mode = 'shoot'; this.weapon = 'obus'; this.item = null; this.aim = { a: 45, p: 0.6 };
    this.fx = []; this.texts = []; this.shake = 0; this.t = 0;
    this.playing = null; this.rid = null; this.state = null;
    this.h = { r: () => this.resize(), d: e => this.down(e), m: e => this.move(e), u: e => this.up(e) };
    window.addEventListener('resize', this.h.r);
    this.cv.addEventListener('pointerdown', this.h.d);
    window.addEventListener('pointermove', this.h.m);
    window.addEventListener('pointerup', this.h.u);
    this.bindCtrl();
    this.resize();
    const net = G.net;
    this.unsub = [
      net.on('match/rid', v => { if (v && v !== this.rid) this.loadRound(v); }),
      net.on('match/turn', v => { if (v && this.rid && v.rid === this.rid) this.onTurn(v); }),
      net.on('match/aim', v => { this.remoteAim = v; }),
      net.on('match/roundEnd', v => { this.roundEnd = v && v.rid === this.rid ? v : null; this.renderOverlay(); }),
      net.on('match/wins', v => { this.wins = v || { A: 0, B: 0 }; this.renderHud(); })
    ];
    this.lt = performance.now();
    this.raf = requestAnimationFrame(() => this.loop());
  }

  async loadRound(rid) {
    this.rid = rid; this.loading = true;
    const m = await G.net.get('match');
    if (!m || m.rid !== rid) { this.loading = false; return; }
    this.matchMode = m.mode; this.mission = m.mission; this.level = m.level; this.wins = m.wins || { A: 0, B: 0 };
    const def = m.terrain; def.heights = Array.isArray(def.heights) ? def.heights : Object.values(def.heights); def.shapes = def.shapes ? Object.values(def.shapes) : [];
    this.def = def;
    this.ter = new Terrain(def);
    this.view = new A.TerrainView(def, this.scale * Math.min(2, window.devicePixelRatio || 1));
    const ops = m.ops ? Object.entries(m.ops).sort((a, b) => +a[0] - +b[0]) : [];
    for (const [, list] of ops) for (const op of Object.values(list)) { this.ter.apply(op); this.view.apply(op); }
    this.state = norm(m.state);
    this.disp = JSON.parse(JSON.stringify(this.state));
    this.playing = null; this.fx = []; this.texts = []; this.roundEnd = m.roundEnd && m.roundEnd.rid === rid ? m.roundEnd : null;
    this.sky = null; this.loading = false;
    this.mode = 'shoot'; this.weapon = 'obus'; this.item = null;
    const me = this.state.tanks[myId()];
    if (me) this.aim = { a: me.x < WW / 2 ? 45 : 135, p: 0.6 };
    this.renderHud(); this.renderOverlay();
    if (m.turn && m.turn.rid === rid && m.turn.k > this.state.k) this.onTurn(m.turn);
    if (this.state.over && G.isHost) hostRoundOver(this);
    if (G.solo && !this.introShown) { this.introShown = true; this.showIntro(); }
  }

  onTurn(turn) {
    if (!this.state || turn.k <= this.state.k || (this.playing && this.playing.turn.k >= turn.k)) return;
    if (turn.k !== this.state.k + 1) { this.loadRound(this.rid); return; }
    const tl = turn.res.tl;
    tl.tracks = tl.tracks ? Object.values(tl.tracks).map(tr => (tr.pts = Object.values(tr.pts || {}), tr)) : [];
    tl.ev = tl.ev ? Object.values(tl.ev) : [];
    this.disp = JSON.parse(JSON.stringify(this.state));
    this.playing = { turn, f: 0, ei: 0, len: tl.len || 1 };
    this.closeDrawer();
    this.renderHud();
  }

  finishPlayback() {
    const turn = this.playing.turn;
    // appliquer les opérations de terrain non encore jouées
    const tl = turn.res.tl;
    while (this.playing.ei < tl.ev.length) this.applyEv(tl.ev[this.playing.ei++]);
    this.state = norm(turn.res.after);
    this.disp = JSON.parse(JSON.stringify(this.state));
    this.playing = null;
    if (this.state.active === myId() && !this.state.over) { sfx('ding'); buzz(60); const me = this.state.tanks[myId()]; if (this.weapon !== 'obus' && !(me.inv && me.inv[this.weapon] > 0)) this.weapon = 'obus'; this.item = null; }
    this.renderHud();
    if (this.state.over) { sfx(this.state.winner === 'draw' ? 'fail' : 'win'); if (G.isHost) hostRoundOver(this); }
  }

  applyEv(e) {
    const d = this.disp, W = this.scale;
    const tk = id => d.tanks[id];
    switch (e.e) {
      case 'op': this.ter.apply(e.op); this.view.apply(e.op); break;
      case 'boom': this.fx.push({ k: 'boom', x: e.x, y: e.y, r: e.r, t: 0 }); for (let i = 0; i < (e.big ? 26 : 14); i++) this.fx.push({ k: 'p', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 380, t: 0.7 + Math.random() * 0.4, col: Math.random() < 0.5 ? '#ff9f1c' : '#5a4a3a' }); this.shake = Math.max(this.shake, e.big ? 0.5 : 0.3); sfx(e.big ? 'big' : 'hit'); buzz(e.big ? 120 : 50); break;
      case 'dmg': if (tk(e.id)) tk(e.id).hp = e.hp; this.texts.push({ s: '-' + e.v, x: e.x, y: e.y, t: 1.3, col: '#ff5d5d' }); if (tk(e.id)) tk(e.id).hit = 0.3; break;
      case 'die': if (tk(e.id)) { tk(e.id).alive = false; tk(e.id).hp = 0; } this.texts.push({ s: 'K.O. !', x: e.x, y: e.y - 40, t: 2, col: '#fff', big: 1 }); sfx('fail'); break;
      case 'heal': if (tk(e.id)) { this.texts.push({ s: '+' + Math.max(0, e.hp - tk(e.id).hp), x: tk(e.id).x, y: tk(e.id).y - 40, t: 1.3, col: '#7ed957' }); tk(e.id).hp = e.hp; } sfx('coin'); break;
      case 'shield': if (tk(e.id)) tk(e.id).shield = e.v; break;
      case 'pos': case 'tp': if (tk(e.id)) { tk(e.id).x = e.x; tk(e.id).y = e.y; tk(e.id).setF = e.f; } if (e.e === 'tp') { this.fx.push({ k: 'ring', x: e.x, y: e.y - 12, t: 0, col: '#6ef2ff' }); sfx('pop'); } break;
      case 'mine': d.mines.push(e.mine); break;
      case 'mineGone': d.mines = d.mines.filter(m => m.id !== e.id); break;
      case 'fire': d.fires.push(e.fire); break;
      case 'fireGone': d.fires = d.fires.filter(f => f.id !== e.id); break;
      case 'crateLand': d.crates.push({ id: e.id, x: e.x, y: e.y }); break;
      case 'crateGone': d.crates = d.crates.filter(c => c.id !== e.id); if (e.by) { const nm = e.what === 'heal' ? 'Soin +25' : (WEAPONS[e.what] ? WEAPONS[e.what].name : ''); this.texts.push({ s: nm, x: e.x, y: e.y - 30, t: 1.8, col: '#ffd23f' }); sfx('coin'); } break;
      case 'beam': this.fx.push({ k: 'beam', x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, t: 0 }); sfx('shoot'); break;
      case 'hole': this.fx.push({ k: 'hole', x: e.x, y: e.y, t: 0 }); break;
      case 'flare': this.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, col: '#ff3b3b' }); this.texts.push({ s: 'Bombardement !', x: e.x, y: e.y - 40, t: 1.4, col: '#fff' }); break;
      case 'fall': this.texts.push({ s: MAPS[this.state.map].void ? 'Adieu !' : 'Plouf !', x: e.x, y: Math.min(e.y, WH - 40), t: 1.6, col: '#fff' }); break;
      case 'sizzle': this.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, col: '#ffb347' }); sfx('fire'); break;
      case 'shot': sfx('shoot'); if (tk(e.id)) tk(e.id).a = e.a; break;
      case 'txt': this.texts.push({ s: e.s, x: e.x, y: e.y, t: 2, col: '#fff', big: 1 }); break;
      case 'jump': sfx('pump'); break;
      case 'bump': sfx('tap'); break;
      case 'drill': sfx('pump'); break;
      case 'wall': sfx('pop'); break;
      case 'crate': this.texts.push({ s: 'Caisse !', x: e.x, y: 60, t: 1.4, col: '#ffd23f' }); break;
    }
  }

  // ---- actions ----
  isMyTurn() { return this.state && !this.playing && !this.state.over && this.state.active === myId() && !this.busy && this.state.tanks[myId()] && this.state.tanks[myId()].alive; }
  async commit(action) {
    if (this.busy || !this.state || this.playing) return;
    this.busy = true;
    try {
      const seed = Math.floor(Math.random() * 1e9);
      const res = simulateTurn(this.state, this.ter, action, seed);
      res.after.deadline = G.net.now() + TURN_MS + Math.round(res.tl.len * 33);
      const k = res.after.k;
      const cl = await G.net.txn('match/claim', cur => ((cur || 0) >= k ? undefined : k));
      if (!cl.committed) return;
      const upd = { turn: { rid: this.rid, k, by: action.by, action: clean(action), res: { tl: res.tl, after: res.after } }, state: res.after, aim: null };
      if (res.ops.length) upd['ops/' + k] = res.ops;
      await G.net.update('match', clean(upd));
    } catch (e) { console.error(e); toast('Erreur de synchronisation, on réessaie.'); }
    finally { this.busy = false; }
  }
  fire() {
    if (!this.isMyTurn()) return;
    unlockAudio();
    const a = { type: this.mode === 'jump' ? 'jump' : 'shoot', by: myId(), a: Math.round(this.aim.a * 10) / 10, p: Math.round(this.aim.p * 1000) / 1000 };
    if (a.type === 'shoot') a.w = this.weapon;
    if (this.item) a.item = this.item;
    this.commit(a);
  }
  doAI() {
    if (!G.isHost || !this.state || this.playing || this.state.over || this.aiBusy || this.paused) return;
    const id = this.state.active, t = this.state.tanks[id];
    if (!t || !t.ai) return;
    const k = this.state.k, seed = Math.floor(Math.random() * 1e9), st = this.state, ter = this.ter;
    this.aiBusy = true;
    const done = action => { this.aiBusy = false; if (!this.dead && this.state && this.state.k === k && !this.playing && this.state.active === id && action) this.commit(action); };
    const local = () => { try { done(planAI(st, ter, id, seed)); } catch (e) { console.error(e); this.aiBusy = false; } };
    const w = aiWorker();
    if (!w) { setTimeout(local, 20); return; }
    const tag = ++aiTag;
    let fin = false;
    const on = e => { if (!e.data || e.data.tag !== tag || fin) return; fin = true; w.removeEventListener('message', on); clearTimeout(to); if (e.data.error) { console.warn(e.data.error); local(); } else done(e.data.action); };
    const to = setTimeout(() => { if (fin) return; fin = true; w.removeEventListener('message', on); local(); }, 5000);
    w.addEventListener('message', on);
    aiFallback = () => { if (fin) return; fin = true; w.removeEventListener('message', on); clearTimeout(to); local(); };
    w.postMessage({ tag, state: st, def: ter.def, mask: ter.m, id, seed });
  }

  // ---- entrées ----
  bindCtrl() {
    $('#m-shoot').onclick = () => { this.mode = 'shoot'; this.renderCtrl(); sfx('tap'); };
    $('#m-jump').onclick = () => { this.mode = 'jump'; this.renderCtrl(); sfx('tap'); };
    $('#fire').onclick = () => this.fire();
    $('#wbtn').onclick = () => this.openDrawer();
    $('#drawer').onclick = e => { if (e.target.id === 'drawer') this.closeDrawer(); };
    document.querySelectorAll('.st2 button').forEach(b => b.onclick = () => {
      const s = b.dataset.s;
      if (s === 'a-') this.aim.a = (this.aim.a + 1) % 360; if (s === 'a+') this.aim.a = (this.aim.a + 359) % 360;
      if (s === 'p-') this.aim.p = clamp(this.aim.p - 0.01, 0.05, 1); if (s === 'p+') this.aim.p = clamp(this.aim.p + 0.01, 0.05, 1);
      this.sendAim(); this.renderCtrl();
    });
  }
  w2s(x, y) { return [this.ox + x * this.scale, this.oy + y * this.scale]; }
  down(e) { if (!this.isMyTurn()) return; this.dragging = true; this.move(e); }
  move(e) {
    if (!this.dragging || !this.isMyTurn()) return;
    const r = this.cv.getBoundingClientRect();
    const me = this.state.tanks[myId()];
    const [tx, ty] = this.w2s(me.x, me.y - 18);
    const dx = e.clientX - r.left - tx, dy = ty - (e.clientY - r.top);
    const dist = Math.hypot(dx, dy);
    if (dist < 8) return;
    this.aim.a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    this.aim.p = clamp(dist / (Math.min(this.W, this.H * 2) * 0.36), 0.05, 1);
    this.sendAim(); this.renderCtrl();
  }
  up() { this.dragging = false; }
  sendAim() {
    const now = performance.now();
    if (now - (this.aimSent || 0) < 140) { clearTimeout(this.aimT); this.aimT = setTimeout(() => this.sendAim(), 150); return; }
    this.aimSent = now;
    G.net.set('match/aim', { k: this.state.k, by: myId(), a: Math.round(this.aim.a), p: Math.round(this.aim.p * 100) / 100, mode: this.mode, w: this.weapon });
  }
  openDrawer() {
    if (!this.isMyTurn()) return;
    const me = this.state.tanks[myId()], inv = me.inv || {};
    const shots = [['obus', '∞']].concat(Object.entries(inv).filter(([w, n]) => n > 0 && WEAPONS[w] && WEAPONS[w].kind === 'shot'));
    const items = Object.entries(inv).filter(([w, n]) => n > 0 && WEAPONS[w] && WEAPONS[w].kind === 'item');
    $('#dpanel').innerHTML = `<div class="row" style="align-items:center"><h3 style="font-size:20px">Arsenal</h3><button class="btn ghost" id="d-close" style="flex:0 0 auto;min-height:36px;width:auto">Fermer</button></div>
      <div class="wgrid">${shots.map(([w, n]) => `<button class="wcell ${this.weapon === w ? 'on' : ''}" data-w="${w}"><canvas width="60" height="60" data-icon="${w}"></canvas><span>${WEAPONS[w].name} ×${n}<small>${WEAPONS[w].desc}</small></span></button>`).join('')}</div>
      ${items.length ? `<h3 style="font-size:17px;margin-top:12px">Bonus à utiliser avant ton action</h3><div class="wgrid">${items.map(([w, n]) => `<button class="wcell ${this.item === w ? 'on' : ''}" data-it="${w}"><canvas width="60" height="60" data-icon="${w}"></canvas><span>${WEAPONS[w].name} ×${n}<small>${WEAPONS[w].desc}</small></span></button>`).join('')}</div>` : ''}`;
    document.querySelectorAll('[data-icon]').forEach(cv => { const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); A.weaponIcon(c, cv.dataset.icon, 15, 15, 24, 0.3); });
    document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { this.weapon = b.dataset.w; this.mode = 'shoot'; this.closeDrawer(); this.renderCtrl(); this.sendAim(); sfx('tap'); });
    document.querySelectorAll('[data-it]').forEach(b => b.onclick = () => { this.item = this.item === b.dataset.it ? null : b.dataset.it; this.openDrawer(); this.renderCtrl(); sfx('tap'); });
    $('#d-close').onclick = () => this.closeDrawer();
    $('#drawer').hidden = false;
  }
  closeDrawer() { $('#drawer').hidden = true; }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = this.cv.getBoundingClientRect();
    this.W = r.width; this.H = r.height;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = Math.min(this.W / WW, this.H / WH);
    const changed = Math.abs((this.scale || 0) - s) > 1e-3;
    this.scale = s; this.ox = (this.W - WW * s) / 2; this.oy = this.H - WH * s;
    this.sky = null;
    if (changed && this.def) { this.view = new A.TerrainView(this.def, s * dpr); this.view.scaleOut = s; this.loadRoundTerrainReplay(); }
  }
  async loadRoundTerrainReplay() {
    const ops = await G.net.get('match/ops');
    const list = ops ? Object.entries(ops).sort((a, b) => +a[0] - +b[0]) : [];
    for (const [k, l] of list) if (+k <= (this.state ? this.state.k : 0)) for (const op of Object.values(l)) this.view.apply(op);
  }

  // ---- boucle ----
  loop() {
    if (this.dead) return;
    const now = performance.now(), dt = Math.min(0.05, (now - this.lt) / 1000); this.lt = now; this.t += dt;
    if (this.playing) {
      const P = this.playing, tl = P.turn.res.tl;
      P.f += dt * 30;
      while (P.ei < tl.ev.length && tl.ev[P.ei].f <= P.f) this.applyEv(tl.ev[P.ei++]);
      if (P.f >= P.len + 8) this.finishPlayback();
    }
    this.render(dt);
    if ((this.tick = (this.tick || 0) + dt) > 0.25) { this.tick = 0; this.renderTimer(); }
    this.raf = requestAnimationFrame(() => this.loop());
  }

  tankPos(id) {
    const d = this.disp.tanks[id];
    if (!this.playing) return [d.x, d.y];
    const f = this.playing.f, tl = this.playing.turn.res.tl;
    let best = null;
    for (const tr of tl.tracks) if (tr.id === id && tr.f0 <= f && (!best || tr.f0 >= best.f0)) best = tr;
    if (best && (d.setF == null || best.f0 >= d.setF)) { const i = Math.min(best.pts.length - 1, Math.floor(f - best.f0)), p = best.pts[i]; return [p[0], p[1]]; }
    return [d.x, d.y];
  }

  render(dt) {
    const c = this.c, W = this.W, H = this.H, s = this.scale;
    c.save();
    c.fillStyle = '#1b1426'; c.fillRect(0, 0, W, H);
    if (!this.state || !this.view) { c.restore(); return; }
    this.shake = Math.max(0, this.shake - dt);
    const sx = this.shake > 0 ? (Math.random() - 0.5) * 16 * this.shake : 0, sy = this.shake > 0 ? (Math.random() - 0.5) * 16 * this.shake : 0;
    if (!this.sky) { const cv = document.createElement('canvas'); const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr); const cc = cv.getContext('2d'); cc.setTransform(dpr, 0, 0, dpr, 0, 0); A.drawSky(cc, this.state.map, W, H, 11); this.sky = cv; }
    c.drawImage(this.sky, 0, 0, W, H);
    c.translate(this.ox + sx, this.oy + sy); c.scale(s, s);
    const d = this.disp, map = MAPS[this.state.map];
    for (const f of d.fires || []) A.drawFire(c, f, this.t);
    c.drawImage(this.view.cv, 0, 0, WW, WH);
    if (map.lava) A.drawLava(c, WW, this.t);
    for (const m of d.mines || []) A.drawMine(c, m.x, m.y, this.t);
    for (const k of d.crates || []) A.drawCrate(c, k.x, k.y, this.t, false);
    // chars
    const act = this.state.active;
    for (const t of Object.values(d.tanks)) {
      if (!t.alive) continue;
      const [x, y] = this.tankPos(t.id);
      let a = t.a ?? (t.x < WW / 2 ? 40 : 140);
      if (t.id === myId() && this.isMyTurn() && this.mode === 'shoot') a = this.aim.a;
      else if (this.remoteAim && this.remoteAim.by === t.id && this.remoteAim.k === this.state.k && !this.playing && this.remoteAim.mode === 'shoot') a = this.remoteAim.a;
      t.hit = Math.max(0, (t.hit || 0) - dt);
      A.drawTank(c, x, y, t, a, this.t, { flash: t.hit > 0, alpha: t.alive ? 1 : 0.4 });
      const team = this.matchMode === 'camp' || this.matchMode === 'solo' ? (t.team === 'A' ? '#7ed957' : '#ff5d5d') : null;
      A.drawHpBar(c, x, y - 52, t.hp, t.max, 46, team);
      if (t.id === act && !this.playing && !this.state.over) { c.fillStyle = '#ffd23f'; c.strokeStyle = A.INK; c.lineWidth = 2.5; const by = y - 64 + Math.sin(this.t * 5) * 4; c.beginPath(); c.moveTo(x - 8, by - 10); c.lineTo(x + 8, by - 10); c.lineTo(x, by); c.closePath(); c.fill(); c.stroke(); }
      c.fillStyle = '#fff'; c.strokeStyle = A.INK; c.lineWidth = 4; c.font = '900 16px Nunito, sans-serif'; c.textAlign = 'center';
      c.strokeText(t.name || '', x, y - 58 - (t.id === act && !this.playing ? 18 : 0)); c.fillText(t.name || '', x, y - 58 - (t.id === act && !this.playing ? 18 : 0));
    }
    // projectiles
    if (this.playing) {
      const f = this.playing.f, tl = this.playing.turn.res.tl;
      for (const tr of tl.tracks) {
        if (tr.kind === 'tank' || tr.f0 > f) continue;
        const i = Math.floor(f - tr.f0);
        if (i >= tr.pts.length) continue;
        const p = tr.pts[i], q = tr.pts[Math.min(tr.pts.length - 1, i + 1)];
        A.drawProj(c, tr.kind === 'tri' ? 'shell' : tr.kind, p[0], p[1], q[0] - p[0], q[1] - p[1], this.t);
        if (p[1] < -10) { c.fillStyle = '#ffd23f'; c.strokeStyle = A.INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(p[0], 6 - this.oy / s + 30); c.lineTo(p[0] - 9, 22 - this.oy / s + 30); c.lineTo(p[0] + 9, 22 - this.oy / s + 30); c.closePath(); c.fill(); c.stroke(); }
      }
    }
    // effets
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const e = this.fx[i];
      if (e.k === 'p') { e.t -= dt; if (e.t <= 0) { this.fx.splice(i, 1); continue; } e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 900 * dt; c.fillStyle = e.col; c.globalAlpha = Math.min(1, e.t * 2); c.beginPath(); c.arc(e.x, e.y, 4, 0, 7); c.fill(); c.globalAlpha = 1; continue; }
      e.t += dt;
      if (e.k === 'boom') { if (e.t > 0.5) { this.fx.splice(i, 1); continue; } const k = e.t / 0.5; c.beginPath(); c.arc(e.x, e.y, e.r * (0.6 + k * 0.9), 0, 7); c.fillStyle = `rgba(255,${200 - k * 150},60,${0.85 * (1 - k)})`; c.fill(); c.lineWidth = 4; c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.stroke(); }
      else if (e.k === 'ring') { if (e.t > 0.6) { this.fx.splice(i, 1); continue; } c.beginPath(); c.arc(e.x, e.y, 10 + e.t * 60, 0, 7); c.strokeStyle = e.col; c.globalAlpha = 1 - e.t / 0.6; c.lineWidth = 4; c.stroke(); c.globalAlpha = 1; }
      else if (e.k === 'beam') { if (e.t > 0.6) { this.fx.splice(i, 1); continue; } c.beginPath(); c.moveTo(e.x1, e.y1); c.lineTo(e.x2, e.y2); c.strokeStyle = `rgba(255,95,162,${1 - e.t / 0.6})`; c.lineWidth = 10; c.stroke(); c.strokeStyle = `rgba(255,255,255,${1 - e.t / 0.6})`; c.lineWidth = 3; c.stroke(); }
      else if (e.k === 'hole') { if (e.t > 1) { this.fx.splice(i, 1); continue; } c.save(); c.translate(e.x, e.y); c.rotate(e.t * 10); c.strokeStyle = 'rgba(176,124,255,.8)'; c.lineWidth = 4; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(0, 0, 80 * (1 - e.t) + k * 12, k, k + 2); c.stroke(); } c.restore(); }
    }
    // aperçu de visée
    const showAim = (t, aim, mode, w, mine) => {
      const kind = mode === 'jump' ? 'jump' : 'shoot';
      const [vx, vy] = aimVector(aim.a, aim.p, kind, t);
      const [bx, by] = kind === 'jump' ? [t.x, t.y - 4] : barrel(t, aim.a);
      const frac = kind === 'jump' ? 1 : (w === 'laser' ? 1 : (t.pv != null ? t.pv : (TANKS[t.type] ? TANKS[t.type].preview : 0.5)) * (this.state.fog ? 0.4 : 1));
      if (w === 'laser' && kind === 'shoot') { const a = aim.a * Math.PI / 180; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * 500, by - Math.sin(a) * 500); c.strokeStyle = mine ? 'rgba(255,95,162,.9)' : 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.stroke(); c.setLineDash([]); return; }
      const pts = predictPath(this.ter, map, bx, by, vx, vy, this.state.wind, frac, kind === 'jump', this.state.tanks, t.id);
      c.fillStyle = mine ? (kind === 'jump' ? 'rgba(74,163,255,.95)' : 'rgba(255,255,255,.95)') : 'rgba(255,255,255,.45)';
      pts.forEach((p, i) => { if (i % 2) return; c.beginPath(); c.arc(p[0], p[1], mine ? 4.2 - i / pts.length * 2 : 3, 0, 7); c.fill(); });
      if (kind === 'jump' && pts.length) { const p = pts[pts.length - 1]; c.strokeStyle = mine ? '#4aa3ff' : 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(p[0], p[1], 20, 7, 0, 0, 7); c.stroke(); }
    };
    if (this.isMyTurn()) showAim(this.state.tanks[myId()], this.aim, this.mode, this.weapon, true);
    else if (this.remoteAim && !this.playing && this.state && this.remoteAim.k === this.state.k && this.state.tanks[this.remoteAim.by] && this.remoteAim.by === this.state.active) showAim(this.state.tanks[this.remoteAim.by], this.remoteAim, this.remoteAim.mode, this.remoteAim.w, false);
    // textes
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const tx = this.texts[i]; tx.t -= dt; if (tx.t <= 0) { this.texts.splice(i, 1); continue; }
      tx.y -= dt * 30;
      c.globalAlpha = Math.min(1, tx.t * 2);
      c.font = `${tx.big ? 34 : 24}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = A.INK; c.fillStyle = tx.col;
      c.strokeText(tx.s, tx.x, tx.y); c.fillText(tx.s, tx.x, tx.y);
      c.globalAlpha = 1;
    }
    c.restore();
  }

  // ---- interface ----
  renderHud() {
    if (!this.state) return;
    const st = this.state, d = this.disp || st;
    const chip = t => `<div class="pl ${t.id === st.active && !st.over ? 'act' : ''} ${t.alive ? '' : 'dead'}"><span class="nm">${esc(t.name)}</span><span class="hb"><b style="width:${Math.max(0, t.hp / t.max * 100)}%;background:${t.hp / t.max > 0.5 ? '#7ed957' : t.hp / t.max > 0.25 ? '#ffd23f' : '#ff5d5d'}"></b></span>${t.shield > 0 ? '<span class="muted">bouclier</span>' : ''}</div>`;
    const A_ = Object.values(d.tanks).filter(t => t.team === 'A'), B_ = Object.values(d.tanks).filter(t => t.team === 'B');
    $('#h-left').innerHTML = A_.map(chip).join('');
    $('#h-right').innerHTML = B_.map(chip).join('');
    const act = st.tanks[st.active];
    const t = $('#h-turn');
    if (st.over) { t.textContent = 'Fin de la manche'; t.className = 'turn'; }
    else if (this.playing) { t.textContent = '…'; t.className = 'turn'; }
    else if (st.active === myId()) { t.textContent = 'À toi !'; t.className = 'turn me'; }
    else { t.textContent = act ? `Tour : ${act.name}` : '…'; t.className = 'turn'; }
    const w = st.wind, map = MAPS[st.map];
    $('#h-wind').textContent = map.wind === 0 ? 'Pas de vent' : (Math.abs(w) < 0.05 ? 'Vent nul' : `Vent ${w < 0 ? '◀' : ''}${'━'.repeat(Math.max(1, Math.round(Math.abs(w) * map.wind * 4)))}${w > 0 ? '▶' : ''} ${Math.round(Math.abs(w * map.wind) * 10)}`);
    $('#h-score').textContent = this.matchMode === 'duel' ? `${this.wins ? this.wins.A : 0} – ${this.wins ? this.wins.B : 0}` : this.matchMode === 'solo' ? `Niveau ${this.level} · tour ${((st.tb || {}).p0 || 0) + (st.active === 'p0' && !st.over ? 1 : 0)}/${this.par || '?'}` : (this.mission ? `Mission ${this.mission}` : '');
    $('#pause').hidden = !G.solo;
    this.renderCtrl();
  }
  renderTimer() {
    if (!this.state || this.playing || this.state.over) return;
    const left = Math.max(0, Math.ceil(((this.state.deadline || 0) - G.net.now()) / 1000));
    const t = $('#h-turn');
    const act = this.state.tanks[this.state.active];
    if (!act) return;
    const base = this.state.active === myId() ? 'À toi !' : `Tour : ${act.name}`;
    t.textContent = act.ai ? `${act.name} vise…` : G.solo ? base : `${base} ${left}s`;
  }
  renderCtrl() {
    const mine = this.isMyTurn();
    $('#ctrl').hidden = !mine;
    if (!mine) return;
    $('#m-shoot').classList.toggle('on', this.mode === 'shoot');
    $('#m-jump').classList.toggle('on', this.mode === 'jump');
    const f = $('#fire'); f.textContent = this.mode === 'jump' ? 'SAUTER !' : 'FEU !'; f.classList.toggle('jump', this.mode === 'jump');
    const me = this.state.tanks[myId()], inv = me.inv || {};
    const n = this.weapon === 'obus' ? '∞' : (inv[this.weapon] || 0);
    $('#wname').innerHTML = `${WEAPONS[this.weapon].name}<small>×${n}${this.item ? ' · + ' + WEAPONS[this.item].name : ''}</small>`;
    const wc = $('#wicon').getContext('2d'); wc.setTransform(1, 0, 0, 1, 0, 0); wc.clearRect(0, 0, 68, 68); wc.setTransform(2, 0, 0, 2, 0, 0); A.weaponIcon(wc, this.mode === 'jump' ? 'teleport' : this.weapon, 17, 17, 24, this.t);
    $('#v-a').textContent = Math.round(this.aim.a) + '°';
    $('#v-p').textContent = Math.round(this.aim.p * 100) + ' %';
    $('#wbtn').style.visibility = this.mode === 'jump' ? 'hidden' : 'visible';
  }
  renderOverlay() {
    const ov = $('#ov');
    const re = this.roundEnd;
    ov.onclick = null;
    if (!re) { if (this.intro) { ov.innerHTML = this.intro; ov.hidden = false; ov.onclick = () => { this.intro = null; clearTimeout(this.introT); this.renderOverlay(); }; } else ov.hidden = true; return; }
    let title;
    if (this.matchMode === 'duel') title = re.winner === 'draw' ? 'Égalité !' : `${esc(nameOf(re.winner === 'A' ? 0 : 1))} gagne la manche !`;
    else title = re.winner === 'A' ? 'Victoire !' : 'Défaite…';
    ov.innerHTML = `<div class="ov"><h2>${title}</h2>${this.matchMode === 'duel' ? `<p style="margin:6px 0 0;font-size:22px">${re.wins.A} – ${re.wins.B}</p>` : ''}</div>`;
    ov.hidden = false;
  }
  showIntro() {
    const L = levelDef(this.level);
    this.par = L.par;
    const tips = { 1: 'Glisse le doigt depuis ton char pour déplacer la trajectoire, puis appuie sur FEU !', 2: 'Le vent pousse tes obus : regarde la flèche en haut.', 3: 'Tu peux aussi sauter : touche « Sauter » et vise où atterrir.', 4: 'Touche le bouton de l’arme pour ouvrir ton arsenal et tes bonus.', 5: 'Les caisses donnent des armes ou des soins : tire dessus ou passe dessus.' };
    this.intro = `<div class="ov"><p class="muted" style="margin:0">Niveau ${L.n} · ${esc(CHAPTERS[L.chapter].name)}</p><h2>${esc(L.name)}</h2>${L.mods.map(m => `<p style="margin:6px 0 0"><b>${MODS[m].name}</b> : ${MODS[m].desc}</p>`).join('')}${tips[L.n] ? `<p style="margin:8px 0 0">${tips[L.n]}</p>` : ''}<p class="muted" style="margin:8px 0 0">★ gagner · ★ finir avec la moitié de ta vie · ★ en ${L.par} tours max</p></div>`;
    this.renderOverlay(); this.renderHud();
    clearTimeout(this.introT);
    this.introT = setTimeout(() => { this.intro = null; this.renderOverlay(); }, tips[L.n] ? 5200 : 3200);
  }
  stop() {
    clearTimeout(this.introT); this.intro = null;
    this.dead = true; cancelAnimationFrame(this.raf);
    this.unsub.forEach(u => { try { u(); } catch (e) {} });
    window.removeEventListener('resize', this.h.r);
    this.cv.removeEventListener('pointerdown', this.h.d);
    window.removeEventListener('pointermove', this.h.m);
    window.removeEventListener('pointerup', this.h.u);
    $('#ov').hidden = true; $('#ctrl').hidden = true; this.closeDrawer();
  }
}

function norm(s) {
  s = JSON.parse(JSON.stringify(s));
  for (const k of ['mines', 'fires', 'crates', 'order', 'cratePool']) s[k] = s[k] ? Object.values(s[k]) : [];
  s.tanks = s.tanks || {}; s.dmgBy = s.dmgBy || {};
  for (const t of Object.values(s.tanks)) { t.inv = t.inv || (t.ai ? undefined : {}); t.shield = t.shield || 0; }
  return s;
}
function clean(o) { return JSON.parse(JSON.stringify(o, (k, v) => (v === undefined || (typeof v === 'number' && !isFinite(v)) ? null : v))); }

if (isLocal || new URLSearchParams(location.search).has('t')) window.__C = G;
initHome();
const qc0 = new URLSearchParams(location.search).get('code');
if (qc0 && store('chars.name') && store('chars.code') === qc0.toUpperCase()) go(qc0.toUpperCase(), false);
