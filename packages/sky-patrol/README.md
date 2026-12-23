# NS Sky Patrol

Play at [hejiaji.cn/toolbox/patrol/](https://hejiaji.cn/toolbox/patrol/). Edit the source in `packages/sky-patrol`. The Toolbox development server and production build both serve the game under `/toolbox/patrol/`. Publish it with Toolbox on the `gh-pages` branch.

This is a standalone browser game. From the Toolbox checkout, start the local preview with

```sh
python3 -m http.server 3188 --bind 127.0.0.1 --directory packages/sky-patrol
```

Open [Sky Patrol](http://127.0.0.1:3188/) on the same computer. For two players on a shared iPad, use the Mac’s private Wi-Fi address in place of `127.0.0.1` in both the command and the link. Keep the server running while playing.

## Controls

* **Solo Patrol** — Drag anywhere to steer the shared plane. Lift to hold position. Collect stars to charge the lightning blast, then tap the bolt. On a keyboard, steer with WASD or the arrow keys and use Space to blast.
* **Twin Jets** — Try landscape. Touch both sides to launch. Each player's drag stays assigned to its original side. Nolan flies on the left with WASD and Saiya on the right with the arrow keys. The team blast fires automatically. Grab a heart to revive a teammate sooner.
* Both modes fire automatically. Dodge pink shots, destroy the boss's glowing engines, then aim for the crystal. Tap pause or press P to return home or replay a mission.

Each mode has six missions. World 1 takes the pilots past Saturn, Earth, Mars and a black hole in missions 1–4. Missions 5 and 6 take place over the islands by day in Solo Patrol and by night in Twin Jets. The browser saves the selected mission, unlocked missions, best scores and sound setting locally for this address.
