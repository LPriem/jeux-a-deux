import { createNet, deviceId, store, makeCode, unlockAudio, sfx, isLocal } from '../net.js?v=1796858405';
import * as D from './data.js?v=1796858405';
import { Crossing } from './crossing.js?v=1796858405';
import { islandSVG, logoShipSVG, ROLE_ICON } from './art.js?v=1796858405';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const G = {
  net: null, code: null, pid: deviceId(), slot: null, isHost: false,
  players: {}, save: null, phase: null, ready: {}, escale: {}, shop: {}, crossing: null,
  advancedN: 0
};

function newSave() {
  return { zone: 1, step: 0, stage: 'new', scrap: 20, hull: 100, hullMax: 100, modules: {}, passengers: {}, egg: 0, roles: { b: 0, m: 1 }, crashes: 0, done: false };
}

// ---------- utilitaires d'interface ----------
function show(id) {
  document.querySelectorAll('.screen').forEach(s => {
    const on = s.id === id;
    if (!on && s.classList.contains('on') && s.id !== 's-home' && s.id !== 's-cross') s.querySelector('.wrap').innerHTML = '';
    s.classList.toggle('on', on);
  });
  const el = document.getElementById(id);
  if (el) el.scrollTop = 0;
  $('#rotate').classList.toggle('need', id === 's-cross');
}
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}
function nameOf(slot) {
  const p = Object.values(G.players).find(p => p.slot === slot);
  return p ? p.name : (slot === G.slot ? 'Toi' : 'l’autre');
}
const other = () => 1 - G.slot;
function partner() { return Object.values(G.players).find(p => p.slot === other()); }
function roleOf(slot) { return G.save && G.save.roles.b === slot ? 'b' : 'm'; }
const ROLE_NAME = { b: 'Barreur', m: 'Mécano' };
const BOLT = '<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="#c9c9d6" stroke="#2b1d3a" stroke-width="2.5"/><circle cx="10" cy="10" r="2.6" fill="#2b1d3a"/></svg>';

// boutons "prêt" synchronisés
function readyBlock(label, opts = {}) {
  const n = G.phase.n;
  const me = G.ready['s' + G.slot] === n, them = G.ready['s' + other()] === n;
  const pn = esc(nameOf(other()));
  let status = '';
  if (me && !them) status = `En attente de ${pn}…`;
  else if (!me && them) status = `${pn} est prêt. À toi !`;
  return `<button class="btn ${me ? 'waiting' : (opts.cls || '')}" id="rdy" ${me ? 'disabled' : ''}>${me ? 'C’est noté !' : label}</button><div class="status">${status}</div>`;
}
function bindReady(extra) {
  const b = $('.screen.on #rdy');
  if (b) b.onclick = () => {
    unlockAudio(); askTilt(); keepAwake();
    if (extra) extra();
    G.net.set('ready/s' + G.slot, G.phase.n);
    sfx('tap');
  };
}

// inclinaison
window.__tilt = { g: 0, ok: false };
function onTilt(e) {
  if (e.gamma == null) return;
  const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  let g = e.gamma;
  if (ang === 90) g = e.beta; else if (ang === -90 || ang === 270) g = -e.beta;
  window.__tilt.g = g; window.__tilt.ok = true;
}
let tiltAsked = false;
function askTilt() {
  if (tiltAsked) return;
  tiltAsked = true;
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') window.addEventListener('deviceorientation', onTilt); }).catch(() => {});
    } else window.addEventListener('deviceorientation', onTilt);
  } catch (e) {}
}
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G.net) keepAwake(); });

