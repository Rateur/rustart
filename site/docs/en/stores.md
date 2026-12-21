---
title: Supported stores
description: The stores whose games Rustart reads, Steam, Epic Games, GOG Galaxy, Xbox and Modrinth, what it reads for each, and what isn’t supported yet.
---
Rustart reads the games each store installed from the store’s own files on your PC. It needs no account and no login, and never reads a store’s login, tokens or cookies.

## Games in the library

| Store | What Rustart reads |
|---|---|
| Steam | Its library folders and each game’s manifest |
| Epic Games | The launcher’s manifests and its catalogue cache |
| GOG Galaxy | A copy of Galaxy’s database, deleted once read |
| Xbox | Each game’s config, in the XboxGames folder of each drive, Microsoft Store games included |
| Modrinth | The profiles table of a copy of the app’s database, deleted once read; never its accounts |

Each game gets its store’s own artwork, downloaded once in a sharper version. **Play** always goes through the game’s store, as its own shortcut would.

A Modrinth profile is Minecraft: Java Edition, so it gets Minecraft’s art, with the profile’s icon as its cover.

## The Launchers tab

The Launchers tab lists every store installed on the PC, to open it, install a game there or update one: Steam, Epic Games, GOG Galaxy, Xbox, the Microsoft Store, the EA app, Ubisoft Connect, Battle.net, Rockstar Games, Modrinth, the Minecraft Launcher, HoYoPlay and GRYPHLINK.

## Not supported yet

The games of the EA app, Ubisoft Connect, Battle.net, Amazon Games and itch.io don’t show in the library yet, only their launchers. They are next on the roadmap: follow or help with [issue #11](https://github.com/Rateur/rustart/issues/11).

Another store you’d like to see? Ask in [Discussions](https://github.com/Rateur/rustart/discussions), or read [Contributing](../contributing/#adding-a-store) to add it yourself.
