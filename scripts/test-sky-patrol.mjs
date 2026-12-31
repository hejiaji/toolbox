// Run from the Toolbox checkout. Keep tests outside the public game directory.
import assert from 'node:assert/strict';
import { createGame, fitGame, missionCount, step, useSpecial as blast } from '../packages/sky-patrol/engine.js';
import { bosses } from '../packages/sky-patrol/bosses.js';
import { move } from '../packages/sky-patrol/controls.js';
import { missionPicker } from '../packages/sky-patrol/menus.js';
import {
    allStars, catalog, equip, maxPower, readLog, recordFlight, rushLevels, saveEndless, saveRush, scenery, worlds,
} from '../packages/sky-patrol/progress.js';

function advance(game, frames = 1) {
    for (let frame = 0; frame < frames; frame++) step(game, 1 / 60);
}

function collect(game, index, kind) {
    const { x, y } = game.players[index];
    game.pickups.push({ x, y, kind, owner: index });
    advance(game);
}

function checkArrows(game) {
    const arrows = game.pickups.filter(item => item.kind === 'boost');
    game.players.forEach((_, i) => {
        assert.ok(arrows.some(item => item.owner === i && (game.mode === 'solo' || (item.x < .5) === (i === 0))),
            `Missing arrow for pilot ${i + 1} in mission ${game.level}, wave ${game.wave}`);
    });
}

function reachBoss(game) {
    // Isolate solvability from dodging skill. Damage and revival are tested separately.
    for (const pilot of game.players) pilot.invuln = 200;
    let wave;
    for (let frame = 0; frame < 60 * 75 && !game.boss; frame++) {
        if (wave !== game.wave) {
            wave = game.wave;
            checkArrows(game);
        }
        advance(game);
    }
    assert.ok(game.boss?.hint, 'Missing boss or instructions for mission ' + game.level);
    assert.equal(game.boss.name, bosses[game.level - 1].name);
    assert.equal(game.worldIndex, Math.floor((game.level - 1) / 4));
}

// Fly toward the indicated targets with normal auto-fire. Never set boss HP or
// skip a phase. Use the same lane restrictions and speed as keyboard steering.
function defeatBoss(game, fixedPower = false) {
    const { level, boss, bosses: defeated } = game;
    const speed = .85 * Math.min(1, 1 / game.aspect) / 60;
    let firstRoundAt;
    for (let frame = 0; frame < 60 * 90 && game.bosses === defeated; frame++) {
        const targets = boss.parts.filter(part => part.active && part.hp > 0);
        game.players.forEach((pilot, i) => {
            const target = targets.find(part => i ? part.x > .5 : part.x < .5) || targets[0];
            if (!target && !boss.locked) return;
            const x = boss.locked ? .5 : target.x;
            move(game, i, Math.max(-speed, Math.min(speed, x - pilot.x)), -.005);
        });
        if (fixedPower) game.pickups.length = 0;
        advance(game);
        if (boss.round && firstRoundAt === undefined) firstRoundAt = boss.age;
    }
    const powers = game.players.map(p => p.power).join('/');
    assert.equal(game.bosses, defeated + 1,
        `${game.mode} mission ${level} with ${game.loadout.weapon} power ${powers} stuck at ${boss.hint}`);
    if (fixedPower && game.players[0].power === maxPower) {
        const fight = `${game.mode} mission ${level} with MAX ${game.loadout.weapon}`;
        assert.ok(boss.age >= 3 - 1 / 60, `${fight} ended after ${boss.age.toFixed(2)}s`);
        assert.ok(firstRoundAt <= 3, `${fight} had no attack in the first three seconds`);
    }
    if (level % 4 === 0) assert.ok(boss.enraged, 'Missing second phase in mission ' + level);
    if (level === 20) assert.equal(boss.phase, 2, 'Storm Fortress must reach its final stage');
}

