// Campagne solo : 10 chapitres de 10 niveaux, des ordinateurs de plus en plus forts, un atelier d'améliorations.
import { WW, WH, MAPS, MAP_ORDER, ENEMIES, TANKS, WEAPONS } from './data.js?v=1796911551';
import { rng, genTerrain, Terrain, LAVA_Y } from './engine.js?v=1796911551';

export const CHAPTERS = [
  { name: 'Les Collines Grognonnes', map: 'collines', boss: ['sergent'], pool: ['grognon', 'canonnier'],
    levels: ['Premier grognement', 'Pique-nique explosif', 'Le terrier des Grognons', 'Taupes en colère', 'Herbe brûlée', 'La colline aux échos', 'Embuscade champêtre', 'Le verger piégé', 'Les trois mécontents', 'Le Sergent Bougon'],
    intro: 'Les Grognons ont envahi les collines. Le Sergent Bougon les commande.' },
  { name: 'Les Dunes Rancunières', map: 'desert', boss: ['scorpion'], pool: ['grognon', 'canonnier', 'mortier'],
    levels: ['Coup de soleil', 'Mirage à trois', 'Le vent qui ment', 'Sable dans les chenilles', 'L’oasis disputée', 'Tempête de sable', 'La caravane fâchée', 'Les pyramides de travers', 'Soif de revanche', 'Le Scorpion Ronchon'],
    intro: 'Le vent du désert dévie tout. Regarde bien la flèche du vent.' },
  { name: 'La Banquise Boudeuse', map: 'banquise', boss: ['yeti'], pool: ['canonnier', 'mortier', 'sauteur'],
    levels: ['Patinage artistique', 'Glissade incontrôlée', 'Frissons garantis', 'Iceberg en vue', 'La patinoire infernale', 'Blizzard', 'Pingouins en grève', 'Le lac gelé', 'Froid de canard', 'Le Yéti Blindé'],
    intro: 'Tout glisse ici, même les chars qui retombent.' },
  { name: 'La Ville en Ruines', map: 'ville', boss: ['demolisseur'], pool: ['canonnier', 'mortier', 'sapeur', 'coffre'],
    levels: ['Chantier interdit', 'Démolition express', 'Rue des Râleurs', 'Gratte-ciel en miettes', 'Embouteillage', 'Le parking sauvage', 'Heure de pointe', 'Les toits de la ville', 'Couvre-feu', 'Le Démolisseur'],
    intro: 'Les immeubles protègent… jusqu’à ce qu’on les démolisse.' },
  { name: 'Le Volcan Colérique', map: 'volcan', boss: ['salamandre'], pool: ['pyromane', 'mortier', 'artificier', 'canonnier'],
    levels: ['Ça chauffe', 'Pieds dans la lave', 'Pluie de cendres', 'Le cratère fumant', 'Éruption imminente', 'Barbecue géant', 'Roches brûlantes', 'La gorge du dragon', 'Point d’ébullition', 'La Salamandre'],
    intro: 'Lave au fond, éruption tous les 4 tours. Ne tombe pas !' },
  { name: 'Les Îles Flottantes', map: 'iles', boss: ['baron'], pool: ['sauteur', 'sniper', 'canonnier', 'artificier'],
    levels: ['Le grand vide', 'Pas de filet', 'Saut de puce', 'L’archipel ronchon', 'Vertige', 'Courants d’air', 'Les îles jumelles', 'Chute libre', 'Au bord du gouffre', 'Le Baron Volant'],
    intro: 'Pas de sol en bas : pousse-les dans le vide.' },
  { name: 'La Lune Grincheuse', map: 'lune', boss: ['martien'], pool: ['sniper', 'mortier', 'sauteur', 'clown'],
    levels: ['Petit pas pour un char', 'Apesanteur', 'La mer de la Tranquillité', 'Cratères à gogo', 'Face cachée', 'Poussière d’étoiles', 'Le module perdu', 'Éclipse', 'Orbite basse', 'Le Martien Grincheux'],
    intro: 'Gravité faible : tes obus volent très loin.' },
  { name: 'Le Pays des Bonbons', map: 'bonbons', boss: ['patissier'], pool: ['clown', 'artificier', 'sauteur', 'pyromane'],
    levels: ['Indigestion', 'Guimauve rebondissante', 'Le sentier sucré', 'Caramel mou', 'Carie en vue', 'La tour en nougat', 'Fondue au chocolat', 'Sucre d’orge piégé', 'Crise de foie', 'Le Pâtissier Fou'],
    intro: 'Le sol est élastique : les obus rebondissent une fois.' },
  { name: 'Les Terres du Chaos', map: null, boss: ['grincheux', 'ronchonnot'], pool: ['canonnier', 'mortier', 'sniper', 'sauteur', 'pyromane', 'sapeur', 'artificier', 'coffre', 'clown'],
    levels: ['Tout se mélange', 'Météo folle', 'Le grand bazar', 'Sens dessus dessous', 'Mauvais temps', 'Chaos organisé', 'La roue tourne', 'Retour aux sources', 'Tous contre toi', 'Les Jumeaux Ronchons'],
    intro: 'Chaque niveau change de terrain. Tous les ennemis sont là.' },
  { name: 'La Citadelle du Roi', map: null, maps: ['ville', 'volcan', 'lune', 'iles'], boss: ['roi'], pool: ['coffre', 'sniper', 'artificier', 'clown', 'sapeur', 'pyromane'],
    levels: ['Les remparts', 'La garde royale', 'Le pont-levis', 'Les douves de lave', 'La salle d’armes', 'Les oubliettes', 'La tour du guet', 'L’antichambre', 'Les marches du trône', 'Le Roi Ronchon'],
    intro: 'La garde d’élite du Roi Ronchon. Le dernier combat.' }
];
export const LEVELS = 100;

