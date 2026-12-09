// Contenu du Rafiot — zone 1 : la Mer de Guimauve

export const INTRO = {
  title: "L'héritage",
  text: [
    "Le notaire était formel : vous héritez du <b>Rafiot</b>, un vieux bateau rafistolé avec du scotch et de l'optimisme.",
    "Vous héritez aussi de <b>Moteur</b>, un hamster dépressif qui fait tourner la roue à aubes, et d'une mission : livrer un <b>œuf géant</b> à la Reine des Mers, à l'autre bout de l'Archipel.",
    "En s'enfuyant, le notaire a crié : « Surtout, ne le laissez pas éclore avant ! »",
    "L'œuf vient de bouger."
  ]
};

export const HOWTO = {
  b: ["Incline ton téléphone (ou glisse le doigt) pour barrer.", "Évite récifs, requins, tourbillons, barils de poudre et tout ce qui a des tentacules. Les cercles jaunes, c'est là que ça va tomber.", "Repêche la ferraille et les sacs de graines : sans graines, le hamster ne mange pas.", "Tu vois la mer, pas la cale : préviens le Mécano de ce qui arrive !"],
  m: ["Frotte les fuites, tapote les feux, chasse les crabes et les mouettes d'une tape.", "Glisse une graine du sac jusqu'au hamster. Pas trop : il fait la sieste quand il a trop mangé.", "Dans le brouillard, tapote la lanterne : le Barreur ne voit que ce qu'elle éclaire.", "Tu vois la cale, pas la mer : écoute le Barreur !"]
};

export const ZONE = { name: 'La Mer de Guimauve', num: 1 };

// Traversées : longueur (en écrans), densité, poids des dangers, objets à repêcher, péripéties (zones)
export const LEGS = [
  { len: 28, gapA: 0.95, gapB: 0.62, w: { reef: 6, shark: 2.5, shoal: 2, gulls: 1.2, crabs: 0.8 }, items: { crate: 8, seeds: 4, bottle: 1, castaway: 1 }, moving: 0.15,
    events: [{ at: 11, len: 4, type: 'current', dir: 1 }, { at: 19, len: 4.5, type: 'current', dir: -1 }] },
  { len: 32, gapA: 0.88, gapB: 0.55, w: { reef: 6, shark: 3, shoal: 2, whirl: 2, mine: 2, gulls: 1.5, crabs: 1 }, items: { crate: 9, seeds: 4, bottle: 2, castaway: 1 }, moving: 0.25,
    events: [{ at: 12, len: 6.5, type: 'fog' }, { at: 24, len: 3.5, type: 'current', dir: 1 }] },
  { len: 34, gapA: 0.82, gapB: 0.5, w: { reef: 6, shark: 3, shoal: 1.5, whirl: 2, mine: 2.5, whale: 1.6, gulls: 1.5, crabs: 1 }, items: { crate: 10, seeds: 5, bottle: 2, castaway: 1 }, moving: 0.3,
    events: [{ at: 10, len: 9, type: 'pirate' }, { at: 25, len: 6, type: 'waves' }] },
  { len: 36, gapA: 0.78, gapB: 0.46, w: { reef: 6, shark: 3, shoal: 1.5, whirl: 2.5, mine: 2.5, whale: 2, tentacle: 1.2, gulls: 1.5, crabs: 1.2 }, items: { crate: 10, seeds: 5, bottle: 2, castaway: 1 }, moving: 0.35,
    events: [{ at: 7, len: 10, type: 'storm' }, { at: 23, len: 6, type: 'fog' }] },
  { len: 38, gapA: 0.74, gapB: 0.42, w: { reef: 6, shark: 3.5, shoal: 1.5, whirl: 2.5, mine: 3, whale: 2, tentacle: 1.5, gulls: 1.8, crabs: 1.3 }, items: { crate: 11, seeds: 6, bottle: 2, castaway: 1 }, moving: 0.45,
    events: [{ at: 9, len: 8, type: 'kraken' }, { at: 23, len: 9, type: 'storm' }, { at: 25, len: 6, type: 'waves' }] },
  { len: 32, gapA: 0.95, gapB: 0.7, w: { reef: 5, shark: 2, mine: 2, whirl: 1.5, gulls: 1 }, items: { crate: 10, seeds: 5, bottle: 2, castaway: 0 }, moving: 0.3, boss: true,
    events: [{ at: 16, len: 7, type: 'fog' }] }
];

