---
title: Dépannage
description: Un jeu qui n’apparaît pas, les avertissements de l’installateur, le démarrage avec Windows, les mises à jour, et la désinstallation.
---
## Un jeu n’apparaît pas

- **Son launcher n’est pas encore lu.** Rustart lit les jeux de Steam, Epic Games, GOG Galaxy, Xbox et Modrinth. Les jeux de l’EA app, d’Ubisoft Connect, de Battle.net, d’Amazon Games et d’itch.io sont sur la feuille de route : voir [Launchers pris en charge](../stores/#pas-encore-pris-en-charge).
- **Il a été installé pendant que Rustart était ouvert.** Un jeu installé pendant que Rustart était en arrière-plan apparaît quand tu reviens sur Rustart.
- **Il est masqué.** Regarde dans la bibliothèque, parmi les jeux masqués.
- **Un jeu Xbox ou du Microsoft Store** est cherché dans le dossier XboxGames de chaque disque.

Toujours absent ? [Signale-le](https://github.com/Rateur/rustart/issues/new/choose) avec le launcher et l’endroit où le jeu est installé.

## Windows prévient à propos de l’installateur

L’installateur n’est pas encore signé : un installateur signé est prévu pour la version 1.0. Ton navigateur peut le bloquer comme rarement téléchargé : garde-le depuis la liste des téléchargements. Windows prévient ensuite d’un éditeur inconnu : clique sur **Informations complémentaires**, puis **Exécuter quand même**.

## Un programme ne s’est pas fermé

Rustart demande aux programmes de se fermer et ne les force jamais. Celui qui refuse, en général pour garder ton travail, reste ouvert, et Rustart te le nomme. Enregistre ton travail dedans et ferme-le toi-même.

## Rustart ne démarre pas avec Windows

Le démarrage avec Windows est désactivé tant que tu ne l’actives pas : **Réglages**, **Démarrer avec Windows**.

## Mises à jour

Avec **Mises à jour automatiques** activé, Rustart demande à GitHub s’il y a une version plus récente une fois au démarrage, et l’installe. **Chercher une mise à jour**, dans les réglages, demande tout de suite. Si GitHub ne répond pas, Rustart le dit et continue de tourner.

> [!NOTE]
> Une version que tu as compilée toi-même, avec `npm run tauri dev` ou `npm run tauri build`, ne se met pas à jour : seul le workflow de publication signe les mises à jour.

## Désinstaller

Ouvre les **Paramètres** de Windows, puis **Applications** (**Applications installées** sous Windows 11, **Applications et fonctionnalités** sous Windows 10), et désinstalle Rustart. La désinstallation retire aussi l’entrée qui lance Rustart avec Windows.

## Autre chose

Demande dans les [Discussions](https://github.com/Rateur/rustart/discussions), ou [signale un bug](https://github.com/Rateur/rustart/issues/new/choose).
