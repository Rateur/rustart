---
title: Troubleshooting
description: A game that doesn’t show up, the installer’s warnings, starting with Windows, updates, and uninstalling.
---
## A game doesn’t show up

- **Its store isn’t read yet.** Rustart reads the games of Steam, Epic Games, GOG Galaxy, Xbox and Modrinth. Games from the EA app, Ubisoft Connect, Battle.net, Amazon Games and itch.io are on the roadmap: see [Supported stores](../stores/#not-supported-yet).
- **It was installed while Rustart was open.** A game installed while Rustart was in the background shows up when you come back to Rustart.
- **It is hidden.** Look in the Library, under the hidden games.
- **An Xbox or Microsoft Store game** is looked for in the XboxGames folder of each drive.

Still missing? [Report it](https://github.com/Rateur/rustart/issues/new/choose) with the store and where the game is installed.

## Windows warns about the installer

The installer isn’t signed yet: a signed one is planned for version 1.0. Your browser may hold it as rarely downloaded: keep it from the downloads list. Windows then warns about an unknown publisher: click **More info**, then **Run anyway**.

## A program didn’t close

Rustart asks programs to close and never forces them. One that refuses, usually to keep your work, stays open, and Rustart names it. Save your work in it and close it yourself.

## Rustart doesn’t start with Windows

Starting with Windows is off until you turn it on: **Settings**, **Start with Windows**.

## Updates

With **Automatic updates** on, Rustart asks GitHub for a newer version once as it starts, and installs it. **Check for an update**, in the settings, asks at once. If GitHub can’t be reached, Rustart says so and keeps running.

> [!NOTE]
> A build you made yourself, with `npm run tauri dev` or `npm run tauri build`, doesn’t update itself: only the release workflow signs updates.

## Uninstalling

Open Windows’ **Settings**, then **Apps** (**Installed apps** on Windows 11, **Apps & features** on Windows 10), and uninstall Rustart. Uninstalling also removes the entry that starts Rustart with Windows.

## Something else

Ask in [Discussions](https://github.com/Rateur/rustart/discussions), or [report a bug](https://github.com/Rateur/rustart/issues/new/choose).