export const EVENT_NAMES = {
  current: 'Courant marin !', fog: 'Brouillard !', pirate: 'Des pirates !', waves: 'Vagues scélérates !',
  storm: 'Tempête !', kraken: 'Le Kraken !'
};

export const MODULES = {
  gouvernail: { name: 'Gouvernail graissé', price: 20, who: 'Barreur', desc: 'Le bateau tourne plus vite et plus précisément.' },
  filet: { name: 'Filet de pêche', price: 20, who: 'Barreur', desc: 'Ferraille, graines et bouteilles sont repêchées de beaucoup plus loin.' },
  grenouille: { name: 'Extincteur-grenouille', price: 25, who: 'Mécano', desc: 'Une grenouille crache de l’eau : les feux s’éteignent deux fois plus vite.' },
  phare: { name: 'Lanterne de phare', price: 25, who: 'Les deux', desc: 'La lanterne éclaire plus loin et s’éteint deux fois moins vite.' },
  grenier: { name: 'Grenier à graines', price: 25, who: 'Mécano', desc: 'On peut stocker 25 graines au lieu de 12, et chaque sac en contient plus.' },
  pompe: { name: 'Pompe à manivelle', price: 30, who: 'Mécano', desc: 'Un levier pour vider l’eau de la cale à toute vitesse.' },
  coque: { name: 'Coque renforcée', price: 30, who: 'Les deux', desc: '+25 points de coque maximum, et réparation complète.' },
  hamster2: { name: 'Deuxième hamster', price: 35, who: 'Mécano', desc: 'Le moteur a faim deux fois moins vite. Ils s’appellent Moteur et Moteur 2.' },
  voile: { name: 'Voile turbo', price: 35, who: 'Barreur', desc: 'Un bouton turbo : 3 secondes d’accélération, puis il faut attendre.' },
  canon: { name: 'Canon à confettis', price: 45, who: 'Les deux', desc: 'Le Mécano charge les boulets, le Barreur tire sur les récifs, requins, barils et pirates.' }
};

export const PASSENGERS = {
  mamie: { name: 'Mamie Mouette', desc: 'Elle hurle les gros dangers au Barreur avant qu’ils arrivent.' },
  perroquet: { name: 'Le Perroquet Maudit', desc: 'Il crie de fausses alertes au Mécano, mais paie 5 ferrailles de loyer par traversée.' },
  troll: { name: 'Gérard le Troll', desc: 'Il colmate une fuite toutes les 12 secondes et chasse les crabes. Il est lourd : le bateau va un peu moins vite.' }
};

