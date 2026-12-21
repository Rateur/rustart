---
title: Contributing
description: Set up Rustart on your PC with Node.js, Rust and the C++ Build Tools, find your way in the code, and get a change merged.
---
Rustart has one maintainer, and welcomes help. The full rules are in the repository’s [contributing guide](https://github.com/Rateur/rustart/blob/main/.github/CONTRIBUTING.md); here is the short version.

## Before you start

- Typos, broken links and small bug fixes can go straight to a pull request.
- Anything bigger needs an issue first, and a yes on it.
- To take an issue, say so in a comment. A good first one: [import favourites and hidden games from Playnite](https://github.com/Rateur/rustart/issues/15).
- One change per pull request, against the `dev` branch, from a branch named after what it does, such as `fix/epic-launch-url`. Its title is a [Conventional Commit](https://www.conventionalcommits.org): `fix: keep the controller focus after a game ends`.

## Setup

You need Windows 10 or 11 with Node.js 24, Rust and the Microsoft C++ Build Tools:

```bash
winget install OpenJS.NodeJS.LTS
winget install Rustlang.Rustup
winget install Microsoft.VisualStudio.BuildTools --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

Then, in the repository:

```bash
npm install
npm run tauri dev
```

Rustart opens fullscreen with the games installed on your PC. Alt+F4 closes it. Changes to the interface reload instantly; changes to Rust restart the app. `npm run tauri build` makes an installer you can try.

## How the code is laid out

- `src/App.tsx` holds what the screens share and switches between the screens in `src/screens/`: home, library, launchers, settings, the game being played.
- `src/i18n.ts` has every word the interface shows, in English and French.
- `src/navigation.ts` moves the focus with a controller or the arrow keys.
- `src/backend.ts` is the only file that talks to Rust.
- `src/components/liquid-glass/` is [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass), copied as is: don’t edit it.
- `src-tauri/src/games.rs` reads the games each store installed; `art.rs` finds their artwork; `meta.rs` their genres; `launchers.rs` the stores installed.
- `src-tauri/src/session.rs` runs a game: it closes the programs chosen, follows the game until it ends, then reopens them.
- `src-tauri/src/history.rs` keeps the time played; `settings.rs` and `hidden.rs` the user’s choices; `updates.rs` asks GitHub for a newer Rustart.

## Adding a store

A store reader lives in `src-tauri/src/games.rs`, with the others, and follows the same rules:

- It reads the store’s own files on disk: never its login, tokens or cookies.
- It launches each game through the store, never by its `.exe`.
- It fails quietly: a store that isn’t installed, or a file that moved, leaves that store out and the app keeps running. No `unwrap()` on anything read from disk or from Windows.
- It comes with tests for its logic, and adds no dependency or network request unless the issue agreed on it.

Start with an issue: [issue #11](https://github.com/Rateur/rustart/issues/11) gathers the stores planned next.

## Before you push

Run what CI runs:

```bash
npm run check && npm test && npm run build
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

A change users can see updates the README in English and French. If you don’t write French, say so in the pull request.

## These pages

This documentation is in `site/docs/`, one Markdown file per page and language. Each page has a link at its foot to edit it on GitHub. A note or a warning is a quote whose first line is `[!NOTE]` or `[!WARNING]`, as on GitHub.

## Talk

Questions and ideas are welcome in [Discussions](https://github.com/Rateur/rustart/discussions); bugs go to the [issues](https://github.com/Rateur/rustart/issues).