// ---------- accueil ----------
function initHome() {
  $('#logo').insertAdjacentHTML('afterbegin', logoShipSVG());
  $('#name').value = store('rafiot.name') || '';
  const params = new URLSearchParams(location.search);
  const qc = (params.get('code') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (qc) $('#joincode').value = qc;
  const last = store('rafiot.code');
  if (last && last !== qc) { const b = $('#b-resume'); b.hidden = false; b.textContent = `Reprendre le voyage ${last}`; b.onclick = () => go(last, false); }
  $('#joincode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
  $('#b-create').onclick = () => go(makeCode(), true);
  $('#b-join').onclick = () => {
    const c = $('#joincode').value.trim().toUpperCase();
    if (c.length !== 4) return toast('Le code fait 4 lettres.');
    go(c, false);
  };
}

async function go(code, creating) {
  unlockAudio(); askTilt();
  const name = ($('#name').value || '').trim().slice(0, 14);
  if (!name) { toast('Choisis d’abord un prénom de marin !'); $('#name').focus(); return; }
  store('rafiot.name', name);
  document.querySelectorAll('#s-home .btn').forEach(b => b.disabled = true);
  try { await enterRoom(code, creating, name); }
  catch (e) { console.error(e); toast('Connexion impossible. Vérifie le réseau et réessaie.'); }
  document.querySelectorAll('#s-home .btn').forEach(b => b.disabled = false);
}

async function enterRoom(code, creating, name, tries = 0) {
  if (tries > 6) throw new Error('codes');
  const net = await createNet('rafiot/' + code);
  let room = await net.get('');
  if (creating) {
    if (room) { net.close(); return enterRoom(makeCode(), true, name, tries + 1); }
    room = { meta: { v: 1, created: net.now() }, save: newSave(), phase: { name: 'lobby', n: 1 } };
    await net.set('', room);
  } else if (!room || !room.save) { net.close(); toast(`Aucun voyage avec le code ${code}.`); return; }
  const players = room.players || {};
  let slot;
  if (players[G.pid]) slot = players[G.pid].slot;
  else {
    const taken = {};
    for (const [k, p] of Object.entries(players)) taken[p.slot] = [k, p];
    if (!taken[0]) slot = 0;
    else if (!taken[1]) slot = 1;
    else {
      const off = Object.values(taken).find(([, p]) => !p.online);
      if (!off) { net.close(); toast('Ce voyage a déjà ses deux marins.'); return; }
      slot = off[1].slot;
      await net.remove('players/' + off[0]);
    }
  }
  G.net = net; G.code = code; G.slot = slot; G.isHost = slot === 0;
  store('rafiot.code', code);
  await net.update('players/' + G.pid, { name, slot, online: true });
  net.onConn(c => { if (c) { net.onDisconnectSet('players/' + G.pid + '/online', false); net.update('players/' + G.pid, { online: true }); } });
  net.on('players', v => { G.players = v || {}; onPlayers(); });
  net.on('save', v => { if (v) { G.save = v; rerender('save'); } });
  net.on('ready', v => { G.ready = v || {}; rerender('ready'); hostCheckReady(); });
  net.on('escale', v => { G.escale = v || {}; rerender('escale'); hostCheckEscale(); });
  net.on('shop', v => { G.shop = v || {}; rerender('shop'); hostCheckShop(); });
  net.on('phase', v => { if (v) onPhase(v); });
  if (G.isHost) {
    net.on('live/end', v => hostCheckEnd(v));
    net.on('live/bell', v => hostCheckBell(v));
  }
  window.addEventListener('beforeunload', () => { try { net.update('players/' + G.pid, { online: false }); } catch (e) {} });
  const keep = new URLSearchParams(location.search); keep.set('code', code);
  history.replaceState(null, '', location.pathname + '?' + keep.toString());
}

function onPlayers() {
  if (G.crossing) { const p = partner(); G.crossing.setPartnerOnline(!!(p && p.online), p && p.name); }
  rerender('players');
}

// ---------- phases ----------
function onPhase(ph) {
  const prev = G.phase;
  G.phase = ph;
  if (G.crossing && (ph.name !== 'crossing' || (prev && prev.n !== ph.n))) { G.crossing.stop(); G.crossing = null; }
  if (ph.name === 'crossing') {
    if (!G.crossing && G.save) startCrossing();
    return;
  }
  rerender('phase');
}

function rerender(why) {
  const ph = G.phase;
  if (!ph || !G.save) return;
  switch (ph.name) {
    case 'lobby': return renderLobby();
    case 'intro': return renderStory(D.INTRO.title, D.INTRO.text.map(t => `<p>${t}</p>`).join(''), islandSVG('egg', ['#ffd6e8', '#fff1c1']), 'Embarquer', []);
    case 'brief': return renderBrief();
    case 'crossing': if (!G.crossing && why === 'save') startCrossing(); return;
    case 'escale': return renderEscale();
    case 'outcome': return renderOutcome();
    case 'crash': return renderCrash();
    case 'atelier': return renderAtelier();
    case 'zoneEnd': return renderEnd();
  }
}

function renderLobby() {
  show('s-lobby');
  const s = G.save;
  const cards = [0, 1].map(slot => {
    const p = Object.values(G.players).find(q => q.slot === slot);
    const r = roleOf(slot);
    if (!p) return `<div class="mate empty">${ROLE_ICON[r]}<div class="nm">…</div><div class="rl">${ROLE_NAME[r]}</div><div class="muted">en attente</div></div>`;
    return `<div class="mate"><span class="dot ${p.online ? 'on' : ''}"></span>${ROLE_ICON[r]}<div class="nm">${esc(p.name)}${slot === G.slot ? ' (toi)' : ''}</div><div class="rl">${ROLE_NAME[r]}</div></div>`;
  }).join('');
  const both = [0, 1].every(sl => Object.values(G.players).some(p => p.slot === sl && p.online));
  const fresh = s.stage === 'new';
  const link = location.origin + location.pathname + '?code=' + G.code;
  $('#lobby').innerHTML = `
    <div class="card center">
      <h2 style="font-size:28px">${fresh ? 'Votre voyage' : 'On reprend le voyage'}</h2>
      <div class="tiles">${G.code.split('').map(l => `<div class="tile">${l}</div>`).join('')}</div>
      <p class="muted" style="margin:4px 0 10px">L'autre ouvre le jeu et entre ce code, ou ouvre le lien.</p>
      <button class="btn ghost" id="b-copy">Copier le lien d'invitation</button>
    </div>
    <div class="card">
      <div class="crew">${cards}</div>
      <button class="btn ghost" id="b-swaproles" style="margin-top:12px">Inverser les rôles</button>
      ${fresh ? '' : `<p class="muted center" style="margin:8px 0 0">Étape ${s.step + 1} sur ${D.LEGS.length} · ${s.scrap} ferraille · coque ${s.hull}/${s.hullMax}</p>`}
    </div>
    ${both ? readyBlock(fresh ? 'On embarque !' : 'Reprendre') : '<div class="status">Dès que l’autre a rejoint, vous pourrez partir.</div>'}
    <button class="btn ghost" id="b-quit">Quitter</button>`;
  $('#b-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(link); toast('Lien copié !'); }
    catch (e) { toast(link); }
  };
  $('#b-swaproles').onclick = () => G.net.update('save', { roles: { b: s.roles.m, m: s.roles.b } });
  $('#b-quit').onclick = () => { location.href = location.pathname + (isLocal ? '?local=1' : ''); };
  bindReady();
}

function renderStory(title, bodyHtml, art, btn, chips) {
  show('s-story');
  $('#story').innerHTML = `
    <div class="art">${art}</div>
    <div class="card story"><h2>${title}</h2>${bodyHtml}
      ${chips && chips.length ? `<div class="chips">${chips.map(c => `<span class="chip ${c.good ? 'good' : 'bad'}">${esc(c.t)}</span>`).join('')}</div>` : ''}
    </div>
    ${readyBlock(btn)}`;
  bindReady();
}

function renderBrief() {
  show('s-brief');
  const r = roleOf(G.slot), leg = D.LEGS[G.save.step];
  const isl = D.ISLANDS[G.save.step];
  const dest = leg.boss ? 'Le détroit du Grand Goéland' : isl.name;
  const howto = D.HOWTO[r].slice();
  if (G.save.modules?.canon) howto.push(r === 'b' ? 'Bouton « Feu ! » : tire les boulets que le Mécano charge.' : 'Glisse un boulet rose de la pile jusqu’au canon pour l’envoyer au Barreur.');
  if (G.save.modules?.pompe && r === 'm') howto.push('Tapote la pompe pour vider l’eau.');
  if (G.save.modules?.voile && r === 'b') howto.push('Bouton « Turbo » : 3 secondes d’accélération.');
  if (!leg.boss && leg.events && leg.events.length) howto.push('Péripéties prévues : ' + [...new Set(leg.events.map(e => D.EVENT_NAMES[e.type].replace(' !', '').toLowerCase()))].join(', ') + '.');
  howto.push('La cloche : si vous la sonnez tous les deux, vous échangez vos postes.');
  $('#brief').innerHTML = `
    <div class="card brief">
      <p class="muted" style="margin:0 0 4px">Traversée ${G.save.step + 1} sur ${D.LEGS.length}, vers : <b>${esc(dest)}</b></p>
      <div class="brief-role ${r}">${ROLE_ICON[r]}<div><h2 style="font-size:32px">Tu es ${ROLE_NAME[r]}</h2><div class="muted">${esc(nameOf(other()))} est ${ROLE_NAME[r === 'b' ? 'm' : 'b']}</div></div></div>
      ${leg.boss ? `<p style="margin:12px 0 0;font-weight:800">${D.BOSS.intro}</p>` : ''}
      <ul>${howto.map(h => `<li>${h}</li>`).join('')}</ul>
    </div>
    ${readyBlock('Larguer les amarres !', { cls: 'alt' })}`;
  bindReady();
}

function startCrossing() {
  show('s-cross');
  const p = partner();
  G.crossing = new Crossing({ net: G.net, slot: G.slot, save: G.save, phase: G.phase, partnerName: p && p.name });
  if (p && !p.online) G.crossing.setPartnerOnline(false, p.name);
}

function renderEscale() {
  show('s-escale');
  const isl = D.ISLANDS[G.save.step];
  const mine = G.escale['s' + G.slot], theirs = G.escale['s' + other()];
  const gain = G.phase.gain;
  $('#escale').innerHTML = `
    <div class="art">${islandSVG(isl.scene, isl.sky)}</div>
    <div class="card story">
      ${gain != null ? `<p class="muted" style="margin:0 0 6px">Terre en vue ! Ferraille ramassée en route : <b>+${gain}</b></p>` : ''}
      <h2>${isl.name}</h2><p>${isl.text}</p>
    </div>
    <div class="card"><p style="margin:0 0 10px;font-weight:900">Que fais-tu ? (${esc(nameOf(other()))} choisit en secret de son côté)</p>
      <div class="choices">${Object.entries(isl.choices).map(([k, t]) => `<button class="choice ${mine === k ? 'sel' : ''}" data-k="${k}" ${mine ? 'disabled' : ''}><b>${k.toUpperCase()}</b>${esc(t)}</button>`).join('')}</div>
      <div class="status" style="margin-top:10px">${mine ? (theirs ? 'Révélation…' : `En attente du choix de ${esc(nameOf(other()))}…`) : (theirs ? `${esc(nameOf(other()))} a choisi. À toi !` : '')}</div>
    </div>`;
  document.querySelectorAll('.choice').forEach(b => b.onclick = () => {
    unlockAudio(); sfx('tap');
    G.net.set('escale/s' + G.slot, b.dataset.k);
  });
}

function fillNames(t, aSlot) {
  return t.replaceAll('{A}', `<b>${esc(nameOf(aSlot))}</b>`).replaceAll('{B}', `<b>${esc(nameOf(1 - aSlot))}</b>`);
}

function renderOutcome() {
  const ph = G.phase, isl = D.ISLANDS[ph.step];
  const o = isl.out[ph.key];
  show('s-story');
  $('#story').innerHTML = `
    <div class="art">${islandSVG(isl.scene, isl.sky)}</div>
    <div class="reveal">${[0, 1].map(sl => `<div><strong>${esc(nameOf(sl))}</strong>${esc(isl.choices[ph.c['s' + sl]])}</div>`).join('')}</div>
    <div class="card story"><p>${fillNames(o.t, ph.aSlot)}</p>
      <div class="chips">${(ph.applied || []).map(c => `<span class="chip ${c.good ? 'good' : 'bad'}">${esc(c.t)}</span>`).join('')}</div>
    </div>
    ${readyBlock('Direction le port')}`;
  bindReady();
}

function renderCrash() {
  const ph = G.phase;
  const chips = [];
  if (ph.gain) chips.push({ t: `+${ph.gain} ferraille ramassée`, good: true });
  if (ph.lostScrap) chips.push({ t: `-${ph.lostScrap} ferraille`, good: false });
  if (ph.lostP) chips.push({ t: `${D.PASSENGERS[ph.lostP].name} reste sur place`, good: false });
  chips.push({ t: 'Coque rafistolée à 50 %', good: false });
  const txt = ph.boss ? D.BOSS_CRASH : D.CRASHES[ph.txt || 0];
  renderStory('NAUFRAGE !', `<p>${txt}</p>${ph.boss ? '' : '<p class="muted">Bonne nouvelle : le courant vous a échoués pile sur l’île suivante.</p>'}`, islandSVG('crash', ['#ffadad', '#ffd6a5']), 'On repart', chips);
}

function renderAtelier() {
  show('s-atelier');
  const s = G.save;
  const leg = D.LEGS[s.step];
  const next = leg.boss ? 'Le détroit du Grand Goéland' : D.ISLANDS[s.step].name;
  const mods = s.modules || {};
  const myV = G.shop['s' + G.slot], thV = G.shop['s' + other()];
  const pax = Object.keys(s.passengers || {});
  const hp = clamp(s.hull / s.hullMax, 0, 1);
  const list = Object.entries(D.MODULES).map(([id, m]) => {
    const owned = !!mods[id];
    const poor = !owned && s.scrap < m.price;
    const votes = owned ? '' : [myV === id ? '<span class="vote me">Ton vote</span>' : '', thV === id ? `<span class="vote them">${esc(nameOf(other()))} vote</span>` : ''].join('');
    return `<button class="mod ${owned ? 'owned' : ''} ${poor ? 'poor' : ''} ${myV === id ? 'mine' : ''}" data-id="${id}" ${owned ? 'disabled' : ''}>
      <div class="top"><h3>${m.name}</h3><span class="price">${owned ? 'Installé' : m.price + ' ' + BOLT}</span></div>
      <div class="who">Pour : ${m.who}</div><div>${m.desc}</div><div class="votes">${votes}</div></button>`;
  }).join('');
  $('#atelier').innerHTML = `
    <div class="art">${islandSVG('port', ['#a0c4ff', '#ffd6e8'])}</div>
    <div class="card"><h2 style="font-size:28px">L'atelier du port</h2>
      <p class="muted" style="margin:4px 0 12px">Prochaine destination : <b>${esc(next)}</b> · traversée ${s.step + 1}/${D.LEGS.length}</p>
      <div class="stats"><div class="pill"><small>Ferraille</small>${s.scrap} ${BOLT}</div><div class="pill" style="flex:2"><small>Coque ${s.hull}/${s.hullMax}</small><div class="bar"><div style="width:${hp * 100}%;background:${hp > 0.5 ? '#7dffb0' : hp > 0.25 ? '#ffd23f' : '#ff5d5d'}"></div></div></div></div>
      <button class="btn sun" id="b-repair" style="margin-top:12px" ${s.hull >= s.hullMax || s.scrap < 5 ? 'disabled' : ''}>Réparer +15 coque (5 ${BOLT})</button>
    </div>
    <div class="card"><h3 style="font-size:22px">Améliorations</h3><p class="muted" style="margin:4px 0 10px">Votez tous les deux pour la même : elle est achetée aussitôt.</p><div class="mods">${list}</div></div>
    ${pax.length ? `<div class="card"><h3 style="font-size:22px;margin-bottom:8px">Passagers à bord</h3><div class="pax">${pax.map(p => `<div><b>${D.PASSENGERS[p].name}</b> — ${D.PASSENGERS[p].desc}</div>`).join('')}</div></div>` : ''}
    ${readyBlock('Larguer les amarres', { cls: 'alt' })}`;
  document.querySelectorAll('.mod[data-id]').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (mods[id]) return;
    unlockAudio(); sfx('tap');
    G.net.set('shop/s' + G.slot, myV === id ? null : id);
  });
  $('#b-repair').onclick = () => {
    unlockAudio();
    G.net.txn('save', cur => {
      if (!cur || cur.scrap < 5 || cur.hull >= cur.hullMax) return undefined;
      cur.scrap -= 5; cur.hull = Math.min(cur.hullMax, cur.hull + 15); return cur;
    }).then(r => { if (r.committed) sfx('coin'); });
  };
  bindReady();
}

