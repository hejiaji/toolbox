// The order here is also the permanent campaign mission / badge ID (one-based).
// Each number is a breakable part, including parts that emerge in later phases.
export const bosses = [
    ['UFO Scout', 'Track the moving cockpit', [100]],
    ['Twin Satellites', 'Break both before they recharge', [44, 44]],
    ['Alien Illusionist', 'Find the one with the gold ring', [110]],
    ['Alien Mothership', 'Break both shield generators', [40, 40, 108]],

    ['Pirate Balloon', 'Pop all four balloons', [35, 35, 35, 35]],
    ['Giant Crab', 'Blast the mines beside the claws', [37, 37]],
    ['Sea Monster', 'Cut the arms before they grab you', [34, 34, 34, 34]],
    ['Flying Aircraft Carrier', 'Destroy both engines', [46, 46, 114]],

    ['Lava Turtle', 'Burst the water tanks to cool the shell', [21, 21, 21, 88]],
    ['Magma Slime', 'Chase down every little slime', [44, 28, 28, 18, 18, 18, 18]],
    ['Fire Rhino', 'Line up with a rock, then dodge', [1, 1, 1]],
    ['Fire Dragon', 'Fire into its mouth as it inhales', [132]],

    ['Snowman King', 'Shoot the snowballs back at him', [10, 10, 10, 10, 10]],
    ['Frost Owl', 'Hit the wings when they spread', [47, 47]],
    ['Ice Serpent', 'Follow the glowing scale', [162]],
    ['Ice Robot', 'Break the knees to bring it down', [51, 51, 125]],

    ['Electric Spider', 'Break the nodes in number order', [38, 38, 38, 38]],
    ['Thunder Beast', 'Aim the storm at the glowing horn', [1, 1, 1, 1]],
    ['Shadow Jet', 'It mirrors you! Catch it as it turns', [107]],
    ['Storm Fortress', 'Stage 1 • Take out the cannons', [41, 41, 30, 30, 30, 120]],
].map(([name, hint, health]) => ({ name, hint, health }));

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const side = i => i % 2 ? 1 : -1;
const fourAcross = [-.36, -.12, .12, .36];
const unit = g => Math.min(1, 1 / g.aspect);
const bait = level => level === 11 || level === 18;
const majors = [4, 8, 12, 16, 20];

// A shuffle bag gives every boss one appearance per lap. Also avoid an
// immediate repeat at the boundary when starting the next lap.
export function nextEndless(g) {
    if (!g.deck.length) {
        g.deck = bosses.map((_, i) => i + 1);
        for (let i = g.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [g.deck[i], g.deck[j]] = [g.deck[j], g.deck[i]];
        }
        const last = g.deck.length - 1;
        if (g.deck[last] === g.level) [g.deck[last], g.deck[0]] = [g.deck[0], g.deck[last]];
    }
    return g.deck.pop();
}

export function summonBoss(g, combat) {
    const { name, hint, health } = bosses[g.level - 1];
    const scale = (.98 + .025 * g.difficulty) * (g.mode === 'duo' ? 1.55 : 1);
    const parts = health.map((base, i) => {
        const hp = bait(g.level) ? 1 : Math.round(base * scale);
        return { i, hp, maxHp: hp, active: false, flash: 0, radius: .069 };
    });
    const hp = parts.reduce((total, part) => total + part.hp, 0);
    g.boss = { level: g.level, name, hint, hp, maxHp: hp, parts, age: 0, round: 0, fire: .78,
        supplies: 0, supplyAt: 9, phase: 0, enraged: false, flash: 0, locked: false, focus: 0,
        counterAt: 1.95, counterIndex: 0, counterAim: null, turning: false,
        lane: .5, sequence: 0, clock: 0, cooldown: 0, charge: 0, offset: 0, lightning: 0, lowest: hp, flicker: [0, 0, 0] };
    // Give the introduction a clear playfield and preserve pickups from the last wave.
    g.hazards.length = g.enemies.length = g.bullets.length = 0;
    positionBoss(g);
    combat.event(g, 'boss', g.boss);
}

