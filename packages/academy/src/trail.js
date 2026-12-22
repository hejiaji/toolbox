import { words } from './pictures';
import { meanings } from './prompts';

// Heights follow spelling order. Challenge lists number the letters from 1.
// Keep the first twelve words and the order of their loot stable for saved runs.
export const chapterSize = 12;
export const trails = [
    ['C', [0, 95, 142]],
    ['D', [94, 0, 135]],
    ['sun', [0, 190, 92], { thorns: [3] }],
    ['F', [90, 170, 0, 195], { thorns: [3], doubles: [4] }],
    ['L', [0, 116, 82, 160], { pads: [2] }],
    ['Z', [105, 175, 0, 98, 158], { pads: [4], thorns: [3] }],
    ['M', [120, 196, 0, 188], { forks: [2, 3] }],
    ['K', [0, 185, 98, 206], { forks: [1, 4], pads: [3] }],
    ['H', [125, 195, 136], { pads: [1], forks: [2], thorns: [3] }],
    ['Q', [90, 180, 115, 206, 104], { pads: [3], thorns: [2, 5], doubles: [4] }],
    ['A', [0, 194, 104, 154, 96], { pads: [5], forks: [1, 2], thorns: [4] }],
    ['R', [106, 184, 0, 124, 196, 100, 166], { pads: [1, 6], forks: [3, 5], thorns: [4] }],

    ['B', [115, 186, 0, 205], { pads: [1], forks: [2, 3], doubles: [4] }],
    ['G', [0, 194, 126, 0, 201, 94], { pads: [3, 6], forks: [1, 4, 5], thorns: [2] }],
    ['W', [193, 0, 98, 207, 116], { pads: [3], forks: [1, 2], thorns: [4, 5] }],
    ['T', [0, 127, 186, 91, 0, 211], { pads: [2, 4], forks: [3, 5], doubles: [6], thorns: [2] }],
    ['O', [125, 182, 0, 148, 196, 0], { pads: [1, 4], forks: [2, 3, 6], thorns: [5] }],
    ['E', [205, 109, 0, 196, 120, 184, 0, 138], { pads: [2, 5], forks: [3, 4, 6, 7], thorns: [2, 8], doubles: [1] }],
    ['V', [0, 196, 117, 185, 104, 201], { pads: [3, 5], forks: [1, 2, 6], thorns: [4] }],
    ['U', [125, 204, 0, 110, 190, 0, 194, 93], { pads: [1, 4, 8], forks: [2, 3, 5, 6], thorns: [7] }],
    ['P', [190, 122, 0, 205, 134, 0, 192], { pads: [2, 5], forks: [1, 3, 6], doubles: [4], thorns: [5, 7] }],
    ['J', [122, 0, 195, 141, 0, 204], { pads: [1, 4], forks: [2, 3, 5], thorns: [4, 6] }],
    ['S', [0, 202, 122, 190, 0], { pads: [3], forks: [1, 4, 5], doubles: [2], thorns: [2, 3] }],
    ['N', [185, 0, 141, 206, 118], { pads: [3, 5], forks: [1, 2], doubles: [4], thorns: [3, 4, 5] }],
].map(([picture, heights, challenges = {}], i) => {
    const sun = picture === 'sun';
    const word = sun ? 'SUN' : words[picture].toUpperCase();
    return {
        picture, heights, word, world: Math.floor((i % chapterSize) / 2),
        zh: sun ? '太阳' : meanings[picture],
        audio: sun ? ['wordSun', 'sun'] : ['word' + picture, 'for' + picture],
        ...challenges,
    };
});

export function makeCourse(level) {
    const trail = trails[level];
    const { word, heights, world } = trail;
    const islands = [], springs = [], loot = [], letters = [], thorns = [];
    const space = world === 3;
    const training = level < 2;
    const treasure = (kind, x, y) => loot.push({ kind, x, y });
    let x = 288;
    heights.forEach((height, i) => {
        const slot = i + 1;
        const fork = trail.forks?.includes(slot);
        const pad = trail.pads?.includes(slot) ? { x: x + 170, width: 108 } : null;
        const prickly = trail.thorns?.includes(slot);
        const lift = !fork && (world === 2 || world >= 4 || level >= chapterSize) && height > 100 && height < 170;
        const width = training ? (i === 0 ? 220 : 192) : level < chapterSize ? 182 : level < 18 ? 158 : 136;
        const stand = { x, height, lift, width };
        if (height) islands.push(stand);
        if (prickly) thorns.push(x - 174);
        const spring = height >= 170 && !space && !fork && !prickly && !trail.doubles?.includes(slot);
        if (spring) springs.push(x - 138);
        const decoy = fork ? [...word.slice(i + 1), ...word].find(l => l !== word[i]) : null;
        const other = fork && !height ? { x, height: 184, width } : null;
        if (other) islands.push(other);
        // The jump icon and bonus star describe the upper path, whichever letter is right.
        const upper = other?.height ?? height;
        const double = !spring && upper >= (space ? 206 : 170);
        letters.push({ stand, letter: word[i], pad, decoy, other, double });
        if (i === 0) treasure('fish', 184, 52);
        else treasure('fish', x - 185, (heights[i - 1] + upper) / 2 + 64);
        if (upper) treasure('star', x + 65, upper + 122);
        else treasure('star', x + 117, 110);
        // Leave room to turn around at a switch before the next jump.
        x += (space ? 405 : 355) + (pad ? 160 : 0);
    });
    const gate = letters.at(-1).stand.x + 380;
    treasure('fish', gate - 143, 52);
    return { ...trail, training, gate, springs, thorns, islands, loot, letters, gravity: space ? 1210 : 1680 };
}