function renderEnd() {
  const s = G.save;
  const pax = Object.keys(s.passengers || {}).map(p => D.PASSENGERS[p].name);
  const chips = [{ t: `${s.scrap} ferraille en poche`, good: true }, { t: `${s.crashes || 0} crash${(s.crashes || 0) > 1 ? 's' : ''}`, good: !(s.crashes) }];
  pax.forEach(p => chips.push({ t: p, good: true }));
  renderStory('Fin de la zone 1 !', D.BOSS.end.map(t => `<p>${t}</p>`).join(''), islandSVG('egg', ['#bdb2ff', '#ffc6ff']), 'Rejouer la zone 1', chips);
}

// ---------- logique de l'hôte (joueur 1) ----------
async function setPhase(name, extra = {}) {
  const n = (G.phase ? G.phase.n : 0) + 1;
  await G.net.set('phase', Object.assign({ name, n, step: G.save.step }, extra));
}

async function hostCheckReady() {
  if (!G.isHost || !G.phase || !G.save) return;
  const n = G.phase.n;
  if (G.ready.s0 !== n || G.ready.s1 !== n || G.advancedN === n) return;
  G.advancedN = n;
  const s = G.save, ph = G.phase;
  switch (ph.name) {
    case 'lobby':
      if (s.done) return setPhase('zoneEnd');
      if (s.stage === 'new') return setPhase('intro');
      if (s.stage === 'island') return setPhase('escale');
      return setPhase('atelier');
    case 'intro':
      await G.net.update('save', { stage: 'port' });
      return setPhase('brief');
    case 'brief':
      await G.net.set('live', { cid: n + 1 });
      return setPhase('crossing', { seed: Math.floor(Math.random() * 1e9) });
    case 'crash':
      return setPhase(D.LEGS[s.step].boss ? 'atelier' : 'escale');
    case 'outcome':
      await G.net.update('save', { step: s.step + 1, stage: 'port' });
      await G.net.set('escale', null);
      return setPhase('atelier');
    case 'atelier':
      await G.net.set('shop', null);
      return setPhase('brief');
    case 'zoneEnd': {
      const ns = newSave(); ns.roles = s.roles;
      await G.net.set('save', ns);
      return setPhase('intro');
    }
  }
}

