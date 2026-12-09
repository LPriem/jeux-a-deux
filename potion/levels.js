// Les 100 niveaux de La Potion qui Vole : 10 mondes de 10 niveaux.
export const ING_NAME = {
  frog: 'Grenouille', chili: 'Piment', shroom: 'Champignon', eye: 'Œil', feather: 'Plume', mandra: 'Mandragore',
  slime: 'Bave de limace', bat: 'Aile de chauve-souris', tooth: 'Dent de dragon', crystal: 'Cristal', flower: 'Fleur de lune', star: 'Étoile filante'
};
// ingrédients à découper sur la planche (une fois la découpe introduite)
export const CUTTABLE = ['shroom', 'mandra', 'tooth', 'crystal'];

export const WORLDS = [
  { name: 'La Cave aux Grimoires', bg: 'cave', col: ['#3b2557', '#241536'], add: ['frog', 'chili', 'shroom', 'eye'], mech: null,
    intro: 'Les bases : mettez les bons ingrédients dans un chaudron, touillez, puis glissez le flacon jusqu’au client. Les ingrédients utiles arrivent surtout chez l’autre : lancez-les-vous !' },
  { name: 'Le Marais Gluant', bg: 'swamp', col: ['#2f4a2c', '#16261a'], add: ['mandra', 'slime'], mech: 'chop',
    intro: 'Découpe : champignons et mandragores arrivent entiers. Posez-les sur la planche et tapotez-les pour les couper avant de les mettre au chaudron.' },
  { name: 'La Forêt Sombre', bg: 'forest', col: ['#1f3a33', '#0f1d1a'], add: ['bat'], mech: 'fire',
    intro: 'Feu de bois : chaque chaudron consomme du bois. Quand le feu s’éteint, impossible de touiller. Glissez une bûche sur le chaudron pour le relancer.' },
  { name: 'Le Volcan Grognon', bg: 'volcano', col: ['#5a1f1a', '#2a0d0b'], add: ['tooth'], mech: 'burn',
    intro: 'Ça brûle : un flacon prêt doit être servi vite. Au bout de quelques secondes, la potion déborde et part en fumée.' },
  { name: 'Le Glacier Grinçant', bg: 'glacier', col: ['#3d6a8c', '#1b3550'], add: ['crystal'], mech: 'conveyor',
    intro: 'Tapis roulant : l’étagère avance toute seule vers l’autre téléphone. Ce qui arrive au bout tombe… attrapez vite !' },
  { name: 'Le Cimetière Chic', bg: 'grave', col: ['#3a2e5a', '#1a1430'], add: ['flower'], mech: 'colors',
    intro: 'Chaudrons de couleur : certaines commandes sont bleues ou rouges. Le chaudron bleu est chez le joueur de gauche, le rouge chez celui de droite. Préparez-les pour l’autre et lancez-lui le flacon !' },
  { name: 'Le Château Hanté', bg: 'castle', col: ['#4a3f4f', '#221c27'], add: ['star'], mech: 'dir',
    intro: 'Sens de rotation : certaines commandes indiquent une flèche. Touillez dans le bon sens, sinon : BOUM.' },
  { name: 'Les Nuages Flottants', bg: 'clouds', col: ['#7c8fd6', '#4a5aa8'], add: [], mech: 'wind',
    intro: 'Apesanteur et rafales : les ingrédients flottent et le vent dévie les lancers. Visez large !' },
  { name: 'Les Abysses', bg: 'abyss', col: ['#123a5c', '#06182b'], add: [], mech: 'sneaky',
    intro: 'Ingrédients farceurs : les yeux se téléportent, les grenouilles filent plus vite et l’étagère glisse.' },
  { name: 'La Lune Folle', bg: 'moon', col: ['#24224a', '#0b0a1e'], add: [], mech: 'all',
    intro: 'Tout à la fois. Bonne chance, et pensez à respirer.' }
];

export function worldOf(n) { return Math.ceil(n / 10); }
export function starsNeededForWorld(w) { return (w - 1) * 12; }

function rnd(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function levelDef(n) {
  const w = worldOf(n), i = (n - 1) % 10, boss = i === 9;
  const r = rnd(n * 9973);
  const ings = [];
  for (let k = 0; k < w; k++) ings.push(...WORLDS[k].add);
  if (w === 1 && i >= 5) ings.push('feather');
  if (w >= 2 && !ings.includes('feather')) ings.push('feather');
  const has = m => {
    const order = ['chop', 'fire', 'burn', 'conveyor', 'colors', 'dir', 'wind', 'sneaky'];
    const idx = order.indexOf(m);
    if (idx < 0) return false;
    const introW = idx + 2; // chop: monde 2…
    if (w < introW) return false;
    if (w === introW || w === 10) return true;
    // mécaniques « de terrain » : pas à chaque niveau ensuite
    if (m === 'conveyor') return i % 3 === 1;
    if (m === 'wind') return i % 3 === 2;
    if (m === 'sneaky') return i % 2 === 0;
    return true;
  };
  const mech = { chop: has('chop'), fire: has('fire'), burn: has('burn'), conveyor: has('conveyor'), colors: has('colors'), dir: has('dir'), wind: has('wind'), float: has('wind'), sneaky: has('sneaky'), slide: has('sneaky') && i % 4 === 0 };
  let rlen;
  if (w === 1) rlen = i < 3 ? [2, 2] : i < 7 ? [2, 3] : [3, 3];
  else if (w <= 3) rlen = i < 5 ? [2, 3] : [3, 3];
  else if (w <= 6) rlen = [3, 3];
  else if (w <= 8) rlen = i < 5 ? [3, 3] : [3, 4];
  else rlen = i < 5 ? [3, 4] : [4, 4];
  if (boss) rlen = [rlen[1], Math.min(4, rlen[1] + 1)];
  const cust = w >= 7 && i >= 4 ? 3 : 2;
  const avgLen = (rlen[0] + rlen[1]) / 2;
  const pat = Math.max(24, 36 - w * 1.2 - i * 0.3) + avgLen * 4 + (cust === 3 ? 6 : 0);
  const spawn = Math.max(0.8, 1.5 - n * 0.006);
  const dur = boss ? 180 : 150;
  // seuils d'étoiles : potions attendues pour l'équipe × points moyens
  const mechCount = Object.values(mech).filter(Boolean).length;
  const rate = Math.max(1.7, 3.3 - avgLen * 0.25 - mechCount * 0.12 + (cust === 3 ? 0.4 : 0)); // potions/min/joueur
  const potions = 2 * (dur / 60) * rate;
  const perPotion = 20 + 8 * (avgLen - 2) + 6 * 1.5;
  const expected = potions * perPotion;
  const thr = [0.42, 0.68, 0.92].map(k => Math.round(expected * k / 10) * 10);
  const newMech = i === 0 && w >= 2 ? WORLDS[w - 1].mech : null;
  return {
    n, w, i, boss, world: WORLDS[w - 1], ings, rlen, cust, pat: Math.round(pat), spawn, dur, mech, thr, newMech,
    colorRate: mech.colors ? 0.4 : 0, dirRate: mech.dir ? 0.5 : 0, seed: Math.floor(r() * 1e9)
  };
}

export function starsFor(score, thr) { return score >= thr[2] ? 3 : score >= thr[1] ? 2 : score >= thr[0] ? 1 : 0; }