// Escales : 3 choix, 6 issues (aa, bb, cc, ab, ac, bc).
// {A} = joueur qui a pris la 1re lettre de la paire, {B} = la 2e.
export const ISLANDS = [
  {
    name: "L'Île des Moutons Percepteurs",
    scene: 'sheep', sky: ['#ffd6a5', '#fdffb6'],
    text: "Un comité de moutons en cravate vous attend sur le ponton. Le plus gros tamponne un formulaire : « TAXE D'AMARRAGE. 15 ferrailles. Ou une chanson. » Ils ont l'air très sérieux.",
    choices: { a: 'Payer en marmonnant', b: 'Chanter une chanson de marin', c: 'Proposer de tondre le chef' },
    out: {
      aa: { t: "Vous payez chacun la taxe. Ravis de cette double recette, les moutons vous traitent de « clients exemplaires » et recousent votre coque avec de la laine.", e: { scrap: -15, hull: 20 } },
      bb: { t: "Votre duo est si faux que les moutons pleurent. D'émotion, prétendent-ils. Ils vous dispensent de taxe et vous glissent un pourboire pour que vous arrêtiez.", e: { scrap: 10 } },
      cc: { t: "Vous sortez tous les deux des ciseaux. Panique générale : le chef s'enfuit en lâchant sa caisse. Un bélier vous charge au départ, mais la caisse était pleine.", e: { scrap: 25, hull: -10 } },
      ab: { t: "{A} paie la taxe pendant que {B} chante. Les moutons croient à une animation commerciale et exigent un rappel. {B} chante quarante minutes ; {A} récupère la monnaie.", e: { scrap: -5, hull: 10 } },
      ac: { t: "{A} tend poliment la ferraille… pendant que {B} brandit des ciseaux derrière. Le chef croit à un braquage, empoche l'argent ET s'enfuit en hurlant.", e: { scrap: -15 } },
      bc: { t: "{A} chante pour distraire le chef pendant que {B} le tond en douce. Il repart en slip de laine sans rien remarquer. Avec toute cette laine, vous isolez la coque.", e: { hullMax: 15, hull: 15 } }
    }
  },
  {
    name: "L'Île du Volcan Susceptible",
    scene: 'volcano', sky: ['#ffadad', '#ffd6a5'],
    text: "Un volcan à moustache gronde au milieu de l'île. Les habitants chuchotent : « Il boude. Personne ne lui a souhaité son anniversaire. » Des cailloux brûlants commencent à pleuvoir.",
    choices: { a: 'Lui chanter joyeux anniversaire', b: "Lui offrir l'œuf en cadeau", c: 'Fuir en courant' },
    out: {
      aa: { t: "Vous chantez à deux voix. Le volcan pleure de la lave de joie et vous offre une grenouille cracheuse d'eau qui l'aidait à ne pas surchauffer.", e: { module: 'grenouille' } },
      bb: { t: "Vous tendez l'œuf tous les deux. Le volcan est bouleversé : « C'est trop, je ne peux pas accepter. » Il le réchauffe un peu et vous donne sa tirelire.", e: { scrap: 20, egg: 1 } },
      cc: { t: "Vous fuyez main dans la main sous une pluie de cailloux. La coque morfle, mais vous ramassez de la ferraille tombée du ciel en courant.", e: { hull: -15, scrap: 10 } },
      ab: { t: "{A} chante pendant que {B} tend l'œuf. Le volcan croit que c'est le gâteau et essaie de le croquer. Vous le récupérez de justesse, dans un nuage de fumée.", e: { hull: -10, scrap: 15 } },
      ac: { t: "{A} chante en solo pendant que {B} s'enfuit. Touché, le volcan adopte {A} comme meilleur ami pour la vie et boude désormais {B}.", e: { scrap: 20, hull: -5 } },
      bc: { t: "{A} veut offrir l'œuf, {B} veut fuir avec. Vous vous le disputez comme un ballon de rugby devant un volcan médusé, qui finit par vous jeter dehors.", e: { hull: -10, scrap: 5 } }
    }
  },
  {
    name: "L'Île des Pirates Végans",
    scene: 'pirates', sky: ['#caffbf', '#9bf6ff'],
    text: "Un équipage de pirates terrifiants vous encercle. Leur capitaine, qui a une jambe de bois sculptée en carotte, hurle : « Vos légumes ou la vie ! » Vous n'avez aucun légume.",
    choices: { a: 'Leur donner les graines du hamster', b: 'Prétendre être des légumes', c: 'Les défier aux dés' },
    out: {
      aa: { t: "Vous leur donnez chacun un sac de graines. Le hamster vous regarde avec haine. Les pirates, comblés, vous offrent leur vieux canon à confettis.", e: { module: 'canon' } },
      bb: { t: "L'un fait la courgette, l'autre le poireau. Les pirates sont émus aux larmes et vous invitent à dîner. Ils réparent même le bateau pendant le dessert.", e: { hullFull: 1 } },
      cc: { t: "Partie de dés endiablée. Vous gagnez tout, y compris le chapeau du capitaine, qui sanglote dans sa carotte.", e: { scrap: 30 } },
      ab: { t: "{A} tend les graines pendant que {B} se déguise en poivron. Les pirates prennent les graines… et essaient de cuisiner {B}. Fuite sous une pluie de tomates.", e: { hull: -10 } },
      ac: { t: "{A} offre les graines, {B} lance un défi aux dés et gagne. Pour se consoler, les pirates vous refilent leur perroquet, dont ils ne supportaient plus les blagues.", e: { passenger: 'perroquet' } },
      bc: { t: "{A} se fait passer pour un navet pendant que {B} joue aux dés. Le navet qui parle déconcentre tout l'équipage : victoire facile.", e: { scrap: 20, hull: 10 } }
    }
  },
  {
    name: "L'Île de Mamie Mouette",
    scene: 'gull', sky: ['#bdb2ff', '#ffc6ff'],
    text: "Sur un rocher, une vieille mouette en châle tricote une écharpe de quarante mètres. « Ah, des jeunes ! Vous m'emmenez voir ma sœur ? Je donnerai des indications. Très fort. »",
    choices: { a: "L'embarquer avec plaisir", b: "Dire qu'il n'y a plus de place", c: 'Lui commander une voile tricotée' },
    out: {
      aa: { t: "Vous l'aidez tous les deux à monter. Elle s'installe à la proue avec ses lunettes et promet de crier dès qu'elle voit un danger. Elle commence tout de suite, pour s'entraîner.", e: { passenger: 'mamie' } },
      bb: { t: "Vous refusez en chœur. Elle vous jette ses aiguilles à tricoter, en métal. Vous les revendez.", e: { scrap: 10 } },
      cc: { t: "Elle tricote à toute vitesse une voile magnifique, avec des pompons. Elle marche étonnamment bien.", e: { module: 'voile' } },
      ab: { t: "{A} l'invite, {B} refuse. Elle monte quand même et s'assoit à la place de {B}, qu'elle appelle désormais « le malpoli ».", e: { passenger: 'mamie' } },
      ac: { t: "{A} l'embarque et {B} lui commande une voile. Elle tricote pendant le trajet, et facture la laine.", e: { passenger: 'mamie', scrap: -10 } },
      bc: { t: "{A} refuse de l'emmener, {B} commande une voile. Vexée, elle tricote une voile où l'on peut lire « {A} EST MÉCHANT ». Elle marche quand même.", e: { module: 'voile' } }
    }
  },
  {
    name: "Le Pont de Gérard le Troll",
    scene: 'troll', sky: ['#a0c4ff', '#caffbf'],
    text: "Un troll immense pleure sur un pont. « Je m'appelle Gérard. Plus personne ne paie mon péage, alors je suis au chômage. » Il renifle si fort que tout le pont tremble.",
    choices: { a: 'Lui faire un câlin', b: "L'embaucher comme matelot", c: 'Payer son péage (cher)' },
    out: {
      aa: { t: "Double câlin. Gérard est tellement ému qu'il répare votre coque à mains nues, et la renforce au passage.", e: { hullMax: 10, hullFull: 1 } },
      bb: { t: "Vous lui proposez le poste ensemble. Gérard saute de joie et monte à bord. Le Rafiot s'enfonce de deux mètres dans l'eau.", e: { passenger: 'troll' } },
      cc: { t: "Vous payez chacun le péage. Gérard est si content qu'il vous offre sa collection de boulons. Elle est énorme.", e: { scrap: 15 } },
      ab: { t: "{A} fait un câlin pendant que {B} lui propose un emploi. Gérard accepte, et répare un peu la coque pour remercier.", e: { passenger: 'troll', hull: 10 } },
      ac: { t: "{A} fait un câlin, {B} paie le péage. Gérard pleure de joie si fort que le pont s'effondre. Sur votre bateau.", e: { hull: -15, scrap: 10 } },
      bc: { t: "{A} lui propose un emploi, {B} paie son péage. Gérard prend l'argent ET le poste. Il apprend vite.", e: { passenger: 'troll', scrap: -10 } }
    }
  }
];

