// Couche réseau commune aux jeux : Firebase Realtime Database en ligne,
// ou une imitation locale (BroadcastChannel) pour tester avec ?local=1.
const FB_VER = '10.12.2';

export const firebaseConfig = {
  apiKey: "AIzaSyB5U5eCIPbZF-giz9So4a7a6hEyhPBOUHs",
  authDomain: "jeux-a-deux-b97b7.firebaseapp.com",
  databaseURL: "https://jeux-a-deux-b97b7-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "jeux-a-deux-b97b7",
  storageBucket: "jeux-a-deux-b97b7.firebasestorage.app",
  messagingSenderId: "463720860796",
  appId: "1:463720860796:web:f6586519fa1a7e90dbcdf9"
};

export const isLocal = new URLSearchParams(location.search).has('local');
// ?t=1 : identité propre à l'onglet (pour tester à deux dans un même navigateur)
const perTab = isLocal || new URLSearchParams(location.search).has('t');

let fb = null;
async function loadFirebase() {
  if (fb) return fb;
  const appMod = await import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`);
  const db = await import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-database.js`);
  const app = appMod.initializeApp(firebaseConfig);
  const d = db.getDatabase(app);
  let offset = 0, connected = false;
  const connCbs = [];
  db.onValue(db.ref(d, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  db.onValue(db.ref(d, '.info/connected'), s => {
    connected = !!s.val();
    connCbs.forEach(f => f(connected));
  });
  fb = { db, d, now: () => Date.now() + offset, connCbs, isConn: () => connected };
  return fb;
}

export async function createNet(root) {
  return isLocal ? createLocalNet(root) : createFirebaseNet(root);
}

async function createFirebaseNet(root) {
  const { db, d, now, connCbs, isConn } = await loadFirebase();
  const R = p => db.ref(d, p ? `${root}/${p}` : root);
  const subs = [];
  const track = u => { subs.push(u); return u; };
  return {
    now,
    set: (p, v) => db.set(R(p), v),
    update: (p, v) => db.update(R(p), v),
    push: (p, v) => db.push(R(p), v),
    remove: p => db.remove(R(p)),
    get: async p => (await db.get(R(p))).val(),
    on: (p, cb) => track(db.onValue(R(p), s => cb(s.val()))),
    onAdded: (p, cb) => track(db.onChildAdded(R(p), s => cb(s.key, s.val()))),
    onDisconnectSet: (p, v) => db.onDisconnect(R(p)).set(v),
    txn: async (p, fn) => {
      const r = await db.runTransaction(R(p), fn);
      return { committed: r.committed, value: r.snapshot.val() };
    },
    onConn: cb => { connCbs.push(cb); cb(isConn()); },
    close: () => { subs.forEach(u => { try { u(); } catch (e) {} }); subs.length = 0; }
  };
}

function createLocalNet(root) {
  const KEY = 'lnet:' + root;
  const bc = new BroadcastChannel(KEY);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  let tree = load();
  const listeners = [];
  const clone = v => (v == null || (typeof v === 'object' && !Object.keys(v).length) ? null : JSON.parse(JSON.stringify(v)));
  const getAt = (t, p) => {
    if (!p) return t;
    let o = t;
    for (const k of p.split('/')) { if (o == null || typeof o !== 'object') return null; o = o[k]; }
    return o === undefined ? null : o;
  };
  const setAt = (p, v) => {
    if (!p) { tree = clone(v) || {}; return; }
    const ks = p.split('/');
    let o = tree;
    for (let i = 0; i < ks.length - 1; i++) {
      if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {};
      o = o[ks[i]];
    }
    const last = ks[ks.length - 1];
    if (v === null || v === undefined) delete o[last]; else o[last] = clone(v);
  };
  const fire = l => {
    const v = getAt(tree, l.path);
    if (l.type === 'value') {
      const s = JSON.stringify(v ?? null);
      if (s !== l.last) { l.last = s; l.cb(JSON.parse(s)); }
    } else if (v && typeof v === 'object') {
      for (const k of Object.keys(v).sort()) if (!l.seen.has(k)) { l.seen.add(k); l.cb(k, clone(v[k])); }
    }
  };
  const notify = () => { listeners.slice().forEach(fire); };
  const commit = ops => {
    ops.forEach(([p, v]) => setAt(p, v));
    try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (e) {}
    bc.postMessage(ops);
    setTimeout(notify, 0);
  };
  bc.onmessage = ev => { (ev.data || []).forEach(([p, v]) => setAt(p, v)); notify(); };
  let pc = 0;
  const add = l => { listeners.push(l); setTimeout(() => fire(l), 0); return () => { const i = listeners.indexOf(l); if (i >= 0) listeners.splice(i, 1); }; };
  return {
    now: () => Date.now(),
    set: async (p, v) => commit([[p, v]]),
    update: async (p, o) => commit(Object.keys(o).map(k => [p ? p + '/' + k : k, o[k]])),
    push: async (p, v) => {
      const k = Date.now().toString(36) + (pc++).toString(36).padStart(4, '0') + Math.random().toString(36).slice(2, 6);
      commit([[p + '/' + k, v]]); return { key: k };
    },
    remove: async p => commit([[p, null]]),
    get: async p => clone(getAt(tree, p)),
    on: (p, cb) => add({ path: p, cb, type: 'value', last: undefined }),
    onAdded: (p, cb) => add({ path: p, cb, type: 'added', seen: new Set() }),
    onDisconnectSet: () => Promise.resolve(),
    txn: async (p, fn) => {
      const nv = fn(clone(getAt(tree, p)));
      if (nv === undefined) return { committed: false, value: clone(getAt(tree, p)) };
      commit([[p, nv]]);
      return { committed: true, value: clone(nv) };
    },
    onConn: cb => cb(true),
    close: () => { listeners.length = 0; }
  };
}

// Réseau imaginaire en mémoire : pour jouer seul, sans connexion
export function createMemNet() {
  let tree = {};
  const listeners = [];
  const clone = v => (v == null || (typeof v === 'object' && !Object.keys(v).length) ? null : JSON.parse(JSON.stringify(v)));
  const getAt = p => { if (!p) return tree; let o = tree; for (const k of p.split('/')) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o === undefined ? null : o; };
  const setAt = (p, v) => {
    if (!p) { tree = clone(v) || {}; return; }
    const ks = p.split('/'); let o = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    const last = ks[ks.length - 1];
    if (v === null || v === undefined) delete o[last]; else o[last] = clone(v);
  };
  const fire = l => { const s = JSON.stringify(getAt(l.path) ?? null); if (s !== l.last) { l.last = s; l.cb(JSON.parse(s)); } };
  const commit = ops => { ops.forEach(([p, v]) => setAt(p, v)); setTimeout(() => listeners.slice().forEach(fire), 0); };
  const t0 = Date.now();
  return {
    now: () => Date.now(),
    set: async (p, v) => commit([[p, v]]),
    update: async (p, o) => commit(Object.keys(o).map(k => [p ? p + '/' + k : k, o[k]])),
    remove: async p => commit([[p, null]]),
    get: async p => clone(getAt(p)),
    on: (p, cb) => { const l = { path: p, cb, last: undefined }; listeners.push(l); setTimeout(() => fire(l), 0); return () => { const i = listeners.indexOf(l); if (i >= 0) listeners.splice(i, 1); }; },
    onDisconnectSet: () => Promise.resolve(),
    txn: async (p, fn) => { const nv = fn(clone(getAt(p))); if (nv === undefined) return { committed: false, value: clone(getAt(p)) }; commit([[p, nv]]); return { committed: true, value: clone(nv) }; },
    onConn: cb => cb(true),
    close: () => { listeners.length = 0; },
    mem: true, t0
  };
}

// Identité persistante du joueur sur cet appareil
export function deviceId() {
  try {
    let id = localStorage.getItem('jad.pid');
    if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem('jad.pid', id); }
    // en local on veut deux identités dans deux onglets
    if (perTab) {
      let s = sessionStorage.getItem('jad.pid');
      if (!s) { s = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('jad.pid', s); }
      return s;
    }
    return id;
  } catch (e) { return Math.random().toString(36).slice(2, 10); }
}

