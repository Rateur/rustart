---
title: Jouer
description: Ce que fait Rustart du moment où tu appuies sur Jouer à la fin du jeu : les programmes qu’il ferme, le launcher qui lance le jeu, et ton temps de jeu.
---
Quand tu appuies sur **Jouer**, Rustart s’occupe de ce qui tourne autour du jeu, puis s’efface pour laisser ton PC au jeu.

## Les programmes choisis se ferment

Sur l’accueil, **Programmes à fermer** liste les programmes ouverts, du plus gourmand au plus léger. Ceux que tu coches se ferment quand un jeu démarre.

Rustart demande à chacun de se fermer, comme son propre bouton de fermeture, et ne le force jamais. Un programme qui refuse, en général pour garder ton travail, reste ouvert, et Rustart te dit lesquels.

## Le launcher lance le jeu

Rustart lance chaque jeu par son propre launcher, comme le ferait le raccourci du jeu : jamais par son `.exe`. Il attend ensuite que le jeu démarre : jusqu’à cinq minutes, au cas où le launcher se met à jour ou te demande de te connecter. Si le jeu ne démarre pas, Rustart cesse de l’attendre et rouvre les programmes qu’il a fermés.

## Rustart s’efface

Dès que le jeu a l’écran, Rustart ferme sa propre fenêtre, pour laisser au jeu la mémoire qu’utilisait l’interface. Il attend dans la zone de notification : le menu de son icône peut quitter le jeu ou rouvrir Rustart.

Rustart suit le jeu par son dossier, grâce aux processus qui en sont lancés. Il ne touche jamais au processus ni à la mémoire d’un jeu.

## Tout revient

Quand le dernier processus du jeu se termine, Rustart se rouvre là où tu étais, rouvre les programmes fermés, et dit combien de temps tu as joué.

Si Rustart lui-même a été arrêté en route, il rouvre à son prochain démarrage les programmes qu’il avait fermés.

## Quitter le jeu

Depuis Rustart, **Quitter le jeu** demande au jeu de se fermer.

> [!WARNING]
> S’il tourne encore quelques secondes plus tard, Rustart le ferme : sauvegarde ta partie avant de le quitter depuis Rustart.

## Temps de jeu

Rustart compte le temps passé sur chaque jeu, et le garde sur ton PC. Il s’affiche sur l’accueil, sous le nom du jeu, et la bibliothèque peut trier par temps de jeu.