// Positions are shared by the renderer, every weapon and the lock-on guidance.
// Width is the formation span. On a landscape iPad it tracks the short edge.
export function positionBoss(g) {
    const b = g.boss;
    const { level, parts, age } = b;
    const ux = unit(g);
    const time = Math.max(0, age - 1.45);
    const sway = Math.sin(time * (.65 + .04 * g.difficulty));
    const entrance = .57 * (1 - Math.min(1, age / 1.45)) ** 2;
    b.w = Math.min(.78, .93 * ux);
    b.h = Math.min(.30, b.w * g.aspect * .58);
    b.x = .5 + (g.mode === 'duo' ? .041 * ux : .069) * sway;
    b.y = .295 + .012 * Math.sin(1.6 * time) - entrance;
    const put = (i, dx, dy, enabled = true, radius = .069) => {
        const p = parts[i];
        p.x = b.x + dx * b.w;
        p.y = b.y + dy * b.h;
        p.radius = radius;
        p.active = enabled && p.hp > 0 && age >= 1.35;
    };
    const remaining = parts.filter(p => p.hp);
    const first = remaining[0]?.i ?? parts.length;
    switch (level) {
        case 1:
            b.x = .5 + .215 * ux * Math.sin(time * .95);
            put(0, 0, -.15, true, .092);
            break;
        case 2:
            b.x = .5 + .014 * sway;
            parts.forEach((p, i) => {
                const orbit = .23 + .17 * (p.retreat || 0);
                put(i, side(i) * (orbit + .021 * Math.sin(time * 1.45)),
                    side(i) * .19 * Math.sin(time * 1.8) + .05, true, .058);
            });
            break;
        case 3:
            b.copy = [0, 2, 1, 2, 0, 1][Math.floor(time / 3.15) % 6];
            put(0, (b.copy - 1) * .36, .09 * Math.sin(time * 2 + b.copy), true, .081);
            break;
        case 4: case 8: case 16: {
            const open = first === 2 && b.cooldown <= 0;
            const knee = level === 16;
            if (knee && first === 2) b.y += .062 * (1 - Math.min(1, b.cooldown / .7));
            const offset = level === 4 ? .28 : knee ? .235 : .252;
            for (let i = 0; i < 2; i++) put(i, side(i) * offset, knee ? .36 : .14);
            put(2, 0, level === 4 ? .25 : -.10, open, .085);
            break;
        }
        case 5:
            b.y += .019 * (4 - remaining.length);
            parts.forEach((p, i) => put(i, fourAcross[i], -.21 + Math.sin(time * 2 + i) * .06, true, .073));
            break;
        case 6:
            parts.forEach((p, i) => {
                const drift = .5 + .5 * Math.cos(time * 1.55 + i * Math.PI);
                const claw = .245 + .14 * (p.retreat || 0);
                put(i, side(i) * (claw + .068 * drift), -.12 + drift * .53, drift < .46);
            });
            break;
        case 7:
            parts.forEach((p, i) => {
                p.reach = (time / 6 + .25 * i) % 1;
                put(i, fourAcross[i] + .035 * Math.sin(time * 2.5 + i), .15);
                p.y += .47 * Math.pow(p.reach, 3);
            });
            break;
        case 9:
            for (let i = 0; i < 3; i++) put(i, (i - 1) * .29 + .045 * Math.sin(time * 2), -.26);
            put(3, 0, .15, first === 3, .091);
            break;
        case 10:
            parts.forEach((p, i) => {
                const parent = parts[Math.floor((i - 1) / 2)];
                const x = i === 0 ? 0 : i < 3 ? side(i - 1) * .255 : fourAcross[i - 3];
                put(i, x + .065 * Math.sin(time * 1.72 + i), .19 * Math.cos(time * 2 + i),
                    !parent || !parent.hp, i === 0 ? .105 : i < 3 ? .085 : .068);
            });
            break;
        case 11: case 18: {
            const rhino = level === 11;
            b.x = .5;
            if (rhino) {
                b.x = b.locked ? b.lane : .5 + .09 * ux * sway;
                b.y += .29 * b.charge;
            }
            parts.forEach((p, i) => {
                put(i, 0, 0, i === first && !b.locked && !b.cooldown);
                p.x = .5 + side(i) * (rhino ? .24 : .19) * ux;
                p.y = (rhino ? .54 : .225) - entrance;
            });
            break;
        }
        case 12:
            b.breath = time % (b.enraged ? 3.65 : 4.2);
            put(0, 0, .195, b.breath < (b.enraged ? 1.95 : 2.45), .089);
            break;
        case 13: {
            const travel = clamp((b.clock - .82) / 3.3, 0, 1);
            parts.forEach((p, i) => {
                put(i, 0, 0, first === i && !b.returning && b.clock > 0, .076);
                p.x = b.returning ? b.x + (b.lane - b.x) * Math.min(1, b.clock / .82) : b.lane;
                p.y = b.y + travel * .66 + Math.min(1, b.clock / .82) * .034;
            });
            break;
        }
        case 14:
            b.spread = clamp(.5 + Math.sin(1.52 * time) * 1.35, 0, 1);
            parts.forEach((p, i) => put(i, side(i) * (.13 + .18 * b.spread), -.03, b.spread > .68, .082));
            break;
        case 15:
            put(0, .315 * Math.sin(time * 1.12), .23 + .107 * Math.cos(time * 2.24), true, .078);
            break;
        case 17:
            parts.forEach((p, i) => put(i, fourAcross[[1, 3, 0, 2][i]], i % 2 ? -.12 : .21, i === first));
            break;
        case 19:
            b.x = .5 + b.offset * ux;
            put(0, 0, .08, b.turning, .084);
            break;
        case 20:
            put(0, -.269, .13);
            put(1, .269, .13);
            for (let i = 2; i < 5; i++) {
                const a = time * .72 + i * Math.PI * 2 / 3;
                put(i, .32 * Math.sin(a), .31 * Math.cos(a), first >= 2 && !b.cooldown);
            }
            put(5, 0, 0, first === 5 && !b.cooldown, .089);
            break;
        default: break;
    }
}