// Previously unlocked missions stay open. Replaying can only improve a rating.
const saved = readLog({ solo: { level: 3, unlocked: 6, best: { 3: 9000 } } });
assert.equal(saved.solo.level, 3);
assert.equal(saved.solo.unlocked, 6);
assert.equal(allStars(saved), 5);
assert.deepEqual(rushLevels(saved), [1, 2, 3, 4, 5]);
assert.equal(equip(saved, 'weapon', 'missiles'), false);
const replay = createGame('solo', 3);
Object.assign(replay, { status: 'won', score: 500, stars: 5, damage: 2 });
assert.deepEqual(recordFlight(saved, replay).map(item => item.id), ['missiles']);
replay.damage++;
assert.deepEqual(recordFlight(saved, replay), []);
assert.equal(saved.solo.best[3], 9000);
assert.equal(saved.solo.ratings[3], 3);
assert.equal(saved.duo.unlocked, 1);
assert.equal(equip(saved, 'weapon', 'missiles'), true);
assert.deepEqual(readLog(JSON.parse(JSON.stringify(saved))), saved);

// Both campaigns unlock weapon types. Stale save data cannot give a new flight extra power.
function starBook(stars) {
    const ratings = {};
    for (let level = 1; stars > 0; level++, stars -= 3) ratings[level] = Math.min(stars, 3);
    return { unlocked: Object.keys(ratings).length + 1, ratings };
}
assert.equal(maxPower, 6);
assert.deepEqual(catalog.weapon.map(item => item.cost), [0, 1, 7, 10, 15, 21, 27, 35]);
for (const { id, cost, perks } of catalog.weapon) {
    assert.equal(perks.length, maxPower);
    for (let stars = 0; stars <= 60; stars++) {
        const book = readLog({ solo: starBook(Math.ceil(stars / 2)), duo: starBook(Math.floor(stars / 2)),
            gear: { weapon: id, rank: 3, power: maxPower } });
        assert.equal(book.gear.weapon, stars >= cost ? id : 'standard');
        assert.equal(equip(book, 'weapon', id), stars >= cost);
        assert.equal(allStars(book), stars);
        assert.ok(createGame('duo', 1, book.gear).players.every(p => p.power === 1));
    }
}

// Earning the eighth star used to promote Triple shot. No more rank rewards.
const promotion = readLog(saved);
assert.ok(equip(promotion, 'weapon', 'triple'));
const win = createGame('duo', 1, promotion.gear);
Object.assign(win, { status: 'won', damage: 5 });
assert.deepEqual(recordFlight(promotion, win), []);
assert.equal(allStars(promotion), 8);
assert.equal(promotion.gear.weapon, 'triple');

assert.equal(worlds.flatMap(world => world.stops).length, missionCount);
assert.equal(missionCount, 20);
assert.equal(bosses.length, missionCount);
assert.equal(new Set(bosses.map(boss => boss.name)).size, missionCount);
assert.ok(bosses.every(boss => boss.name && boss.hint));
const log = readLog();
assert.deepEqual(rushLevels(log), []);
for (const mode of ['solo', 'duo']) {
    worlds.forEach((world, index) => {
        const picker = missionPicker(log, mode, index, true);
        assert.doesNotMatch(picker, /data-boss/);
        const cards = picker.match(/<button[^>]+data-action="mission".*?<\/button>/g);
        assert.equal(cards.length, world.stops.length);
        world.stops.forEach((stop, i) => {
            assert.ok(cards[i].includes(scenery(world, mode)));
            assert.ok(cards[i].includes(stop));
        });
    });
    for (let level = 1; level <= missionCount; level++) {
        const game = createGame(mode, level);
        assert.equal(log[mode].unlocked, level);
        reachBoss(game);
        defeatBoss(game);
        assert.equal(game.status, 'won');
        recordFlight(log, game);
    }
    assert.equal(log[mode].level, missionCount);
    assert.deepEqual(rushLevels(log), bosses.map((_, i) => i + 1));
}

function incomingHit(game, index) {
    const { x, y } = game.players[index];
    game.bullets.push({ x, y, vx: 0, vy: 0 });
    advance(game);
}

const position = ({ x, y }) => [x, y];

