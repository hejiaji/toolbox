import { nextEndless, summonBoss, positionBoss, damageBoss, shootable, updateBoss } from './bosses.js';
import { maxPower } from './progress.js';

// Positions and velocities are fractions of the board. For a consistent hitbox
// in either orientation, collision distances are fractions of its shorter edge.
const missions = [
    // Outer Space
    ['arrow', 'sweep', 'columns', 'escort', 'arrow', 'cross', 'gate'],
    ['sweep', 'cross', 'arrow', 'sweep', 'weave', 'columns', 'pincer', 'cross'],
    ['columns', 'gate', 'escort', 'pincer', 'sweep', 'gate', 'weave', 'escort'],
    ['escort', 'weave', 'gate', 'cross', 'armada', 'sweep', 'columns', 'pincer', 'gate'],
    // Tropical Islands
    ['tide', 'cross', 'armada', 'weave', 'columns', 'pincer', 'gate', 'tide', 'armada'],
    ['armada', 'sweep', 'pincer', 'gate', 'tide', 'cross', 'columns', 'armada', 'pincer', 'armada'],
    ['flank', 'tide', 'escort', 'sweep', 'armada', 'weave', 'flank', 'gate', 'tide'],
    ['gate', 'tide', 'cross', 'flank', 'columns', 'armada', 'pincer', 'sweep', 'tide', 'escort'],
    // Volcano Valley
    ['split', 'columns', 'tide', 'gate', 'cross', 'split', 'escort', 'pincer', 'sweep'],
    ['arrow', 'split', 'flank', 'armada', 'weave', 'escort', 'gate', 'tide', 'cross', 'split'],
    ['flank', 'split', 'pincer', 'sweep', 'gate', 'columns', 'armada', 'split', 'weave', 'tide'],
    ['split', 'gate', 'armada', 'cross', 'tide', 'flank', 'escort', 'split', 'armada', 'pincer'],
    // Frozen Kingdom
    ['spear', 'weave', 'arrow', 'gate', 'spear', 'sweep', 'escort', 'tide', 'cross', 'columns'],
    ['cross', 'columns', 'split', 'spear', 'flank', 'escort', 'gate', 'weave', 'spear', 'armada'],
    ['spear', 'tide', 'cross', 'escort', 'sweep', 'armada', 'flank', 'split', 'columns', 'weave'],
    ['escort', 'flank', 'spear', 'gate', 'cross', 'armada', 'split', 'tide', 'pincer', 'spear', 'armada'],
    // Storm City
    ['storm', 'sweep', 'flank', 'columns', 'pincer', 'gate', 'weave', 'tide', 'storm', 'escort'],
    ['gate', 'split', 'spear', 'flank', 'storm', 'armada', 'tide', 'cross', 'sweep', 'pincer', 'gate'],
    ['storm', 'armada', 'spear', 'escort', 'cross', 'storm', 'split', 'pincer', 'columns', 'flank', 'weave'],
    ['armada', 'storm', 'pincer', 'flank', 'spear', 'split', 'gate', 'weave', 'tide', 'cross', 'storm', 'armada'],
];
export const missionCount = missions.length;
const craft = {
    scout: { size: .128, hp: 1, points: 100 },
    ace: { size: .143, hp: 3, points: 220 },
    tank: { size: .18, hp: 6, points: 400 },
};
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const decay = (n, dt) => Math.max(0, n - dt);
const reviveDelay = 8;
const unitX = g => Math.min(1, 1 / g.aspect);
const unitY = g => Math.min(1, g.aspect);

function event(g, type, position, owner = -1, points = 0, part) {
    // Rush supplies and hazards can respawn forever. Only fighting the boss scores.
    if (g.rush && points && !['hit', 'break', 'clear', 'won'].includes(type)) points = 0;
    g.score += points;
    g.events.push({ type, x: position.x, y: position.y, owner, points, part, kind: position.kind });
}

function near(g, a, b, radius) {
    const x = (a.x - b.x) / unitX(g);
    const y = (a.y - b.y) / unitY(g);
    return x * x + y * y < radius * radius;
}

function drop(g, kind, x, y, owner = -1) {
    // Put rewards from crossing shots within reach of the pilot who scored.
    if (g.mode === 'duo') {
        if (owner === -1) owner = x < .5 ? 0 : 1;
        x = owner ? clamp(x, .56, .9) : clamp(x, .1, .44);
    }
    g.pickups.push({ x: clamp(x, .09, .91), y, kind, owner });
}

// Both pilots get their own arrow, even on waves with a shield or a heart.
function dropArrows(g, x, y) {
    drop(g, 'boost', x, y, 0);
    if (g.mode === 'duo') drop(g, 'boost', 1 - x, y, 1);
}