// All damage, including laser and lightning hits, goes through the same gates.
// Guidance markers on the rhino and thunder fights can never be shot.
export function shootable(b, p) {
    return p.active && p.hp > 0 && !bait(b.level);
}

export function damageBoss(g, p, damage, owner, combat) {
    const b = g.boss;
    if (!b || !shootable(b, p) || !b.hp) return;
    if (b.level === 13 && damage >= p.hp) {
        b.returning = true;
        b.reflector = owner;
        p.active = false;
        p.flash = .2;
        combat.event(g, 'hit', p, owner);
        return;
    }
    applyDamage(g, p, damage, owner, combat);
}

function applyDamage(g, part, damage, owner, c) {
    const b = g.boss;
    const n = Math.min(part.hp, damage);
    part.hp -= n;
    b.hp -= n;
    part.flash = .09;
    // Regenerating satellites cannot be farmed for more score.
    const earned = Math.max(0, b.lowest - b.hp);
    b.lowest = Math.min(b.lowest, b.hp);
    c.event(g, 'hit', part, owner, earned * 10);
    // Extra armor shouldn't refill the screen clear several times per fight.
    g.charge = Math.min(1, g.charge + earned * Math.min(.005, .65 / b.maxHp));
    if (!b.enraged && majors.includes(b.level) && b.hp <= b.maxHp / 2) {
        b.enraged = true;
        c.event(g, 'rage', b);
        b.flash = .45;
    }
    if (part.hp) return;

    part.active = false;
    b.flash = .3;
    c.event(g, 'break', part, owner, part.broken ? 0 : 350, part.i);
    part.broken = true;
    if (b.hp === 0) {
        c.defeat(g, owner);
        return;
    }

    const { parts, level } = b;
    const remaining = parts.filter(p => p.hp);
    // Leave time to cross the screen and finish a full satellite with the starter gun.
    if (level === 2) b.reboot = b.rebootWindow = 10;
    if (level === 8) {
        // Fighters launch from each disabled engine. The tower then opens.
        for (const drift of [-.085, .085]) c.spawn(g, 'scout', part.x, part.y, drift);
    }
    if ([4, 8, 16].includes(level) && remaining.length === 1) {
        b.phase = 1;
        b.cooldown = level === 8 ? 1.65 : .7;
        b.counterAim = null;
        b.hint = { 4: 'Shoot the crystal!', 8: 'Dodge the jets • Hit the tower', 16: 'Finish it • Aim at the visor!' }[level];
        g.bullets.length = g.hazards.length = 0;
        c.event(g, 'open', b);
    }
    if (level === 9 && remaining.length === 1) {
        b.phase = 1;
        b.hint = 'Shell cooled! Hit the turtle';
        c.event(g, 'open', b);
    }
    if (level === 20 && (remaining.length === 4 || remaining.length === 1)) {
        b.phase++;
        b.hint = b.phase === 1 ? 'Stage 2 • Break the spinning armor' : 'Final stage • Blast the energy core!';
        b.cooldown = .7;
        b.fire = 1.1;
        b.counterAim = null;
        g.bullets.length = g.hazards.length = 0;
        c.event(g, 'open', b);
    }
    positionBoss(g);
}