// Only the jet that loses a heart returns to its own launch point.
for (const [mode, index] of [['solo', 0], ['duo', 0], ['duo', 1]]) {
    const game = createGame(mode, 1, {}, [1]);
    game.pickups.length = 0;
    game.bossAt = 30;
    const pilot = game.players[index];
    const home = position(pilot);
    game.players.forEach((_, i) => move(game, i, i ? -.1 : .1, -.15));
    const expected = game.players.map(position);
    assert.notDeepEqual(expected[index], home);
    pilot.shield = 1;
    incomingHit(game, index);
    assert.deepEqual(game.players.map(position), expected);
    pilot.shield = 0;
    incomingHit(game, index);
    expected[index] = home;
    assert.equal(pilot.hp, 2);
    assert.equal(pilot.respawn, 1);
    assert.deepEqual(game.players.map(position), expected);
    advance(game, 29);
    move(game, index, .1, -.1);
    assert.deepEqual(position(pilot), home);
    collect(game, index, 'star');
    assert.equal(game.stars, 0);
    advance(game, 5);
    assert.equal(pilot.respawn, 0);
    assert.ok(pilot.invuln > 1.9);
    move(game, index, .1, -.1);
    const protectedPosition = position(pilot);
    assert.notDeepEqual(protectedPosition, home);
    incomingHit(game, index);
    assert.deepEqual(position(pilot), protectedPosition);
    assert.equal(pilot.hp, 2);
}

// Isolate the two pilots from other drops while waiting past the old eight-second timeout.
for (const { id: weapon } of catalog.weapon) {
    const game = createGame('duo', 1, { weapon }, [1]);
    game.pickups.length = 0;
    game.bossAt = 30;
    const [left, right] = game.players;
    for (let i = 1; i <= maxPower; i++) {
        collect(game, 0, 'boost');
        assert.equal(left.power, Math.min(i + 1, maxPower));
        assert.equal(right.power, 1);
    }
    collect(game, 1, 'boost');
    advance(game, 60 * 10);
    assert.deepEqual([left.power, right.power], [maxPower, 2]);
    collect(game, 1, 'shield');
    incomingHit(game, 0);
    assert.equal(left.power, maxPower);
    advance(game, 60 * 7);
    incomingHit(game, 0);
    incomingHit(game, 0); // Temporary invulnerability blocks this one.
    assert.deepEqual([left.power, right.power], [maxPower - 1, 2]);
    incomingHit(game, 1);
    advance(game, 60 * 3);
    incomingHit(game, 1);
    assert.deepEqual([left.power, right.power], [maxPower - 1, 1]);
    assert.equal(game.damage, 3);
    const changes = game.events.filter(event => event.type === 'power' && event.owner === 0);
    assert.deepEqual(changes.map(event => event.power), [2, 3, 4, 5, 6, 5]);
}

// Fly toward actual wave drops. Even the shortest campaign mission must let
// both pilots reach full power before the boss, without needing random loot.
for (const mode of ['solo', 'duo']) {
    const game = createGame(mode, 1);
    for (const p of game.players) p.invuln = 60;
    for (let frame = 0; frame < 60 * 60 && !game.boss; frame++) {
        game.players.forEach((p, i) => {
            const arrow = game.pickups.find(item => item.kind === 'boost' && (mode === 'solo' || item.owner === i));
            if (arrow) move(game, i, Math.max(-.01, Math.min(.01, arrow.x - p.x)), 0);
        });
        advance(game);
    }
    assert.ok(game.boss && game.players.every(p => p.power === maxPower));
}

// The first arrow is a free introduction. Parking in the starting lanes
// should not keep upgrading the jets in either tablet orientation.
for (const aspect of [3 / 4, 4 / 3]) {
    const parked = createGame('duo', 1);
    fitGame(parked, aspect);
    reachBoss(parked);
    for (const pilot of parked.players) assert.equal(pilot.power, 2);
}

// Find an actual campaign spawn, then isolate its attacks from escorts and pickups.
function encounter(kind) {
    for (let level = 1; level <= missionCount; level++) {
        const game = createGame('solo', level);
        const [pilot] = game.players;
        pilot.fire = pilot.invuln = 90;
        for (let frame = 0; frame < 60 * 75 && !game.boss; frame++) {
            const enemy = game.enemies.find(e => e.kind === kind && e.y > .15);
            if (enemy) {
                game.enemies = [enemy];
                game.interval = game.bossAt = Infinity;
                game.hazards.length = game.bullets.length = game.pickups.length = 0;
                return { game, enemy };
            }
            advance(game);
        }
    }
    assert.fail('Missing campaign enemy ' + kind);
}