export const BOSS = {
  intro: "Au bout de la mer, un goéland gigantesque en casquette de douanier garde le détroit. « CONTRÔLE DES ŒUFS ! » Il commence à bombarder. Esquivez les cercles !",
  end: [
    "Le Grand Goéland Douanier s'éloigne dans un nuage de plumes et de formulaires.",
    "Dans la cale, un craquement. L'œuf s'est fendu. Un petit œil jaune vous regarde… puis se referme.",
    "La Mer de Guimauve est derrière vous. La suite du voyage, au prochain épisode."
  ]
};

export const CRASHES = [
  "Le Rafiot s'échoue sur une plage de sable rose. Un crabe en gilet vous facture le parking.",
  "Vous coulez à moitié devant un club de plongée de grenouilles. Elles vous renflouent, contre une partie de votre ferraille.",
  "Le bateau se retourne, se re-retourne, et repart dans le bon sens. Le hamster refuse d'en parler.",
  "Naufrage dans le jardin d'une sirène, qui vous fait payer ses coraux cassés."
];

export const BOSS_CRASH = "Le goéland vous renvoie au port d'un grand coup d'aile, avec un procès-verbal. Réparez, puis retentez le passage !";

export const PARROT_LINES = ['FEU ! FEU !… non j’rigole.', 'UNE FUITE !… ah non.', 'LE HAMSTER EST MORT !… il dort.', 'KRAKEN !… c’était une algue.', 'On coule !… pas encore.', 'UN CRABE !… ah si, là.'];
export const MAMIE_LINES = { whale: 'BALEINE !', whirl: 'TOURBILLON !', mine: 'BARIL DE POUDRE !', tentacle: 'TENTACULE !', shark: 'REQUIN !', gulls: 'MOUETTES ! Pas moi, hein.' };