export const MODS = {
  vent: { name: 'Vent fort', desc: 'Le vent souffle presque deux fois plus fort.' },
  brouillard: { name: 'Brouillard', desc: 'Ta trajectoire dessinée est beaucoup plus courte.' },
  blindes: { name: 'Ennemis blindés', desc: 'Chaque ennemi commence avec un bouclier de 30.' },
  mines: { name: 'Champ de mines', desc: 'Des mines sont cachées un peu partout.' },
  caisses: { name: 'Pluie de caisses', desc: 'Une caisse tombe à chaque tour.' },
  rage: { name: 'Rage', desc: 'Les ennemis font 25 % de dégâts en plus.' }
};

export const UPGRADES = {
  blindage: { name: 'Blindage', desc: '+10 % de points de vie par niveau.', costs: [50, 110, 200, 330, 520] },
  canon: { name: 'Canon renforcé', desc: '+7 % de dégâts par niveau.', costs: [60, 130, 230, 370, 560] },
  plaques: { name: 'Plaques anti-éclats', desc: '−5 % de dégâts subis par niveau.', costs: [60, 130, 230, 370, 560] },
  regen: { name: 'Kit de réparation', desc: '+3 points de vie au début de chacun de tes tours, par niveau.', costs: [70, 150, 260, 410, 620] },
  soute: { name: 'Soute', desc: '+1 arme spéciale au hasard au départ (parmi celles que tu possèdes), par niveau.', costs: [50, 110, 200, 330, 520] },
  viseur: { name: 'Viseur', desc: '+10 % de trajectoire dessinée par niveau.', costs: [40, 90, 160, 260, 400] },
  ressorts: { name: 'Ressorts', desc: '+8 % de puissance de saut par niveau.', costs: [30, 70, 120, 200, 320] }
};
export const UP_MAX = 5;

export function chapterOf(n) { return Math.floor((n - 1) / 10); }
export function isBoss(n) { return n % 10 === 0; }
export function levelName(n) { return CHAPTERS[chapterOf(n)].levels[(n - 1) % 10]; }

