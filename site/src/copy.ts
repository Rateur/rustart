// Every word of the site, in English and in French. The page's language comes from <html lang>, set per page by vite.config.ts.

export const REPO = 'https://github.com/Rateur/rustart'
export const DOWNLOAD = `${REPO}/releases/latest/download/Rustart-setup.exe`

const en = {
  other: { href: '/fr/', lang: 'fr', label: 'Français' },
  nav: { stores: 'Stores', playing: 'Playing', privacy: 'Privacy', contribute: 'Contribute' },
  menu: 'Sections',
  home: 'Rustart, back to the top',
  download: 'Download',

  title: 'All your games, in one window.',
  lead: 'Rustart is a free fullscreen launcher for Windows, driven with a controller or a keyboard, that gathers the games from Steam, Epic Games, GOG Galaxy, Xbox and Modrinth.',
  get: 'Download for Windows',
  source: 'Source on GitHub',
  note: 'Windows 10 and 11. Free, MIT licence.',
  demo: 'The real interface, with games from my own library. Pick one under Continue, or open the Library.',
  demoLabel: 'A working preview of Rustart',

  ui: {
    screens: 'Screens',
    home: 'Home',
    library: 'Library',
    filter: 'Filter',
    all: 'All',
    installed: 'Installed',
    continue: 'Continue',
    play: 'Play',
    preparing: 'Preparing',
    started: 'Here we go',
    quit: 'Quit game',
    quitting: 'Closing…',
    notInstalled: 'Not installed',
    install: (store: string) => `Install with ${store}`,
    installing: (store: string) => `Rustart opens ${store}: the game installs there.`,
    facts: (store: string, last: string, installed: boolean) => (!installed ? `${store}, not installed yet` : last ? `${store}, played ${last}` : store),
    closing: (name: string) => `Closing ${name}`,
    opening: (store: string) => `Opening with ${store}`,
    running: (clock: string) => `Running for ${clock}. Rustart closes its window during the game and comes back at the end.`,
    clock: (seconds: number) => `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')}`,
    ended: (minutes: number, reopened: string[]) => `Game over, ${minutes} min. Reopened: ${reopened.join(', ')}.`,
    summary: (game: string, minutes: number, reopened: string[]) => `${game}, ${minutes} min. Reopened: ${reopened.join(', ')}.`,
    days: { today: 'today', yesterday: 'yesterday', dec10: 'on 10 December', dec3: 'on 3 December', nov26: 'on 26 November' },
    mb: 'MB',
    gb: 'GB',
  },

  stores: {
    title: 'Five stores, read from your disk',
    lead: 'Rustart reads the files each store already keeps on your PC. No account, no login, no token: it never asks for them, and never reads them.',
    list: [
      { name: 'Steam', reads: 'libraryfolders.vdf and each game’s appmanifest' },
      { name: 'Epic Games', reads: 'the launcher’s manifests and its catalogue cache' },
      { name: 'GOG Galaxy', reads: 'a copy of Galaxy’s own database' },
      { name: 'Xbox', reads: 'the XboxGames folder of each drive, for the Microsoft Store too' },
      { name: 'Modrinth', reads: 'the app’s profiles, never its accounts' },
    ],
    art: 'Each game gets its store’s own artwork, downloaded once in a sharper version, and the interface takes on its colours.',
    launch: 'Play goes through the store, as the game’s own shortcut would. Rustart never starts a game by its .exe.',
  },

  playing: {
    title: 'When you press Play',
    steps: [
      { lead: 'First, the programs you chose close.', rest: ' Wallpaper Engine, Discord, a browser: tick them once, and Rustart asks each one to close, as its own close button would. One that refuses, to keep your work, stays open.' },
      { lead: 'Then the store starts the game,', rest: ' and Rustart waits for it: up to five minutes, if the store updates first or asks you to sign in.' },
      { lead: 'Once the game has the screen, Rustart closes its own window,', rest: ' so the game gets the memory the interface was using. An icon in the notification area keeps its menu.' },
      { lead: 'When the game’s last process ends, everything comes back.', rest: ' Rustart reopens the programs it closed and returns where you were. Even if it was stopped halfway, its next start reopens them.' },
    ],
    programs: 'Close before playing',
    programsHint: 'The programs open now, heaviest first. Those you tick close at launch and reopen at the end.',
    programsShown: 'The list of programs to close, with Wallpaper Engine and Discord ticked.',
    launchShown: 'The home screen while the store opens the game.',
    playingShown: 'The screen left while the game runs, with a button to quit it.',
    endedShown: 'The note shown when the game is over.',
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
          ['A Launchers tab', 'Opens each store, to install or update a game there.'],
        ],
      },
      {
        name: 'Settings',
        sum: 'French or English, the glass on or off, and updates that come by themselves.',
        items: [
          ['French or English', 'The whole interface, in either language.'],
          ['Liquid glass, on or off', 'Switch the glass effect off if you prefer.'],
          ['Start with Windows', 'Off, until you turn it on.'],
          ['What’s new', 'The changes of each version, in the app.'],
          ['Automatic updates', 'New versions come from GitHub Releases.'],
        ],
      },
      {
        name: 'Controls',
        sum: 'A controller from the couch, or the keyboard and mouse at the desk.',
        items: [
          ['Controller', 'Xbox, DualShock 4 and DualSense, from the couch.'],
          ['L1 and R1', 'Switch between Home and the Library.'],
          ['Keyboard', 'The arrow keys move from game to game, Enter confirms.'],
          ['Mouse', 'Point and click, as in any window.'],
          ['Fullscreen', 'The whole screen, like a console’s home.'],
        ],
      },
    ],
    hint: 'Point at a line to read more.',
  },

  privacy: {
    title: 'No account. No telemetry.',
    facts: [
      ['Account', 'None needed'],
      ['Telemetry', 'None: no analytics, no crash reports'],
      ['Network', 'Artwork from the stores’ servers, genres from their public catalogues, updates from GitHub'],
      ['Password', 'Only its Argon2 hash is kept'],
    ],
    text: 'Rustart reads what the stores already wrote on your disk and keeps your choices on your PC, beside the app. It never opens a store’s login, tokens or cookies, never touches a game’s process or memory, and never changes your power plan.',
  },

  open: {
    title: 'Free, and open source',
    text: 'Rustart is MIT-licensed, built with Tauri 2: a Rust core, and a React interface in WebView2. It has one maintainer. Bug fixes can go straight to a pull request; anything bigger starts with an issue.',
    contributing: 'How to contribute',
    discussions: 'Ask in Discussions',
    icon: 'The Rustart icon: three panes of glass on an ink tile, the front one with a play triangle.',
  },

  footer: {
    invite: 'Free, for Windows 10 and 11.',
    project: 'Project',
    language: 'Language',
    elsewhere: 'By the same author',
    sumi: 'Sumi, an island for Windows',
    releases: 'Releases',
    licence: 'MIT licence',
    report: 'Report a bug',
    legal: 'Rustart is free software under the MIT licence. No telemetry, on this site either.',
    top: 'Back to the top',
  },
}

