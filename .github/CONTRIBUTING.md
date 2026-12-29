# Contributing

<!-- The French version is docs/readme/CONTRIBUTING.fr.md: update both. -->

Thanks for helping. Rustart has one maintainer, so here is what gets merged.

## Before you start

- Typos, broken links and small bug fixes can go straight to a pull request.
- Anything bigger needs an issue first, and a yes on it. An issue open for a pull request gets the `help wanted` label. A large pull request without one will be closed.
- Until 1.0, Rustart builds what's on the [roadmap](https://github.com/Rateur/rustart#roadmap). Ideas outside it are welcome in an issue, and decided case by case.
- To take an issue, say so in a comment and I'll assign it to you. One person per issue.
- One change per pull request, with no reformatting or renames on the side.

## Branches

`main` is what users get. It only changes when `dev` is merged for a release.

`dev` is where work lands. Open your pull request against `dev`, from a branch named after what it does: `feat/playtime`, `fix/epic-launch-url`, `docs/settings`, `refactor/process-watch`, `chore/release-0.2.0`.

Pull requests into `dev` are squash-merged, so the PR title becomes the commit message. Write it as a [Conventional Commit](https://www.conventionalcommits.org): `feat: read playtime from Steam`, `fix: keep the controller focus after a game ends`.

## Setup

You need Windows 10 or 11 with Node.js 24, Rust and the Microsoft C++ Build Tools. From a terminal:

```bash
winget install OpenJS.NodeJS.LTS
winget install Rustlang.Rustup
winget install Microsoft.VisualStudio.BuildTools --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

The exact Rust and Node versions are pinned in `rust-toolchain.toml` and `.node-version`; Rust installs the right one on the first build. Then, in the repository:

```bash
npm install
npm run tauri dev
```

Rustart opens fullscreen with the games installed on your PC. Alt+F4 closes it. Changes to the interface reload instantly; changes to Rust restart the app.

## How the code is laid out

- `src/App.tsx` holds the view and switches between the screens in `src/screens/`: home, library, launchers, settings, the game being played. `src/useLibrary.ts` holds what they share: the games, the hidden ones while they're open, and the one shown.
- `src/components/` has the pieces screens share: `Screen` (a page under the tabs), `Tabs`, `Ambient` (the light behind a screen, from the game's colours), `Backdrop` (the fullscreen art), `Toggle`, `PadInput` (a text box with keys for a controller), `PasswordField`, `QuitButton`, `LateGlass` (glass drawn again once its shaders are ready), and `PadHints` (the controller's buttons, shown while one is in use).
- `src/i18n.ts` has every word the interface shows, in English and French.
- `src/navigation.ts` moves the focus with a controller or the arrow keys. It reads the page itself: see [What navigation expects from the page](#what-navigation-expects-from-the-page).
- `src/notify.ts` shows the errors from Rust and the interface's `{ title, description }` texts as toasts. `src/motion.ts` says whether the system asks for reduced motion.
- `src/glass.ts` gives the liquid glass the game's tint, asks it to look at the page again, and turns it off when the settings say so. `src/warm.ts` compiles its shaders during the opening (`src/compile.ts`, shared with the site): kept on disk after a PC's first start, they are there at once. That first time the launcher shows without the glass, which comes after: the library asks `src/glass-engine.ts` for its engine and gets none until then. And `src/intro.ts` plays that opening, the logo that opens onto the launcher. `vite.glass.ts` reads the shaders' sources from the library at build time and serves them to `src/warm.ts` as the `virtual:glass-shaders` module, and puts `src/glass-engine.ts` in place of the library's own. It also swaps the library's main program for a lighter one that draws the same pixels, ready in about a third of the time (`vite.glass-program.ts`): if `npm test` says it no longer fits after an update of the library, put that file right again. `src/color.ts` mixes two colours.
- `src/backend.ts` is the only file that talks to Rust: the commands, the events and the `art://` images.
- `src/components/liquid-glass/` is [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (MIT), copied as is. Don't edit it: update it from upstream.
- `src-tauri/src/lib.rs` starts the app and lists the commands the page can call.
- `src-tauri/src/games.rs` reads the games each store installed, from the store's own files on disk.
- `src-tauri/src/art.rs` finds each game's artwork, downloads the sharper version once and serves it at the size the screen needs. `src-tauri/src/palette.rs` picks the interface colours from it.
- `src-tauri/src/meta.rs` finds each game's genres, on disk or in the stores' public catalogues.
- `src-tauri/src/launchers.rs` finds the stores installed on the PC, opens them and draws their icons.
- `src-tauri/src/session.rs` runs a game: it closes the programs chosen, follows the game until it ends, then reopens them. `src-tauri/src/processes.rs` lists the processes and their windows for it.
- `src-tauri/src/history.rs` keeps the time played, game by game.
- `src-tauri/src/settings.rs` and `src-tauri/src/hidden.rs` keep the user's choices, and the hidden games with the hash of their password; `src-tauri/src/store.rs` writes those files safely.
- `src-tauri/src/system.rs` asks Windows for what isn't a game: starting with Windows, the drives' space.
- `src-tauri/src/updates.rs` asks GitHub for a newer Rustart and installs it, unless the Microsoft Store installed this one, and updates it.
- `src-tauri/store/` holds the Microsoft Store package: its manifest, its icons, and `pack.ps1`, which builds the `.msix`.

## What navigation expects from the page

`src/navigation.ts` reads the DOM, so a screen keeps these:

- `data-first` marks the element that takes the focus when nothing has it, usually the screen's first button. On the home screen it is the cover of the game shown, where Down from the buttons goes too.
- `data-play` marks the Play button of the home screen: confirming on a cover of the shelf, or going up from it, moves the focus there.
- `[role=dialog]`: while one is open, the focus stays inside it, and Back closes it.
- `ul` around controls is a list that scrolls: from outside it, a row scrolled out of sight counts as on the list's edge.
- `[role=listbox]`, and an expanded `[role=combobox]`: an open list walks with its own keys, and navigation leaves it alone.
- `section`, `main` and the bars floating outside it are zones. The focus moves inside its own first, sideways it never leaves it, and in `main` a direction with nothing left to focus scrolls it.

## What I look at in review

- It does one thing, with tests for the logic.
- It fails quietly. A store that isn't installed, a file that moved or a call that fails leaves that store out; the app keeps running. No `unwrap()` on anything read from disk or from Windows.
- It's fair to games and stores. Rustart launches a game through its store, never by its `.exe`. It never reads a store's login, tokens or cookies, never reads or writes a game's memory and never injects into it (anti-cheat), and never changes the power plan or the CPU's settings. It only sees which processes run from a game's folder, and ends them when the user presses Quit the game.
- It costs little: no timer or animation running when nothing changes, and memory checked against the numbers in the README.
- It keeps your PC private. No telemetry, analytics or crash reports. The network is only used for artwork and genres, from the stores' own servers, and to ask GitHub for a newer Rustart once at start, which the settings can turn off.
- It adds no dependency, network request or Tauri permission (`src-tauri/capabilities/`) unless the issue agreed on it.
- The UI works with a controller, with reduced motion, and keeps AA contrast.
- It reads like the code around it. Rust: `snake_case`, `CamelCase` for types, `UPPER_CASE` for constants. TypeScript: `camelCase`, `PascalCase` for components and types. Comments are short and say why, not what. A new Rust file opens with a `//!` comment that says what it does.
- It leaves no debt behind: no dead code and no `TODO`. A known limit gets a `// shortcut: <the limit>, <when to upgrade>` comment.
- A change users can see updates the README, in English and French. If you don't write French, say so and I'll add it.

## Before you push

Run what CI runs:

```bash
npm run check && npm test && npm run build
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

`cargo test -- --ignored --nocapture` also lists the games of your own PC with the size of their artwork: a quick way to check a store you changed.

`npm run tauri build` makes an installer you can try. It isn't signed for updates: only the release workflow is, with the maintainer's key (`src-tauri/tauri.release.conf.json`).

## AI tools

Code written with AI is welcome when you've run it and understand every line. [AGENTS.md](../AGENTS.md) has the short version of these rules for coding agents.