const jumpSpeed = 711;

export function altitude(stand, time) {
    return stand.height + (stand.lift ? 27 * Math.sin(time * 1.85 + stand.x) : 0);
}

function respawn(course, run) {
    const last = course.letters[run.count - 1]?.stand;
    Object.assign(run, {
        x: last?.x || 90, y: last ? altitude(last, run.time) : 0, vx: 0, vy: 0,
        facing: 1, grounded: true, platform: last?.height ? last : null,
        grace: .1, landing: 0, canHop: true, spring: null, pose: 'idle', retry: null,
    });
}

export function newRun(course, checkpoint) {
    const run = {
        time: 0, won: false, count: checkpoint?.count || 0,
        picked: new Set(checkpoint?.picked), unlocked: !!checkpoint?.unlocked,
    };
    respawn(course, run);
    return run;
}

export function tally(course, run) {
    const total = { fish: 0, star: 0 };
    for (const id of run.picked) total[course.loot[id].kind]++;
    return total;
}

// Units are measured from the ground up, with the cat's paws at (x, y).
// Step at most 1/60s at a time, independent of render cadence.
export function step(course, run, input, dt, notify) {
    if (run.won) return;
    run.time += dt;
    if (run.retry) {
        input.jump = false;
        if (run.time >= run.retry.until) respawn(course, run);
        return;
    }
    const wasGrounded = run.grounded;
    const target = course.letters[run.count];
    const direction = input.direction;
    if (direction) run.facing = direction;
    const speed = direction * 280;
    run.vx += Math.sign(speed - run.vx) * Math.min(2200 * dt, Math.abs(speed - run.vx));
    // Only the two tutorials catch a player who runs past a letter.
    const limit = course.training && target ? target.stand.x + 32 : course.gate;
    run.x = Math.max(48, Math.min(limit, run.x + run.vx * dt));
    if (run.x === limit || run.x === 48) run.vx = 0;
    if (run.platform) run.y = altitude(run.platform, run.time);

    const spring = course.springs.find(x => Math.abs(run.x - x) <= 38);
    if (!spring) run.spring = null;
    if (spring && run.y <= 29 && run.vy <= 0 && run.spring !== spring) {
        run.spring = spring;
        run.vy = 917;
        run.canHop = true;
        run.grace = 0;
        notify('spring');
    } else if (input.jump && run.vy <= jumpSpeed && (run.grace > 0 || run.canHop)) {
        if (run.grace <= 0) run.canHop = false;
        run.grace = 0;
        run.vy = jumpSpeed;
        notify('jump');
    }
    input.jump = false;

    const previous = run.y;
    run.vy -= course.gravity * dt;
    run.y += run.vy * dt;
    run.grounded = false;
    run.platform = null;
    if (run.vy <= 0) {
        for (const stand of course.islands) {
            if (Math.abs(run.x - stand.x) > stand.width / 2 + 9) continue;
            const top = altitude(stand, run.time);
            if (previous >= top - 1 && run.y <= top) {
                run.platform = stand;
                run.y = top;
            }
        }
        if (run.y <= 0 || run.platform) {
            run.y = Math.max(0, run.y);
            run.grounded = true;
            run.vy = 0;
            run.grace = .10;
            run.canHop = true;
            if (!wasGrounded) run.landing = run.time + .105;
        }
    }
    if (!run.grounded) run.grace = Math.max(0, run.grace - dt);
    if (run.y > 295) {
        run.y = 295;
        run.vy = Math.min(run.vy, 0);
    }
    run.pose = !run.grounded ? (run.vy > 0 ? 'jump' : 'fall') :
        run.landing > run.time ? 'land' : Math.abs(run.vx) > 1 ? 'run' : 'idle';

    // Only landing on a choice counts. Jumping through a lower letter is safe.
    const near = target && Math.abs(run.x - target.stand.x) < 60;
    const wrong = near && target.decoy && run.grounded && run.platform === target.other;
    const pricked = run.y < 31 && course.thorns.some(x => Math.abs(run.x - x) < 52);
    if (wrong || pricked) {
        run.retry = { reason: wrong ? 'letter' : 'thorns', until: run.time + .55 };
        notify('retry', run.retry.reason);
        return;
    }
    for (const [id, item] of course.loot.entries()) {
        if (!run.picked.has(id) && Math.hypot(item.x - run.x, item.y - run.y - 42) < 61) {
            run.picked.add(id);
            notify(item.kind);
        }
    }
    if (target) {
        const { pad, stand } = target;
        if (pad && !run.unlocked) {
            if (run.grounded && !run.platform && Math.abs(run.x - pad.x) <= pad.width / 2) {
                run.unlocked = true;
                notify('unlock');
            }
            return;
        }
        const landed = run.grounded && run.platform === (stand.height ? stand : null);
        const dy = run.y - altitude(stand, run.time);
        if (near && (course.training ? dy >= -31 && dy <= 88 : landed)) {
            run.count++;
            run.unlocked = false;
            notify('letter', target.letter);
        }
    } else if (run.x >= course.gate - 12 && run.grounded) {
        run.won = true;
        run.pose = 'cheer';
        notify('finish');
    }
}
