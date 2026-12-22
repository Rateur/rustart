# Nouveautés

Chaque version de Rustart, de la plus récente à la plus ancienne. La version anglaise est [CHANGELOG.md](../../CHANGELOG.md).

## [0.1.1] - 2026-12-22

- Rustart démarre et revient d’une partie en 2 secondes environ au lieu de 7 : le verre liquide est gardé d’un démarrage à l’autre.
- Le tout premier démarrage n’attend plus le verre, ni les images à télécharger, ni un lecteur réseau qui ne répond pas, et le verre est prêt en un tiers du temps environ.
- Pendant une partie, Rustart ne prend presque rien au processeur : il ne regarde que le jeu.
- La bibliothèque défile sans à-coups, avec des jaquettes à la taille de ton écran.
- Manette : ouvrir un jeu te place sur Jouer, Haut depuis l’étagère va sur Jouer, et Haut depuis les filtres de la bibliothèque revient aux jeux.
- Manette : un mot de passe ou une recherche se tape avec des touches à l’écran.
- Manette : Quitter le jeu, les réglages et les panneaux fermés ne te font plus perdre ta place ; LB recule d’un onglet ; l’aide suit une manette Xbox ou PlayStation ; une manette simplement branchée consomme bien moins.
- Les panneaux se lisent sans le verre liquide, et les programmes à fermer tiennent sur un petit écran.
- Au clavier, on voit quel bouton est sélectionné.

## [0.1.0] - 2026-12-21

La première version : tous les jeux installés sur ton PC, dans une seule fenêtre plein écran que tu pilotes à la manette.

- Lit les jeux installés par Steam, Epic Games, GOG Galaxy, Xbox et Modrinth dans leurs propres fichiers, sans compte ni connexion.
- Les vraies images de chaque jeu, en version plus nette téléchargée une fois, et l’interface prend les couleurs de chaque jeu.
- Jouer lance le jeu par son launcher, ferme les programmes choisis et les rouvre à la fin de la partie.
- Rustart ferme sa fenêtre pendant la partie pour laisser la mémoire au jeu, suit le jeu par son dossier et revient à la fin ; Quitter le jeu le ferme vraiment.
- Favoris, temps de jeu, genres tirés des launchers, et les nouveaux jeux pris en compte tout seuls.
- La bibliothèque se trie par nom, temps de jeu ou dernière partie, dans un sens ou dans l’autre.
- Un onglet Launchers avec chaque launcher installé sur le PC : l’ouvrir pour y installer un jeu, ou voir son dernier jeu.
- Des jeux masqués derrière un mot de passe, gardé sous forme d’empreinte Argon2.
- Réglages : langue, verre liquide, démarrage avec Windows, mot de passe, stockage par disque, mises à jour et ces nouveautés.
- Un bouton Marche qui ferme Rustart, après l’avoir dit ; le bouton Menu de la manette l’ouvre.
- En français et en anglais.
- Se met à jour tout seul depuis GitHub, chaque version vérifiée avec la signature de Rustart.

[0.1.1]: https://github.com/Rateur/rustart/releases/tag/v0.1.1
[0.1.0]: https://github.com/Rateur/rustart/releases/tag/v0.1.0