async function hostCheckEnd(end) {
  if (!G.isHost || !end || !G.phase || G.phase.name !== 'crossing' || end.cid !== G.phase.n || G.endHandled === end.cid) return;
  G.endHandled = end.cid;
  const [inside, sky] = await Promise.all([G.net.get('live/inside'), G.net.get('live/sky')]);
  const s = JSON.parse(JSON.stringify(G.save));
  s.modules = s.modules || {}; s.passengers = s.passengers || {};
  const leg = D.LEGS[s.step];
  let gain = (sky && sky.cid === end.cid ? sky.scrap : 0) || 0;
  if (s.passengers.perroquet) gain += 5;
  s.scrap += gain;
  if (inside && inside.cid === end.cid) s.hull = Math.max(0, Math.round(inside.hull));
  if (end.type === 'arrive') {
    if (leg.boss) { s.done = true; s.stage = 'done'; await G.net.set('save', s); return setPhase('zoneEnd'); }
    s.stage = 'island'; s.hull = Math.max(1, s.hull);
    await G.net.set('save', s);
    return setPhase('escale', { gain });
  }
  const lostScrap = Math.floor(s.scrap * 0.3);
  s.scrap -= lostScrap;
  let lostP = null;
  const ps = Object.keys(s.passengers);
  if (ps.length && Math.random() < 0.5) { lostP = ps[Math.floor(Math.random() * ps.length)]; delete s.passengers[lostP]; }
  s.hull = Math.round(s.hullMax * 0.5);
  s.crashes = (s.crashes || 0) + 1;
  s.stage = leg.boss ? 'port' : 'island';
  await G.net.set('save', s);
  return setPhase('crash', { lostScrap, lostP, txt: Math.floor(Math.random() * D.CRASHES.length), boss: !!leg.boss, gain });
}

