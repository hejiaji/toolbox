export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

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
    { id: 'pair', name: 'Match Aa' },
    { id: 'picture', name: 'Picture ABC' },
    { id: 'gap', name: 'Fill the gap' },
];

export function newPlayer() {
    return { world: 0, outfit: 0, stars: 0, trips: {}, letters: {} };
}

export function cleared(player, world) {
    return player.teamWins?.includes(world) || modes.some(({ id }) => player.trips[world + id]?.completed);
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

function shuffle(letters) {
    const bag = [...letters];
    for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[j], bag[i]] = [bag[i], bag[j]];
    }
    return bag;
}

// A trip can be resumed independently for every activity at each station.
export function board(player, mode, world = player.world, trips = player.trips) {
    const trip = trips[world + mode] ??= { completed: 0 };
    if (!trip.deck) {
        const { letters } = worlds[world];
        if (letters === alphabet) {
            // Prioritize letters still needing practice, then less familiar ones.
            const priority = l => player.letters[l]?.run ?? 0;
            trip.deck = shuffle(letters).sort((a, b) => priority(a) - priority(b)).slice(0, 6);
        } else {
            trip.deck = trip.completed ? shuffle(letters) : [...letters];
        }
        if (mode === 'find' && letters === alphabet) trip.deck.sort();
        trip.index = trip.streak = trip.misses = 0;
        trip.gold = 1 + Math.floor(Math.random() * (trip.deck.length - 1));
        trip.earned = 0;
    }
    return trip;
}

export function question(player, trip, mode, world = player.world) {
    const letter = trip.deck[trip.index];
    const first = Math.max(0, Math.min(alphabet.length - 3, alphabet.indexOf(letter) - 1));
    const sequence = alphabet.slice(first, first + 3);
    const pool = [...worlds[world].letters].filter(l => (
        l !== letter && (mode !== 'gap' || !sequence.includes(l))
    ));
    const options = shuffle([letter, ...shuffle(pool).slice(0, 2)]);
    return { letter, options, sequence };
}

export function answer(player, trip, chosen) {
    const letter = trip.deck[trip.index];
    const record = player.letters[letter] ??= { run: 0, hits: 0 };
    if (chosen !== letter) {
        trip.misses++;
        trip.streak = record.run = 0;
        return 'retry';
    }
    if (!trip.misses) {
        trip.streak++;
        record.run++;
        record.hits++;
    }
    trip.misses = 0;
    const stars = trip.index === trip.gold ? 2 : 1;
    player.stars += stars;
    trip.earned = (trip.earned ?? trip.index) + stars;
    if (++trip.index === trip.deck.length) {
        trip.completed++;
        delete trip.deck;
        return 'finish';
    }
    return trip.streak === 5 ? 'dance' : 'happy';
}