const fr: typeof en = {
  other: { href: '/', lang: 'en', label: 'English' },
  nav: { stores: 'Launchers', playing: 'En jeu', privacy: 'Vie privée', contribute: 'Contribuer' },
  menu: 'Sections',
  home: 'Rustart, retour en haut',
  download: 'Télécharger',

  title: 'Tous tes jeux, une fenêtre.',
  lead: 'Rustart est un launcher plein écran pour Windows, gratuit, qui se pilote à la manette ou au clavier et réunit les jeux de Steam, Epic Games, GOG Galaxy, Xbox et Modrinth.',
  get: 'Télécharger pour Windows',
  source: 'Code sur GitHub',
  note: 'Windows 10 et 11. Gratuit, licence MIT.',
  demo: 'La vraie interface, avec des jeux de ma bibliothèque. Choisis-en un sous Reprendre, ou ouvre la Bibliothèque.',
  demoLabel: 'Un aperçu de Rustart qui fonctionne',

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
    installing: (store) => `Rustart ouvre ${store} : le jeu s’installe là-bas.`,
    facts: (store, last, installed) => (!installed ? `${store}, pas encore installé` : last ? `${store}, joué ${last}` : store),
    closing: (name) => `Fermeture de ${name}`,
    opening: (store) => `Ouverture avec ${store}`,
    running: (clock) => `Lancé depuis ${clock}. Rustart se ferme pendant la partie et revient à la fin.`,
    clock: (seconds) => `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')}`,
    ended: (minutes, reopened) => `Partie terminée, ${minutes} min. Rouverts : ${reopened.join(', ')}.`,
    summary: (game, minutes, reopened) => `${game}, ${minutes} min. Rouverts : ${reopened.join(', ')}.`,
    days: { today: 'aujourd’hui', yesterday: 'hier', dec10: 'le 10 décembre', dec3: 'le 3 décembre', nov26: 'le 26 novembre' },
    mb: 'Mo',
    gb: 'Go',
  },

  stores: {
    title: 'Cinq launchers, lus sur ton disque',
    lead: 'Rustart lit les fichiers que chaque launcher garde déjà sur ton PC. Pas de compte, pas de connexion, pas de jeton : il ne te les demande jamais, et ne les lit jamais.',
    list: [
      { name: 'Steam', reads: 'libraryfolders.vdf et l’appmanifest de chaque jeu' },
      { name: 'Epic Games', reads: 'les manifestes du launcher et son cache de catalogue' },
      { name: 'GOG Galaxy', reads: 'une copie de la base de données de Galaxy' },
      { name: 'Xbox', reads: 'le dossier XboxGames de chaque disque, Microsoft Store compris' },
      { name: 'Modrinth', reads: 'les profils de l’app, jamais ses comptes' },
    ],
    art: 'Chaque jeu a les images de son launcher, téléchargées une fois en plus net, et l’interface prend ses couleurs.',
    launch: 'Jouer passe par le launcher, comme le ferait le raccourci du jeu. Rustart ne lance jamais un jeu par son .exe.',
  },

  playing: {
    title: 'Quand tu appuies sur Jouer',
    steps: [
      { lead: 'D’abord, les programmes choisis se ferment.', rest: ' Wallpaper Engine, Discord, un navigateur : tu les coches une fois, et Rustart demande à chacun de se fermer, comme son propre bouton de fermeture. Celui qui refuse, pour garder ton travail, reste ouvert.' },
      { lead: 'Puis le launcher lance le jeu,', rest: ' et Rustart l’attend : jusqu’à cinq minutes, si le launcher se met à jour ou te demande de te connecter.' },
      { lead: 'Dès que le jeu a l’écran, Rustart ferme sa propre fenêtre,', rest: ' pour laisser au jeu la mémoire qu’utilisait l’interface. Une icône dans la zone de notification garde son menu.' },
      { lead: 'Quand le dernier processus du jeu se termine, tout revient.', rest: ' Rustart rouvre les programmes fermés et revient là où tu étais. Même s’il a été arrêté en route, il les rouvre à son prochain démarrage.' },
    ],
    programs: 'Fermer avant de jouer',
    programsHint: 'Les programmes ouverts, du plus gourmand au plus léger. Ceux que tu coches se ferment au lancement et sont rouverts à la fin.',
    programsShown: 'La liste des programmes à fermer, avec Wallpaper Engine et Discord cochés.',
    launchShown: 'L’accueil pendant que le launcher ouvre le jeu.',
    playingShown: 'L’écran qui reste pendant la partie, avec un bouton pour quitter le jeu.',
    endedShown: 'La note affichée à la fin de la partie.',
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
          ['Un onglet Launchers', 'Ouvre chaque launcher, pour y installer ou mettre à jour un jeu.'],
        ],
      },
      {
        name: 'Réglages',
        sum: 'Français ou anglais, le verre ou pas, et des mises à jour qui arrivent seules.',
        items: [
          ['Français ou anglais', 'Toute l’interface, dans l’une ou l’autre langue.'],
          ['Verre liquide, ou pas', 'Coupe l’effet de verre si tu préfères.'],
          ['Démarrer avec Windows', 'Désactivé, tant que tu ne l’actives pas.'],
          ['Nouveautés', 'Les changements de chaque version, dans l’app.'],
          ['Mises à jour automatiques', 'Les nouvelles versions arrivent de GitHub Releases.'],
        ],
      },
      {
        name: 'Commandes',
        sum: 'Une manette depuis le canapé, ou le clavier et la souris au bureau.',
        items: [
          ['Manette', 'Xbox, DualShock 4 et DualSense, depuis le canapé.'],
          ['L1 et R1', 'Passent de l’accueil à la bibliothèque.'],
          ['Clavier', 'Les flèches passent d’un jeu à l’autre, Entrée valide.'],
          ['Souris', 'Pointe et clique, comme dans toute fenêtre.'],
          ['Plein écran', 'Tout l’écran, comme l’accueil d’une console.'],
        ],
      },
    ],
    hint: 'Pointe une ligne pour en lire plus.',
  },

  privacy: {
    title: 'Pas de compte. Pas de télémétrie.',
    facts: [
      ['Compte', 'Aucun'],
      ['Télémétrie', 'Aucune : ni statistiques, ni rapports de plantage'],
      ['Réseau', 'Les images, depuis les serveurs des launchers, les genres, depuis leurs catalogues publics, et les mises à jour, depuis GitHub'],
      ['Mot de passe', 'Seule son empreinte Argon2 est gardée'],
    ],
    text: 'Rustart lit ce que les launchers ont déjà écrit sur ton disque et garde tes choix sur ton PC, à côté de l’app. Il n’ouvre jamais les identifiants, jetons ou cookies d’un launcher, ne touche jamais au processus ni à la mémoire d’un jeu, et ne change jamais ton mode d’alimentation.',
  },

  open: {
    title: 'Gratuit, et open source',
    text: 'Rustart est sous licence MIT, construit avec Tauri 2 : un cœur en Rust et une interface React dans WebView2. Il a un seul mainteneur. Une correction de bug peut partir tout de suite en pull request ; le reste commence par une issue.',
    contributing: 'Comment contribuer',
    discussions: 'Poser une question',
    icon: 'L’icône de Rustart : trois vitres sur une tuile encre, celle de devant avec un triangle de lecture.',
  },

  footer: {
    invite: 'Gratuit, pour Windows 10 et 11.',
    project: 'Projet',
    language: 'Langue',
    elsewhere: 'Du même auteur',
    sumi: 'Sumi, une île pour Windows',
    releases: 'Versions',
    licence: 'Licence MIT',
    report: 'Signaler un bug',
    legal: 'Rustart est un logiciel libre sous licence MIT. Aucune télémétrie, sur ce site non plus.',
    top: 'Retour en haut',
  },
}

export const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en'
export const t = lang === 'fr' ? fr : en