// Définition déterministe d'un niveau : toujours le même pour un numéro donné
export function levelDef(n) {
  const c = chapterOf(n), i = (n - 1) % 10, ch = CHAPTERS[c];
  const R = rng(n * 7919 + 13);
  const d = (n - 1) / 99;
  const boss = isBoss(n);
  let map = ch.map;
  if (!map) { const list = ch.maps || MAP_ORDER; map = list[Math.floor(R() * list.length)]; if (boss) map = c === 9 ? 'volcan' : 'ville'; }
  // nombre d'ennemis
  const base = [1, 1, 2, 2, 2, 3, 2, 3, 3][i] || 1;
  let count = boss ? 0 : Math.min(3, base + (c >= 4 && i >= 5 ? 1 : 0) + (c >= 8 && i >= 2 ? 1 : 0));
  if (c === 0 && i < 2) count = 1;
  const firstOnly = c === 0 && i < 2;
  const pool = ch.pool.slice();
  // le dernier venu de la liste apparaît surtout en fin de chapitre
  const types = [];
  for (let k = 0; k < count; k++) {
    let t = firstOnly ? 'grognon' : pool[Math.floor(R() * pool.length)];
    if (i < 3 && pool.length > 2 && t === pool[pool.length - 1]) t = pool[0];
    types.push(t);
  }
  const escorts = boss ? (c < 3 || ch.boss.length > 1 ? 0 : 1) : 0;
  for (let k = 0; k < escorts; k++) types.push(pool[Math.floor(R() * pool.length)]);
  const bosses = boss ? ch.boss.slice() : [];
  // placement
  const total = bosses.length + types.length;
  const pattern = !boss && total >= 2 && c >= 3 && R() < 0.3 ? 'centre' : (R() < 0.5 ? 'gauche' : 'droite');
  let px, xs = [];
  if (pattern === 'centre') {
    px = 0.44 + R() * 0.12;
    for (let k = 0; k < total; k++) { const side = k % 2 ? 1 : -1, idx = Math.floor(k / 2); xs.push(side < 0 ? 0.06 + idx * 0.1 + R() * 0.04 : 0.94 - idx * 0.1 - R() * 0.04); }
  } else {
    px = 0.06 + R() * 0.08;
    const span0 = 0.5 + R() * 0.12;
    for (let k = 0; k < total; k++) xs.push(total === 1 ? 0.72 + R() * 0.2 : span0 + (0.94 - span0) * (k / (total - 1)) + (R() - 0.5) * 0.03);
    if (pattern === 'droite') { px = 1 - px; xs = xs.map(x => 1 - x); }
  }
  const enemies = bosses.map((b, k) => [b, xs[k]]).concat(types.map((t, k) => [t, xs[bosses.length + k]]));
  // modificateurs
  const mods = [];
  const modSlots = c === 0 ? [] : c < 5 ? [3, 6, 8] : c < 8 ? [2, 4, 6, 8] : [1, 2, 4, 5, 6, 7, 8];
  const keys = Object.keys(MODS).filter(k => !(k === 'vent' && MAPS[map].wind === 0));
  const bossKeys = keys.filter(k => k !== 'rage' && k !== 'brouillard');
  if (boss) { if (c >= 5) mods.push(bossKeys[Math.floor(R() * bossKeys.length)]); }
  else if (modSlots.includes(i)) mods.push(keys[Math.floor(R() * keys.length)]);
  if (!boss && c >= 7 && (i === 6 || i === 8)) { const k2 = keys[Math.floor(R() * keys.length)]; if (!mods.includes(k2)) mods.push(k2); }
  // force des ennemis
  const sk = Math.min(0.85, 0.36 + 0.46 * Math.pow(d, 0.85));
  const hpMul = 0.82 + 0.48 * d, bossHp = 0.75 + 0.3 * d;
  const dmMul = 0.72 + 0.4 * d;
  // objectif de la 3e étoile : nombre de tours maximum
  const hpOf = t => Math.round(ENEMIES[t].hp * (ENEMIES[t].boss ? bossHp : hpMul) / 5) * 5;
  const par = Math.max(3, Math.round(enemies.reduce((a, [t]) => a + hpOf(t) / 30, 0) + 2 + (boss ? 1 : 0)));
  return { n, chapter: c, name: levelName(n), map, boss, enemies, px, mods, sk, hpMul, bossHp, dmMul, par, hpOf };
}

export function upgradeCost(id, lvl) { return UPGRADES[id].costs[lvl]; }

// pièces gagnées
export function rewardFor(n, stars, prevStars, won, dmg) {
  if (!won) return 5 + Math.round((dmg || 0) / 12);
  const first = !prevStars;
  let c = first ? 25 + Math.round(n * 1.2) + stars * 10 : 8 + stars * 4;
  c += Math.max(0, stars - (prevStars || 0)) * 15 * (first ? 0 : 1);
  if (first && isBoss(n)) c += 120;
  return c;
}

// sauvegarde locale (sur ce téléphone)
export function defaultSave() {
  return { coins: 0, tanks: {}, colors: {}, weapons: {}, pick: 'tortue', color: 'bleu', up: {}, lv: {}, v: 1 };
}

