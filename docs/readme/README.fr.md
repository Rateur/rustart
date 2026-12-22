<div align="center">
  <img src="../../.github/assets/logo.svg" width="112" height="112" alt="">
  <h1>Rustart</h1>
  <p>Tous les jeux de ton PC Windows, dans une seule fenêtre plein écran que tu pilotes à la manette.</p>
  <p>
    <a href="https://github.com/Rateur/rustart/releases/latest"><img alt="Dernière version" src="https://img.shields.io/github/v/release/Rateur/rustart?style=flat-square&color=0B0B0F"></a>
    <a href="https://github.com/Rateur/rustart/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Rateur/rustart/ci.yml?branch=dev&style=flat-square&label=CI"></a>
    <img alt="Windows 10 et 11" src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square">
    <a href="../../LICENSE"><img alt="Licence MIT" src="https://img.shields.io/github/license/Rateur/rustart?style=flat-square&color=E8642F"></a>
  </p>
  <p><a href="../../README.md">English</a> · <b>Français</b> · <a href="https://rustart.rateur.fr/fr/">Site</a></p>
</div>

![L'accueil de Rustart sur ELDEN RING : son illustration remplit l'écran ; sous son nom, sa boutique, quand il a été joué et ses heures de jeu ; puis le bouton Jouer, et les jeux joués récemment, venus de Steam, Epic Games, GOG, Xbox et Modrinth](../../.github/assets/home.jpg)

<sub>Les jeux de cette image sont inventés. Sur ton PC, Rustart montre les tiens, avec leurs propres illustrations.</sub>

Steam, Epic Games, GOG Galaxy, Xbox, Modrinth : chaque launcher a son appli, et tes jeux sont éparpillés entre eux. Rustart les rassemble. Il lit ce que chaque launcher a installé dans ses propres fichiers, sans compte et sans connexion, et montre tous tes jeux dans une seule fenêtre, en plein écran, avec leurs illustrations. Choisis-en un et appuie sur Jouer : Rustart ferme les programmes dont tu n'as pas besoin pendant la partie, s'efface pour laisser sa mémoire au jeu, et revient avec tout rouvert quand tu quittes.

> [!NOTE]
> Rustart est en début de développement. La version 0.1.0 lit les jeux installés par Steam, Epic Games, GOG Galaxy, Xbox et Modrinth, lance chacun par son propre launcher, ferme les programmes de ton choix pendant une partie et les rouvre après, ferme sa propre fenêtre pendant le jeu, compte ton temps de jeu, garde tes favoris et tes jeux masqués derrière un mot de passe, trie et filtre la bibliothèque par launcher et par genre, liste chaque launcher installé sur le PC, et se met à jour toute seule.

## Télécharger

