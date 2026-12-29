---
title: Réglages
description: Chaque réglage et ce qu’il coûte : la langue, le démarrage avec Windows, le verre liquide, le mot de passe des jeux masqués, le stockage et les mises à jour.
---
Les réglages s’ouvrent depuis l’engrenage en haut de l’écran.

## Général

### Langue

Français ou anglais, ou **Comme Windows**. Rustart rouvre sa fenêtre pour la changer.

### Démarrer avec Windows

Rustart s’ouvre en plein écran quand tu te connectes à Windows. Désactivé tant que tu ne l’actives pas.

### Verre liquide

L’effet de verre des panneaux et des boutons, dessiné en WebGL. Désactivé, les panneaux sont simplement dépolis : environ 35 Mo de mémoire et 75 Mo de mémoire vidéo en moins, et plus de fluidité sur un PC modeste.

> [!NOTE]
> Mesuré sur la version 0.1.0, sur un PC portable sous Windows 11 avec une trentaine de jeux, après un passage par chaque écran : Rustart et ses processus WebView2 utilisent 196 Mo de mémoire avec le verre liquide et 163 Mo sans (colonne Mémoire du Gestionnaire des tâches).

## Jeux masqués

**Changer le mot de passe** des jeux masqués : Rustart demande l’actuel, puis le nouveau deux fois. Seule une empreinte Argon2 du mot de passe est gardée.

## Stockage

Chaque disque, avec sa place libre et les jeux qu’il contient.

## Mises à jour

**Mises à jour automatiques** : une nouvelle version s’installe toute seule au démarrage de Rustart. Rustart demande la dernière version à GitHub une fois au démarrage, tant que ce réglage est activé. Désactivé, Rustart ne demande rien.

**Chercher une mise à jour** interroge GitHub tout de suite, quel que soit le réglage. S’il y a une version plus récente, le même bouton l’installe, et Rustart redémarre.

Chaque mise à jour est vérifiée avec la signature de Rustart avant de s’installer. Une mise à jour ne s’installe jamais pendant une partie, et une version de développement ne se met pas à jour.

Installé depuis le Microsoft Store, Rustart est mis à jour par le Store : il ne demande rien à GitHub, et cette section n’a ni le réglage ni le bouton.

La version que tu utilises s’affiche ici, avec **Nouveautés** : les changements de chaque version.

## À propos

Des liens vers ce site, vers le code source sur GitHub, et vers toutes les versions sur la page des versions.