// Both the warning and the resulting trajectory must stay on the original target.
for (const kind of ['dart', 'sniper']) {
    const { game, enemy } = encounter(kind);
    const { x, y } = game.players[0];
    for (let i = 0; i < 120 && !enemy.lock; i++) advance(game);
    assert.ok(enemy.lock);
    move(game, 0, .25, 0);
    advance(game, 15);
    assert.equal(enemy.lock.x, x);
    for (let i = 0; i < 120 && enemy.lock; i++) advance(game);
    const attack = kind === 'dart' ? enemy : game.bullets[0];
    const vy = kind === 'dart' ? attack.speed : attack.vy;
    assert.ok(vy > 0 && Math.abs(attack.x + attack.vx * (y - attack.y) / vy - x) < .001);
}

function directHit({ game, enemy }, damage = 1) {
    game.shots.push({ x: enemy.x, y: enemy.y, owner: 0, vx: 0, vy: -1, damage });
    advance(game);
}
const guard = encounter('guard');
directHit(guard);
assert.equal(guard.enemy.hp, guard.enemy.maxHp);
for (let i = 0; i < 120 && guard.enemy.guarded; i++) advance(guard.game);
assert.equal(guard.game.bullets.length, 3);
directHit(guard);
assert.ok(guard.enemy.hp < guard.enemy.maxHp);

const bomber = encounter('bomber').game;
advance(bomber, 60);
assert.ok(bomber.hazards.some(h => h.kind === 'mine'));
const carrier = encounter('carrier').game;
advance(carrier, 60);
assert.equal(carrier.enemies.filter(e => e.kind === 'scout').length, 2);
const splitter = encounter('splitter');
directHit(splitter, splitter.enemy.hp);
assert.deepEqual(splitter.game.enemies.map(e => e.kind), ['scout', 'scout']);
const pulse = encounter('splitter');
pulse.game.loadout.weapon = 'laser';
Object.assign(pulse.game.players[0], { fire: 0, x: pulse.enemy.x, power: maxPower });
advance(pulse.game);
assert.deepEqual(pulse.game.enemies.map(e => e.kind), ['scout', 'scout']);
const cleared = encounter('splitter').game;
assert.ok(blast(cleared));
assert.equal(cleared.enemies.length, 0);

function firstVolley(weapon, power) {
    const game = createGame('solo', 1, { weapon }, [1]);
    game.players[0].power = power;
    advance(game);
    return game;
}
for (let power = 1; power <= maxPower; power++) {
    const volley = weapon => firstVolley(weapon, power).shots;
    const standard = volley('standard');
    assert.equal(standard.length, [1, 2, 3, 5, 7, 9][power - 1]);
    const spread = standard.filter(shot => shot.kind !== 'missile');
    if (power >= 3) assert.equal(new Set(spread.map(shot => shot.vx)).size, spread.length);
    assert.equal(standard.filter(s => s.kind === 'missile').length, power === maxPower ? 2 : 0);
    const triple = volley('triple');
    assert.equal(triple.length, power >= 4 ? 5 : 3);
    assert.equal(triple.filter(s => s.kind === 'pierce').length, [0, 0, 1, 1, 3, 3][power - 1]);
    assert.equal(volley('missiles').filter(s => s.kind === 'missile').length, [1, 1, 2, 2, 2, 3][power - 1]);
    const drones = volley('drones').filter(s => s.kind === 'drone');
    assert.equal(drones.length, [1, 2, 2, 2, 3, 4][power - 1]);
    assert.ok(drones.every(s => s.damage === (power >= 4 ? 2 : 1)));
    const bank = firstVolley('ricochet', power);
    assert.equal(bank.shots.length, [3, 3, 5, 5, 7, 7][power - 1]);
    const left = bank.shots.find(shot => shot.vx < 0);
    advance(bank, 28);
    assert.ok(bank.shots.includes(left) && left.x > 0 && left.vx > 0);
}
assert.ok(firstVolley('laser', maxPower).beams[0].width > firstVolley('laser', 1).beams[0].width);
assert.ok(firstVolley('triple', 2).players[0].fire < firstVolley('triple', 1).players[0].fire);

// One shot into a row of targets. Arc jumps between neighbors, Nova only
// damages targets within the blast radius, and neither hits a target twice.
function hits(weapon, power) {
    const game = createGame('solo', 1, { weapon }, [1]);
    game.players[0].power = power;
    const row = weapon === 'arc' ? [.5, .57, .64, .71, .78, .85, .92] : [.5, .63, .76, .89];
    game.hazards = row.map(x =>
        ({ x, y: .5, kind: 'asteroid', hp: 10, r: .04, age: 0, vx: 0, vy: 0 }));
    advance(game, weapon === 'arc' ? 1 : 15);
    return game.hazards.map(hazard => 10 - hazard.hp);
}
assert.deepEqual(hits('arc', 1), [4, 2, 0, 0, 0, 0, 0]);
assert.deepEqual(hits('arc', maxPower), [7, 4, 4, 4, 4, 4, 0]);
assert.deepEqual(hits('nova', 1), [5, 2, 0, 0]);
assert.deepEqual(hits('nova', maxPower), [9, 5, 5, 0]);