let bellBusy = false;
async function hostCheckBell(b) {
  if (!G.isHost || !b || !G.phase || G.phase.name !== 'crossing' || bellBusy) return;
  if (!b.s0 || !b.s1 || Math.abs(b.s0 - b.s1) > 2500) return;
  bellBusy = true;
  try {
    const roles = { b: G.save.roles.m, m: G.save.roles.b };
    const cur = await G.net.get('live/swap');
    const k = (cur && cur.cid === G.phase.n ? cur.k : 0) + 1;
    await G.net.set('live/bell', null);
    await G.net.update('save', { roles });
    await G.net.set('live/swap', { k, roles, cid: G.phase.n });
  } finally { bellBusy = false; }
}

async function hostCheckEscale() {
  if (!G.isHost || !G.phase || G.phase.name !== 'escale' || G.escaleDone === G.phase.n) return;
  const c0 = G.escale.s0, c1 = G.escale.s1;
  if (!c0 || !c1) return;
  G.escaleDone = G.phase.n;
  const isl = D.ISLANDS[G.save.step];
  const key = [c0, c1].sort().join('');
  const aSlot = c0 === c1 ? 0 : (c0 === key[0] ? 0 : 1);
  const s = JSON.parse(JSON.stringify(G.save));
  const applied = applyEffects(s, isl.out[key].e);
  await G.net.set('save', s);
  await setPhase('outcome', { key, aSlot, c: { s0: c0, s1: c1 }, applied });
}

