<div align="center">
  <img src=".github/assets/logo.svg" width="112" height="112" alt="">
  <h1>Rustart</h1>
  <p>Every game on your Windows PC, in one fullscreen window you drive with a controller.</p>
  <p>
    <a href="https://github.com/Rateur/rustart/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/Rateur/rustart?style=flat-square&color=0B0B0F"></a>
    <a href="https://github.com/Rateur/rustart/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Rateur/rustart/ci.yml?branch=dev&style=flat-square&label=CI"></a>
    <img alt="Windows 10 and 11" src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square">
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/Rateur/rustart?style=flat-square&color=E8642F"></a>
  </p>
  <p><b>English</b> · <a href="docs/readme/README.fr.md">Français</a> · <a href="https://rustart.rateur.fr">Website</a></p>
</div>

![Rustart's home screen on ELDEN RING: its art fills the screen; under its name, its store, when it was last played and its hours of play; then the Play button, and a shelf of the games played lately, from Steam, Epic Games, GOG, Xbox and Modrinth](.github/assets/home.jpg)

<sub>The games in this picture are made up. On your PC, Rustart shows yours, with their own artwork.</sub>

Steam, Epic Games, GOG Galaxy, Xbox, Modrinth: each store has its own app, and your games are spread across all of them. Rustart puts them back together. It reads what each store installed from the store's own files, with no account and no login, and shows every game in one window, fullscreen, with its artwork. Pick one and press Play: Rustart closes the programs you don't need while you play, steps aside to give the game its memory, and comes back with everything reopened when you quit.

> [!NOTE]
> Rustart is in early development. Version 0.1.0 reads the games installed by Steam, Epic Games, GOG Galaxy, Xbox and Modrinth, launches each through its own store, closes the programs you chose while a game runs and reopens them after, closes its own window during the game, counts your playtime, keeps favourites and hidden games behind a password, sorts and filters the library by store and genre, lists every store installed on the PC, and updates itself.

## Download

[**Download Rustart for Windows**](https://github.com/Rateur/rustart/releases/latest/download/Rustart-setup.exe) (10 and 11, 64-bit), or pick a version on the [releases page](https://github.com/Rateur/rustart/releases).

The installer isn't signed yet. Your browser may hold it as rarely downloaded: keep it from its downloads list. Windows then warns about an unknown publisher: click **More info**, then **Run anyway**. Rustart installs for your Windows account only, with no admin rights, and adds itself to the Start menu.

## Using it

| | Controller | Keyboard |
|---|---|---|
| Move | D-pad or left stick | Arrow keys |
| Confirm | A | Enter |
| Back; on the home screen, offers to quit | B | Escape |
| Previous or next tab | LB or RB | |
| Quit Rustart (it asks first) | Menu | |

The mouse works too. Moving it hides the controller's focus; pressing a button brings it back. To type a password or a search with a controller, confirm on the box: its keys open.

- **Home** shows the game you pick on the shelf. **Play** launches it through its store; **Programs to close** lists what runs on your PC, heaviest first, so you choose what closes while you play.
- **Library** holds every game, with your favourites and, behind a password, your hidden games. Filter it by store or genre, sort it by name, playtime or last played, or search it.
- **Launchers** lists every store installed on your PC. Install a game there and it shows up in Rustart on its own.
- **Settings** (the gear at the top) changes the language, turns the liquid glass off to save memory, starts Rustart with Windows, changes the password, shows what each drive holds, and checks for updates.

## Roadmap

Each step ships as its own version. Version 1.0 can come before every box is checked, and what's left comes after it.

- [x] Every game installed by Steam, Epic Games, GOG Galaxy, Xbox and Modrinth, with its artwork; launched through its store; the programs you choose closed while you play and reopened after; playtime, favourites, genres, hidden games, settings and updates (0.1.0)
- [ ] The games of the EA app, Ubisoft Connect, Battle.net, Amazon Games and itch.io in the library, not only their launchers
- [ ] One entry for a game you own in two stores, played from the one you choose
- [ ] Move a game to another drive from the storage settings, through its store
- [ ] Your year in games, at the end of each year from 2027: the games you played most, your longest session, your genres. It comes from the history Rustart keeps on your PC, and stays there
- [ ] Import your favourites and hidden games from Playnite
- [ ] A signed installer (1.0)

Ideas outside this list are welcome in [Discussions](https://github.com/Rateur/rustart/discussions).

## How it's built

<p>
  <img alt="Rust" src="https://img.shields.io/badge/Rust-000000?style=flat-square&logo=rust&logoColor=white">
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri_2-24C8DB?style=flat-square&logo=tauri&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8">
</p>

Rustart is a [Tauri 2](https://v2.tauri.app) app. A Rust core reads each store's files, follows the game you play by its folder, closes and reopens programs, and serves the artwork at the size the screen needs. A [React 19](https://react.dev) and TypeScript interface draws the screens inside WebView2, the browser engine already built into Windows, so Rustart doesn't ship a browser of its own. The glass is [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass), drawn with WebGL; the settings can turn it off.

It stays light. Measured on version 0.1.0, on a Windows 11 laptop with about 30 games, after going through every screen: Rustart and its WebView2 processes use 196 MB of memory with the liquid glass and 163 MB without it (Task Manager's Memory column), and the glass takes about 75 MB of video memory. While a game runs, Rustart closes its window and waits in the tray, then opens again when the game ends.

## Privacy

Rustart collects nothing: no account, no telemetry, no analytics, no crash reports.

- **What it reads.** The files each store keeps about the games it installed: Steam's library folders and manifests, Epic's manifests and catalogue cache, a copy of GOG Galaxy's database, each Xbox game's config, and the profiles table of a copy of Modrinth's database. Both copies are deleted once read. Rustart never reads a store's login, tokens or cookies, and never touches a game's process or memory.
- **What it asks the network for.** Each game's artwork, from its store's servers; the genres of Steam and Microsoft Store games, once per game, from their public catalogues; and the latest version, from GitHub, once at start, which the settings can turn off. These servers see your IP address, as with any download.
- **What it keeps.** Your settings, your favourites, the hidden games with an Argon2 hash of their password (never the password itself), and the time you played each game. All of it stays in Rustart's folder on this PC.

## Contributing

Code lands on the `dev` branch first. Read [the contributing guide](.github/CONTRIBUTING.md) before opening a pull request: it lists what a review checks, from naming to the docs in both languages. Coding agents start with [AGENTS.md](AGENTS.md). Questions and feedback are welcome in [Discussions](https://github.com/Rateur/rustart/discussions).

## License

[MIT](LICENSE). Rustart uses [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (MIT), [UI SDK](https://www.npmjs.com/package/@ui-sdk/react) (Apache 2.0), [Hugeicons](https://hugeicons.com) free icons (MIT), and the [Hubot Sans and Mona Sans](https://github.com/github/mona-sans) typefaces (SIL Open Font License). Game names and artwork belong to their publishers; Rustart shows them as each store does.
