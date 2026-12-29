# Contribuer

<!-- La version anglaise est .github/CONTRIBUTING.md : mets les deux à jour. -->

Merci de ton aide. Rustart a un seul mainteneur, alors voici ce qui est fusionné.

## Avant de commencer

- Les fautes de frappe, liens cassés et petits correctifs peuvent aller directement en pull request.
- Tout ce qui est plus gros demande d'abord une issue, et un oui dessus. Une issue ouverte aux pull requests porte l'étiquette `help wanted`. Une grosse pull request sans issue sera fermée.
- Jusqu'à la 1.0, Rustart construit ce qui est sur la [feuille de route](README.fr.md#feuille-de-route). Les idées en dehors sont les bienvenues dans une issue, et décidées au cas par cas.
- Pour prendre une issue, dis-le en commentaire et je te l'assigne. Une personne par issue.
- Un seul changement par pull request, sans reformatage ni renommage au passage.

## Branches

`main` est ce que reçoivent les utilisateurs. Elle ne change que quand `dev` y est fusionnée pour une version.

`dev` est là où le travail arrive. Ouvre ta pull request vers `dev`, depuis une branche nommée d'après ce qu'elle fait : `feat/playtime`, `fix/epic-launch-url`, `docs/settings`, `refactor/process-watch`, `chore/release-0.2.0`.

