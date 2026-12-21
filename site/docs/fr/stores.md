---
title: Launchers pris en charge
description: Les launchers dont Rustart lit les jeux, ce qu’il lit pour chacun, et ce qui n’est pas encore pris en charge.
---
Rustart lit les jeux installés par chaque launcher dans les propres fichiers du launcher, sur ton PC. Il ne demande ni compte ni connexion, et ne lit jamais les identifiants, jetons ou cookies d’un launcher.

## Les jeux de la bibliothèque

| Launcher | Ce que Rustart lit |
|---|---|
| Steam | Ses dossiers de bibliothèque et le manifeste de chaque jeu |
| Epic Games | Les manifestes du launcher et son cache de catalogue |
| GOG Galaxy | Une copie de la base de Galaxy, supprimée une fois lue |
| Xbox | La config de chaque jeu, dans le dossier XboxGames de chaque disque, jeux du Microsoft Store compris |
| Modrinth | La table des profils d’une copie de la base de l’app, supprimée une fois lue ; jamais ses comptes |

Chaque jeu a les illustrations de son launcher, téléchargées une fois en plus net. **Jouer** passe toujours par le launcher du jeu, comme le ferait son raccourci.

Un profil Modrinth, c’est Minecraft: Java Edition : il a donc les illustrations de Minecraft, avec l’icône du profil en couverture.

## L’onglet Launchers

L’onglet Launchers liste chaque launcher installé sur le PC, pour l’ouvrir, y installer un jeu ou le mettre à jour : Steam, Epic Games, GOG Galaxy, Xbox, le Microsoft Store, l’EA app, Ubisoft Connect, Battle.net, Rockstar Games, Modrinth, le Minecraft Launcher, HoYoPlay et GRYPHLINK.

## Pas encore pris en charge

Les jeux de l’EA app, d’Ubisoft Connect, de Battle.net, d’Amazon Games et d’itch.io n’apparaissent pas encore dans la bibliothèque, seulement leurs launchers. Ils sont les prochains sur la feuille de route : suis ou aide l’[issue #11](https://github.com/Rateur/rustart/issues/11).

Un autre launcher te manque ? Demande-le dans les [Discussions](https://github.com/Rateur/rustart/discussions), ou lis [Contribuer](../contributing/#ajouter-un-launcher) pour l’ajouter toi-même.
