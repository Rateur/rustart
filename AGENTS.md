# Notes for coding agents

Rustart's rules are in [CONTRIBUTING](.github/CONTRIBUTING.md): start with [How the code is laid out](.github/CONTRIBUTING.md#how-the-code-is-laid-out) and [What I look at in review](.github/CONTRIBUTING.md#what-i-look-at-in-review).

Pull requests target `dev`, from a `type/what` branch such as `fix/epic-launch-url`, with a [Conventional Commit](https://www.conventionalcommits.org) title. Before you finish, run what CI runs:

```bash
npm run check && npm test && npm run build
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

Never:

- Launch a game by its `.exe`: always through its store.
- Read a store's login, tokens or cookies, or touch a game's process or memory.
- `unwrap()` anything read from disk or from Windows: a store that fails is left out and the app keeps running.
- Edit `src/components/liquid-glass/`: it is copied from upstream.
- Add a dependency, a Tauri capability or a network request without an issue that agreed on it.
- Leave dead code or a `TODO`.
- Change one language alone: `README.md` and `docs/readme/README.fr.md` change together.
- Push to `main`.
