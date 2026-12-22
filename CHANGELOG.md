# Changelog

Every version of Rustart, newest first. The French version is [docs/readme/CHANGELOG.fr.md](docs/readme/CHANGELOG.fr.md).

## [0.1.1] - 2026-12-22

- Rustart starts and comes back from a game in about 2 seconds instead of 7: the liquid glass is kept from one start to the next.
- The very first start no longer waits for the glass, for artwork to download or for a network drive that doesn't answer, and the glass is ready in about a third of the time.
- While you play, Rustart takes almost nothing from the processor: it only looks at the game.
- The library scrolls without hitches, with covers at the size of your screen.
- Controller: opening a game puts you on Play, Up from the shelf goes to Play, and Up from the library's filters goes back to the games.
- Controller: type a password or a search with on-screen keys.
- Controller: Quit the game, the settings and closed panels no longer lose your place; LB goes back one tab; the hints match an Xbox or a PlayStation controller; one that is only plugged in costs far less.
- Panels are readable with the liquid glass off, and the programs to close fit a small screen.
- The keyboard shows which button is selected.

## [0.1.0] - 2026-12-21

The first version: every game installed on your PC, in one fullscreen window you drive with a controller.

- Reads the games installed by Steam, Epic Games, GOG Galaxy, Xbox and Modrinth from their own files, with no account and no login.
- Real artwork for every game, sharper versions downloaded once, and the interface takes each game's colours.
- Play launches the game through its own store, closes the programs you chose and reopens them when the game ends.
- Rustart closes its window while you play to give the game its memory, follows the game through its folder and comes back when it ends; Quit the game really closes it.
- Favourites, playtime, genres from the stores, and new games picked up on their own.
- The library sorts by name, playtime or last played, either way round.
- A Launchers tab with every store installed on the PC: open one to install a game, or see its latest game.
- Hidden games behind a password, kept as an Argon2 hash.
- Settings: language, liquid glass, start with Windows, the password, storage per drive, updates and this changelog.
- A power button that quits Rustart, after saying so; the controller's Menu button opens it.
- English and French.
- Updates itself from GitHub, each version checked against Rustart's signature.

[0.1.1]: https://github.com/Rateur/rustart/releases/tag/v0.1.1
[0.1.0]: https://github.com/Rateur/rustart/releases/tag/v0.1.0
