// Every word of the site, in English and in French. Each page is drawn in one language (pages.tsx), read here through
// the Copy context.

import { createContext, useContext } from 'react'

export const SITE = 'https://rustart.rateur.fr'
export const REPO = 'https://github.com/Rateur/rustart'
export const DOWNLOAD = `${REPO}/releases/latest/download/Rustart-setup.exe`
export const RELEASES = `${REPO}/releases`
export const ISSUES = `${REPO}/issues`
export const DISCUSSIONS = `${REPO}/discussions`
export const CONTRIBUTING = `${REPO}/blob/main/.github/CONTRIBUTING.md`
export const LICENSE = `${REPO}/blob/main/LICENSE`
export const SUMI = 'https://sumi-island.com'

export type Lang = 'en' | 'fr'

const en = {
  lang: 'en' as Lang,
  locale: 'en_GB',
  paths: { home: '/', legal: '/legal/', docs: '/docs/' },
  meta: {
    title: 'Rustart: all your games, in one window',
    description: 'A free, open-source fullscreen launcher for Windows. It reads your Steam, Epic Games, GOG Galaxy, Xbox and Modrinth games from their own files, with no account, and plays them with a controller.',
    logo: 'The Rustart logo: three panes of glass, the front one carrying a play triangle.',
    legalTitle: 'Legal notice · Rustart',
    legalDescription: 'Who publishes rustart.rateur.fr, who hosts it, and what it does with your data: nothing.',
  },
  other: { lang: 'fr' as Lang, label: 'Français', name: 'Lire en français' },
  nav: { stores: 'Stores', playing: 'Playing', docs: 'Docs', open: 'Open source' },
  docs: {
    title: 'Documentation',
    description: 'How to install Rustart, play with it, change its settings, and help build it.',
    lead: 'Everything about Rustart, from the first launch to your first pull request.',
    groups: { start: 'Start here', reference: 'Reference', contribute: 'Contribute' },
    contents: 'Contents',
    onThisPage: 'On this page',
    edit: 'Edit this page on GitHub',
    previous: 'Previous',
    next: 'Next',
  },
  menu: 'Sections',
  menuButton: 'Menu',
  skip: 'Skip to the content',
  home: 'Rustart, home',
  download: 'Download',
  star: 'Star',
  starLabel: 'Star Rustart on GitHub',

  title: 'All your games, in one window.',
  lead: 'Rustart is a free fullscreen launcher for Windows that gathers your games from Steam, Epic Games, GOG Galaxy, Xbox and Modrinth, and plays them with a controller or a keyboard.',
  get: 'Download for Windows',
  starOnGitHub: 'Star on GitHub',
  note: 'Windows 10 and 11, 64-bit. Free and open source, MIT licence.',
  demo: 'The real interface, working in this page, with well-known games from each store. On your PC, Rustart shows yours.',
  worksWith: 'Reads the games of',

  ui: {
    screens: 'Screens',
    home: 'Home',
    library: 'Library',
    filter: 'Filter',
    all: 'All',
    installed: 'Installed',
    continue: 'Continue',
    play: 'Play',
    preparing: 'Getting ready',
    started: 'Here we go',
    quit: 'Quit the game',
    quitting: 'Closing…',
    notInstalled: 'Not installed',
    install: (store: string) => `Install with ${store}`,
    installing: (store: string) => `Rustart opens ${store}: the game installs there.`,
    facts: (store: string, last: string, installed: boolean) => (!installed ? `${store}, not installed yet` : last ? `${store}, played ${last}` : store),
    closing: (name: string) => `Closing ${name}`,
    opening: (store: string) => `Opening with ${store}`,
    running: (clock: string) => `Launched ${clock} ago. Rustart closes while you play and comes back when you’re done.`,
    clock: (seconds: number) => `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')}`,
    ended: (minutes: number, reopened: string[]) => `Game over, ${minutes} min. Reopened: ${reopened.join(', ')}.`,
    summary: (game: string, minutes: number, reopened: string[]) => `${game}, ${minutes} min. Reopened: ${reopened.join(', ')}.`,
    days: { today: 'today', yesterday: 'yesterday', sunday: 'on Sunday', dec10: 'on 10 December', dec3: 'on 3 December' },
    mb: 'MB',
    gb: 'GB',
  },

  stores: {
    title: 'Five stores, read from your disk',
    lead: 'Rustart reads the files each store already keeps on your PC. It never asks for an account, and never opens a store’s login, tokens or cookies.',
    list: {
      steam: 'libraryfolders.vdf and each game’s appmanifest',
      epic: 'the launcher’s manifests and its catalogue cache',
      gog: 'a copy of Galaxy’s own database',
      xbox: 'the XboxGames folder of each drive, Microsoft Store games too',
      modrinth: 'the profiles of a copy of the app’s database, never its accounts',
    },
    reads: 'Reads',
    games: (store: string) => `Games from ${store} in the preview`,
    others: 'The others open from the Launchers tab',
    othersText: 'Every store installed on your PC gets a tile there, to install or update a game. Games from the EA app, Ubisoft Connect, Battle.net, Amazon Games and itch.io come to the library next: they are on the roadmap.',
    detail: 'Every store, in detail',
    art: 'Each game gets its store’s own artwork, downloaded once in a sharper version, and the interface takes on its colours.',
    launch: 'Play goes through the store, as the game’s own shortcut would. Rustart never starts a game by its .exe.',
  },

  playing: {
    title: 'When you press Play',
    steps: [
      { tab: 'Close', lead: 'The programs you chose close.', rest: 'Wallpaper Engine, Discord, a browser: tick them once, and Rustart asks each one to close, as its own close button would. One that refuses, to keep your work, stays open.' },
      { tab: 'Launch', lead: 'The store starts the game.', rest: 'Rustart waits for it: up to five minutes, if the store updates first or asks you to sign in.' },
      { tab: 'Play', lead: 'Rustart steps aside.', rest: 'Once the game has the screen, Rustart closes its own window, so the game gets the memory the interface was using. An icon in the notification area keeps its menu.' },
      { tab: 'Return', lead: 'Everything comes back.', rest: 'When the game’s last process ends, Rustart reopens the programs it closed and returns where you were. Even if it was stopped halfway, its next start reopens them.' },
    ],
    stepsLabel: 'Steps',
    programs: 'Close before playing',
    programsHint: 'The programs open now, heaviest first. Those you tick close at launch and reopen at the end.',
    over: 'Game over',
  },

  rest: {
    title: 'And the rest',
    groups: [
      {
        name: 'Library',
        sum: 'Favourites, playtime, genres, hidden games, sorting, and a tab with your stores.',
        items: [
          ['Favourites', 'Pin the games you come back to.'],
          ['Playtime', 'How long you have played each game.'],
          ['Genres, found on their own', 'Rustart sorts your games by genre, with nothing to fill in.'],
          ['Hidden games', 'Out of sight behind a password. Only its Argon2 hash is kept.'],
          ['Search and sort', 'Find a game by typing its name, or sort by name, playtime or last played, either way.'],
          ['New games, on their own', 'Install a game in its store and it shows up in Rustart.'],
        ],
      },
      {
        name: 'Settings',
        sum: 'French or English, the glass on or off, storage per drive, and updates that come by themselves.',
        items: [
          ['French or English', 'The whole interface, in either language.'],
          ['Liquid glass, on or off', '196 MB of memory with it, 163 MB without, measured on version 0.1.0.'],
          ['Start with Windows', 'Off, until you turn it on.'],
          ['Storage per drive', 'What each drive holds, and how much room is left.'],
          ['Automatic updates', 'New versions come from GitHub Releases, each one checked against Rustart’s signature.'],
        ],
      },
      {
        name: 'Controls',
        sum: 'A controller from the couch, or the keyboard and mouse at the desk.',
        items: [
          ['Controller', 'The D-pad or the left stick moves, A confirms, B goes back.'],
          ['LB and RB', 'Switch between Home and the Library.'],
          ['Keyboard', 'The arrow keys move from game to game, Enter confirms, Escape goes back.'],
          ['Mouse', 'Point and click, as in any window.'],
          ['Fullscreen', 'The whole screen, like a console’s home.'],
        ],
      },
    ],
  },

  privacy: {
    title: 'No account. No telemetry.',
    text: 'Rustart reads what the stores already wrote on your disk and keeps your choices on your PC, beside the app. It never opens a store’s login, tokens or cookies, never touches a game’s process or memory, and never changes your power plan.',
    facts: [
      ['Account', 'None needed'],
      ['Telemetry', 'None: no analytics, no crash reports'],
      ['Network', 'Artwork from the stores’ servers, genres from their public catalogues, updates from GitHub'],
      ['Password', 'Only its Argon2 hash is kept'],
    ],
  },

  open: {
    title: 'Free, and built in the open',
    icon: 'The Rustart icon: three panes of glass on an ink tile, the front one with a play triangle.',
    blocks: [
      { title: 'A star helps it get found', text: 'Rustart has one maintainer and no ads. A star on GitHub costs you a click, and helps the next player looking for a launcher find it.' },
      { title: 'Bugs, ideas, code', text: 'Report a bug in the issues, bring an idea to Discussions. A small fix can go straight to a pull request; anything bigger starts with an issue.' },
    ],
    next: 'Coming next',
    roadmap: [
      'Games from the EA app, Ubisoft Connect, Battle.net, Amazon Games and itch.io',
      'One entry for a game you own in two stores',
      'Moving a game to another drive, through its store',
      'Your year in games, from the end of 2027',
      'Favourites and hidden games imported from Playnite',
      'A signed installer, for 1.0',
    ],
    issues: 'Report a bug',
    discussions: 'Discussions',
    contributing: 'How to contribute',
  },

  ways: {
    word: 'Download',
    // The word's width in em, so it spans the band exactly (Home.tsx).
    fit: 5.26,
    sentence: 'Rustart-setup.exe, the latest version, for Windows 10 and 11. It installs for your account only, with no admin rights.',
    others: 'Other ways to get it',
    releases: { title: 'Every version', text: 'Each release with its changes, on GitHub.', link: 'Releases page' },
    source: { title: 'Build it yourself', text: 'With Node.js 24, Rust and the Microsoft C++ Build Tools:' },
    unsigned: { title: 'Not signed yet', text: 'Your browser may hold the installer as rarely downloaded: keep it from the downloads list. Windows then warns about an unknown publisher: click More info, then Run anyway.', link: 'Installing, step by step' },
  },

  footer: {
    project: 'Project',
    community: 'Community',
    language: 'Language',
    elsewhere: 'By the same author',
    sumi: 'Sumi, an island for Windows',
    releases: 'Releases',
    licence: 'MIT licence',
    legal: 'Legal notice',
    trademarks: 'Steam, Epic Games, GOG, Xbox, Modrinth and the other names, logos and game artwork belong to their owners. Rustart isn’t affiliated with them; they are shown to say which stores it works with.',
    privacy: 'This site sets no cookies, stores nothing in your browser and measures nothing.',
    top: 'Back to the top',
  },

  legal: {
    title: 'Legal notice',
    sections: [
      { title: 'Publisher', text: ['This site is published by Rateur, a private individual, on a non-professional basis. As French law allows (LCEN, article 1-1, II), the publisher’s identity has been given to the host and is not published here.', 'Contact: through GitHub, at github.com/Rateur, or in the project’s issues.'] },
      { title: 'Host', text: ['GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, United States. Phone: +1 877 448 4820. The site is served by GitHub Pages.'] },
      { title: 'Personal data', text: ['This site sets no cookies, keeps nothing in your browser’s storage, runs no analytics and loads nothing from another server: its fonts and pictures come from the site itself.', 'As the host, GitHub logs the IP address of each visitor for security purposes, as it does for every GitHub Pages site. Its privacy statement explains what it keeps and for how long.', 'The download and GitHub links take you to github.com, where GitHub’s own terms and privacy statement apply.'] },
      { title: 'Intellectual property', text: ['Rustart and this site are free software under the MIT licence; their code is on GitHub.', 'Steam, Epic Games, GOG, Xbox, Modrinth, the EA app, Ubisoft Connect, Battle.net, Rockstar Games and the other names, logos and game artwork shown belong to their owners. They are used only to show which stores Rustart works with. Rustart isn’t affiliated with, endorsed or sponsored by any of them.', 'Store logos come from Simple Icons (CC0). The typeface, Hubot Sans, is under the SIL Open Font License.'] },
    ],
    privacyStatement: 'GitHub’s privacy statement',
    back: 'Back to the home page',
  },

  missing: {
    title: 'Nothing here',
    text: 'This page doesn’t exist, or doesn’t anymore.',
    back: 'Go to the home page',
  },
}

