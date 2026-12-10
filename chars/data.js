// Contenu des Chars Râleurs : chars, armes, cartes, campagne
export const WW = 1200, WH = 600, CELL = 4, GW = WW / CELL, GH = WH / CELL;

export const TANKS = {
  tortue: { name: 'La Tortue', desc: 'Équilibrée en tout. Le choix de la raison.', hp: 100, jump: 1, dmg: 1, preview: 0.5, kit: { triple: 1, repair: 1 }, price: 0, shape: 'tortue' },
  mammouth: { name: 'Le Mammouth', desc: 'Très solide, saute comme une enclume. Obus plus puissants.', hp: 140, jump: 0.72, dmg: 1.15, preview: 0.45, kit: { gros: 2, shield: 1 }, price: 0, shape: 'mammouth' },
  furet: { name: 'Le Furet', desc: 'Fragile mais sauteur de génie.', hp: 80, jump: 1.45, dmg: 0.95, preview: 0.5, kit: { rebond: 2, teleport: 1 }, price: 0, shape: 'furet' },
  heron: { name: 'Le Héron', desc: 'Artilleur : voit beaucoup plus loin de sa trajectoire.', hp: 90, jump: 0.9, dmg: 1, preview: 0.85, kit: { missile: 1, frag: 1 }, price: 200, shape: 'heron' },
  castor: { name: 'Le Castor', desc: 'Ingénieur : murs, foreuses et mines.', hp: 100, jump: 1, dmg: 1, preview: 0.5, kit: { mur: 2, foreuse: 2, mine: 1 }, price: 300, shape: 'castor' },
  raton: { name: 'Le Raton Farceur', desc: 'Imprévisible : poule explosive, trou noir et napalm.', hp: 90, jump: 1.1, dmg: 1, preview: 0.5, kit: { poule: 1, trounoir: 1, napalm: 1 }, price: 400, shape: 'raton' }
};

// kind : 'shot' (arme) ou 'item' (bonus utilisé en début de tour)
export const WEAPONS = {
  obus: { name: 'Obus', desc: 'Le classique. Illimité.', kind: 'shot', dmg: 32, r: 32, price: 0, base: true },
  gros: { name: 'Gros obus', desc: 'Plus gros cratère, plus gros dégâts.', kind: 'shot', dmg: 48, r: 50, price: 0, base: true },
  triple: { name: 'Triple tir', desc: 'Trois obus en éventail.', kind: 'shot', dmg: 22, r: 26, price: 0, base: true },
  rebond: { name: 'Obus rebondissant', desc: 'Rebondit trois fois avant d’exploser.', kind: 'shot', dmg: 28, r: 28, price: 0, base: true },
  frag: { name: 'Fragmentation', desc: 'Explose puis éparpille cinq petites bombes.', kind: 'shot', dmg: 20, r: 26, price: 0, base: true },
  mur: { name: 'Mur instantané', desc: 'Fait pousser un mur de terre là où il tombe.', kind: 'shot', dmg: 0, r: 0, price: 0, base: true },
  repair: { name: 'Réparation', desc: '+30 points de vie (avant ton action).', kind: 'item', price: 0, base: true },
  shield: { name: 'Bouclier', desc: 'Absorbe les 50 prochains dégâts.', kind: 'item', price: 0, base: true },
  missile: { name: 'Missile guidé', desc: 'Après le sommet de sa course, il fonce vers l’ennemi le plus proche.', kind: 'shot', dmg: 34, r: 30, price: 150 },
  foreuse: { name: 'Foreuse', desc: 'Traverse la terre avant d’exploser.', kind: 'shot', dmg: 34, r: 34, price: 120 },
  laser: { name: 'Laser', desc: 'Tout droit, sans gravité ni vent, à travers le décor.', kind: 'shot', dmg: 28, r: 8, price: 180 },
  mine: { name: 'Mine', desc: 'Se pose au sol et explose quand un char s’en approche.', kind: 'shot', dmg: 36, r: 36, price: 120 },
  napalm: { name: 'Napalm', desc: 'Enflamme le sol pendant 3 tours.', kind: 'shot', dmg: 12, r: 20, price: 150 },
  pluie: { name: 'Pluie de bombes', desc: 'Une fusée qui appelle six bombes du ciel.', kind: 'shot', dmg: 18, r: 26, price: 220 },
  trounoir: { name: 'Mini trou noir', desc: 'Aspire les chars puis creuse un énorme trou.', kind: 'shot', dmg: 15, r: 70, price: 260 },
  teleport: { name: 'Téléporteur', desc: 'Ton char apparaît là où l’orbe tombe.', kind: 'shot', dmg: 0, r: 0, price: 140 },
  poule: { name: 'Poule explosive', desc: 'Atterrit, court vers l’ennemi… et explose.', kind: 'shot', dmg: 42, r: 45, price: 200 }
};