function applyEffects(s, e) {
  const chips = [];
  s.modules = s.modules || {}; s.passengers = s.passengers || {};
  if (e.scrap) { const v = Math.max(-s.scrap, e.scrap); s.scrap += v; chips.push({ t: (v >= 0 ? '+' : '') + v + ' ferraille', good: v >= 0 }); }
  if (e.hullMax) { s.hullMax += e.hullMax; s.hull += e.hullMax; chips.push({ t: '+' + e.hullMax + ' coque max', good: true }); }
  if (e.hull) { s.hull = clamp(s.hull + e.hull, 1, s.hullMax); chips.push({ t: (e.hull > 0 ? '+' : '') + e.hull + ' coque', good: e.hull > 0 }); }
  if (e.hullFull) { s.hull = s.hullMax; chips.push({ t: 'Coque entièrement réparée', good: true }); }
  if (e.module) {
    const m = D.MODULES[e.module];
    if (s.modules[e.module]) { s.scrap += 15; chips.push({ t: `${m.name} déjà installé : +15 ferraille`, good: true }); }
    else { s.modules[e.module] = 1; chips.push({ t: 'Nouveau : ' + m.name, good: true }); }
  }
  if (e.passenger) {
    const p = D.PASSENGERS[e.passenger];
    if (s.passengers[e.passenger]) { s.scrap += 10; chips.push({ t: `${p.name} est déjà à bord : +10 ferraille`, good: true }); }
    else { s.passengers[e.passenger] = 1; chips.push({ t: 'À bord : ' + p.name, good: true }); }
  }
  if (e.egg) { s.egg = (s.egg || 0) + e.egg; chips.push({ t: 'L’œuf a bien chaud', good: true }); }
  return chips;
}

