import { words } from './pictures';
import { meanings } from './prompts';

// Each number is the height of one letter above the safe lower path.
// Two trails per station. Later trails mix springs, lifts and low gravity.
export const trails = [
    ['C', [0, 95, 142]],
    ['D', [94, 0, 135]],
    ['sun', [0, 190, 92]],
    ['F', [90, 170, 0, 195]],
    ['L', [0, 116, 82, 160]],
    ['Z', [105, 175, 0, 98, 158]],
    ['M', [120, 196, 100, 188]],
    ['K', [0, 185, 98, 206]],
    ['H', [125, 195, 136]],
    ['Q', [90, 165, 115, 206, 104]],
    ['A', [0, 194, 104, 154, 96]],
    ['R', [106, 184, 0, 124, 196, 100, 166]],
].map(([picture, heights], i) => {
    const sun = picture === 'sun';
    const word = sun ? 'SUN' : words[picture].toUpperCase();
    return {
        picture, heights, word, world: Math.floor(i / 2),
        zh: sun ? '太阳' : meanings[picture],
        audio: sun ? ['wordSun', 'sun'] : ['word' + picture, 'for' + picture],
    };
});

export function makeCourse(level) {
    const trail = trails[level];
    const { word, heights, world } = trail;
    const islands = [], springs = [], loot = [], letters = [];
    const space = world === 3;
    const treasure = (kind, x, y) => loot.push({ kind, x, y });
    heights.forEach((height, i) => {
        const x = 288 + i * (world === 3 ? 405 : 355);
        const lift = (world === 2 || world >= 4) && height > 100 && height < 170;
        const stand = { x, height, lift, width: i === 0 ? 220 : 192 };
        if (height) islands.push(stand);
        if (height >= 170 && !space) springs.push(x - 138);
        letters.push({ stand, letter: word[i] });
        // Optional treats invite a higher jump or a detour below the ledge.
        if (i === 0) treasure('fish', 184, 52);
        else treasure('fish', x - 185, (heights[i - 1] + height) / 2 + 64);
        if (height) treasure('star', x + 65, height + 122);
        else treasure('star', x + 117, 110);
    });
    const gate = letters.at(-1).stand.x + 380;
    treasure('fish', gate - 143, 52);
    return { ...trail, gate, springs, islands, loot, letters, gravity: space ? 1210 : 1680 };
}

const liftTravel = 27;
const jumpSpeed = 711;
const letterReach = 52;

export function altitude(stand, time) {
    return stand.height + (stand.lift ? liftTravel * Math.sin(time * 1.85 + stand.x) : 0);
}

export function newRun(course, checkpoint) {
    const count = checkpoint?.count || 0;
    const last = course.letters[count - 1]?.stand;
    return {
        x: last?.x || 90, y: last ? altitude(last, 0) : 0, vx: 0, vy: 0,
        facing: 1, time: 0, grounded: true, platform: last?.height ? last : null,
        grace: .1, landing: 0, canHop: true, spring: null, won: false,
        count, picked: new Set(checkpoint?.picked), pose: 'idle',
    };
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
    const wasGrounded = run.grounded;
    const target = course.letters[run.count];
    const direction = input.direction;
    if (direction) run.facing = direction;
    const speed = direction * 280;
    run.vx += Math.sign(speed - run.vx) * Math.min(2200 * dt, Math.abs(speed - run.vx));
    // Hold the next letter in reach for a child who ran underneath it.
    const limit = target ? target.stand.x + 32 : course.gate;
    run.x = Math.max(48, Math.min(limit, run.x + run.vx * dt));
    if (run.x === limit || run.x === 48) run.vx = 0;
    if (run.platform) run.y = altitude(run.platform, run.time);

    const spring = course.springs.find(x => Math.abs(run.x - x) <= 38);
    if (!spring) run.spring = null;
    // Ignore early jump taps during a faster launch to preserve the air hop.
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
        if (run.grounded && !run.platform && target && Math.abs(run.x - target.stand.x) < letterReach) {
            // If the cat missed a spring, let one jump from directly below the
            // letter clear its ledge. Allow half a 60 Hz gravity step even when
            // this frame is shorter, since the next frames may be longer.
            const top = target.stand.height + (target.stand.lift ? liftTravel : 0);
            run.vy = Math.max(jumpSpeed, Math.sqrt(2 * course.gravity * top) + course.gravity / 120);
        }
        notify('jump');
    }
    input.jump = false;

    const previous = run.y;
    run.vy -= course.gravity * dt;
    run.y += run.vy * dt;
    run.grounded = false;
    run.platform = null;
    // One-way platforms let the cat jump up from underneath. The lower path
    // is always safe, so missing a jump never costs a letter or a life.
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

    for (const [id, item] of course.loot.entries()) {
        if (!run.picked.has(id) && Math.hypot(item.x - run.x, item.y - run.y - 42) < 61) {
            run.picked.add(id);
            notify(item.kind);
        }
    }
    if (target) {
        const h = altitude(target.stand, run.time);
        if (Math.abs(run.x - target.stand.x) < letterReach && run.y >= h - 31 && run.y <= h + 88) {
            run.count++;
            notify('letter', target.letter);
        }
    } else if (run.x >= course.gate - 12 && run.grounded) {
        run.won = true;
        run.pose = 'cheer';
        notify('finish');
    }
}

// A tap sets a destination in the world. This lets small hands play one-handed;
// the directional controls still give full control over when to jump.
export function steerTo(course, run, input) {
    const target = course.letters[run.count]?.stand;
    const goal = Math.min(input.to, target?.x ?? course.gate);
    const distance = goal - run.x;
    const below = target && run.y < altitude(target, run.time) - 31;
    const close = target && Math.abs(target.x - run.x) < 144 && goal > target.x - letterReach;
    const stopped = Math.abs(distance) < 12;
    input.direction = stopped ? 0 : Math.sign(distance);
    if (below && close && (run.grounded || (run.canHop && run.vy <= 0))) input.jump = true;
    if (stopped && !(close && below)) input.to = null;
}
