export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// Keep two-digit tiles intact and use the same values as the drag targets.
export const numbers = Array.from({ length: 20 }, (_, i) => String(i + 1));

export const worlds = [
    { name: 'Forest', letters: 'ABCDE', sticker: 'B' },
    { name: 'Beach', letters: 'FGHIJ', sticker: 'F' },
    { name: 'Safari', letters: 'KLMNO', sticker: 'L' },
    { name: 'Space', letters: 'PQRST', sticker: 'M' },
    { name: 'Castle', letters: 'UVWXYZ', sticker: 'Q' },
    { name: 'Rainbow', letters: alphabet, sticker: 'R' },
];

export const modes = [
    { id: 'find', name: 'Letter hunt' },
    { id: 'pair', name: 'Connect Aa' },
    { id: 'picture', name: 'Picture ABC' },
    { id: 'gap', name: 'Fill the gap' },
];

// Letter Tracks is traced and Balloon Party uses the entire deck.
// In the four choice games, add more letters as the trip progresses.
const huntChoices = {
    1: [4, 4, 4, 5, 5],
    2: [4, 4, 5, 5, 6],
    3: [5, 5, 6, 6, 7],
    4: [6, 6, 7, 7, 8, 8],
};

// Each math path advances independently of the other path and the ABC station.
export const countingPictures = 'AFOMKI';
export const sumLimit = world => 5 + world;

export function mathStation(trips, mode = 'add') {
    const index = worlds.findIndex((_, i) => !trips[i + mode]?.completed);
    return index < 0 ? worlds.length - 1 : index;
}

export function newPlayer() {
    return { world: 0, outfit: 0, stars: 0, trips: {}, letters: {} };
}

export function cleared(player, world) {
    return player.teamWins?.includes(world) || player.trips[world + 'add']?.completed || player.trips[world + 'sub']?.completed ||
        modes.some(({ id }) => player.trips[world + id]?.completed);
}

export function unlocked(player, world) {
    return world === 0 || cleared(player, world - 1);
}

// Earlier previews saved the station games and the Letter Hunt quiz separately.
// Keep one resumable trip per station, without paying out past rewards again.
export function migrateHunts(state) {
    const saves = state.players.map(player => player.trips);
    if (state.shared) saves.push(state.shared);
    worlds.forEach(({ letters }, world) => {
        const key = world + 'find';
        const oldKey = world + 'arcade';
        for (const trips of saves) {
            const old = trips[oldKey];
            const hunt = trips[key];
            if (old) {
                const resumeOld = !hunt || (old.deck && (!hunt.deck || old.index > hunt.index));
                trips[key] = resumeOld ? old : hunt;
                trips[key].completed = (hunt?.completed ?? 0) + (old.completed ?? 0);
                delete trips[oldKey];
            }
            // A partially played Rainbow quiz may have a shuffled deck.
            const trip = trips[key];
            if (letters === alphabet && trip?.deck) {
                trip.deck = trip.deck.slice(0, trip.index).concat(trip.deck.slice(trip.index).sort());
            }
        }
        if (state.shared?.[key]?.completed) {
            for (const player of state.players) {
                if (!cleared(player, world)) (player.teamWins ??= []).push(world);
            }
        }
    });
    return state;
}

export function shuffle(letters, cycle = false) {
    const bag = [...letters];
    for (let i = bag.length - 1; i > 0; i--) {
        // A single cycle (Sattolo's shuffle) keeps matching letters off the same row.
        const j = Math.floor(Math.random() * (cycle ? i : i + 1));
        [bag[j], bag[i]] = [bag[i], bag[j]];
    }
    return bag;
}

// Start with a pair of apples. Each station introduces one larger total,
// using at most five objects on either side so both groups fit on screen.
function additionDeck(world, replay) {
    if (world === 0 && !replay) return [[1, 1], [1, 2], [2, 2], [3, 1], [2, 3]];
    const largest = sumLimit(world);
    const pool = [];
    for (let left = 1; left <= 5; left++) {
        for (let right = 1; right <= 5; right++) {
            if (left + right >= largest - 4 && left + right <= largest) pool.push([left, right]);
        }
    }
    const pairs = shuffle(pool);
    const last = pairs.splice(pairs.findIndex(([a, b]) => a + b === largest), 1)[0];
    return [...pairs.slice(0, 4), last];
}

// Take one, take several, then take everything. Later trips vary the starting
// groups and finish at the station limit. The basket holds up to five items.
function subtractionDeck(world, replay) {
    if (!world && !replay) return [[3, 1], [5, 2], [2, 2], [4, 3], [5, 1]];
    const largest = sumLimit(world);
    // Pick the amounts in ascending order so 1 − 1 always works, then
    // shuffle the first four challenges. Show an empty tray at most once
    // and never repeat the same amount to take away more than twice.
    let usedZero = false;
    const amounts = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
    const pairs = Array.from({ length: 5 }, (_, i) => {
        const left = largest - 4 + i;
        const possible = amounts.filter(n => usedZero ? n < left : n <= left);
        const right = possible[Math.floor(Math.random() * possible.length)];
        amounts.splice(amounts.indexOf(right), 1);
        if (left === right) usedZero = true;
        return [left, right];
    });
    return [...shuffle(pairs.slice(0, 4)), pairs[4]];
}

