// Run from the Toolbox checkout. Keep tests outside the public game directory.
import assert from 'node:assert/strict';
import { createGame, fitGame, missionCount, step, useSpecial as blast } from '../packages/sky-patrol/engine.js';
import { bosses } from '../packages/sky-patrol/bosses.js';
import { move } from '../packages/sky-patrol/controls.js';
import {
    allStars, equip, readLog, recordFlight, rushLevels, saveEndless, saveRush, worlds,
} from '../packages/sky-patrol/progress.js';

function advance(game, frames = 1) {
    for (let frame = 0; frame < frames; frame++) step(game, 1 / 60);
}

function collect(game, index, kind) {
    const { x, y } = game.players[index];
    game.pickups.push({ x, y, kind, owner: index });
    advance(game);
}

function reachBoss(game) {
    // Isolate solvability from dodging skill. Damage and revival are tested separately.
    for (const pilot of game.players) pilot.invuln = 200;
    for (let frame = 0; frame < 60 * 75 && !game.boss; frame++) advance(game);
    assert.ok(game.boss?.hint, 'Missing boss or instructions for mission ' + game.level);
    assert.equal(game.boss.name, bosses[game.level - 1].name);
    assert.equal(game.worldIndex, Math.floor((game.level - 1) / 4));
}

// Fly toward the indicated targets with normal auto-fire. Never set boss HP or
// skip a phase. Use the same lane restrictions and speed as keyboard steering.
function defeatBoss(game) {
    const { level, boss, bosses: defeated } = game;
    const speed = .85 * Math.min(1, 1 / game.aspect) / 60;
    for (let frame = 0; frame < 60 * 90 && game.bosses === defeated; frame++) {
        const targets = boss.parts.filter(part => part.active && part.hp > 0);
        game.players.forEach((pilot, i) => {
            const target = targets.find(part => i ? part.x > .5 : part.x < .5) || targets[0];
            if (!target && !boss.locked) return;
            const x = boss.locked ? .5 : target.x;
            move(game, i, Math.max(-speed, Math.min(speed, x - pilot.x)), -.005);
        });
        advance(game);
    }
    assert.equal(game.bosses, defeated + 1, game.mode + ' mission ' + level + ' stuck at ' + boss.hint);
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

assert.equal(worlds.flatMap(world => world.stops).length, missionCount);
assert.equal(missionCount, 20);
assert.equal(bosses.length, missionCount);
assert.equal(new Set(bosses.map(boss => boss.name)).size, missionCount);
assert.ok(bosses.every(boss => boss.name && boss.hint));
const log = readLog();
assert.deepEqual(rushLevels(log), []);
for (const mode of ['solo', 'duo']) {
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

const team = createGame('duo', 1);
collect(team, 1, 'shield');
assert.ok(team.players.every(pilot => pilot.shield > 0));
const nolan = team.players[0];
nolan.shield = 0;
nolan.hp = 1;
team.bullets.push({ x: nolan.x, y: nolan.y, vx: 0, vy: 0 });
advance(team);
assert.ok(nolan.revive > 0);
collect(team, 1, 'heart');
assert.ok(nolan.hp > 0 && team.rescues === 1);
move(team, 0, 1, 0);
move(team, 1, -1, 0);
advance(team, 80);
assert.ok(team.beams.some(beam => beam.kind === 'team'));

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
    advance(game, 80);
    assert.equal(game.damage, 1);
    assert.equal(boss.hp, boss.maxHp);
}

// Both challenge modes keep independent bests and leave campaign saves alone.
const campaign = JSON.stringify(log.solo.ratings);
const run = createGame('solo', 0);
const lineup = new Set();
for (let i = 1; i <= missionCount; i++) {
    reachBoss(run);
    assert.equal(run.totalWaves, i * 4);
    assert.ok(!lineup.has(run.level), 'Repeated Endless boss ' + run.level);
    lineup.add(run.level);
    defeatBoss(run);
}
assert.equal(run.status, 'playing');
const lastBoss = run.level;
advance(run, 90);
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
const duoBefore = JSON.stringify(saved.duo.ratings);
for (const level of levels) {
    reachBoss(rush);
    assert.equal(rush.level, level);
    assert.equal(rush.totalWaves, 0);
    defeatBoss(rush);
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
console.log('Sky Patrol passed save, progression, all bosses, team, Endless and Boss Rush checks.');