export function store(key, val) {
  try {
    const st = perTab ? sessionStorage : localStorage;
    if (val === undefined) return st.getItem(key);
    if (val === null) st.removeItem(key); else st.setItem(key, val);
  } catch (e) { return null; }
}

export function makeCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c = '';
  for (let i = 0; i < 4; i++) c += L[Math.floor(Math.random() * L.length)];
  return c;
}

// Petit synthé de bruitages (WebAudio), débloqué au premier contact
let actx = null;
export function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) {}
}
export function sfx(kind) {
  if (!actx) return;
  try {
    const t = actx.currentTime;
    const g = actx.createGain();
    g.connect(actx.destination);
    const tone = (type, f0, f1, dur, vol) => {
      const o = actx.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const gg = actx.createGain();
      gg.gain.setValueAtTime(vol, t); gg.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(gg); gg.connect(g); o.start(t); o.stop(t + dur + 0.02);
    };
    const noise = (dur, vol, freq) => {
      const b = actx.createBuffer(1, Math.floor(actx.sampleRate * dur), actx.sampleRate);
      const ch = b.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      const s = actx.createBufferSource(); s.buffer = b;
      const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
      const gg = actx.createGain(); gg.gain.value = vol;
      s.connect(f); f.connect(gg); gg.connect(g); s.start(t);
    };
    g.gain.value = 0.5;
    switch (kind) {
      case 'hit': noise(0.35, 0.9, 500); tone('sine', 120, 40, 0.3, 0.6); break;
      case 'big': noise(0.6, 1, 300); tone('sine', 90, 30, 0.5, 0.8); break;
      case 'splash': noise(0.25, 0.5, 2200); break;
      case 'fire': noise(0.4, 0.4, 900); break;
      case 'ding': tone('triangle', 1320, 1300, 0.6, 0.4); tone('sine', 1980, 1970, 0.4, 0.15); break;
      case 'coin': tone('square', 880, 880, 0.08, 0.15); setTimeout(() => sfx('coin2'), 70); break;
      case 'coin2': tone('square', 1320, 1320, 0.12, 0.15); break;
      case 'chomp': tone('square', 300, 120, 0.1, 0.2); break;
      case 'pop': tone('sine', 500, 900, 0.12, 0.35); break;
      case 'pump': tone('sawtooth', 160, 90, 0.15, 0.15); break;
      case 'shoot': noise(0.2, 0.5, 1500); tone('square', 600, 200, 0.15, 0.2); break;
      case 'tap': tone('sine', 700, 500, 0.06, 0.2); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => { if (actx) { const o = actx.createOscillator(); const gg = actx.createGain(); o.type = 'triangle'; o.frequency.value = f; gg.gain.setValueAtTime(0.25, actx.currentTime); gg.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.35); o.connect(gg); gg.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.4); } }, i * 110)); break;
      case 'fail': tone('sawtooth', 300, 80, 0.7, 0.25); break;
    }
  } catch (e) {}
}
export function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