Les pull requests vers `dev` sont fusionnées en squash : le titre de la PR devient le message du commit. Écris-le en [Conventional Commit](https://www.conventionalcommits.org), en anglais : `feat: read playtime from Steam`, `fix: keep the controller focus after a game ends`.

## Installation

Il te faut Windows 10 ou 11 avec Node.js 24, Rust et les Microsoft C++ Build Tools. Depuis un terminal :

```bash
winget install OpenJS.NodeJS.LTS
winget install Rustlang.Rustup
winget install Microsoft.VisualStudio.BuildTools --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

Les versions exactes de Rust et de Node sont fixées dans `rust-toolchain.toml` et `.node-version` ; Rust installe la bonne au premier build. Puis, dans le dépôt :

```bash
npm install
npm run tauri dev
```

Rustart s'ouvre en plein écran avec les jeux installés sur ton PC. Alt+F4 le ferme. Les changements de l'interface se rechargent tout de suite ; ceux du Rust relancent l'appli.

## Comment le code est organisé

- `src/App.tsx` garde la vue et passe d'un écran à l'autre dans `src/screens/` : accueil, bibliothèque, launchers, réglages, le jeu en cours. `src/useLibrary.ts` garde ce qu'ils partagent : les jeux, les jeux masqués tant qu'ils sont ouverts, et celui affiché.
- `src/components/` contient les pièces que les écrans partagent : `Screen` (une page sous les onglets), `Tabs`, `Ambient` (la lumière derrière un écran, aux couleurs du jeu), `Backdrop` (l'illustration plein écran), `Toggle`, `PadInput` (un champ de texte avec des touches pour la manette), `PasswordField`, `QuitButton`, `LateGlass` (du verre redessiné quand ses shaders sont prêts), et `PadHints` (les boutons de la manette, affichés quand on en utilise une).
- `src/i18n.ts` contient chaque mot affiché par l'interface, en anglais et en français.
- `src/navigation.ts` déplace le focus à la manette ou aux flèches du clavier. Il lit la page lui-même : voir [Ce que la navigation attend de la page](#ce-que-la-navigation-attend-de-la-page).
- `src/notify.ts` affiche en notifications les erreurs venues du Rust et les textes `{ title, description }` de l'interface. `src/motion.ts` dit si le système demande de réduire les animations.
- `src/glass.ts` donne au liquid glass la teinte du jeu, lui demande de regarder à nouveau la page, et le coupe quand les réglages le disent. `src/warm.ts` compile ses shaders pendant l'ouverture (`src/compile.ts`, partagé avec le site) : gardés sur le disque après le premier démarrage d'un PC, ils sont là tout de suite. Cette première fois, le launcher s'affiche sans le verre, qui arrive après : la bibliothèque demande son moteur à `src/glass-engine.ts` et n'en reçoit aucun d'ici là. Et `src/intro.ts` joue cette ouverture, le logo qui s'ouvre sur le launcher. `vite.glass.ts` lit les sources des shaders dans la bibliothèque au build et les sert à `src/warm.ts` comme le module `virtual:glass-shaders`, et met `src/glass-engine.ts` à la place de celui de la bibliothèque. Il remplace aussi le programme principal de la bibliothèque par une version plus légère qui dessine les mêmes pixels, prête en un tiers du temps environ (`vite.glass-program.ts`) : si `npm test` dit qu'elle ne correspond plus après une mise à jour de la bibliothèque, corrige ce fichier. `src/color.ts` mélange deux couleurs.
- `src/backend.ts` est le seul fichier qui parle au Rust : les commandes, les événements et les images `art://`.
- `src/components/liquid-glass/` est [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (MIT), copié tel quel. Ne le modifie pas : mets-le à jour depuis l'original.
- `src-tauri/src/lib.rs` démarre l'appli et liste les commandes que la page peut appeler.
- `src-tauri/src/games.rs` lit les jeux installés par chaque launcher, dans ses propres fichiers sur le disque.
- `src-tauri/src/art.rs` trouve les illustrations de chaque jeu, télécharge une fois la version la plus nette et la sert à la taille dont l'écran a besoin. `src-tauri/src/palette.rs` en tire les couleurs de l'interface.
- `src-tauri/src/meta.rs` trouve les genres de chaque jeu, sur le disque ou dans les catalogues publics des launchers.
- `src-tauri/src/launchers.rs` trouve les launchers installés sur le PC, les ouvre et dessine leurs icônes.
- `src-tauri/src/session.rs` fait tourner une partie : il ferme les programmes choisis, suit le jeu jusqu'à ce qu'il se termine, puis les rouvre. `src-tauri/src/processes.rs` lui liste les processus et leurs fenêtres.
- `src-tauri/src/history.rs` garde le temps de jeu, jeu par jeu.
- `src-tauri/src/settings.rs` et `src-tauri/src/hidden.rs` gardent les choix de l'utilisateur, et les jeux masqués avec l'empreinte de leur mot de passe ; `src-tauri/src/store.rs` écrit ces fichiers sans risque de les abîmer.
- `src-tauri/src/system.rs` demande à Windows ce qui n'est pas un jeu : démarrer avec Windows, l'espace des disques.
- `src-tauri/src/updates.rs` demande à GitHub s'il y a un Rustart plus récent et l'installe, sauf si celui-ci vient du Microsoft Store, qui le met à jour.
- `src-tauri/store/` contient le paquet du Microsoft Store : son manifeste, ses icônes, et `pack.ps1`, qui construit le `.msix`.

## Ce que la navigation attend de la page

`src/navigation.ts` lit le DOM : un écran garde donc ceci.

- `data-first` marque l'élément qui prend le focus quand aucun ne l'a, en général le premier bouton de l'écran. Sur l'accueil, c'est la jaquette du jeu affiché, où mène aussi Bas depuis les boutons.
- `data-play` marque le bouton Jouer de l'accueil : valider sur une jaquette de l'étagère, ou en remonter, y déplace le focus.
- `[role=dialog]` : tant qu'une boîte est ouverte, le focus y reste, et Retour la ferme.
- Un `ul` autour de contrôles est une liste qui défile : vue du dehors, une ligne sortie de l'écran compte comme au bord de la liste.
- `[role=listbox]`, et un `[role=combobox]` déplié : une liste ouverte se parcourt avec ses propres touches, et la navigation la laisse tranquille.
- `section`, `main` et les barres qui flottent en dehors sont des zones. Le focus se déplace d'abord dans la sienne, n'en sort jamais sur les côtés, et dans `main` une direction où il n'y a plus rien à focaliser la fait défiler.

## Ce que je regarde en relecture

- Ça fait une seule chose, avec des tests pour la logique.
- Ça échoue en silence. Un launcher absent, un fichier déplacé ou un appel qui échoue laisse ce launcher de côté ; l'appli continue. Pas de `unwrap()` sur ce qui est lu sur le disque ou auprès de Windows.
- C'est correct envers les jeux et les launchers. Rustart lance un jeu par son launcher, jamais par son `.exe`. Il ne lit jamais les identifiants, jetons ou cookies d'un launcher, ne lit ni n'écrit jamais la mémoire d'un jeu et n'y injecte rien (anti-triche), et ne change jamais le mode d'alimentation ni les réglages du processeur. Il voit seulement quels processus tournent depuis le dossier d'un jeu, et les termine quand l'utilisateur appuie sur Quitter le jeu.
- Ça coûte peu : aucun minuteur ni animation qui tourne quand rien ne change, et la mémoire vérifiée par rapport aux chiffres du README.
- Ça garde ton PC privé. Pas de télémétrie, de statistiques ni de rapports de plantage. Le réseau ne sert qu'aux illustrations et aux genres, depuis les serveurs des launchers, et à demander à GitHub un Rustart plus récent une fois au démarrage, ce que les réglages peuvent couper.
- Ça n'ajoute ni dépendance, ni requête réseau, ni permission Tauri (`src-tauri/capabilities/`) sans que l'issue l'ait validé.
- L'interface marche à la manette, avec les animations réduites, et garde un contraste AA.
- Ça se lit comme le code autour. Rust : `snake_case`, `CamelCase` pour les types, `UPPER_CASE` pour les constantes. TypeScript : `camelCase`, `PascalCase` pour les composants et les types. Les commentaires sont courts, en anglais, et disent pourquoi, pas quoi. Un nouveau fichier Rust commence par un commentaire `//!` qui dit ce qu'il fait.
- Ça ne laisse pas de dette : pas de code mort ni de `TODO`. Une limite connue a un commentaire `// shortcut: <la limite>, <quand l'améliorer>`.
- Un changement visible par les utilisateurs met à jour le README, en anglais et en français. Si tu n'écris pas le français, dis-le et je l'ajouterai.

## Avant de pousser

Lance ce que lance la CI :

```bash
npm run check && npm test && npm run build
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

`cargo test -- --ignored --nocapture` liste aussi les jeux de ton propre PC avec la taille de leurs illustrations : un moyen rapide de vérifier un launcher que tu as modifié.

`npm run tauri build` fait un installateur que tu peux essayer. Ses mises à jour ne sont pas signées : seul le workflow de release les signe, avec la clé du mainteneur (`src-tauri/tauri.release.conf.json`).

## Outils d'IA

Le code écrit avec une IA est le bienvenu quand tu l'as lancé et que tu comprends chaque ligne. [AGENTS.md](../../AGENTS.md) en donne la version courte pour les agents de code.