function beginSector(g) {
    if (g.endless) g.level = nextEndless(g);
    if (g.rush) g.level = g.rushLevels[g.bosses];
    g.worldIndex = Math.floor((g.level - 1) / 4);
    g.difficulty = g.endless ? Math.min(13, 1 + g.bosses * .9)
        : Math.min(4, g.level) + Math.max(0, g.level - 4) * .3;
    if (g.rush) {
        g.wave = g.waves = 0;
        g.sectorAt = g.time;
        g.bossAt = g.time + .55;
        g.progress = 0;
        dropArrows(g, g.mode === 'duo' ? .33 : .5, .39);
        return;
    }
    g.wave = 1;
    g.totalWaves++;
    g.waves = g.endless ? 4 : missions[g.level - 1].length;
    g.interval = 5.1 - .11 * g.difficulty;
    g.sectorAt = g.time;
    g.bossAt = g.time + g.waves * g.interval + 1.2;
    g.progress = 0;
    formation(g);
}

export function createGame(mode, level, loadout = {}, rushLevels = null) {
    const duo = mode === 'duo';
    const players = (duo ? [.29, .71] : [.5]).map(x => ({
        x, y: .76, hp: 3, invuln: 0, shield: 0, power: 1, flash: 0, revive: 0, fire: 0, missile: 0,
    }));
    const g = {
        mode, level, aspect: duo ? 4 / 3 : .75, time: 0, status: 'playing',
        score: 0, stars: 0, kills: 0, charge: duo ? .25 : 1, progress: 0,
        rush: !!rushLevels?.length, rushLevels, deck: [],
        endless: level === 0 && !rushLevels?.length, totalWaves: 0, damage: 0, rescues: 0, bosses: 0, intermission: 0,
        loadout: { aircraft: 'classic', skin: 'original', weapon: 'standard', ...loadout },
        linked: false, linkCharge: 0, teamLaser: 0, teamCooldown: 0, teamPulse: 0,
        beams: [], hazards: [],
        players, enemies: [], shots: [], bullets: [], pickups: [], boss: null, events: [],
    };
    if (g.loadout.weapon === 'drones') {
        for (const p of players) {
            p.drones = [];
            p.droneFire = 0;
            positionDrones(g, p);
        }
    }
    beginSector(g);
    if (g.rush) return g;
    for (let i = 0; i < 3; i++) {
        drop(g, 'star', .21 + .08 * i, .43 + .052 * i);
        if (duo) drop(g, 'star', .79 - .08 * i, .43 + .052 * i);
    }
    drop(g, 'shield', duo ? .84 : .71, duo ? .56 : .49);
    if (duo) drop(g, 'shield', .16, .56);
    return g;
}

function enemySize(g, e) {
    e.w = craft[e.kind].size * unitX(g);
    e.h = craft[e.kind].size * unitY(g) / 1.5;
}

// Also covers rotations while the ready or pause overlay has stopped the clock.
export function fitGame(g, aspect) {
    if (!(aspect > 0) || !Number.isFinite(aspect)) return;
    g.aspect = aspect;
    for (const e of g.enemies) enemySize(g, e);
    for (const p of g.players) if (p.drones) positionDrones(g, p);
    if (g.boss) positionBoss(g);
}

function spawn(g, kind, x, y, drift = 0, sway = 0) {
    const hp = craft[kind].hp + (g.difficulty >= 4 && kind !== 'scout' ? 1 : 0);
    const e = {
        x, y, startX: x, drift, sway, kind, hp, maxHp: hp,
        speed: .158 + .014 * g.difficulty, tilt: 0, flash: 0,
        fire: .49 + .17 * (g.enemies.length % 4), startY: Math.max(.045, y),
    };
    enemySize(g, e);
    g.enemies.push(e);
}