export const COLORS = {
  bleu: { name: 'Bleu océan', body: '#4aa3ff', dark: '#2a6fc4', price: 0 },
  rouge: { name: 'Rouge tomate', body: '#ff6b5b', dark: '#c43a2e', price: 0 },
  vert: { name: 'Vert pomme', body: '#7ed957', dark: '#4a9e2e', price: 60 },
  jaune: { name: 'Jaune canari', body: '#ffd23f', dark: '#c49a12', price: 60 },
  rose: { name: 'Rose bonbon', body: '#ff8fc8', dark: '#c4508c', price: 80 },
  violet: { name: 'Violet royal', body: '#a77bff', dark: '#6c45c4', price: 80 },
  noir: { name: 'Noir ninja', body: '#4a4a5a', dark: '#26262f', price: 120 },
  or: { name: 'Or massif', body: '#f5c542', dark: '#a8801a', price: 300 }
};

export const MAPS = {
  collines: { name: 'Les Collines', desc: 'Herbe tendre, cratères profonds.', sky: ['#8fd3ff', '#d9f2ff'], ground: { top: '#5cbf4a', dirt: '#9b6b43', dark: '#6e4a2c' }, gen: 'hills', grav: 1, wind: 1 },
  desert: { name: 'Le Désert', desc: 'Dunes molles et vent violent.', sky: ['#ffb36b', '#ffe3b0'], ground: { top: '#f2d28b', dirt: '#d9a95c', dark: '#a8783a' }, gen: 'dunes', grav: 1, wind: 1.7 },
  banquise: { name: 'La Banquise', desc: 'Ça glisse à l’atterrissage.', sky: ['#a9d8ff', '#f0faff'], ground: { top: '#ffffff', dirt: '#bfe3f5', dark: '#7fb3d4' }, gen: 'ice', grav: 1, wind: 1.2, ice: true },
  ville: { name: 'La Ville en ruines', desc: 'Immeubles à démolir pour se mettre à couvert.', sky: ['#9aa7c7', '#dfe4f0'], ground: { top: '#8a8f99', dirt: '#6a6e78', dark: '#4a4d55' }, gen: 'city', grav: 1, wind: 0.9 },
  volcan: { name: 'Le Volcan', desc: 'Lave au fond et éruptions tous les 4 tours.', sky: ['#5a2030', '#ff8a5c'], ground: { top: '#5a4040', dirt: '#3d2b2b', dark: '#241818' }, gen: 'volcano', grav: 1, wind: 1, lava: true, erupt: true },
  lune: { name: 'La Lune', desc: 'Gravité faible, pas de vent, sauts géants.', sky: ['#0b0a24', '#2b2856'], ground: { top: '#d8d8e6', dirt: '#a9a9bd', dark: '#77778f' }, gen: 'moon', grav: 0.45, wind: 0 },
  iles: { name: 'Les Îles flottantes', desc: 'Pas de sol en bas : qui tombe, perd.', sky: ['#ffb8d9', '#c9e8ff'], ground: { top: '#7ed957', dirt: '#a07a52', dark: '#6e5038' }, gen: 'islands', grav: 1, wind: 1, void: true },
  bonbons: { name: 'Le Château de bonbons', desc: 'Sol élastique : les obus rebondissent une fois.', sky: ['#ffd1ec', '#fff3c9'], ground: { top: '#ff8fc8', dirt: '#ffd9a0', dark: '#e0a060' }, gen: 'candy', grav: 1, wind: 1, bouncy: true }
};
export const MAP_ORDER = ['collines', 'desert', 'banquise', 'ville', 'volcan', 'iles', 'lune', 'bonbons'];