// The rhino waits for a pilot to lure it. The storm follows a fixed beat,
// striking the pilot's last lane even if they didn't line up with a horn.
function baitAttack(g, b, dt, c) {
    const target = b.parts.find(p => p.hp);
    const rhino = b.level === 11;
    const pilot = g.players.findIndex(p => p.hp && !p.respawn && Math.abs(p.x - target.x) < unit(g) * .087);
    if (b.cooldown > 0) {
        b.hint = b.success ? 'Direct hit!' : rhino ? 'Dodge when the lane turns red' : 'Missed! Aim at the lit horn';
        b.charge = Math.max(0, b.charge - dt * 2.5);
        return;
    }
    if (!b.locked) {
        if (rhino) {
            b.hint = pilot < 0 ? bosses[b.level - 1].hint : 'Hold here until it locks…';
            b.focus = pilot < 0 ? 0 : Math.min(1, b.focus + dt / .6);
        } else {
            const near = g.players.filter(p => p.hp)
                .reduce((a, p) => Math.abs(p.x - target.x) < Math.abs(a.x - target.x) ? p : a);
            b.lane = near.x;
            b.focus = Math.min(1, b.focus + dt / 1.75);
            b.hint = pilot < 0 ? 'Lead lightning to the glowing horn' : 'On target • Wait for red!';
        }
        if (b.focus < 1) return;
        b.locked = true;
        b.dodgeTime = 1.22 - target.i * (rhino ? .18 : .13);
        if (rhino || pilot >= 0) b.lane = target.x;
        b.clock = 0;
        b.owner = pilot;
        b.hint = 'Locked! Dodge now!';
    }
    b.clock += dt;
    if (rhino) b.charge = clamp(1 - (b.dodgeTime - b.clock) / .4, 0, 1);
    if (b.clock < b.dodgeTime) return;
    const hit = g.players.findIndex(p => p.hp && !p.respawn && Math.abs(p.x - b.lane) <= .10 * unit(g));
    b.success = hit < 0 && (rhino || b.owner >= 0);
    b.focus = 0;
    b.locked = false;
    b.cooldown = .8;
    if (!rhino) b.lightning = .33;
    if (hit >= 0) c.hurt(g, hit);
    if (b.success && g.status === 'playing') applyDamage(g, target, 1, b.owner, c);
}

function snowball(g, b, dt, c) {
    const snow = b.parts.find(p => p.hp);
    if (b.returning) {
        b.clock -= dt * 3;
        if (b.clock <= 0) {
            b.clock = 0;
            b.returning = false;
            applyDamage(g, snow, snow.hp, b.reflector, c);
        }
        return;
    }
    if (!b.clock) {
        const dir = side(b.sequence++);
        b.lane = .5 + dir * (.244 + .065 * Math.sin(b.sequence * 2)) * unit(g);
    }
    b.clock += dt;
    for (let i = 0; i < g.players.length; i++) {
        const p = g.players[i];
        if (p.hp && !p.respawn && Math.hypot((p.x - snow.x) * g.aspect, p.y - snow.y) < .084 * Math.min(g.aspect, 1)) {
            c.hurt(g, i);
            b.clock = 0;
            break;
        }
    }
    if (b.clock > 4.12) b.clock = 0;
}