function formation(g) {
    const path = missions[g.level - 1];
    const offset = g.endless ? Math.floor(g.bosses / missionCount) * 4 : 0;
    const pattern = path[(g.wave - 1 + offset) % path.length];
    const mirror = g.wave % 2 === 0;
    const row = g.wave === 1 ? .19 : -.06;
    const leader = g.difficulty < 3 ? 'scout' : 'ace';
    const add = (x, offset, kind = 'scout', drift = 0, sway = 0) =>
        spawn(g, kind, mirror ? 1 - x : x, row + offset, mirror ? -drift : drift, mirror ? -sway : sway);

    switch (pattern) {
        case 'arrow':
            for (let i = -2; i <= 2; i++) add(.5 + .18 * i, .055 * Math.abs(i), i ? 'scout' : leader, 0, .045);
            break;
        case 'sweep':
            for (let i = 0; i < 5; i++) add(.1 + i * .12, .11 - i * .09, i === 2 ? 'ace' : 'scout', .066);
            break;
        case 'cross':
            for (let i = 0; i < 3; i++) {
                add(.08, .12 - i * .16, i ? 'scout' : 'ace', .17);
                add(.92, .04 - i * .16, i ? 'scout' : 'ace', -.17);
            }
            break;
        case 'columns':
            for (let i = 0; i < 3; i++) {
                add(.29, .13 - i * .16, i === 2 ? 'ace' : 'scout', 0, .085);
                add(.71, .13 - i * .16, i === 2 ? 'ace' : 'scout', 0, -.085);
            }
            break;
        case 'weave':
            for (let i = 0; i < 5; i++) add(.5, .09 - i * .13, i % 2 ? 'scout' : 'ace', 0, .32);
            break;
        case 'escort':
            add(.5, 0, 'tank', 0, .12);
            for (const x of [.23, .77]) {
                add(x, .12, 'scout', 0, .12);
                add(x, -.12, leader, 0, .12);
            }
            break;
        case 'gate':
            for (const x of [.15, .85]) add(x, .08, 'tank');
            for (const x of [.32, .5, .68]) add(x, -.06, 'scout', 0, .065);
            break;
        case 'pincer':
            for (const side of [-1, 1]) {
                for (let i = 0; i < 3; i++) add(.5 + side * .38, .1 - i * .16, i ? 'scout' : 'ace', 0, -side * .28);
            }
            break;
        case 'armada':
            for (const x of [.28, .72]) add(x, .11, 'tank', 0, .07);
            for (let i = 0; i < 5; i++) add(.12 + .19 * i, -.08, i % 2 ? 'scout' : 'ace', 0, -.045);
            break;
        case 'tide':
            for (let i = 0; i < 6; i++) {
                add(.12 + i * .15, .09 * Math.cos(i * 1.26), i % 5 ? 'scout' : 'ace', 0, .074);
            }
            break;
        case 'flank':
            for (const side of [-1, 1]) {
                add(.5 + side * .35, .04, 'tank', -side * .068);
                add(.5 + side * .21, -.09, 'scout', 0, side * .16);
                add(.5 + side * .37, -.18, 'ace', -side * .13);
            }
            break;
        case 'split':
            for (let i = 0; i < 3; i++) {
                add(.43, .11 - i * .16, i === 2 ? 'ace' : 'scout', -.11);
                add(.57, .11 - i * .16, i === 2 ? 'ace' : 'scout', .11);
            }
            add(.5, -.33, 'tank');
            break;
        case 'spear':
            for (const x of [.27, .73]) {
                add(x, .14, 'ace');
                add(x - .12, -.01);
                add(x + .12, -.01);
                add(x, -.14, 'scout', 0, .12);
            }
            break;
        case 'storm':
            for (let i = 0; i < 4; i++) {
                add(.19, .08 - i * .13, i === 0 ? 'ace' : 'scout', .09, .18);
                add(.81, .08 - i * .13, i === 0 ? 'ace' : 'scout', -.09, -.18);
            }
            break;
        default:
            throw new Error('Unknown formation ' + pattern);
    }

    if (g.wave === 1) {
        dropArrows(g, g.mode === 'duo' ? .29 : .5, g.mode === 'duo' ? .36 : .47);
    } else {
        const lane = g.mode === 'duo' ? (mirror ? .18 : .39) : (mirror ? .66 : .34);
        dropArrows(g, lane, .17);
        const supply = mirror ? .31 : .69;
        if (g.wave === g.waves || g.wave % 4 === 0) drop(g, 'heart', supply, .03);
        else if (g.wave % 3 === 0) drop(g, 'shield', supply, .03);
        waveHazards(g, mirror);
    }
}

const hazardSpec = {
    asteroid: { r: .047, hp: 2, vy: .174 },
    mine: { r: .042, hp: 2, vy: .145 },
    ice: { r: .039, hp: 1, vy: .212 },
    lava: { r: .062, warn: 1.65, duration: .64 },
    lightning: { r: .038, warn: 1.24, duration: .29 },
};

function hazard(g, kind, x, y = .04, delay = 0) {
    const spec = hazardSpec[kind];
    const vx = kind === 'asteroid' ? (x < .5 ? .072 : -.072) : 0;
    g.hazards.push({
        ...spec, x, y, kind, vx, vy: spec.vy || 0,
        age: 0, warn: (spec.warn || 0) + delay,
    });
}

function waveHazards(g, mirror) {
    const lane = mirror ? .22 : .78;
    switch (g.worldIndex) {
        case 0:
            if (g.wave % 3 === 0 || g.difficulty >= 3) hazard(g, 'asteroid', lane);
            break;
        case 1:
            if (g.wave % 3 !== 1) hazard(g, 'mine', lane);
            break;
        case 2:
            if (mirror) hazard(g, 'lava', .5 + .26 * Math.sin(g.wave));
            else hazard(g, 'asteroid', lane);
            break;
        case 3:
            hazard(g, 'ice', lane);
            if (g.wave % 3 === 0) hazard(g, 'ice', 1 - lane);
            break;
        case 4:
            hazard(g, 'lightning', lane);
            if (g.wave % 2) hazard(g, 'lightning', .5, .04, .85);
            break;
        default: break;
    }
}