// Construit la partie : terrain + état initial (le joueur est p0, les ennemis e0, e1…)
export function buildSolo(n, save, name, seed) {
  const L = levelDef(n);
  const R = rng(seed ^ 0x5bd1e995);
  const xs = [L.px].concat(L.enemies.map(e => e[1]));
  const terrain = genTerrain(L.map, seed, xs);
  const T = new Terrain(terrain);
  const up = save.up || {};
  const has = MODS_ON(L);
  const type = TANKS[save.pick] && (TANKS[save.pick].price === 0 || (save.tanks || {})[save.pick]) ? save.pick : 'tortue';
  const tk = TANKS[type];
  const inv = Object.assign({}, tk.kit);
  const owned = Object.keys(save.weapons || {}).filter(w => WEAPONS[w] && !WEAPONS[w].base);
  const pool = owned.length ? owned : ['gros', 'triple', 'rebond', 'frag'];
  for (let k = 0; k < (up.soute || 0); k++) { const w = pool[Math.floor(R() * pool.length)]; inv[w] = (inv[w] || 0) + 1; }
  const hp = Math.round(tk.hp * (1 + 0.1 * (up.blindage || 0)));
  const gy = x => { const y = T.groundBelow(x, 0); return y == null ? WH * 0.6 : y; };
  const px = L.px * WW;
  const tanks = {
    p0: { id: 'p0', team: 'A', type, color: save.color || 'bleu', name: name || 'Toi', x: px, y: gy(px), hp, max: hp, alive: true, shield: 0, inv,
      dm: Math.round(tk.dmg * (1 + 0.07 * (up.canon || 0)) * 100) / 100, ar: 0.05 * (up.plaques || 0), jm: Math.round(tk.jump * (1 + 0.08 * (up.ressorts || 0)) * 100) / 100,
      pv: Math.min(1, Math.round(tk.preview * (1 + 0.1 * (up.viseur || 0)) * 100) / 100), rg: 3 * (up.regen || 0) }
  };
  L.enemies.forEach(([et, fx], k) => {
    const E = ENEMIES[et], x = fx * WW;
    const ehp = L.hpOf(et);
    const einv = {};
    for (const [w, c] of Object.entries(E.inv || {})) einv[w] = c + (L.n > 50 && WEAPONS[w].kind === 'shot' ? 1 : 0);
    tanks['e' + k] = { id: 'e' + k, team: 'B', type: et, name: E.name, x, y: gy(x), hp: ehp, max: ehp, alive: true, shield: has.blindes ? 30 : 0, ai: 1, inv: einv,
      sk: Math.round(Math.min(0.95, L.sk + (E.skB || 0) + (E.boss ? 0.03 : 0)) * 100) / 100, dm: Math.round(L.dmMul * (has.rage ? 1.25 : 1) * 100) / 100, ar: E.ar || 0 };
  });
  const mines = [];
  if (has.mines) for (let k = 0; k < 7 && mines.length < 5; k++) {
    const mx = 100 + R() * (WW - 200);
    if (Object.values(tanks).some(t => Math.abs(t.x - mx) < 90)) continue;
    const my = T.groundBelow(mx, 0);
    if (my == null || (MAPS[L.map].lava && my > LAVA_Y - 10)) continue;
    mines.push({ id: 'm' + (mines.length + 1), x: Math.round(mx * 10) / 10, y: my, owner: 'nature' });
  }
  const order = ['p0'].concat(L.enemies.map((_, k) => 'e' + k));
  const windMul = has.vent ? 1.8 : 1;
  const state = {
    map: L.map, tanks, mines, fires: [], crates: [], wind: Math.round((R() * 2 - 1) * 10 * windMul) / 10, windMul,
    order, active: 'p0', k: 0, turnCount: 0, dmgBy: {}, alt: true, level: n,
    cratePool: [...new Set(['gros', 'triple', 'rebond', 'frag', 'mur', 'repair', 'shield'].concat(owned))],
    crateEvery: has.caisses ? 1 : 3, crateMax: has.caisses ? 5 : 3, fog: has.brouillard ? 1 : 0, mineN: mines.length
  };
  return { terrain, state, L };
}
function MODS_ON(L) { const o = {}; for (const m of L.mods) o[m] = 1; return o; }

export function starsFor(L, st) {
  if (st.winner !== 'A') return { stars: 0, s2: false, s3: false };
  const me = st.tanks.p0;
  const s2 = me.alive && me.hp >= me.max * 0.5;
  const s3 = ((st.tb || {}).p0 || 0) <= L.par;
  return { stars: 1 + (s2 ? 1 : 0) + (s3 ? 1 : 0), s2, s3 };
}