// Check real threats during the opening, even if the player never fires.
for (const level of [1, 4, 20]) {
    const game = createGame('solo', level, {}, [level]);
    game.players[0].fire = 10;
    reachBoss(game);
    game.players[0].invuln = 0;
    advance(game, 2.6 * 60 - 1); // reachBoss already stepped the first frame.
    assert.ok(game.bullets.length || game.hazards.length, `Mission ${level} opened without a threat`);
    if (level === 1) {
        advance(game, 3.4 * 60);
        assert.ok(game.damage > 0, 'A stationary pilot should take damage within six seconds');
    }
}

// Keep a dodge safe once the crosshair appears, even as the UFO moves.
const counter = createGame('duo', 1, {}, [1]);
for (const p of counter.players) p.fire = 15;
reachBoss(counter);
const ufo = counter.boss;
const [left, right] = counter.players;
for (let i = 0; i < 180 && !ufo.counterAim; i++) advance(counter);
assert.equal(ufo.counterAim.x, left.x);
const aim = { ...ufo.counterAim };
move(counter, 0, -.16, 0);
advance(counter, 30);
assert.equal(ufo.counterAim.x, aim.x);
for (let i = 0; i < 90 && ufo.counterAim; i++) advance(counter);
const shot = counter.bullets.at(-1);
assert.ok(shot.vy > 0 && Math.abs(shot.x + shot.vx * (aim.y - shot.y) / shot.vy - aim.x) < .001);
for (let i = 0; i < 240 && !ufo.counterAim; i++) advance(counter);
assert.equal(ufo.counterAim.x, right.x);

// Use isolated Boss Rush fights to check every weapon against shielded and
// moving targets at both ends of its upgrade path.
for (const { id: weapon } of catalog.weapon) {
    for (const power of [1, maxPower]) {
        for (const mode of ['solo', 'duo']) {
            for (let level = 1; level <= missionCount; level++) {
                const game = createGame(mode, level, { weapon }, [level]);
                for (const p of game.players) p.power = power;
                reachBoss(game);
                defeatBoss(game, true);
                assert.ok(game.players.every(p => p.power === power));
            }
        }
    }
}

const team = createGame('duo', 1);
collect(team, 0, 'boost');
collect(team, 0, 'boost');
collect(team, 1, 'shield');
assert.ok(team.players.every(pilot => pilot.shield > 0));
const nolan = team.players[0];
const nolanHome = position(nolan);
move(team, 0, .1, -.15);
nolan.shield = 0;
nolan.hp = 1;
incomingHit(team, 0);
assert.ok(nolan.revive > 0);
collect(team, 1, 'heart');
assert.ok(nolan.hp > 0 && team.rescues === 1);
assert.equal(nolan.power, 2);
assert.deepEqual(position(nolan), nolanHome);
assert.equal(nolan.respawn, 0);
move(team, 0, 1, 0);
move(team, 1, -1, 0);
advance(team, 80);
assert.ok(team.beams.some(beam => beam.kind === 'team'));

// Without a rescue heart, the downed jet also returns to its own lane.
const unassisted = createGame('duo', 1, {}, [1]);
unassisted.bossAt = 30;
unassisted.pickups.length = 0;
const teammate = unassisted.players[1];
const teammateHome = position(teammate);
move(unassisted, 1, -.1, -.15);
teammate.hp = 1;
incomingHit(unassisted, 1);
assert.ok(teammate.revive > 0);
advance(unassisted, 8 * 60 + 1);
assert.ok(teammate.hp > 0 && unassisted.rescues === 0);
assert.deepEqual(position(teammate), teammateHome);