function updateHazards(g, dt) {
    g.hazards = g.hazards.filter(h => {
        h.age += dt;
        if (h.duration) {
            // Lanes stay fixed at the telegraphed position, never track the player.
            h.warn = decay(h.warn, dt);
            if (h.warn) return true;
            h.duration = decay(h.duration, dt);
            for (const [i, p] of g.players.entries()) {
                if (p.hp && Math.abs(p.x - h.x) < h.r * unitX(g)) hurt(g, i);
            }
            return h.duration > 0;
        }
        if (!h.hp) return false;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (h.kind === 'mine' && h.y > .5) {
            volley(g, h, 3, .23, 0);
        } else if (h.kind === 'ice' && h.y > .39) {
            volley(g, h, 2, .31, .35);
        } else {
            const i = g.players.findIndex(p => p.hp && near(g, h, p, h.r + .019));
            if (i < 0) return h.y < 1.07;
            hurt(g, i);
        }
        event(g, 'shatter', h);
        return false;
    });
}

function hitHazard(g, h, amount, owner) {
    h.hp = Math.max(0, h.hp - amount);
    if (h.hp) event(g, 'hit', h, owner);
    else {
        event(g, 'shatter', h, owner, 75);
        drop(g, 'star', h.x, h.y, owner);
    }
}

function seek(g, origin, team = false) {
    let target, best = Infinity;
    function consider(candidate, range = .34) {
        if (!candidate.hp || candidate.y >= origin.y || candidate.y < .11) return;
        const dx = Math.abs(origin.x - candidate.x) / unitX(g);
        if (!team && dx > range) return;
        const cost = dx + (origin.y - candidate.y) * .6;
        if (cost < best) {
            target = candidate;
            best = cost;
        }
    }
    if (g.boss && g.boss.age >= 1) {
        for (const part of g.boss.parts) {
            if (shootable(g.boss, part)) consider(part, .14);
        }
    }
    if (team && target) return target;
    for (const obj of g.enemies) consider(obj);
    for (const h of g.hazards) consider(h);
    return target;
}

function steerMissile(g, shot, dt) {
    const target = seek(g, shot);
    const angle = Math.atan2(shot.vx * g.aspect, -shot.vy);
    const aim = target ? Math.atan2((target.x - shot.x) * g.aspect, shot.y - target.y) : 0;
    // Turn at a limited angular speed. A missed missile flies off instead of orbiting.
    const heading = angle + clamp(aim - angle, -5 * dt, 5 * dt);
    shot.vx = Math.sin(heading) * .9 / g.aspect;
    shot.vy = -.9 * Math.cos(heading);
}

function beam(g, owner, from, to, width, kind) {
    g.beams.push({ x: from.x, y: from.y, toX: to.x, toY: to.y, owner, width, kind, life: 1 });
}

function laser(g, owner) {
    const p = g.players[owner];
    const width = [.055, .079, .09, .095, .124, .14][p.power - 1];
    const radius = width * .5 * unitX(g);
    const damage = p.power === maxPower ? 6 : p.power >= 3 ? 5 : 4;
    const overlaps = (obj, half) => obj.hp && obj.y > .11 && obj.y < p.y &&
        Math.abs(obj.x - p.x) < half + radius;
    for (const h of g.hazards) {
        if (overlaps(h, h.r * unitX(g))) hitHazard(g, h, damage, owner);
    }
    for (const e of g.enemies) {
        if (overlaps(e, e.w / 2)) hitEnemy(g, e, damage, owner);
    }
    const b = g.boss;
    const end = { x: p.x, y: 0 };
    if (b) {
        const hit = b.parts.find(part => shootable(b, part) && overlaps(part, part.radius * unitX(g)));
        if (hit) {
            end.y = hit.y;
            damageBoss(g, hit, damage, owner, combat);
        }
    }
    beam(g, owner, p, end, width, 'laser');
}

// Only the initial, aimed discharge can hit a boss. Jumps never auto-aim
// at weak points or hit another phase exposed by this same pulse.
function arc(g, p, owner) {
    const width = .04 + .007 * p.power;
    const damage = 4 + Math.floor(p.power / 2);
    const nearby = [...g.enemies, ...g.hazards].filter(obj => obj.hp && obj.y > .11 && obj.y < p.y);
    const targets = g.boss ? nearby.concat(g.boss.parts.filter(part => shootable(g.boss, part))) : nearby;
    let hit;
    for (const obj of targets) {
        const half = obj.radius || obj.r || .5 * obj.w / unitX(g);
        if (obj.y < p.y && (!hit || obj.y > hit.y) && Math.abs(obj.x - p.x) < (half + width / 2) * unitX(g)) hit = obj;
    }
    beam(g, owner, p, hit || { x: p.x, y: 0 }, width, 'arc');
    if (!hit) return;
    const chain = [hit];
    for (let hop = 0; hop < Math.min(p.power, maxPower - 1); hop++) {
        const from = chain[hop];
        let closest, distance = .27;
        for (const target of nearby) {
            if (chain.includes(target)) continue;
            const d = Math.hypot((target.x - from.x) / unitX(g), (target.y - from.y) / unitY(g));
            if (d < distance) {
                closest = target;
                distance = d;
            }
        }
        if (!closest) break;
        beam(g, owner, from, closest, width * .7, 'arc');
        chain.push(closest);
    }
    // Resolve the first strike last, as destroying a boss clears the playfield.
    for (const target of chain.reverse()) {
        const power = target === hit ? damage : Math.ceil(damage / 2);
        if (target.r) hitHazard(g, target, power, owner);
        else if (target.kind) hitEnemy(g, target, power, owner);
        else damageBoss(g, target, power, owner, combat);
    }
}