export type Copy = typeof en

const fr: Copy = {
  lang: 'fr',
  locale: 'fr_FR',
  paths: { home: '/fr/', legal: '/fr/mentions-legales/', docs: '/fr/docs/' },
  meta: {
    title: 'Rustart : tous tes jeux, une seule fenêtre',
    description: 'Un launcher plein écran pour Windows, gratuit et open source. Il lit tes jeux Steam, Epic Games, GOG Galaxy, Xbox et Modrinth dans leurs propres fichiers, sans compte, et se pilote à la manette.',
    logo: 'Le logo de Rustart : trois vitres, celle de devant avec un triangle de lecture.',
    legalTitle: 'Mentions légales · Rustart',
    legalDescription: 'Qui publie rustart.rateur.fr, qui l’héberge, et ce qu’il fait de tes données : rien.',
  },
  other: { lang: 'en', label: 'English', name: 'Read in English' },
  nav: { stores: 'Launchers', playing: 'En jeu', docs: 'Docs', open: 'Open source' },
  docs: {
    title: 'Documentation',
    description: 'Installer Rustart, jouer avec, changer ses réglages, et aider à le construire.',
    lead: 'Tout sur Rustart, du premier lancement à ta première pull request.',
    groups: { start: 'Pour commencer', reference: 'Référence', contribute: 'Contribuer' },
    contents: 'Sommaire',
    onThisPage: 'Sur cette page',
    edit: 'Modifier cette page sur GitHub',
    previous: 'Précédent',
    next: 'Suivant',
  },
  menu: 'Sections',
  menuButton: 'Menu',
  skip: 'Aller au contenu',
  home: 'Rustart, accueil',
  download: 'Télécharger',
  star: 'Star',
  starLabel: 'Star : une étoile pour Rustart sur GitHub',

  title: 'Tous tes jeux, une fenêtre.',
  lead: 'Rustart est un launcher plein écran pour Windows, gratuit, qui réunit tes jeux Steam, Epic Games, GOG Galaxy, Xbox et Modrinth, et se pilote à la manette ou au clavier.',
  get: 'Télécharger pour Windows',
  starOnGitHub: 'Une étoile sur GitHub',
  note: 'Windows 10 et 11, 64 bits. Gratuit et open source, licence MIT.',
  demo: 'La vraie interface, qui marche dans cette page, avec des jeux connus de chaque launcher. Sur ton PC, Rustart montre les tiens.',
  worksWith: 'Lit les jeux de',

  ui: {
    screens: 'Écrans',
    home: 'Accueil',
    library: 'Bibliothèque',
    filter: 'Filtrer',
    all: 'Tous',
    installed: 'Installés',
    continue: 'Reprendre',
    play: 'Jouer',
    preparing: 'Préparation',
    started: 'C’est parti',
    quit: 'Quitter le jeu',
    quitting: 'Fermeture…',
    notInstalled: 'À installer',
    install: (store) => `Installer avec ${store}`,
    installing: (store) => `Rustart ouvre ${store} : le jeu s’installe là-bas.`,
    facts: (store, last, installed) => (!installed ? `${store}, pas encore installé` : last ? `${store}, joué ${last}` : store),
    closing: (name) => `Fermeture de ${name}`,
    opening: (store) => `Ouverture avec ${store}`,
    running: (clock) => `Lancé depuis ${clock}. Rustart se ferme pendant la partie et revient à la fin.`,
    clock: (seconds) => `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')}`,
    ended: (minutes, reopened) => `Partie terminée, ${minutes} min. Rouverts : ${reopened.join(', ')}.`,
    summary: (game, minutes, reopened) => `${game}, ${minutes} min. Rouverts : ${reopened.join(', ')}.`,
    days: { today: 'aujourd’hui', yesterday: 'hier', sunday: 'dimanche', dec10: 'le 10 décembre', dec3: 'le 3 décembre' },
    mb: 'Mo',
    gb: 'Go',
  },

  stores: {
    title: 'Cinq launchers, lus sur ton disque',
    lead: 'Rustart lit les fichiers que chaque launcher garde déjà sur ton PC. Il ne demande jamais de compte, et n’ouvre jamais les identifiants, jetons ou cookies d’un launcher.',
    list: {
      steam: 'libraryfolders.vdf et l’appmanifest de chaque jeu',
      epic: 'les manifestes du launcher et son cache de catalogue',
      gog: 'une copie de la base de données de Galaxy',
      xbox: 'le dossier XboxGames de chaque disque, jeux du Microsoft Store compris',
      modrinth: 'les profils d’une copie de la base de l’app, jamais ses comptes',
    },
    reads: 'Lit',
    games: (store) => `Des jeux ${store} de l’aperçu`,
    others: 'Les autres s’ouvrent depuis l’onglet Launchers',
    othersText: 'Chaque launcher installé sur ton PC y a sa tuile, pour installer ou mettre à jour un jeu. Les jeux de l’EA app, d’Ubisoft Connect, de Battle.net, d’Amazon Games et d’itch.io arrivent ensuite dans la bibliothèque : ils sont sur la feuille de route.',
    detail: 'Chaque launcher, en détail',
    art: 'Chaque jeu a les images de son launcher, téléchargées une fois en plus net, et l’interface prend ses couleurs.',
    launch: 'Jouer passe par le launcher, comme le ferait le raccourci du jeu. Rustart ne lance jamais un jeu par son .exe.',
  },

  playing: {
    title: 'Quand tu appuies sur Jouer',
    steps: [
      { tab: 'Fermer', lead: 'Les programmes choisis se ferment.', rest: 'Wallpaper Engine, Discord, un navigateur : tu les coches une fois, et Rustart demande à chacun de se fermer, comme son propre bouton de fermeture. Celui qui refuse, pour garder ton travail, reste ouvert.' },
      { tab: 'Lancer', lead: 'Le launcher lance le jeu.', rest: 'Rustart l’attend : jusqu’à cinq minutes, si le launcher se met à jour ou te demande de te connecter.' },
      { tab: 'Jouer', lead: 'Rustart s’efface.', rest: 'Dès que le jeu a l’écran, Rustart ferme sa propre fenêtre, pour laisser au jeu la mémoire qu’utilisait l’interface. Une icône dans la zone de notification garde son menu.' },
      { tab: 'Retour', lead: 'Tout revient.', rest: 'Quand le dernier processus du jeu se termine, Rustart rouvre les programmes fermés et revient là où tu étais. Même s’il a été arrêté en route, il les rouvre à son prochain démarrage.' },
    ],
    stepsLabel: 'Étapes',
    programs: 'Fermer avant de jouer',
    programsHint: 'Les programmes ouverts, du plus gourmand au plus léger. Ceux que tu coches se ferment au lancement et sont rouverts à la fin.',
    over: 'Partie terminée',
  },

  rest: {
    title: 'Et le reste',
    groups: [
      {
        name: 'Bibliothèque',
        sum: 'Favoris, temps de jeu, genres, jeux masqués, tri, et un onglet avec tes launchers.',
        items: [
          ['Favoris', 'Épingle les jeux auxquels tu reviens.'],
          ['Temps de jeu', 'Le temps passé sur chaque jeu.'],
          ['Genres, trouvés tout seuls', 'Rustart range tes jeux par genre, sans rien à remplir.'],
          ['Jeux masqués', 'À l’abri derrière un mot de passe. Seule son empreinte Argon2 est gardée.'],
          ['Recherche et tri', 'Trouve un jeu en tapant son nom, ou trie par nom, temps de jeu ou dernière partie, dans un sens ou dans l’autre.'],
          ['Les nouveaux jeux, tout seuls', 'Installe un jeu dans son launcher et il apparaît dans Rustart.'],
        ],
      },
      {
        name: 'Réglages',
        sum: 'Français ou anglais, le verre ou pas, l’espace par disque, et des mises à jour qui arrivent seules.',
        items: [
          ['Français ou anglais', 'Toute l’interface, dans l’une ou l’autre langue.'],
          ['Verre liquide, ou pas', '196 Mo de mémoire avec, 163 Mo sans, mesurés sur la version 0.1.0.'],
          ['Démarrer avec Windows', 'Désactivé, tant que tu ne l’actives pas.'],
          ['Espace par disque', 'Ce que contient chaque disque, et la place qui reste.'],
          ['Mises à jour automatiques', 'Les nouvelles versions arrivent de GitHub Releases, chacune vérifiée avec la signature de Rustart.'],
        ],
      },
      {
        name: 'Commandes',
        sum: 'Une manette depuis le canapé, ou le clavier et la souris au bureau.',
        items: [
          ['Manette', 'La croix ou le stick gauche déplace, A valide, B revient.'],
          ['LB et RB', 'Passent de l’accueil à la bibliothèque.'],
          ['Clavier', 'Les flèches passent d’un jeu à l’autre, Entrée valide, Échap revient.'],
          ['Souris', 'Pointe et clique, comme dans toute fenêtre.'],
          ['Plein écran', 'Tout l’écran, comme l’accueil d’une console.'],
        ],
      },
    ],
  },

  privacy: {
    title: 'Pas de compte. Pas de télémétrie.',
    text: 'Rustart lit ce que les launchers ont déjà écrit sur ton disque et garde tes choix sur ton PC, à côté de l’app. Il n’ouvre jamais les identifiants, jetons ou cookies d’un launcher, ne touche jamais au processus ni à la mémoire d’un jeu, et ne change jamais ton mode d’alimentation.',
    facts: [
      ['Compte', 'Aucun'],
      ['Télémétrie', 'Aucune : ni statistiques, ni rapports de plantage'],
      ['Réseau', 'Les images des launchers, les genres de leurs catalogues publics, les mises à jour de GitHub'],
      ['Mot de passe', 'Seule son empreinte Argon2 est gardée'],
    ],
  },

  open: {
    title: 'Gratuit, et open source',
    icon: 'L’icône de Rustart : trois vitres sur une tuile encre, celle de devant avec un triangle de lecture.',
    blocks: [
      { title: 'Une étoile l’aide à se faire connaître', text: 'Rustart a un seul mainteneur et pas de pub. Une étoile sur GitHub te coûte un clic, et aide le prochain joueur qui cherche un launcher à le trouver.' },
      { title: 'Bugs, idées, code', text: 'Signale un bug dans les issues, propose une idée dans les Discussions. Une petite correction peut partir tout de suite en pull request ; le reste commence par une issue.' },
    ],
    next: 'La suite',
    roadmap: [
      'Les jeux de l’EA app, d’Ubisoft Connect, de Battle.net, d’Amazon Games et d’itch.io',
      'Une seule entrée pour un jeu possédé sur deux launchers',
      'Déplacer un jeu vers un autre disque, par son launcher',
      'Ton année de jeu, à partir de fin 2027',
      'Les favoris et jeux masqués importés de Playnite',
      'Un installateur signé, pour la 1.0',
    ],
    issues: 'Signaler un bug',
    discussions: 'Discussions',
    contributing: 'Comment contribuer',
  },

  ways: {
    word: 'Télécharger',
    fit: 6.21,
    sentence: 'Rustart-setup.exe, la dernière version, pour Windows 10 et 11. Il s’installe pour ton compte seulement, sans droits d’administrateur.',
    others: 'Les autres façons de l’avoir',
    releases: { title: 'Toutes les versions', text: 'Chaque version avec ses changements, sur GitHub.', link: 'Page des versions' },
    source: { title: 'Le compiler toi-même', text: 'Avec Node.js 24, Rust et les Microsoft C++ Build Tools :' },
    unsigned: { title: 'Pas encore signé', text: 'Ton navigateur peut bloquer l’installateur comme rarement téléchargé : garde-le depuis la liste des téléchargements. Windows prévient ensuite d’un éditeur inconnu : clique sur Informations complémentaires, puis Exécuter quand même.', link: 'L’installation, pas à pas' },
  },

  footer: {
    project: 'Projet',
    community: 'Communauté',
    language: 'Langue',
    elsewhere: 'Du même auteur',
    sumi: 'Sumi, une île pour Windows',
    releases: 'Versions',
    licence: 'Licence MIT',
    legal: 'Mentions légales',
    trademarks: 'Steam, Epic Games, GOG, Xbox, Modrinth et les autres noms, logos et illustrations de jeux appartiennent à leurs propriétaires. Rustart n’est affilié à aucun d’eux ; ils sont montrés pour dire avec quels launchers il fonctionne.',
    privacy: 'Ce site ne dépose aucun cookie, ne garde rien dans ton navigateur et ne mesure rien.',
    top: 'Retour en haut',
  },

  legal: {
    title: 'Mentions légales',
    sections: [
      { title: 'Éditeur', text: ['Ce site est édité par Rateur, une personne physique, à titre non professionnel. Comme la loi le permet (LCEN, article 1-1, II), l’identité de l’éditeur a été communiquée à l’hébergeur et n’est pas publiée ici.', 'Contact : par GitHub, sur github.com/Rateur, ou dans les issues du projet.'] },
      { title: 'Hébergeur', text: ['GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Téléphone : +1 877 448 4820. Le site est servi par GitHub Pages.'] },
      { title: 'Données personnelles', text: ['Ce site ne dépose aucun cookie, ne garde rien dans le stockage de ton navigateur, ne fait aucune mesure d’audience et ne charge rien depuis un autre serveur : ses polices et ses images viennent du site lui-même.', 'En tant qu’hébergeur, GitHub enregistre l’adresse IP de chaque visiteur pour des raisons de sécurité, comme pour tout site GitHub Pages. Sa déclaration de confidentialité dit ce qu’il garde et combien de temps.', 'Les liens de téléchargement et vers GitHub mènent à github.com, où s’appliquent les conditions et la déclaration de confidentialité de GitHub.'] },
      { title: 'Propriété intellectuelle', text: ['Rustart et ce site sont des logiciels libres sous licence MIT ; leur code est sur GitHub.', 'Steam, Epic Games, GOG, Xbox, Modrinth, l’EA app, Ubisoft Connect, Battle.net, Rockstar Games et les autres noms, logos et illustrations de jeux montrés appartiennent à leurs propriétaires. Ils servent seulement à montrer avec quels launchers Rustart fonctionne. Rustart n’est ni affilié à eux, ni soutenu, ni parrainé par eux.', 'Les logos des launchers viennent de Simple Icons (CC0). La police, Hubot Sans, est sous SIL Open Font License.'] },
    ],
    privacyStatement: 'Déclaration de confidentialité de GitHub',
    back: 'Retour à l’accueil',
  },

  missing: {
    title: 'Rien ici',
    text: 'Cette page n’existe pas, ou plus.',
    back: 'Aller à l’accueil',
  },
}

export const copies: Record<Lang, Copy> = { en, fr }

export const CopyContext = createContext<Copy>(en)
export const useCopy = () => useContext(CopyContext)
