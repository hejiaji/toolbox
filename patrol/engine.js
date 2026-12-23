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

// Survival visits one destination in each world per lap, mixing in later
// missions on the next lap. The clock, score and total wave count never reset.
function beginSector(g) {
    if (g.endless) g.level = 1 + g.bosses % 5 * 4 + Math.floor(g.bosses / 5) % 4;
    g.worldIndex = Math.floor((g.level - 1) / 4);
    g.difficulty = g.endless ? Math.min(13, 1 + g.bosses * .9)
        : Math.min(4, g.level) + Math.max(0, g.level - 4) * .3;
    g.wave = 1;
    g.totalWaves++;
    g.waves = g.endless ? 4 : missions[g.level - 1].length;
    g.interval = 5.1 - .11 * g.difficulty;
    g.sectorAt = g.time;
    g.bossAt = g.time + g.waves * g.interval + 1.2;
    g.progress = 0;
    formation(g);
}

export function createGame(mode, level, loadout = {}) {
    const duo = mode === 'duo';
    const players = (duo ? [.29, .71] : [.5]).map(x => ({
        x, y: .76, hp: 3, invuln: 0, shield: 0, boost: 0, flash: 0, revive: 0, fire: 0, missile: 0,
    }));
    const g = {
        mode, level, aspect: duo ? 4 / 3 : .75, time: 0, status: 'playing',
        score: 0, stars: 0, kills: 0, charge: duo ? .25 : 1, progress: 0,
        endless: level === 0, totalWaves: 0, damage: 0, rescues: 0, bosses: 0, intermission: 0,
        loadout: { aircraft: 'classic', skin: 'original', weapon: 'standard', ...loadout },
        linked: false, linkCharge: 0, teamLaser: 0, teamCooldown: 0, teamPulse: 0,
        beams: [], hazards: [],
        players, enemies: [], shots: [], bullets: [], pickups: [], boss: null, events: [],
    };
    beginSector(g);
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

    if (g.wave > 1) {
        const kind = g.wave === g.waves || g.wave % 4 === 0 ? 'heart' : g.wave % 3 === 0 ? 'shield' : 'boost';
        drop(g, kind, mirror ? .31 : .69, .03);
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
        g.boss.parts.forEach((part, i) => {
            // A pilot must still line up with the boss, even with homing gear.
            if (i < 2 || g.boss.open) consider(part, .14);
        });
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
    const width = p.boost ? .097 : .067;
    const radius = width * .5 * unitX(g);
    const damage = p.boost ? 5 : 4;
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
    if (b && b.age >= 1 && Math.abs(p.x - b.x) < b.w * .47) {
        end.y = b.y;
        const i = b.parts.findIndex((part, n) => (n < 2 || b.open) && overlaps(part, b.w * .095));
        if (i >= 0) {
            end.y = b.parts[i].y;
            hitBoss(g, i, damage, owner);
        }
    }
    beam(g, owner, p, end, width, 'laser');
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
    else hitBoss(g, g.boss.parts.indexOf(target), 2, owner);
}

function shoot(g, p, owner) {
    const spread = p.boost > 0;
    const muzzle = (g.mode === 'solo' ? .052 : .031) * unitX(g);
    const y = p.y - .052 * unitY(g);
    const weapon = g.loadout.weapon;
    if (weapon === 'triple') g.shots.push({ x: p.x, y, owner, vx: 0, vy: -.98 });
    if (weapon === 'missiles' && !p.missile) {
        g.shots.push({ kind: 'missile', x: p.x, y, owner, vx: 0, vy: -.9 });
        p.missile = .5;
    }
    if (weapon === 'laser') laser(g, owner);
    for (const side of [-1, 1]) {
        const x = p.x + side * muzzle;
        if (weapon !== 'laser') g.shots.push({ x, y, owner, vx: 0, vy: -.94 });
        if (spread) g.shots.push({ x, y, owner, vx: side * .235 * unitX(g), vy: -.91 });
    }
    event(g, 'shoot', p, owner);
    p.fire += weapon === 'laser' ? .24 : spread ? .145 : .19;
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

// Hotspots in each sprite, relative to its center and normalized by the
// drawn width/height. The very same points drive hit tests and target rings.
const weakPoints = [
    [.28, .10, .28],
    [.2524, .1508, .2765],
    [.243, .1273, .2848],
    [.1998, -.0324, .2235],
    [.2644, .1361, .2599],
];

function positionBoss(g) {
    const b = g.boss;
    b.w = Math.min(.77, .94 * unitX(g));
    b.h = b.w * g.aspect / 3;
    const entry = clamp(b.age / 1.55, 0, 1);
    b.y = .115 + b.h / 2 - (.13 + b.h) * (1 - entry) ** 2 + .014 * Math.sin(b.age * 1.32);
    // In two-player mode the core always stays within range of both center lanes.
    const travel = g.mode === 'duo' ? .05 * unitX(g) : .085;
    b.x = .5 + travel * Math.sin(b.age * (.53 + g.difficulty * .057));
    const [offset, wingY, coreY] = weakPoints[g.worldIndex];
    b.parts.forEach((part, i) => {
        part.x = b.x + (i === 2 ? 0 : i ? offset : -offset) * b.w;
        part.y = b.y + (i === 2 ? coreY : wingY) * b.h;
    });
}

function summonBoss(g) {
    const factor = g.mode === 'duo' ? 1.9 : 1;
    const wing = Math.round((22 + g.difficulty * 2) * factor);
    const core = Math.round((43 + g.difficulty * 5) * factor);
    const parts = [wing, wing, core].map(hp => ({ hp, maxHp: hp, flash: 0 }));
    const hp = 2 * wing + core;
    g.boss = { parts, open: false, hp, maxHp: hp, age: 0, fire: 2.3, round: 0, escorts: 7, supplies: 0 };
    positionBoss(g);
    event(g, 'boss', g.boss);
}

function bossAttack(g, b) {
    const speed = .22 + g.difficulty * .022;
    const alt = b.round % 2;
    const core = b.parts[2];
    const guns = b.open ? [core] : b.parts.slice(0, 2).filter(part => part.hp);
    const targets = g.players.filter(p => p.hp);
    const lane = targets[Math.floor(b.round / 2) % targets.length].x;
    switch (g.worldIndex) {
        case 0: // The mothership alternates fans with aimed shots.
            if (b.open) volley(g, core, alt ? 1 : 5, speed, alt ? 1 : 0);
            else guns.forEach((gun, i) => {
                const wide = (b.round + i) % 2;
                volley(g, gun, wide ? (g.difficulty > 3 ? 3 : 2) : 1, speed, wide ? 0 : 1);
            });
            break;
        case 1: // The carrier drops mines and sweeps the lanes in pairs.
            if (b.round % 3 === 1) {
                for (const gun of guns) hazard(g, 'mine', gun.x, gun.y);
            } else {
                for (const gun of guns) volley(g, gun, b.open ? 4 : 2, speed, alt ? .8 : .3);
            }
            break;
        case 2: // The dragon breathes a fire column between embers.
            if (alt) {
                hazard(g, 'lava', lane);
            } else {
                for (const gun of guns) volley(g, gun, b.open ? 5 : 3, speed, .24);
            }
            break;
        case 3: // The robot launches clusters that split if left intact.
            for (const gun of guns) {
                if (alt) volley(g, gun, b.open ? 3 : 1, speed, 1);
                else hazard(g, 'ice', gun.x, Math.min(.28, gun.y));
            }
            break;
        case 4: // The fortress alternates marked strikes and bursts of gunfire.
            if (alt) {
                for (const gun of guns) volley(g, gun, b.open ? 3 : 2, speed, .53);
            } else {
                hazard(g, 'lightning', lane);
                if (b.open && Math.abs(lane - .5) > .09) hazard(g, 'lightning', 1 - lane, .04, .85);
            }
            break;
        default: break;
    }
}

function updateBoss(g, dt) {
    const b = g.boss;
    b.age += dt;
    positionBoss(g);
    for (const part of b.parts) part.flash = decay(part.flash, dt);
    b.fire -= dt;
    if (b.fire <= 0) {
        bossAttack(g, b);
        b.fire = Math.max(1.28, 2.15 - .12 * g.difficulty - (b.open ? .22 : 0));
        b.round++;
    }
    b.escorts -= dt;
    if (b.escorts <= 0) {
        if (g.difficulty > 1) {
            spawn(g, 'scout', .09, .02, .045);
            spawn(g, 'scout', .91, .02, -.045);
        }
        b.supplies++;
        drop(g, b.supplies % 2 ? 'boost' : 'heart', b.supplies % 2 ? .45 : .55, .26);
        b.escorts += 8;
    }
}

function hitBoss(g, i, damage, owner) {
    const b = g.boss;
    const part = b.parts[i];
    if (!part.hp || (i === 2 && !b.open)) return;
    const amount = Math.min(part.hp, damage);
    part.hp -= amount;
    b.hp -= amount;
    part.flash = .085;
    event(g, 'hit', part, owner, 10 * amount, i);
    g.charge = Math.min(1, g.charge + .005 * amount);
    if (part.hp > 0) return;
    event(g, 'break', part, owner, 500, i);
    if (i === 2) {
        g.bosses++;
        g.progress = 1;
        g.bullets.length = g.hazards.length = 0;
        event(g, g.endless ? 'clear' : 'won', b, owner, 1500 + g.level * 250);
        if (g.endless) {
            g.boss = null;
            g.intermission = 1.3;
            g.enemies.length = g.pickups.length = 0;
        } else g.status = 'won';
    } else if (!b.parts[0].hp && !b.parts[1].hp) {
        b.open = true;
        b.fire = 1.45;
        g.bullets.length = g.hazards.length = 0;
        event(g, 'open', b.parts[2], owner);
    }
}

function strike(g, shot) {
    const damage = shot.kind === 'missile' ? 3 : 1;
    for (const h of g.hazards) {
        if (h.hp && h.y > .11 && near(g, shot, h, h.r + .006)) {
            hitHazard(g, h, damage, shot.owner);
            return true;
        }
    }
    for (const e of g.enemies) {
        if (e.hp && e.y > .11 && Math.abs(e.x - shot.x) <= .5 * e.w && Math.abs(e.y - shot.y) <= .5 * e.h) {
            hitEnemy(g, e, damage, shot.owner);
            return true;
        }
    }
    const b = g.boss;
    if (!b || b.age < 1) return false;
    const hit = b.parts.some((part, i) => {
        if (!part.hp || (i === 2 && !b.open)) return false;
        if (Math.abs(shot.x - part.x) > b.w * (i === 2 ? .11 : .095) ||
            Math.abs(shot.y - part.y) > b.h * .26) return false;
        hitBoss(g, i, damage, shot.owner);
        return true;
    });
    // Armor stops shots aimed between the active parts.
    return hit || (Math.abs(shot.x - b.x) < .46 * b.w && Math.abs(shot.y - b.y) < .08 * b.h);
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
        const targets = g.boss.open ? [2] : [0, 1];
        for (const i of targets) hitBoss(g, i, Math.ceil(g.boss.parts[i].maxHp * .24), -1);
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

function collect(g, item, i) {
    const p = g.players[i];
    if (item.kind === 'star') {
        g.stars++;
        g.charge = Math.min(1, g.charge + .07);
    } else if (item.kind === 'shield') {
        for (const pilot of g.players) if (pilot.hp) pilot.shield = 6;
    } else if (item.kind === 'boost') {
        p.boost = 8;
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
    g.damage++;
    p.flash = .3;
    p.invuln = 2;
    event(g, 'damage', p, i);
    if (p.hp > 0) return;
    p.boost = 0;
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
    p.boost = decay(p.boost, dt);
    p.invuln = decay(p.invuln, dt);
    p.missile = decay(p.missile, dt);
    p.fire -= dt;
    if (p.fire <= 0) shoot(g, p, i);
}

function flying(shot, dt) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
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
    if (!g.boss && g.time >= g.bossAt) summonBoss(g);
    if (g.boss) updateBoss(g, dt);
    for (let i = 0; i < g.players.length; i++) {
        updatePlayer(g, i, dt);
        if (g.status === 'won' || g.intermission) return;
    }
    if (g.mode === 'duo') updateLink(g, dt);
    if (g.status === 'won' || g.intermission) return;
    updateEnemies(g, dt);
    g.shots = g.shots.filter(shot => {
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
    g.progress = g.boss ? 1 - .25 * g.boss.hp / g.boss.maxHp : .75 * (g.time - g.sectorAt) / (g.bossAt - g.sectorAt);
}