// A trip can be resumed independently for every activity at each station.
export function board(player, mode, world = player.world, trips = player.trips) {
    const trip = trips[world + mode] ??= { completed: 0 };
    if (!trip.deck) {
        const { letters } = worlds[world];
        if (mode === 'add' || mode === 'sub') {
            const pairs = mode === 'sub' ? subtractionDeck(world, trip.completed) : additionDeck(world, trip.completed);
            trip.deck = pairs.map(([a, b]) => mode === 'sub' ? a - b : a + b);
            trip.left = pairs.map(([a]) => a);
        } else if (letters === alphabet) {
            // Prioritize letters still needing practice, then less familiar ones.
            const priority = l => player.letters[l]?.run ?? 0;
            const size = mode === 'find' ? (trip.completed ? 10 : 8) : 6;
            trip.deck = shuffle(letters).sort((a, b) => priority(a) - priority(b)).slice(0, size);
        } else {
            trip.deck = trip.completed ? shuffle(letters) : [...letters];
        }
        if (mode === 'find' && letters === alphabet) trip.deck.sort();
        trip.index = trip.streak = trip.misses = 0;
        trip.gold = 1 + Math.floor(Math.random() * (trip.deck.length - 1));
        trip.earned = 0;
    }
    if (mode === 'sub') trip.subtract = true;
    // Keep the rows fixed across turns and reloads, including older quiz saves.
    if (mode === 'pair') trip.lower ??= shuffle([...trip.deck].sort(), true);
    return trip;
}

export function letterSequence(letter) {
    const first = Math.max(0, Math.min(alphabet.length - 3, alphabet.indexOf(letter) - 1));
    return alphabet.slice(first, first + 3);
}

export function question(player, trip, mode, world = player.world) {
    if (mode === 'add' || mode === 'sub') {
        const result = trip.deck[trip.index];
        const left = trip.left[trip.index];
        const [min, max] = mode === 'sub' ? [0, Math.max(2, left)] : [1, 10];
        const nearby = [result - 1, result + 1, result - 2, result + 2].filter(n => n >= min && n <= max);
        const options = shuffle([result, ...shuffle(nearby).slice(0, 2)]);
        if (mode === 'sub') return { left, right: left - result, difference: result, options };
        return { left, right: result - left, sum: result, options };
    }
    const letter = trip.deck[trip.index];
    if (mode === 'pair') return { letter, lower: trip.lower };
    if (mode === 'find') {
        if (!huntChoices[world]) return { letter };
        const count = huntChoices[world][trip.index];
        const { letters } = worlds[world];
        const others = shuffle(letters.replace(letter, ''));
        // Larger boards mix in review letters from earlier stations.
        if (count > letters.length) {
            const review = alphabet.slice(0, alphabet.indexOf(letters[0]));
            // In Space Defender, pair P and R with B, and Q with O.
            const similar = world === 3 ? { P: 'B', Q: 'O', R: 'B', S: 'B', T: 'I' }[letter] : '';
            if (similar) others.push(similar);
            others.push(...shuffle(review.replace(similar, '')));
        }
        return { letter, options: shuffle([letter, ...others.slice(0, count - 1)]) };
    }
    const sequence = letterSequence(letter);
    const pool = [...worlds[world].letters].filter(l => (
        l !== letter && (mode !== 'gap' || !sequence.includes(l))
    ));
    const options = shuffle([letter, ...shuffle(pool).slice(0, 2)]);
    return { letter, options, sequence };
}

export function answer(player, trip, chosen, target = trip.deck[trip.index]) {
    let firstTry = !trip.misses;
    if (trip.lower) {
        const row = trip.deck.indexOf(target, trip.index);
        if (row < 0 || !trip.deck.includes(chosen, trip.index)) return;
        // A child can switch letters after a miss. Keep first-try credit per
        // child and capital, while the streak still counts consecutive turns.
        const turn = trip.first === undefined ? 0 : (trip.first + trip.index) % 2;
        if (trip.misses) (trip.retries ??= {})[turn + trip.deck[trip.index]] = true;
        firstTry = !trip.retries?.[turn + target];
        [trip.deck[trip.index], trip.deck[row]] = [target, trip.deck[trip.index]];
    }
    const record = typeof target === 'number' ? null : (player.letters[target] ??= { run: 0, hits: 0 });
    if (chosen !== target) {
        trip.misses++;
        trip.streak = 0;
        if (record) record.run = 0;
        return 'retry';
    }
    if (!trip.misses) trip.streak++;
    if (firstTry) {
        if (record) {
            record.run++;
            record.hits++;
        } else {
            const stat = trip.subtract ? 'subtractionHits' : 'additionHits';
            player[stat] = (player[stat] || 0) + 1;
        }
    }
    trip.misses = 0;
    const stars = trip.index === trip.gold ? 2 : 1;
    player.stars += stars;
    trip.earned = (trip.earned ?? trip.index) + stars;
    if (++trip.index === trip.deck.length) {
        trip.completed++;
        delete trip.deck;
        delete trip.left;
        delete trip.lower;
        delete trip.retries;
        return 'finish';
    }
    return trip.streak === 5 ? 'dance' : 'happy';
}
