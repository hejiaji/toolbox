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
    return modes.some(({ id }) => player.trips[world + id]?.completed);
}

export function unlocked(player, world) {
    return world === 0 || cleared(player, world - 1);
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
export function board(player, mode) {
    const key = player.world + mode;
    const trip = player.trips[key] ??= { completed: 0 };
    if (!trip.deck) {
        const { letters } = worlds[player.world];
        if (letters === alphabet) {
            // Prioritize letters still needing practice, then less familiar ones.
            const priority = l => player.letters[l]?.run ?? 0;
            trip.deck = shuffle(letters).sort((a, b) => priority(a) - priority(b)).slice(0, 6);
        } else {
            trip.deck = trip.completed ? shuffle(letters) : [...letters];
        }
        trip.index = trip.streak = trip.misses = 0;
    }
    return trip;
}

export function question(player, trip, mode) {
    const letter = trip.deck[trip.index];
    const first = Math.max(0, Math.min(alphabet.length - 3, alphabet.indexOf(letter) - 1));
    const sequence = alphabet.slice(first, first + 3);
    const pool = [...worlds[player.world].letters].filter(l => (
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
    player.stars++;
    if (++trip.index === trip.deck.length) {
        trip.completed++;
        delete trip.deck;
        return 'finish';
    }
    return trip.streak === 5 ? 'dance' : 'happy';
}
