// Run from the Toolbox checkout. Keep tests outside the public game directory.
import assert from 'node:assert/strict';
import { createGame, missionCount, step, useSpecial as blast } from '../packages/sky-patrol/engine.js';
import { move } from '../packages/sky-patrol/controls.js';
import { allStars, equip, readLog, recordFlight, saveEndless, worlds } from '../packages/sky-patrol/progress.js';

function advance(game, frames = 1) {
    for (let frame = 0; frame < frames; frame++) step(game, 1 / 60);
}

function collect(game, index, kind) {
    const { x, y } = game.players[index];
    game.pickups.push({ x, y, kind, owner: index });
    advance(game);
}

function defeatBoss(game) {
    const crystal = game.boss.parts[2];
    for (let i = 0; i < 12 && game.boss && game.status === 'playing'; i++) {
        game.charge = 1;
        blast(game);
        if (!i) assert.equal(crystal.hp, crystal.maxHp);
    }
    assert.equal(crystal.hp, 0);
}

// Previously unlocked missions stay open. Replaying can only improve a rating.
const saved = readLog({ solo: { level: 3, unlocked: 6, best: { 3: 9000 } } });
assert.equal(saved.solo.level, 3);
assert.equal(saved.solo.unlocked, 6);
assert.equal(allStars(saved), 5);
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
const log = readLog();
for (const mode of ['solo', 'duo']) {
    for (let level = 1; level <= missionCount; level++) {
        const game = createGame(mode, level);
        assert.equal(game.worldIndex, Math.floor((level - 1) / 4));
        assert.equal(log[mode].unlocked, level);
        // Test each boss's locked core and actual win transition independently of pilot skill.
        for (const pilot of game.players) {
            pilot.invuln = 90;
            pilot.fire = 90;
        }
        advance(game, Math.ceil(60 * (game.bossAt + 1.1)));
        defeatBoss(game);
        assert.equal(game.status, 'won');
        recordFlight(log, game);
    }
    assert.equal(log[mode].level, missionCount);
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

const run = createGame('solo', 0);
const campaign = JSON.stringify(log.solo.ratings);
run.players[0].invuln = 100;
advance(run, Math.ceil(60 * (run.bossAt + 1.1)));
assert.equal(run.totalWaves, 4);
defeatBoss(run);
advance(run, 90);
assert.equal(run.worldIndex, 1);
assert.equal(run.totalWaves, 5);
assert.ok(run.difficulty > 1);
saveEndless(log, run);
saveEndless(log, createGame('solo', 0));
assert.equal(log.solo.endless.score, run.score);
assert.equal(log.solo.endless.waves, 5);
assert.equal(log.duo.endless.waves, 0);
assert.equal(JSON.stringify(log.solo.ratings), campaign);
console.log('Sky Patrol passed save, progression, boss, team and Endless checks.');
