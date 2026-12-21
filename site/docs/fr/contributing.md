---
title: Contribuer
description: Installer Rustart pour le développer, s’y retrouver dans le code, et faire accepter un changement.
---
Rustart a un seul mainteneur, et l’aide est la bienvenue. Les règles complètes sont dans le [guide de contribution](https://github.com/Rateur/rustart/blob/main/docs/readme/CONTRIBUTING.fr.md) du dépôt ; voici la version courte.

## Avant de commencer

- Les fautes de frappe, les liens cassés et les petites corrections de bugs peuvent partir directement en pull request.
- Tout ce qui est plus gros demande d’abord une issue, et un oui dessus.
- Pour prendre une issue, dis-le dans un commentaire. Une bonne première : [importer les favoris et les jeux masqués de Playnite](https://github.com/Rateur/rustart/issues/15).
- Un changement par pull request, vers la branche `dev`, depuis une branche nommée d’après ce qu’elle fait, comme `fix/epic-launch-url`. Son titre est un [Conventional Commit](https://www.conventionalcommits.org) : `fix: keep the controller focus after a game ends`.

## Installation

Il te faut Windows 10 ou 11 avec Node.js 24, Rust et les Microsoft C++ Build Tools :

```bash
winget install OpenJS.NodeJS.LTS
winget install Rustlang.Rustup
winget install Microsoft.VisualStudio.BuildTools --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

Puis, dans le dépôt :

```bash
npm install
npm run tauri dev
```

Rustart s’ouvre en plein écran avec les jeux installés sur ton PC. Alt+F4 le ferme. Les changements de l’interface se rechargent tout de suite ; ceux du Rust relancent l’appli. `npm run tauri build` fait un installateur à essayer.

## Comment le code est rangé

- `src/App.tsx` garde ce que les écrans partagent et passe d’un écran à l’autre, dans `src/screens/` : accueil, bibliothèque, launchers, réglages, le jeu en cours.
- `src/i18n.ts` contient chaque mot de l’interface, en anglais et en français.
- `src/navigation.ts` déplace le repère avec une manette ou les flèches.
- `src/backend.ts` est le seul fichier qui parle au Rust.
- `src/components/liquid-glass/` est [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass), copié tel quel : ne le modifie pas.
- `src-tauri/src/games.rs` lit les jeux installés par chaque launcher ; `art.rs` trouve leurs illustrations ; `meta.rs` leurs genres ; `launchers.rs` les launchers installés.
- `src-tauri/src/session.rs` mène une partie : il ferme les programmes choisis, suit le jeu jusqu’à la fin, puis les rouvre.
- `src-tauri/src/history.rs` garde le temps de jeu ; `settings.rs` et `hidden.rs` les choix de l’utilisateur ; `updates.rs` demande à GitHub s’il y a un Rustart plus récent.

## Ajouter un launcher

Un lecteur de launcher vit dans `src-tauri/src/games.rs`, avec les autres, et suit les mêmes règles :

- Il lit les propres fichiers du launcher sur le disque : jamais ses identifiants, jetons ou cookies.
- Il lance chaque jeu par le launcher, jamais par son `.exe`.
- Il échoue en silence : un launcher absent, ou un fichier déplacé, laisse ce launcher de côté et l’appli continue. Pas de `unwrap()` sur ce qui vient du disque ou de Windows.
- Il vient avec des tests pour sa logique, et n’ajoute ni dépendance ni requête réseau sans accord dans l’issue.

Commence par une issue : l’[issue #11](https://github.com/Rateur/rustart/issues/11) réunit les launchers prévus ensuite.

## Avant de pousser

Lance ce que lance la CI :

```bash
npm run check && npm test && npm run build
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

Un changement visible pour les utilisateurs met à jour le README en anglais et en français. Si tu n’écris pas le français, dis-le dans la pull request.

## Ces pages

Cette documentation est dans `site/docs/`, un fichier Markdown par page et par langue. Chaque page a un lien en bas pour la modifier sur GitHub. Une remarque ou un avertissement est une citation dont la première ligne est `[!NOTE]` ou `[!WARNING]`, comme sur GitHub.

## Discuter

Les questions et les idées sont les bienvenues dans les [Discussions](https://github.com/Rateur/rustart/discussions) ; les bugs vont dans les [issues](https://github.com/Rateur/rustart/issues).