function positionDrones(g, p) {
    const count = [1, 2, 2, 2, 3, 4][p.power - 1];
    while (p.drones.length < count) p.drones.push({});
    p.drones.length = count;
    const span = g.mode === 'solo' ? .155 : .105;
    const edge = .036 * unitX(g);
    for (const [index, drone] of p.drones.entries()) {
        const side = index % 2 || (count === 1 && p === g.players[1]) ? 1 : -1;
        const back = index >= 2;
        const lane = index === 2 && count === 3 ? 0 : side * span * (back ? .56 : 1);
        drone.x = clamp(p.x + lane * unitX(g), edge, 1 - edge);
        drone.y = p.y + ((back ? .12 : .042) + .012 * Math.sin(g.time * 4 + side)) * unitY(g);
    }
}

function updateDrones(g, p, owner, dt) {
    positionDrones(g, p);
    p.droneFire -= dt;
    if (p.droneFire > 0) return;
    p.droneFire += p.power >= 3 ? .34 : .48;
    // Aim once, with a limited firing angle. Moving targets still need a lead.
    for (const drone of p.drones) {
        const target = seek(g, g.boss ? p : drone);
        const slope = target ? (target.x - drone.x) / Math.max(.08, drone.y - target.y) : 0;
        const vx = clamp(slope, -.77 * unitX(g), .77 * unitX(g));
        g.shots.push({ kind: 'drone', ...drone, owner, vx, vy: -1, damage: p.power >= 4 ? 2 : 1 });
    }
}

function updateLink(g, dt) {
    const [a, b] = g.players;
    g.linked = !!(a.hp && b.hp && near(g, a, b, .265));
    g.teamCooldown = decay(g.teamCooldown, dt);
    if (!a.hp || !b.hp) {
        g.teamLaser = g.linkCharge = 0;
        return;
    }
    const joint = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - .085 * unitY(g) };
    if (!g.teamLaser && !g.teamCooldown) {
        g.linkCharge = g.linked ? Math.min(1, g.linkCharge + dt / 1.25) : decay(g.linkCharge, dt);
        if (g.linkCharge === 1) {
            g.teamLaser = 2.4;
            g.linkCharge = g.teamPulse = 0;
            event(g, 'team', joint);
        }
    }
    if (!g.teamLaser) return;
    g.teamLaser = decay(g.teamLaser, dt);
    if (!g.teamLaser) g.teamCooldown = 5;
    g.teamPulse -= dt;
    if (g.teamPulse > 0) return;
    g.teamPulse += .1;
    const target = seek(g, joint, true);
    beam(g, 0, a, joint, .03, 'team');
    beam(g, 1, b, joint, .03, 'team');
    beam(g, -1, joint, target || { x: joint.x, y: 0 }, .067, 'team');
    if (!target) return;
    const owner = target.x < .5 ? 0 : 1;
    if (target.r) hitHazard(g, target, 2, owner);
    else if (target.kind) hitEnemy(g, target, 2, owner);
    else damageBoss(g, target, 2, owner, combat);
}