[**Télécharger Rustart pour Windows**](https://github.com/Rateur/rustart/releases/latest/download/Rustart-setup.exe) (10 et 11, 64 bits), ou choisis une version sur la [page des versions](https://github.com/Rateur/rustart/releases).

L'installateur n'est pas encore signé. Ton navigateur peut le bloquer comme rarement téléchargé : garde-le depuis sa liste de téléchargements. Windows prévient ensuite d'un éditeur inconnu : clique sur **Informations complémentaires**, puis **Exécuter quand même**. Rustart s'installe pour ton compte Windows seulement, sans droits d'administrateur, et s'ajoute au menu Démarrer.

## L'utiliser

| | Manette | Clavier |
|---|---|---|
| Se déplacer | Croix ou stick gauche | Flèches |
| Valider | A | Entrée |
| Revenir ; sur l'accueil, propose de quitter | B | Échap |
| Onglet précédent ou suivant | LB ou RB | |
| Quitter Rustart (il demande d'abord) | Menu | |

La souris marche aussi. La bouger cache le repère de la manette ; un bouton de la manette le fait revenir. Pour taper un mot de passe ou une recherche à la manette, valide sur le champ : ses touches s'ouvrent.

- **Accueil** montre le jeu que tu choisis en bas de l'écran. **Jouer** le lance par son launcher ; **Programmes à fermer** liste ce qui tourne sur ton PC, du plus gourmand au plus léger, pour choisir ce qui se ferme pendant que tu joues.
- **Bibliothèque** contient tous tes jeux, avec tes favoris et, derrière un mot de passe, tes jeux masqués. Filtre-la par launcher ou par genre, trie-la par nom, temps de jeu ou dernière partie, ou cherche dedans.
- **Launchers** liste chaque launcher installé sur ton PC. Installe un jeu dedans et il apparaît tout seul dans Rustart.
- **Réglages** (l'engrenage en haut) change la langue, coupe le verre liquide pour économiser de la mémoire, lance Rustart avec Windows, change le mot de passe, montre ce que contient chaque disque et cherche les mises à jour.

## Feuille de route

Chaque étape sort dans sa propre version. La 1.0 peut arriver avant que tout soit coché, et ce qui reste vient après.

- [x] Tous les jeux installés par Steam, Epic Games, GOG Galaxy, Xbox et Modrinth, avec leurs illustrations ; lancés par leur launcher ; les programmes de ton choix fermés pendant la partie et rouverts après ; temps de jeu, favoris, genres, jeux masqués, réglages et mises à jour (0.1.0)
- [ ] Les jeux de l'EA app, d'Ubisoft Connect, de Battle.net, d'Amazon Games et d'itch.io dans la bibliothèque, pas seulement leurs launchers
- [ ] Une seule entrée pour un jeu que tu as sur deux launchers, joué depuis celui que tu choisis
- [ ] Déplacer un jeu vers un autre disque depuis les réglages de stockage, par son launcher
- [ ] Ton année de jeu, à la fin de chaque année à partir de 2027 : les jeux les plus joués, ta plus longue session, tes genres. Elle vient de l'historique que Rustart garde sur ton PC, et y reste
- [ ] Importer tes favoris et tes jeux masqués depuis Playnite
- [ ] Un installateur signé (1.0)

Les idées hors de cette liste sont les bienvenues dans les [Discussions](https://github.com/Rateur/rustart/discussions).

## Comment c'est fait

<p>
  <img alt="Rust" src="https://img.shields.io/badge/Rust-000000?style=flat-square&logo=rust&logoColor=white">
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri_2-24C8DB?style=flat-square&logo=tauri&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8">
</p>

Rustart est une appli [Tauri 2](https://v2.tauri.app). Un cœur en Rust lit les fichiers de chaque launcher, suit le jeu en cours par son dossier, ferme et rouvre les programmes, et sert les illustrations à la taille dont l'écran a besoin. Une interface en [React 19](https://react.dev) et TypeScript dessine les écrans dans WebView2, le moteur de navigateur déjà intégré à Windows : Rustart n'embarque pas de navigateur à lui. Le verre est [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass), dessiné en WebGL ; les réglages peuvent le couper.

Il reste léger. Mesuré sur la version 0.1.0, sur un PC portable sous Windows 11 avec une trentaine de jeux, après un passage par chaque écran : Rustart et ses processus WebView2 utilisent 196 Mo de mémoire avec le verre liquide et 163 Mo sans (colonne Mémoire du Gestionnaire des tâches), et le verre prend environ 75 Mo de mémoire vidéo. Pendant qu'un jeu tourne, Rustart ferme sa fenêtre et attend dans la zone de notification, puis se rouvre quand le jeu se termine.

## Vie privée

Rustart ne collecte rien : pas de compte, pas de télémétrie, pas de statistiques, pas de rapports de plantage.

- **Ce qu'il lit.** Les fichiers que chaque launcher garde sur les jeux qu'il a installés : les dossiers de bibliothèque et manifestes de Steam, les manifestes et le cache de catalogue d'Epic, une copie de la base de GOG Galaxy, la config de chaque jeu Xbox, et la table des profils d'une copie de la base de Modrinth. Les deux copies sont supprimées une fois lues. Rustart ne lit jamais les identifiants, jetons ou cookies d'un launcher, et ne touche jamais au processus ni à la mémoire d'un jeu.
- **Ce qu'il demande au réseau.** Les illustrations de chaque jeu, aux serveurs de son launcher ; les genres des jeux Steam et Microsoft Store, une fois par jeu, à leurs catalogues publics ; et la dernière version, à GitHub, une fois au démarrage, ce que les réglages peuvent couper. Ces serveurs voient ton adresse IP, comme pour tout téléchargement.
- **Ce qu'il garde.** Tes réglages, tes favoris, les jeux masqués avec une empreinte Argon2 de leur mot de passe (jamais le mot de passe lui-même), et le temps passé sur chaque jeu. Tout reste dans le dossier de Rustart sur ce PC.

## Contribuer

Le code arrive d'abord sur la branche `dev`. Lis [le guide de contribution](CONTRIBUTING.fr.md) avant d'ouvrir une pull request : il liste ce qu'une relecture vérifie, du nommage à la doc dans les deux langues. Les agents de code commencent par [AGENTS.md](../../AGENTS.md). Les questions et les retours sont les bienvenus dans les [Discussions](https://github.com/Rateur/rustart/discussions).

## Licence

[MIT](../../LICENSE). Rustart utilise [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (MIT), [UI SDK](https://www.npmjs.com/package/@ui-sdk/react) (Apache 2.0), les icônes gratuites [Hugeicons](https://hugeicons.com) (MIT), et les polices [Hubot Sans et Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License). Les noms et illustrations des jeux appartiennent à leurs éditeurs ; Rustart les montre comme chaque launcher le fait.