// An area blast must respect shields, node order and steering-only fights.
for (const [level, exposed] of [[4, [0, 1]], [11, []], [17, [0]], [18, []], [19, []]]) {
    const game = createGame('solo', level, {}, [level]);
    game.players[0].fire = 20;
    reachBoss(game);
    advance(game, 90);
    const { boss } = game;
    const before = boss.parts.map(part => part.hp);
    assert.ok(blast(game));
    const damaged = boss.parts.filter(part => part.hp < before[part.i]);
    assert.deepEqual(damaged.map(part => part.i), exposed);
}

// A pilot who gets the lock but stays in the marked lane takes the hit.
for (const level of [11, 18]) {
    const game = createGame('solo', level, {}, [level]);
    reachBoss(game);
    const { boss, players: [pilot] } = game;
    pilot.invuln = 0;
    move(game, 0, boss.parts[0].x - pilot.x, 0);
    for (let i = 0; i < 60 * 4 && !boss.locked; i++) advance(game);
    assert.ok(boss.locked);
    assert.equal(boss.counterAim, null);
    advance(game, 80);
    assert.equal(game.damage, 1);
    assert.equal(boss.hp, boss.maxHp);
}

// Finishing a sector keeps current power through the intermission.
function nextSector(game) {
    const powers = game.players.map(p => p.power);
    assert.ok(game.intermission && powers.some(power => power > 1));
    // Check before a pilot can fly straight into the next wave's arrow.
    for (let i = 0; i < 120 && game.intermission; i++) advance(game);
    assert.equal(game.intermission, 0);
    assert.deepEqual(game.players.map(p => p.power), powers);
}

// Both challenge modes keep independent bests and leave campaign saves alone.
const campaign = JSON.stringify(log.solo.ratings);
const run = createGame('solo', 0);
collect(run, 0, 'boost');
const lineup = new Set();
for (let i = 1; i <= missionCount; i++) {
    reachBoss(run);
    assert.equal(run.totalWaves, i * 4);
    assert.ok(!lineup.has(run.level), 'Repeated Endless boss ' + run.level);
    lineup.add(run.level);
    defeatBoss(run);
    if (i < missionCount) nextSector(run);
}
assert.equal(run.status, 'playing');
const lastBoss = run.level;
nextSector(run);
assert.notEqual(run.level, lastBoss);
assert.equal(run.totalWaves, missionCount * 4 + 1);
assert.ok(run.difficulty > 1);
saveEndless(log, run);
saveEndless(log, createGame('solo', 0));
assert.equal(log.solo.endless.score, run.score);
assert.equal(log.solo.endless.waves, run.totalWaves);
assert.equal(log.solo.endless.bosses, missionCount);
assert.equal(log.duo.endless.waves, 0);
assert.equal(JSON.stringify(log.solo.ratings), campaign);

const levels = rushLevels(saved);
const rush = createGame('duo', levels[0], saved.gear, levels);
assert.ok(rush.rush && !rush.endless);
fitGame(rush, .75);
collect(rush, 1, 'boost');
const duoBefore = JSON.stringify(saved.duo.ratings);
for (const level of levels) {
    reachBoss(rush);
    assert.equal(rush.level, level);
    assert.equal(rush.totalWaves, 0);
    defeatBoss(rush);
    if (rush.status === 'playing') nextSector(rush);
}
assert.equal(rush.status, 'won');
assert.equal(rush.bosses, levels.length);
assert.deepEqual(recordFlight(saved, rush), []);
saveRush(saved, createGame('duo', levels[0], saved.gear, levels));
assert.equal(saved.duo.rush.score, rush.score);
assert.equal(saved.duo.rush.bosses, levels.length);
assert.equal(saved.solo.rush.score, 0);
assert.equal(saved.duo.unlocked, 1);
assert.equal(JSON.stringify(saved.duo.ratings), duoBefore);
assert.deepEqual(readLog(JSON.parse(JSON.stringify(saved))), saved);
const beforePractice = JSON.stringify(saved);
const practice = createGame('solo', 1, saved.gear, [1]);
practice.practice = true;
collect(practice, 0, 'star');
assert.equal(practice.score, 0);
reachBoss(practice);
defeatBoss(practice);
const victory = practice.events.find(event => event.type === 'won');
assert.equal(victory.points, 1750 + Math.max(0, 1500 - Math.floor(practice.boss.age * 50)));
assert.deepEqual(recordFlight(saved, practice), []);
assert.equal(JSON.stringify(saved), beforePractice);
console.log('Sky Patrol passed save, progression, in-flight power, all weapons and bosses, team, Endless and Boss Rush checks.');
