# NS Academy

Academy is a standalone React game in the Toolbox workspace. Its HTML, canvas characters, audio and offline cache are independent of the Toolbox page and Whip NS.

Run these commands from the Toolbox root.

- `yarn start` serves the game through the NS Academy card at `/toolbox/academy/`. Refresh the game after editing its files.
- `yarn build:academy` produces the static app in `packages/academy/build/`. The build generates the offline file list and cache version from the bundle and assets.
- `yarn release:academy` publishes the game at [hejiaji.cn/academy/](https://hejiaji.cn/academy/). The regular Toolbox deploy only publishes `/toolbox/`.

## Publishing Academy

Keep `toolbox` on `main` and the sibling `hejiaji.github.io` checkout on `master`. Commit your Academy changes, then run `yarn release:academy` from the Toolbox root. The command increments the patch number in `packages/academy/package.json` (for example, `v1.0.0` → `v1.0.1`), builds the game, pushes the version commit to Toolbox and publishes the generated `academy/` files to GitHub Pages.

If a push fails, rerun the same command before making further Academy changes. It reuses the version from the last release commit. Local builds and previews leave the version unchanged. The offline updater continues to identify builds by file content.

To check offline play, serve the build over HTTPS or localhost. Open the star counter, wait for **Ready offline**, disconnect, reload and resume an activity. Progress uses `ns-academy:abc:1` in local storage on the current origin.