// inv : armes spéciales emportées (l'obus est illimité) ; sk : adresse (0 à 1) ; ar : blindage (part des dégâts absorbée)
export const ENEMIES = {
  grognon: { name: 'Grognon', hp: 70, err: 0.22, inv: {}, shape: 'grognon', color: '#8e8aa8' },
  canonnier: { name: 'Canonnier', hp: 85, err: 0.14, inv: { triple: 2 }, shape: 'canonnier', color: '#7a8f6a', acc: 'cap' },
  mortier: { name: 'Mortier', hp: 90, err: 0.09, inv: { frag: 2, pluie: 1 }, shape: 'mortier', color: '#8f6a6a', acc: 'goggles' },
  sniper: { name: 'Fine Gâchette', hp: 65, err: 0.06, inv: { laser: 1 }, shape: 'sniper', color: '#5f6f8f', acc: 'scope', skB: 0.08 },
  sauteur: { name: 'Kangourou', hp: 75, err: 0.12, inv: { rebond: 3 }, shape: 'sauteur', color: '#c98b5a', acc: 'ears', jumpy: 1 },
  pyromane: { name: 'Pyromane', hp: 80, err: 0.12, inv: { napalm: 2 }, shape: 'pyromane', color: '#d0603a', acc: 'flame' },
  sapeur: { name: 'Sapeur', hp: 90, err: 0.12, inv: { foreuse: 2, mine: 2 }, shape: 'sapeur', color: '#9a8a4a', acc: 'lamp' },
  artificier: { name: 'Artificier', hp: 85, err: 0.1, inv: { frag: 2, gros: 2, pluie: 1 }, shape: 'artificier', color: '#6a5a8f', acc: 'fuse' },
  coffre: { name: 'Coffre-Fort', hp: 135, err: 0.14, inv: { gros: 2, shield: 1 }, shape: 'coffre', color: '#7f8a94', acc: 'rivets', body: 'box', ar: 0.2, skB: -0.05 },
  clown: { name: 'Farceur', hp: 75, err: 0.12, inv: { poule: 2, trounoir: 1 }, shape: 'clown', color: '#e07ab8', acc: 'nose' },
  // boss
  sergent: { name: 'Sergent Bougon', hp: 200, err: 0.1, inv: { triple: 3, gros: 2, repair: 1 }, shape: 'sergent', color: '#6b7f3a', acc: 'helmet', body: 'box', boss: true, big: 1.45 },
  scorpion: { name: 'Scorpion Ronchon', hp: 220, err: 0.08, inv: { frag: 3, rebond: 3, missile: 1, repair: 1 }, shape: 'scorpion', color: '#c98b2e', acc: 'stinger', boss: true, big: 1.45 },
  yeti: { name: 'Le Yéti Blindé', hp: 230, err: 0.1, inv: { gros: 3, frag: 2, shield: 1 }, shape: 'yeti', color: '#dfe8f0', acc: 'fur', body: 'box', boss: true, ar: 0.1, big: 1.5 },
  demolisseur: { name: 'Le Démolisseur', hp: 260, err: 0.08, inv: { gros: 3, foreuse: 3, shield: 1 }, shape: 'demolisseur', color: '#e0a020', acc: 'blade', body: 'box', boss: true, ar: 0.15, big: 1.5 },
  salamandre: { name: 'La Salamandre', hp: 250, err: 0.07, inv: { napalm: 3, pluie: 1, gros: 2, repair: 1 }, shape: 'salamandre', color: '#e8502e', acc: 'crest', boss: true, big: 1.5 },
  baron: { name: 'Le Baron Volant', hp: 240, err: 0.06, inv: { missile: 3, triple: 3, trounoir: 1, repair: 1 }, shape: 'baron', color: '#8a4fd8', acc: 'pilot', boss: true, big: 1.45 },
  martien: { name: 'Le Martien Grincheux', hp: 260, err: 0.05, inv: { laser: 3, pluie: 2, shield: 1 }, shape: 'martien', color: '#6fd36f', acc: 'antennae', boss: true, big: 1.5 },
  patissier: { name: 'Le Pâtissier Fou', hp: 280, err: 0.05, inv: { poule: 3, frag: 3, rebond: 2, repair: 1 }, shape: 'patissier', color: '#f2b8d8', acc: 'chef', boss: true, big: 1.5 },
  grincheux: { name: 'Grincheux', hp: 220, err: 0.05, inv: { missile: 2, gros: 2, frag: 2 }, shape: 'grincheux', color: '#4a7fd0', acc: 'crown', boss: true, big: 1.35 },
  ronchonnot: { name: 'Ronchonnot', hp: 220, err: 0.05, inv: { laser: 2, napalm: 2, triple: 2 }, shape: 'ronchonnot', color: '#e8862e', acc: 'crown', boss: true, big: 1.35 },
  roi: { name: 'Le Roi Ronchon', hp: 400, err: 0.07, inv: { triple: 3, pluie: 2, gros: 3, missile: 2, shield: 1, repair: 1 }, shape: 'roi', color: '#6a3fa0', acc: 'king', boss: true, ar: 0.1, big: 1.55 }
};