// Boss-specific timing uses the simulation clock so pausing freezes every tell.
function tactics(g, b, dt, c) {
    const { level, parts } = b;
    const time = b.age - 1.45;
    const hint = bosses[level - 1].hint;
    switch (level) {
        case 2:
            if (!b.reboot) break;
            b.reboot = Math.max(0, b.reboot - dt);
            b.hint = 'Finish the other one! ' + Math.ceil(b.reboot) + 's';
            if (!b.reboot) {
                const offline = parts.find(p => !p.hp);
                offline.hp = Math.ceil(offline.maxHp * .45);
                b.hp += offline.hp;
                b.hint = hint;
            }
            break;
        case 3:
            for (let i = 0; i < 3; i++) b.flicker[i] = Math.max(0, b.flicker[i] - dt);
            break;
        case 6:
            for (const p of parts) {
                if (p.hp && p.active && !p.primed) {
                    p.primed = true;
                    b.hint = 'Shoot the glowing mine!';
                }
                if (p.primed && !p.active && p.hp) {
                    p.primed = false;
                    c.volley(g, p, 2, .26, .3);
                }
            }
            break;
        case 7:
            for (const arm of parts) {
                if (arm.hp && arm.reach > .6) {
                    const victim = g.players.findIndex(p => p.hp && arm.y >= p.y - .045 &&
                        Math.abs(arm.x - p.x) < .069 * unit(g));
                    if (victim >= 0) c.hurt(g, victim);
                }
            }
            break;
        case 11: case 18:
            b.lightning = Math.max(0, b.lightning - dt);
            baitAttack(g, b, dt, c);
            break;
        case 12: {
            const inhaling = parts[0].active;
            b.hint = inhaling ? 'Shoot the open mouth!' : 'Dodge the flames!';
            if (!inhaling && b.inhaling) {
                const pilot = g.players.filter(p => p.hp);
                const lane = pilot[b.sequence++ % pilot.length].x;
                c.hazard(g, 'lava', lane);
                if (b.enraged && Math.abs(.5 - lane) > .12) c.hazard(g, 'lava', 1 - lane, .04, .4);
            }
            b.inhaling = inhaling;
            break;
        }
        case 13:
            snowball(g, b, dt, c);
            break;
        case 14:
            b.hint = b.spread > .68 ? hint : 'Dodge while the wings are folded!';
            if (b.spread < .10 && !b.folded) {
                c.volley(g, b, 5, .31, .26);
                b.folded = true;
            }
            if (b.spread > .68) b.folded = false;
            break;
        case 17:
            b.hint = 'Aim at number ' + (parts.find(p => p.hp).i + 1) + ' • Follow the glow';
            break;
        case 19: {
            // Mirror the pilot in short bursts, then bank into an exposed turn.
            const mirror = time % 4.25 < 1.85;
            const alive = g.players.filter(p => p.hp);
            const follow = alive[Math.floor(time / 4.25) % alive.length];
            const goal = mirror ? clamp((.5 - follow.x) / unit(g), -.30, .30) :
                .188 * side(Math.floor(time / 4.25));
            b.turning = !mirror;
            b.offset += clamp(goal - b.offset, -dt * .54, dt * .54);
            b.hint = mirror ? 'Mirror shield • Wait for the turn' : 'Now! Fire at the turning jet';
            break;
        }
        default: break;
    }
}