let shopBusy = false;
async function hostCheckShop() {
  if (!G.isHost || !G.phase || G.phase.name !== 'atelier' || shopBusy) return;
  const v0 = G.shop.s0, v1 = G.shop.s1;
  if (!v0 || v0 !== v1) return;
  shopBusy = true;
  try {
    const m = D.MODULES[v0];
    const s = JSON.parse(JSON.stringify(G.save));
    s.modules = s.modules || {};
    if (!s.modules[v0] && s.scrap >= m.price) {
      s.scrap -= m.price; s.modules[v0] = 1;
      if (v0 === 'coque') { s.hullMax += 25; s.hull = s.hullMax; }
      await G.net.set('save', s);
      await G.net.set('shop', { bought: v0 });
    } else {
      await G.net.set('shop', { refused: v0 });
    }
  } finally { shopBusy = false; }
}

// annonce d'achat pour les deux
let lastShopMsg = null;
function shopNotice() {
  if (G.shop && G.shop.bought && lastShopMsg !== G.shop.bought + G.phase.n) { lastShopMsg = G.shop.bought + G.phase.n; toast(`Installé : ${D.MODULES[G.shop.bought].name} !`); sfx('win'); }
  if (G.shop && G.shop.refused && lastShopMsg !== 'r' + G.shop.refused + G.phase.n) { lastShopMsg = 'r' + G.shop.refused + G.phase.n; toast('Pas assez de ferraille pour ça !'); }
}
setInterval(() => { if (G.phase && G.phase.name === 'atelier') shopNotice(); }, 300);

if (isLocal || new URLSearchParams(location.search).has('t')) window.__G = G;
initHome();
const qc = new URLSearchParams(location.search).get('code');
if (qc && store('rafiot.name') && store('rafiot.code') === qc.toUpperCase()) go(qc.toUpperCase(), false);