function shoot(g, p, owner) {
    const { power } = p;
    const { weapon } = g.loadout;
    const fan = weapon === 'standard' && power >= 3;
    const muzzle = (g.mode === 'solo' && !fan ? .052 : .031) * unitX(g);
    const y = p.y - .052 * unitY(g);
    const center = (kind, vy, damage = 1) => g.shots.push({ kind, x: p.x, y, owner, vx: 0, vy, damage });
    const pair = (kind, speed, vy, damage = 1) => {
        for (const side of [-1, 1]) {
            g.shots.push({ kind, x: p.x + side * muzzle, y, owner, vx: side * speed, vy, damage });
        }
    };
    const homingPair = damage => pair('missile', .16 * unitX(g), -.9, damage);
    // Stagger the wide volleys so a sustained barrage still rewards aiming.
    const wide = !p.wingReload;
    let interval = .19;
    switch (weapon) {
        case 'laser':
            laser(g, owner);
            interval = power >= 4 ? .21 : .27;
            break;
        case 'arc':
            arc(g, p, owner);
            interval = .26;
            break;
        case 'nova':
            // Keep the launch power even if the pilot is hit before impact.
            g.shots.push({ kind: 'nova', x: p.x, y, owner, vx: 0, vy: -.92,
                damage: power === maxPower ? 9 : power >= 3 ? 7 : 5,
                radius: [.18, .22, .23, .25, .30, .32][power - 1],
                splash: power === maxPower ? 5 : power >= 4 ? 4 : 2 });
            interval = .37;
            break;
        case 'ricochet':
            center('ricochet', -.96, 3);
            if (wide) {
                const damage = power >= 4 ? 2 : 1;
                pair('ricochet', 1.5, -.75, damage);
                if (power >= 3) pair('ricochet', .95, -.85, damage);
                if (power >= 5) pair('ricochet', .53, -.9, damage);
            }
            interval = power >= 2 ? .17 : .22;
            break;
        case 'missiles':
            if (!p.missile) {
                if (power >= 3) homingPair(power >= 5 ? 3 : 2);
                if (power < 3 || power === maxPower) center('missile', -.9, 3);
                p.missile = power >= 4 ? .35 : power >= 2 ? .51 : .7;
            }
            pair(undefined, 0, -.94);
            break;
        case 'triple':
            center(power >= 3 ? 'pierce' : undefined, -.98);
            pair(power >= 5 ? 'pierce' : undefined, 0, -.94);
            if (power >= 4 && wide) pair(undefined, .35 * unitX(g), -.91);
            interval = power === maxPower ? .13 : power >= 2 ? .17 : .22;
            break;
        case 'standard':
            if (power !== 2) center(undefined, -.98);
            if (power >= 2) pair(undefined, fan ? .045 * unitX(g) : 0, -.94);
            if (power >= 4) pair(undefined, .23 * unitX(g), -.91);
            if (power >= 5) pair(undefined, .49 * unitX(g), -.85);
            if (power === maxPower && !p.missile) {
                homingPair(2);
                p.missile = .6;
            }
            interval = .16;
            break;
        default:
            pair(undefined, 0, -.94);
            break;
    }
    event(g, 'shoot', p, owner);
    if (weapon === 'ricochet' || weapon === 'triple') {
        p.wingReload = wide ? (power === maxPower ? 1 : 2) : p.wingReload - 1;
    }
    p.fire += interval;
}

// Aim once at launch. Side shots diverge predictably so the gap widens on approach.
function volley(g, origin, count, speed, aim) {
    const target = g.players.find(p => p.hp && (p.x < .5) === (origin.x < .5)) ||
        g.players.find(p => p.hp);
    if (!target) return;
    const slope = clamp((target.x - origin.x) / Math.max(.3, target.y - origin.y), -.72, .72);
    for (let i = 0; i < count; i++) {
        const vx = speed * (aim * slope + (i - (count - 1) / 2) * .42 * unitX(g));
        g.bullets.push({ x: origin.x, y: origin.y, vx, vy: speed });
    }
}

function destroy(g, e, owner) {
    e.hp = 0;
    event(g, 'kill', e, owner, craft[e.kind].points);
    g.charge = Math.min(1, g.charge + .035);
    g.kills++;
    const prize = g.kills % 13 === 0 ? 'heart' : 'star';
    drop(g, prize, e.x, e.y, owner);
}

function hitEnemy(g, e, damage, owner) {
    e.hp -= damage;
    e.flash = .08;
    if (e.hp <= 0) destroy(g, e, owner);
    else event(g, 'hit', e, owner);
}

function updateEnemies(g, dt) {
    for (const e of g.enemies) {
        if (!e.hp) continue;
        enemySize(g, e);
        e.y += e.speed * dt;
        // Followers start turning at the same point in the formation's path.
        const age = Math.max(0, e.y - e.startY) / e.speed;
        const phase = age * 1.5;
        e.x = clamp(e.startX + age * e.drift + e.sway * Math.sin(phase), .065, .935);
        e.tilt = clamp(-(e.drift + 1.5 * e.sway * Math.cos(phase)) * 1.6, -.4, .4);
        e.flash = decay(e.flash, dt);
        if (e.y > .06) e.fire -= dt;
        if (e.fire <= 0 && e.y > .16 && e.y < .4 && !g.players.some(p => p.hp && near(g, p, e, .185))) {
            const count = e.kind === 'tank' ? 3 : e.kind === 'ace' && g.difficulty > 2 ? 2 : 1;
            volley(g, e, count, .184 + .022 * g.difficulty, e.kind === 'scout' ? .22 : .97);
            e.fire = e.kind === 'scout' ? 5 : 1.22;
        }
    }
}

