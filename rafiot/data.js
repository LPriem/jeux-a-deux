// Contenu du Rafiot — zone 1 : les Brumes de Guimauve

export const INTRO = {
  title: "L'héritage",
  text: [
    "Le notaire était formel : vous héritez du <b>Rafiot</b>, un navire volant rafistolé avec du scotch et de l'optimisme.",
    "Vous héritez aussi de <b>Moteur</b>, un hamster dépressif qui fait tourner l'hélice, et d'une mission : livrer un <b>œuf géant</b> à la Reine des Nuages, à l'autre bout de l'Archipel.",
    "En s'enfuyant, le notaire a crié : « Surtout, ne le laissez pas éclore avant ! »",
    "L'œuf vient de bouger."
  ]
};

export const HOWTO = {
  b: ["Incline ton téléphone (ou glisse le doigt) pour piloter.", "Évite rochers, orages, mouettes et baleines.", "Ramasse les caisses de ferraille.", "Tu vois les dangers, pas l'état du bateau : préviens le Mécano !"],
  m: ["Frotte les fuites pour les colmater.", "Tapote les feux pour les éteindre.", "Glisse une graine du sac jusqu'au hamster pour avancer plus vite. Pas trop : il fait la sieste quand il a trop mangé.", "Tu vois le bateau, pas le ciel : écoute le Barreur !"]
};

export const ZONE = { name: 'Les Brumes de Guimauve', num: 1 };

// Traversées : longueur en unités d'écran et densité des dangers
export const LEGS = [
  { len: 21, gapA: 1.15, gapB: 0.75, w: { rock: 6, bird: 2, storm: 0, whale: 0 }, crates: 9, moving: 0 },
  { len: 25, gapA: 1.0, gapB: 0.62, w: { rock: 6, bird: 3, storm: 2, whale: 0 }, crates: 10, moving: 0.15 },
  { len: 28, gapA: 0.95, gapB: 0.55, w: { rock: 6, bird: 3, storm: 2, whale: 1 }, crates: 11, moving: 0.25 },
  { len: 31, gapA: 0.9, gapB: 0.5, w: { rock: 6, bird: 3, storm: 3, whale: 1.5 }, crates: 12, moving: 0.35 },
  { len: 34, gapA: 0.85, gapB: 0.46, w: { rock: 6, bird: 4, storm: 3, whale: 2 }, crates: 13, moving: 0.45 },
  { len: 30, gapA: 1.1, gapB: 0.8, w: { rock: 5, bird: 2, storm: 1, whale: 0 }, crates: 12, moving: 0.3, boss: true }
];

export const MODULES = {
  gouvernail: { name: 'Gouvernail graissé', price: 20, who: 'Barreur', desc: 'Le bateau tourne plus vite et plus précisément.' },
  filet: { name: 'Filet à ferraille', price: 20, who: 'Barreur', desc: 'Les caisses de ferraille sont attrapées de beaucoup plus loin.' },
  grenouille: { name: 'Extincteur-grenouille', price: 25, who: 'Mécano', desc: 'Une grenouille crache de l’eau : les feux s’éteignent deux fois plus vite.' },
  pompe: { name: 'Pompe à manivelle', price: 30, who: 'Mécano', desc: 'Un levier pour vider l’eau de la cale à toute vitesse.' },
  coque: { name: 'Coque renforcée', price: 30, who: 'Les deux', desc: '+25 points de coque maximum, et réparation complète.' },
  hamster2: { name: 'Deuxième hamster', price: 35, who: 'Mécano', desc: 'Le moteur a faim deux fois moins vite. Ils s’appellent Moteur et Moteur 2.' },
  voile: { name: 'Voile turbo', price: 35, who: 'Barreur', desc: 'Un bouton turbo : 3 secondes d’accélération, puis il faut attendre.' },
  canon: { name: 'Canon à confettis', price: 45, who: 'Les deux', desc: 'Le Mécano charge les boulets, le Barreur tire sur les rochers et les mouettes.' }
};

export const PASSENGERS = {
  mamie: { name: 'Mamie Mouette', desc: 'Elle hurle les gros dangers au Barreur avant qu’ils arrivent.' },
  perroquet: { name: 'Le Perroquet Maudit', desc: 'Il crie de fausses alertes au Mécano, mais paie 5 ferrailles de loyer par traversée.' },
  troll: { name: 'Gérard le Troll', desc: 'Il colmate une fuite toutes les 12 secondes. Il est lourd : le bateau va un peu moins vite.' }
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
      bb: { t: "Vous lui proposez le poste ensemble. Gérard saute de joie et monte à bord. Le Rafiot s'enfonce de deux mètres dans le nuage.", e: { passenger: 'troll' } },
      cc: { t: "Vous payez chacun le péage. Gérard est si content qu'il vous offre sa collection de boulons. Elle est énorme.", e: { scrap: 15 } },
      ab: { t: "{A} fait un câlin pendant que {B} lui propose un emploi. Gérard accepte, et répare un peu la coque pour remercier.", e: { passenger: 'troll', hull: 10 } },
      ac: { t: "{A} fait un câlin, {B} paie le péage. Gérard pleure de joie si fort que le pont s'effondre. Sur votre bateau.", e: { hull: -15, scrap: 10 } },
      bc: { t: "{A} lui propose un emploi, {B} paie son péage. Gérard prend l'argent ET le poste. Il apprend vite.", e: { passenger: 'troll', scrap: -10 } }
    }
  }
];

export const BOSS = {
  intro: "Au bout des Brumes, un goéland gigantesque en casquette de douanier bloque le passage. « CONTRÔLE DES ŒUFS ! » Il commence à bombarder.",
  end: [
    "Le Grand Goéland Douanier s'éloigne dans un nuage de plumes et de formulaires.",
    "Dans la cale, un craquement. L'œuf s'est fendu. Un petit œil jaune vous regarde… puis se referme.",
    "Les Brumes de Guimauve sont derrière vous. La suite du voyage, au prochain épisode."
  ]
};

export const CRASHES = [
  "Le Rafiot pique du nez et finit planté dans un champ de choux géants. L'agriculteur vous facture les dégâts.",
  "Vous atterrissez dans la piscine d'un club de grenouilles. Elles vous aident à repartir, contre une partie de votre ferraille.",
  "Le bateau rebondit trois fois sur un nuage mou avant de s'arrêter. Le hamster refuse d'en parler.",
  "Crash dans la cour d'une école de pigeons. Les élèves prennent des notes. Le professeur vous fait payer la séance."
];

export const BOSS_CRASH = "Le goéland vous renvoie au port d'un grand coup d'aile, avec un procès-verbal. Réparez, puis retentez le passage !";

export const PARROT_LINES = ['FEU ! FEU !… non j’rigole.', 'UNE FUITE !… ah non.', 'LE HAMSTER EST MORT !… il dort.', 'Baleine à bâbord !… c’était un nuage.', 'On coule !… pas encore.'];
export const MAMIE_LINES = { whale: 'BALEINE !', storm: 'ORAGE !', bird: 'MOUETTES ! Pas moi, hein.', bomb: 'ATTENTION !' };
