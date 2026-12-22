---
title: Utiliser Rustart
description: Les commandes à la manette, au clavier et à la souris, l’accueil, la bibliothèque et ses jeux masqués, l’onglet Launchers, et comment quitter Rustart.
---
Rustart est fait pour une manette depuis le canapé, et marche aussi bien au clavier et à la souris.

## Commandes

| Action | Manette | Clavier |
|---|---|---|
| Se déplacer | Croix ou stick gauche | Flèches |
| Valider | A | Entrée |
| Revenir ; sur l’accueil, propose de quitter | B | Échap |
| Onglet précédent ou suivant | LB ou RB | |
| Quitter Rustart (il demande d’abord) | Menu | |

La souris marche aussi. La bouger cache le repère de la manette ; un bouton de la manette le fait revenir. Pour taper un mot de passe ou une recherche à la manette, valide sur le champ : ses touches s’ouvrent.

## Accueil

L’accueil montre le jeu que tu choisis dans la rangée du bas, **Reprendre**, avec son illustration sur tout l’écran, et l’interface prend ses couleurs. Sous son nom : son launcher, quand tu y as joué la dernière fois, et ton temps de jeu.

- **Jouer** lance le jeu par son launcher. [Jouer](../playing/) explique la suite.
- **Programmes à fermer** liste les programmes ouverts, du plus gourmand au plus léger. Coche ceux qui doivent se fermer quand un jeu démarre : ils sont rouverts à la fin. Le bouton indique combien tu en as choisi.
- **Masquer ce jeu** le range avec les jeux masqués, dans la bibliothèque. **Afficher ce jeu** le fait revenir.
- **Ajouter aux favoris** l’épingle dans les favoris de la bibliothèque.
- **Ouvrir son dossier** ouvre le dossier du jeu dans l’Explorateur de fichiers, quand Rustart sait où il est.

Un jeu qui n’est pas installé affiche **Installer avec** son launcher à la place : Rustart ouvre le launcher, et le jeu s’installe là-bas.

## Bibliothèque

La bibliothèque contient tous tes jeux.

- **Filtrer** : tous les jeux, tes favoris, ou les jeux masqués.
- **Launcher** : les jeux d’un seul launcher.
- **Genre** : les jeux d’un genre. Rustart trouve les genres tout seul, auprès des launchers.
- **Trier** : joués récemment d’abord, joués il y a longtemps d’abord, nom de A à Z ou de Z à A, plus joués d’abord, moins joués d’abord.
- **Rechercher** : tape une partie du nom d’un jeu.

### Jeux masqués

La première fois que tu ouvres les jeux masqués, Rustart te demande de choisir un mot de passe ; ensuite, il le demande à chaque fois. Seule une empreinte Argon2 du mot de passe est gardée, jamais le mot de passe lui-même. Pour le changer, va dans les [Réglages](../settings/#jeux-masques).

## Launchers

L’onglet Launchers liste chaque launcher installé sur ton PC, avec le nombre de ses jeux installés. **Ouvrir** ouvre le launcher, pour y installer ou mettre à jour un jeu ; un jeu que tu y installes apparaît tout seul dans Rustart. Un launcher dont Rustart lit les jeux montre son dernier jeu sur sa tuile : **Voir** ouvre ce jeu dans Rustart. [Launchers pris en charge](../stores/) liste ceux qui apparaissent ici.

## Quitter Rustart

Le bouton d’alimentation en haut de l’écran ferme Rustart, après l’avoir dit. Le bouton **Menu** de la manette l’ouvre aussi, comme **Retour** sur l’accueil. Annuler vient en premier : Retour puis Valider ne quitte pas par erreur. Tes launchers et ton PC restent comme ils sont.