// Campagne : vous deux contre l'ordinateur
export const MISSIONS = [
  { name: 'Les premiers grognements', map: 'collines', players: [0.1, 0.2], enemies: [['grognon', 0.75], ['grognon', 0.88]], tip: 'Deux Grognons maladroits. Échauffement !' },
  { name: 'La colline aux trois chars', map: 'collines', players: [0.08, 0.18], enemies: [['grognon', 0.62], ['grognon', 0.78], ['canonnier', 0.9]] },
  { name: 'Mirage', map: 'desert', players: [0.1, 0.22], enemies: [['canonnier', 0.7], ['grognon', 0.82], ['grognon', 0.92]], unlock: 'desert', tip: 'Le vent du désert souffle fort : regardez la flèche.' },
  { name: 'Tempête de sable', map: 'desert', players: [0.12, 0.88], enemies: [['canonnier', 0.45], ['canonnier', 0.55], ['grognon', 0.5]], tip: 'Ils sont au milieu, vous êtes de chaque côté.' },
  { name: 'Patinoire', map: 'banquise', players: [0.08, 0.2], enemies: [['canonnier', 0.7], ['mortier', 0.85], ['grognon', 0.93]], unlock: 'banquise' },
  { name: 'Le Yéti Blindé', map: 'banquise', players: [0.1, 0.25], enemies: [['yeti', 0.82]], boss: true, tip: 'Premier boss : 230 points de vie, de gros obus. Dispersez-vous.' },
  { name: 'Démolition', map: 'ville', players: [0.07, 0.18], enemies: [['mortier', 0.6], ['canonnier', 0.72], ['canonnier', 0.84], ['grognon', 0.93]], unlock: 'ville' },
  { name: 'Ça chauffe', map: 'volcan', players: [0.1, 0.22], enemies: [['mortier', 0.68], ['canonnier', 0.8], ['mortier', 0.9]], unlock: 'volcan', tip: 'Ne tombez pas dans la lave. Éruption tous les 4 tours.' },
  { name: 'Le grand vide', map: 'iles', players: [0.1, 0.24], enemies: [['canonnier', 0.66], ['mortier', 0.8], ['canonnier', 0.92]], unlock: 'iles', tip: 'Poussez-les dans le vide !' },
  { name: 'Petit pas pour un char', map: 'lune', players: [0.1, 0.22], enemies: [['mortier', 0.7], ['mortier', 0.82], ['canonnier', 0.92]], unlock: 'lune' },
  { name: 'Indigestion', map: 'bonbons', players: [0.07, 0.18], enemies: [['mortier', 0.62], ['canonnier', 0.72], ['mortier', 0.84], ['canonnier', 0.93]], unlock: 'bonbons' },
  { name: 'Le Roi Ronchon', map: 'volcan', players: [0.08, 0.2], enemies: [['roi', 0.82], ['grognon', 0.64]], boss: true, tip: 'Le boss final : 400 points de vie, et il triche un peu.' }
];

export const START_UNLOCKED = { tanks: ['tortue', 'mammouth', 'furet'], colors: ['bleu', 'rouge'] };
export const DUEL_WINS = 3;