function defeat(g, owner) {
    const boss = g.boss;
    g.bosses++;
    g.progress = 1;
    g.bullets.length = g.hazards.length = g.enemies.length = 0;
    const next = g.endless || (g.rush && g.bosses < g.rushLevels.length);
    const speedBonus = g.rush ? Math.max(0, 1500 - Math.floor(boss.age * 50)) : 0;
    event(g, next ? 'clear' : 'won', boss, owner, 1500 + g.level * 250 + speedBonus);
    if (!next) {
        g.status = 'won';
        return;
    }
    g.boss = null;
    g.intermission = 1.3;
    g.pickups.length = g.beams.length = 0;
    g.teamLaser = g.linkCharge = 0;
    // Boss Rush offers a little recovery, but doesn't reset the run after each boss.
    if (g.rush) {
        for (const p of g.players) if (p.hp) p.hp = Math.min(3, p.hp + 1);
    }
}

const combat = { event, spawn, hurt, volley, hazard, drop, defeat };

// Splash can hit nearby craft and breakable hazards, never a second boss part.
function detonate(g, shot, direct) {
    const r = shot.radius;
    g.events.push({ type: 'nova', x: shot.x, y: shot.y, owner: shot.owner, r });
    const inRange = obj => obj !== direct && obj.hp && obj.y > .11 && near(g, shot, obj, r);
    for (const h of g.hazards) if (inRange(h)) hitHazard(g, h, shot.splash, shot.owner);
    for (const e of g.enemies) if (inRange(e)) hitEnemy(g, e, shot.splash, shot.owner);
}

function strike(g, shot) {
    const damage = shot.damage || 1;
    const nova = shot.kind === 'nova';
    const radius = nova ? .032 : 0;
    for (const h of g.hazards) {
        if (h.hp && h.y > .11 && near(g, shot, h, h.r + (radius || .006))) {
            if (nova) detonate(g, shot, h);
            hitHazard(g, h, damage, shot.owner);
            return true;
        }
    }
    for (const e of g.enemies) {
        if (!e.hp || e.y <= .11 || Math.abs(e.x - shot.x) > .5 * e.w + radius * unitX(g) ||
            Math.abs(e.y - shot.y) > .5 * e.h + radius * unitY(g)) continue;
        if (shot.passed?.includes(e)) continue;
        if (nova) detonate(g, shot, e);
        hitEnemy(g, e, damage, shot.owner);
        if (shot.kind !== 'pierce') return true;
        if (!shot.passed) shot.passed = [];
        shot.passed.push(e);
    }
    const b = g.boss;
    if (!b || b.age < 1) return false;
    for (const part of b.parts) {
        if (!shootable(b, part) || !near(g, shot, part, part.radius + (radius || .008))) continue;
        if (nova) detonate(g, shot, part);
        damageBoss(g, part, damage, shot.owner, combat);
        return true;
    }
    if (b.level === 3) {
        for (let i = 0; i < 3; i++) {
            if (i !== b.copy && !b.flicker[i] && Math.abs(shot.y - b.y) < b.h * .23 &&
                Math.abs(shot.x - b.x - (i - 1) * b.w * .36) < .13 * b.w) {
                b.flicker[i] = 1.1;
                return true;
            }
        }
    }
    return false;
}

function activateSpecial(g) {
    if (g.status !== 'playing' || g.intermission || g.charge < 1) return false;
    event(g, 'special', g.mode === 'solo' ? g.players[0] : { x: .5, y: .76 });
    g.bullets.length = g.hazards.length = 0;
    for (const e of g.enemies) {
        if (e.hp && e.y > 0 && e.y < 1) destroy(g, e, -1);
    }
    g.enemies = g.enemies.filter(e => e.hp);
    if (g.boss && g.boss.age >= 1) {
        // Snapshot the exposed parts. A single blast cannot skip a new phase.
        const targets = g.boss.parts.filter(part => shootable(g.boss, part));
        for (const p of targets) damageBoss(g, p, Math.ceil(p.maxHp * .24), -1, combat);
    }
    g.charge = 0;
    return true;
}

export { activateSpecial as useSpecial };

function revive(g, i) {
    const p = g.players[i];
    p.hp = 2;
    p.revive = 0;
    p.invuln = 3;
    event(g, 'revive', p, i);
}

function changePower(g, i, delta) {
    const p = g.players[i];
    const power = clamp(p.power + delta, 1, maxPower);
    if (power === p.power) return;
    p.power = power;
    if (p.drones) positionDrones(g, p);
    g.events.push({ type: 'power', x: p.x, y: p.y, owner: i, power, delta });
}

function collect(g, item, i) {
    const p = g.players[i];
    if (item.kind === 'star') {
        g.stars++;
        g.charge = Math.min(1, g.charge + .07);
    } else if (item.kind === 'shield') {
        for (const pilot of g.players) if (pilot.hp) pilot.shield = 6;
    } else if (item.kind === 'boost') {
        changePower(g, i, 1);
    } else if (g.players[1 - i]?.hp === 0) {
        g.rescues++;
        event(g, 'rescue', p, i, 150);
        revive(g, 1 - i);
    } else {
        p.hp = Math.min(3, p.hp + 1);
    }
    event(g, item.kind, item, i, item.kind === 'star' ? 50 : 100);
}