function attack(g, b, c) {
    const pilots = g.players.filter(p => p.hp);
    const lane = pilots[b.round % pilots.length].x;
    const speed = .258 + .014 * g.difficulty + (b.enraged ? .044 : 0);
    const alt = b.round % 2;
    const fan = (n, aim = .15, origin = b) => c.volley(g, origin, n, speed, aim);
    const live = b.parts.filter(p => p.active);
    switch (b.level) {
        case 1: fan(alt ? 3 : 1, 1); break;
        case 2: live.forEach(p => fan(alt ? 2 : 1, alt ? .35 : 1, p)); break;
        case 3:
            // The real cockpit aims at a pilot while its decoys cover the outer lanes.
            fan(3, .92, b.parts[0]);
            if (alt) {
                for (let i = 0; i < 3; i++) {
                    if (i !== b.copy && !b.flicker[i]) fan(1, 0, { x: b.x + (i - 1) * .36 * b.w, y: b.y });
                }
            }
            break;
        case 4: live.forEach(p => fan(b.enraged ? 5 : 3, alt ? .16 : .9, p)); break;
        case 5:
            c.hazard(g, 'mine', lane, b.y + .04);
            fan(alt ? 3 : 2, .8);
            break;
        case 6: fan(alt ? 2 : 3, .95); break;
        case 7: fan(alt ? 3 : 4, alt ? .9 : .18); break;
        case 8:
            if (alt) c.hazard(g, 'mine', lane, b.y);
            fan(b.enraged ? 5 : alt ? 2 : 3, alt ? .25 : .88);
            break;
        case 9:
            if (!b.phase) c.hazard(g, 'lava', lane);
            fan(b.phase ? 5 : 2, .84);
            break;
        case 10: live.forEach(p => fan(live.length === 1 ? 3 : 1, alt ? .5 : 1, p)); break;
        case 11:
            if (!b.locked) {
                c.hazard(g, 'asteroid', lane);
                if (b.cooldown === 0) fan(2, .6);
            }
            break;
        case 12:
            // The closing mouth already summons one or two lava lanes.
            if (b.inhaling) fan(b.enraged ? 5 : 3, .42);
            break;
        case 13: fan(alt ? 3 : 2, .7); break;
        case 14:
            if (!b.folded) c.hazard(g, 'ice', lane, .2);
            else fan(2, .84);
            break;
        case 15: fan(alt ? 4 : 3, .86, b.parts[0]); break;
        case 16:
            if (b.phase) fan(b.enraged ? 5 : 3, .86);
            else live.forEach(p => c.hazard(g, 'ice', p.x, .26));
            break;
        case 17:
            if (alt) c.hazard(g, 'lightning', lane);
            fan(3, .94, live[0]);
            break;
        case 18: if (!b.locked) fan(2, .08); break;
        case 19: fan(b.turning ? 3 : 5, alt ? .16 : 1); break;
        case 20:
            if (b.phase && alt) c.hazard(g, 'lightning', lane);
            if (b.phase) fan(b.enraged ? 5 : 4, alt ? .15 : .95);
            else live.forEach(p => fan(3, .84, p));
            break;
        default: break;
    }
    b.round++;
    b.fire = Math.max(1.15, 2.16 - .073 * g.difficulty - (b.enraged ? .4 : 0));
}

// A boss can aim at either jet, but cannot track a dodge once the reticle appears.
// The lure fights already have a lock and must keep a clear escape route.
function counterShot(g, b, dt) {
    if (bait(b.level) || b.cooldown || b.age < b.counterAt) return;
    if (!b.counterAim) {
        const pilots = g.players.filter(p => p.hp);
        const pilot = pilots[b.counterIndex++ % pilots.length];
        const duration = Math.max(.82, 1.1 - g.difficulty * .026);
        const part = [2, 3, 10].includes(b.level) ? b.parts.find(p => p.active) : null;
        b.counterAim = { x: pilot.x, y: pilot.y, left: duration, duration, part };
    }
    const lock = b.counterAim;
    lock.left -= dt;
    if (lock.part && !lock.part.hp) {
        // Breaking the firing satellite or slime cancels its shot.
        b.counterAim = null;
        b.counterAt = b.age + 1.2;
        return;
    }
    if (lock.left > 0) return;
    const { x, y } = lock.part || b;
    const dx = lock.x - x, dy = lock.y - y;
    const travel = Math.max(.38, Math.hypot(dx * g.aspect, dy));
    g.bullets.push({ x, y, vx: dx / travel, vy: dy / travel });
    b.counterAim = null;
    b.counterAt = b.age + (b.enraged ? 1.6 : 3.1 - .094 * g.difficulty);
}

export function updateBoss(g, dt, combat) {
    const b = g.boss;
    b.age += dt;
    b.flash = Math.max(0, b.flash - dt);
    b.cooldown = Math.max(0, b.cooldown - dt);
    for (const p of b.parts) {
        p.flash = Math.max(0, p.flash - dt);
        if ((b.level === 2 || b.level === 6) && p.hp <= p.maxHp / 2) {
            p.retreat = Math.min(1, (p.retreat || 0) + dt * 3);
        }
    }
    positionBoss(g);
    if (b.age < 1.45) return;
    tactics(g, b, dt, combat);
    if (!b.hp || g.status !== 'playing') return;
    b.fire -= dt;
    if (b.fire <= 0) attack(g, b, combat);
    counterShot(g, b, dt);
    if (b.age >= b.supplyAt) {
        b.supplyAt += 8;
        b.supplies++;
        const kind = b.supplies % 2 ? 'boost' : 'heart';
        combat.drop(g, kind, .39, .31, 0);
        if (g.mode === 'duo') combat.drop(g, kind, .61, .31, 1);
    }
}
