# NS Sky Patrol

Play at [hejiaji.cn/toolbox/patrol/](https://hejiaji.cn/toolbox/patrol/). Edit the source in `packages/sky-patrol`. The Toolbox development server and production build both serve the game under `/toolbox/patrol/`. Publish it with Toolbox on the `gh-pages` branch.

This is a standalone browser game. From the Toolbox checkout, start the local preview with

```sh
python3 -m http.server 3188 --bind 127.0.0.1 --directory packages/sky-patrol
```

Open [Sky Patrol](http://127.0.0.1:3188/) on the same computer. For two players on a shared iPad, use the Mac’s private Wi-Fi address in place of `127.0.0.1` in both the command and the link. Keep the server running while playing.

Run `node scripts/test-sky-patrol.mjs` from the Toolbox checkout to check save migration, weapon upgrades, enemy attacks, mission progression, boss fights, team abilities and challenge records.

## Releasing Sky Patrol

The main menu displays the version from `version.js` alongside the offline status. The first versioned release is **v1.0.0**. The offline cache revision still tracks the entire build, including artwork and the version.

From the Toolbox root, run `yarn release:patrol --dry-run` for a local preview using the last fetched Pages branch. For a release, commit the game changes on `main` and run `yarn release:patrol`. This tests and builds the game, bumps the patch version for subsequent changes, then pushes the source and the `patrol/` folder on `gh-pages` together. Rerunning an unchanged release keeps its version. Use `yarn release:patrol minor` or `yarn release:patrol major` for larger releases. The generic Toolbox deploy command does not manage game versions.

## Offline play on iPad

1. With Wi-Fi on, open [NS Sky Patrol](https://hejiaji.cn/toolbox/patrol/) in Safari.
2. Tap **Share** and **Add to Home Screen**. Use **View More** if needed. Leave **Open as Web App** enabled if available, then tap **Add**.
3. Open the Nolan and Saiya icon while still online. Keep the menu open until **Ready offline** appears below the buttons. Try switching to Airplane Mode, closing the game and reopening it from the icon.

The game saves every world and both modes on the device. If setup is interrupted, reopen the icon when online. Clearing website data or losing the stored copy can require a fresh download. Use the same Home Screen icon for your local records.

Offline installation requires HTTPS or localhost. The Mac's private HTTP preview is suitable for online touch testing only. The production build stamps `sw.js` with a revision of the game files so new releases download in the background and apply at the main menu. Keep the offline file list in `sw.js` in sync when adding assets.

## Controls

* **Solo Patrol** — Drag anywhere to steer the shared plane. Lift to hold position. Collect stars to charge the lightning blast, then tap the bolt. On a keyboard, steer with WASD or the arrow keys and use Space to blast.
* **Twin Jets** — Try landscape. Touch both sides to launch. Each player's drag stays assigned to its original side. Nolan flies on the left with WASD and Saiya on the right with the arrow keys. Fly close together for 1.25 seconds to fire a combined laser. The lightning blast fires automatically. A shield protects both jets for six seconds. Catch a heart to rescue a teammate before the eight-second revival timer runs out.
* Both modes fire automatically. Follow gold rings for targets and the current hint at the bottom of the screen. For the Fire Rhino and Thunder Beast, fly into the blue lane and dodge when it turns red. Tap pause or press P to see the current objective, resume or go home.
* If you lose a heart and have another left, your jet flies back to its starting position. You have two seconds of protection to steer clear. Your teammate keeps flying.

## Missions

Solo Patrol and Twin Jets each have 20 missions. The large home buttons continue the selected flight. Choose **Missions** to browse worlds, replay any unlocked mission or start at mission 1.

Open **How to play** for the illustrated enemy guide or pause during a wave for tips on the enemies in view. Darts and Snipers lock onto your position, so move once the crosshair appears. Attack Guards when their shields drop, shoot down Bomber mines, and stop Carriers before they launch scouts. A lightning blast can clear a Splitter without releasing its scouts.

Each mission ends with a different fight. When a pink crosshair appears, move clear of the marked shot. In Twin Jets the boss alternates between pilots. Every fourth boss changes its attack pattern at half health. The Fire Rhino and Thunder Beast use striped lanes instead, with less time to dodge after each successful lure.

| Missions | World | Hazard | Bosses in mission order |
| --- | --- | --- | --- |
| 1–4 | Outer Space | Asteroids | UFO Scout, Twin Satellites, Alien Illusionist, Alien Mothership |
| 5–8 | Tropical Islands | Floating mines | Pirate Balloon, Giant Crab, Sea Monster, Flying Aircraft Carrier |
| 9–12 | Volcano Valley | Lava columns | Lava Turtle, Magma Slime, Fire Rhino, Fire Dragon |
| 13–16 | Frozen Kingdom | Splitting ice clusters | Snowman King, Frost Owl, Ice Serpent, Ice Robot |
| 17–20 | Storm City | Lightning strikes | Electric Spider, Thunder Beast, Shadow Jet, Storm Fortress |

Earn a star for winning. On a winning flight, earn one more for collecting at least five stars and another for taking at most two hits solo or four hits as a team. Only your best rating per mission counts. Both campaigns contribute to a shared total of up to 120 stars.

## Hangar

Open **Hangar → Weapons** and tap any weapon and level to preview its firing pattern. Mission stars permanently unlock weapon types for both pilots. Tap **Equip** to select one. Previewing MAX leaves the starting power at level 1.

Each orange double arrow raises the pilot who catches it by one level, up to MAX at level 6. Each wave and each Boss Rush fight gives every pilot an arrow. The upgrades last for the flight, including between Boss Rush fights and Endless sectors. Taking damage costs one level, down to level 1. Shields protect both pilots’ upgrades. Starting another mission or restarting a flight resets power to level 1.

| Weapon | Mission stars | How it powers up |
| --- | --- | --- |
| Standard | Free | One shot, then two, three, five and seven. MAX adds two homing missiles. |
| Triple shot | 1 | Three rapid shots gain piercing rounds and extra side volleys. |
| Missiles | 7 | Faster launches and heavier warheads lead to three homing missiles per salvo. |
| Ricochet | 10 | More frequent volleys with up to six bouncing shots and a straight shot. |
| Laser | 15 | The beam widens, hits harder and pulses faster. |
| Nova | 21 | Larger explosions deal more damage to the target and nearby enemies. |
| Arc | 27 | Lightning jumps between two to six targets and deals extra damage at MAX. |
| Drones | 35 | One escort grows into a formation of four with faster, stronger shots. |

Choose **Gear** to change the aircraft and paint for both pilots.

| Gear | Available at the start | Unlocks by star total |
| --- | --- | --- |
| Aircraft | Classic | Falcon at 4, Comet at 12 |
| Paint | Original | Mint at 2, Rose at 9, Gold at 20 |

**Flight log** shows campaign ratings, scores, Boss Rush and Endless records, badges and eight achievements. The browser saves this progress, the selected mission, equipment and sound setting locally for this address. Earlier saves retain unlocked missions and scores. A previously cleared mission earns one star when the next mission was unlocked.

## Boss Rush and practice

Clear a mission in either campaign to collect its badge and unlock that boss for both modes. Previously cleared missions count. Open **Boss Rush** and choose Solo Patrol or Twin Jets to face every collected boss in order without regular waves. Surviving pilots recover one heart between fights, up to three. Boss damage and victories earn points. Each boss has a speed bonus starting at 1,500 points that decreases by 50 per second. Each mode saves its own highest score and boss count in the Flight log.

To practice a single fight, tap its badge in **Boss Rush** before choosing the number of players. Practice leaves records and campaign progress alone.

## Endless

Choose **Endless** on the home screen, then pick Solo Patrol or Twin Jets. Each fight follows four waves from that boss’s mission. All 20 bosses appear once in a shuffled order before the next lap. The same boss cannot appear twice in a row. Your score and lives carry over, and the difficulty rises until it reaches a cap. Each mode saves its own best score, highest wave and most bosses defeated. Endless leaves campaign progress unchanged.