function updatePickup(g, item, dt) {
    item.y += .142 * dt;
    for (let i = 0; i < g.players.length; i++) {
        const p = g.players[i];
        if (g.mode === 'duo' && i !== item.owner) continue;
        if (!p.hp || !near(g, item, p, .145)) continue;
        if (near(g, item, p, .067)) {
            collect(g, item, i);
            return false;
        }
        item.x += (p.x - item.x) * dt * 7;
        item.y += (p.y - item.y) * dt * 7;
        break;
    }
    return item.y < 1.06;
}

function hurt(g, i) {
    const p = g.players[i];
    if (p.invuln > 0) return;
    if (p.shield > 0) {
        event(g, 'block', p, i);
        return;
    }
    p.hp--;
    changePower(g, i, -1);
    g.damage++;
    p.flash = .3;
    p.invuln = 2;
    event(g, 'damage', p, i);
    if (p.hp > 0) return;
    event(g, 'down', p, i);
    if (g.players.some(other => other.hp)) {
        p.revive = reviveDelay;
        // The surviving pilot can fly over the heart to recover their teammate early.
        drop(g, 'heart', i === 0 ? .86 : .14, .33, 1 - i);
    } else {
        g.status = 'lost';
        event(g, 'lost', p, i);
    }
}

function updatePlayer(g, i, dt) {
    const p = g.players[i];
    p.flash = decay(p.flash, dt);
    if (!p.hp) {
        p.revive = decay(p.revive, dt);
        if (!p.revive) revive(g, i);
        return;
    }
    p.shield = decay(p.shield, dt);
    p.invuln = decay(p.invuln, dt);
    p.missile = decay(p.missile, dt);
    if (p.drones) updateDrones(g, p, i, dt);
    p.fire -= dt;
    if (p.fire <= 0) shoot(g, p, i);
}

function flying(shot, dt) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.kind === 'ricochet' && (shot.x < 0 || shot.x > 1)) {
        shot.x = shot.x < 0 ? -shot.x : 2 - shot.x;
        shot.vx *= -1;
    }
    return shot.x > -.05 && shot.x < 1.05 && shot.y > -.05 && shot.y < 1.05;
}

export function step(g, dt) {
    if (g.status !== 'playing' || !(dt > 0)) return;
    g.time += dt;
    g.beams = g.beams.filter(ray => (ray.life = decay(ray.life, dt / .135)) > 0);
    if (g.intermission) {
        g.shots.length = 0;
        g.intermission = decay(g.intermission, dt);
        if (!g.intermission) {
            beginSector(g);
            event(g, 'sector', g.players[0]);
        }
        return;
    }
    if (g.wave < g.waves && g.time - g.sectorAt >= g.interval * g.wave) {
        g.wave++;
        g.totalWaves++;
        formation(g);
    }
    if (!g.boss && g.time >= g.bossAt) {
        for (const p of g.players) p.watchX = p.x;
        summonBoss(g, combat);
    }
    if (g.boss) updateBoss(g, dt, combat);
    if (g.status !== 'playing' || g.intermission) return;
    for (let i = 0; i < g.players.length; i++) {
        updatePlayer(g, i, dt);
        if (g.status === 'won' || g.intermission) return;
    }
    if (g.mode === 'duo') updateLink(g, dt);
    if (g.status === 'won' || g.intermission) return;
    updateEnemies(g, dt);
    g.shots = g.shots.filter(shot => {
        if (g.intermission || g.status !== 'playing') return false;
        if (shot.kind === 'missile') steerMissile(g, shot, dt);
        return flying(shot, dt) && !strike(g, shot);
    });
    if (g.status === 'won' || g.intermission) return;
    g.pickups = g.pickups.filter(item => updatePickup(g, item, dt));
    g.charge = Math.min(1, g.charge + dt * .015);
    if (g.mode === 'duo' && g.charge >= 1 &&
        (g.boss?.age >= 1 || g.enemies.some(e => e.hp && e.y > .2))) activateSpecial(g);
    if (g.status === 'won' || g.intermission) return;
    updateHazards(g, dt);
    g.bullets = g.bullets.filter(bullet => flying(bullet, dt) && !g.players.some((p, i) => {
        if (!p.hp || !near(g, p, bullet, .038)) return false;
        hurt(g, i);
        return true;
    }));
    g.enemies = g.enemies.filter(e => {
        if (!e.hp || e.y > 1.1) return false;
        const i = g.players.findIndex(p => p.hp && near(g, p, e, .024 + craft[e.kind].size * .3));
        if (i < 0) return true;
        hurt(g, i);
        if (g.players[i].shield > 0) destroy(g, e, i);
        return false;
    });
    if (g.rush) g.progress = g.boss ? 1 - g.boss.hp / g.boss.maxHp : 0;
    else g.progress = g.boss ? 1 - .25 * g.boss.hp / g.boss.maxHp : .75 * (g.time - g.sectorAt) / (g.bossAt - g.sectorAt);
}
