# NS Sky Patrol

Play at [hejiaji.cn/toolbox/patrol/](https://hejiaji.cn/toolbox/patrol/). Edit the source in `packages/sky-patrol`. The Toolbox development server and production build both serve the game under `/toolbox/patrol/`. Publish it with Toolbox on the `gh-pages` branch.

This is a standalone browser game. From the Toolbox checkout, start the local preview with

```sh
python3 -m http.server 3188 --bind 127.0.0.1 --directory packages/sky-patrol
```

Open [Sky Patrol](http://127.0.0.1:3188/) on the same computer. For two players on a shared iPad, use the Mac’s private Wi-Fi address in place of `127.0.0.1` in both the command and the link. Keep the server running while playing.

Run `node scripts/test-sky-patrol.mjs` from the Toolbox checkout to check save migration, mission progression, boss fights, team abilities and Endless records.

## Offline play on iPad

1. With Wi-Fi on, open [NS Sky Patrol](https://hejiaji.cn/toolbox/patrol/) in Safari.
2. Tap **Share** and **Add to Home Screen**. Use **View More** if needed. Leave **Open as Web App** enabled if available, then tap **Add**.
3. Open the Nolan and Saiya icon while still online. Keep the menu open until **Ready offline** appears below the buttons. Try switching to Airplane Mode, closing the game and reopening it from the icon.

The game saves every world and both modes on the device. If setup is interrupted, reopen the icon when online. Clearing website data or losing the stored copy can require a fresh download. Use the same Home Screen icon for your local records.

Offline installation requires HTTPS or localhost. The Mac's private HTTP preview is suitable for online touch testing only. The production build stamps `sw.js` with a revision of the game files so new releases download in the background and apply at the main menu. Keep the offline file list in `sw.js` in sync when adding assets.

## Controls

* **Solo Patrol** — Drag anywhere to steer the shared plane. Lift to hold position. Collect stars to charge the lightning blast, then tap the bolt. On a keyboard, steer with WASD or the arrow keys and use Space to blast.
* **Twin Jets** — Try landscape. Touch both sides to launch. Each player's drag stays assigned to its original side. Nolan flies on the left with WASD and Saiya on the right with the arrow keys. Fly close together for 1.25 seconds to fire a combined laser. The lightning blast fires automatically. A shield protects both jets for six seconds. Catch a heart to rescue a teammate before the eight-second revival timer runs out.
* Both modes fire automatically. Dodge pink shots and marked lanes. Break the boss's two glowing targets, then aim for the crystal. Tap pause or press P to see your goals, resume or go home.

## Missions

Solo Patrol and Twin Jets each have 20 missions. The large home buttons continue the selected flight. Choose **Missions** to browse worlds, replay any unlocked mission or start at mission 1.

| Missions | World | Hazard | Boss |
| --- | --- | --- | --- |
| 1–4 | Outer Space | Asteroids | Alien Mothership |
| 5–8 | Tropical Islands | Floating mines | Giant Aircraft |
| 9–12 | Volcano Valley | Lava columns | Fire Dragon |
| 13–16 | Frozen Kingdom | Splitting ice clusters | Ice Robot |
| 17–20 | Storm City | Lightning strikes | Storm Fortress |

Earn a star for winning. On a winning flight, earn one more for collecting at least five stars and another for taking at most two hits solo or four hits as a team. Only your best rating per mission counts. Both campaigns contribute to a shared total of up to 120 stars.

## Hangar

Choose **Gear** to equip an aircraft, paint and weapon for both pilots. Aircraft and paint change appearance. Weapons change how the planes shoot. Stars unlock gear permanently and cost nothing to use.

| Gear | Available at the start | Unlocks by star total |
| --- | --- | --- |
| Aircraft | Classic | Falcon at 4, Comet at 12 |
| Paint | Original | Mint at 2, Rose at 9, Gold at 20 |
| Weapon | Twin shot | Triple shot at 1, homing missiles at 7, laser at 15 |

**Flight log** shows campaign ratings, scores, Endless records and eight achievements. The browser saves this progress, the selected mission, equipment and sound setting locally for this address. Earlier saves retain unlocked missions and scores. A previously cleared mission earns one star when the next mission was unlocked.

## Endless

Choose **Endless** on the home screen, then pick Solo Patrol or Twin Jets. Survive four waves and defeat the boss to enter the next world. Your score and lives carry over. Each lap uses new mission patterns, and the difficulty increases until it reaches a cap. Each mode saves its own best score, highest wave and most bosses defeated. Endless leaves campaign progress unchanged.
