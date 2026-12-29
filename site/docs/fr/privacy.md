---
title: Vie privée
description: Ce que Rustart lit sur ton PC, ce qu’il demande au réseau, et ce qu’il garde. Il ne collecte rien : ni compte, ni télémétrie, ni mesure d’audience.
---
Rustart ne collecte rien : pas de compte, pas de télémétrie, pas de statistiques, pas de rapports de plantage.

## Ce qu’il lit

Les fichiers que chaque launcher garde sur les jeux qu’il a installés : les dossiers de bibliothèque et manifestes de Steam, les manifestes et le cache de catalogue d’Epic, une copie de la base de GOG Galaxy, la config de chaque jeu Xbox, et la table des profils d’une copie de la base de Modrinth. Les deux copies sont supprimées une fois lues.

> [!NOTE]
> Rustart ne lit jamais les identifiants, jetons ou cookies d’un launcher, et ne touche jamais au processus ni à la mémoire d’un jeu.

## Ce qu’il demande au réseau

- Les illustrations de chaque jeu, aux serveurs de son launcher.
- Les genres des jeux Steam et Microsoft Store, une fois par jeu, à leurs catalogues publics.
- La dernière version, à GitHub, une fois au démarrage. Les [réglages](../settings/#mises-a-jour) peuvent le couper. Un Rustart venu du Microsoft Store ne demande rien.

Ces serveurs voient ton adresse IP, comme pour tout téléchargement.

## Ce qu’il garde

Tes réglages, tes favoris, les jeux masqués avec une empreinte Argon2 de leur mot de passe (jamais le mot de passe lui-même), et le temps passé sur chaque jeu. Tout reste dans le dossier de Rustart sur ce PC.

## Ce site

Ce site ne dépose aucun cookie, ne garde rien dans ton navigateur et ne mesure pas son audience. Son hébergeur, GitHub, enregistre l’adresse IP des visiteurs pour des raisons de sécurité : voir les [mentions légales](../legal/).
