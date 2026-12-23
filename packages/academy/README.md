# NS Academy

Academy is a standalone React game in the Toolbox workspace. Its HTML, canvas characters, audio and offline cache are independent of the Toolbox page and Whip NS.

Run these commands from the Toolbox root.

- `yarn start` serves the game through the NS Academy card at `/toolbox/academy/`. Refresh the game after editing its files.
- `yarn build:academy` produces the static app in `packages/academy/build/`. The build generates the offline file list and cache version from the bundle and assets.

The main menu shows the version from `packages/academy/package.json` with a `v` prefix. Bump that version before building a new release. Automatic updates detect changes to the game files even when the displayed version stays the same.

The public Toolbox card links to `/academy/`. For a release, publish the contents of `packages/academy/build/` at that path on hejiaji.cn. The regular Toolbox deploy only publishes `/toolbox/`. Keep source edits in this package.

To check offline play, serve the build over HTTPS or localhost. Open the star counter, wait for **Ready offline**, disconnect, reload and resume an activity. Progress uses `ns-academy:abc:1` in local storage on the current origin.
