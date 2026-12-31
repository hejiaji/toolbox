// Mission IDs remain stable across releases. Zero is reserved for Endless.
export const worlds = [
    { name: 'Outer Space', sky: 'galaxy', stops: ['Saturn', 'Earth', 'Mars', 'Black Hole'],
        hint: 'Blast the asteroids before they reach you.' },
    { name: 'Tropical Islands', sky: 'islands', stops: ['Coral Bay', 'Palm Key', 'Reef Run', 'High Tide'],
        hint: 'Shoot floating mines before they burst.' },
    { name: 'Volcano Valley', sky: 'volcano', stops: ['Ember Hill', 'Ash Falls', 'Lava Lake', 'Fire Peak'],
        hint: 'Dodge the warning stripes before lava erupts.' },
    { name: 'Frozen Kingdom', sky: 'ice', stops: ['Frost Bay', 'Ice Cave', 'Glacier', 'Ice Palace'],
        hint: 'Break the ice clusters before they split.' },
    { name: 'Storm City', sky: 'storm', stops: ['Sky Pier', 'Skyline', 'Thunder', 'Storm Eye'],
        hint: 'Fly out of marked lanes before lightning strikes.' },
];
export const worldFor = level => worlds[Math.floor((level - 1) / 4)];
export const scenery = (world, mode) => world.sky === 'islands' && mode === 'duo' ? 'night' : world.sky;
export const modes = { solo: 'Solo Patrol', duo: 'Twin Jets' };
export const maxPower = 6;
export const powerLabel = power => power === maxPower ? 'MAX' : 'Lv ' + power;
export const catalog = {
    aircraft: [
        { id: 'classic', name: 'Classic', cost: 0 },
        { id: 'falcon', name: 'Falcon', cost: 4 },
        { id: 'comet', name: 'Comet', cost: 12 },
    ],
    skin: [
        { id: 'original', name: 'Original', cost: 0 },
        { id: 'mint', name: 'Mint', cost: 2 },
        { id: 'rose', name: 'Rose', cost: 9 },
        { id: 'gold', name: 'Gold', cost: 20 },
    ],
    weapon: [
        ['standard', 'Standard', 0, ['Single shot', 'Twin shots', 'Three shots', 'Five-way spread', 'Seven-way spread', 'Spread + homing missiles']],
        ['triple', 'Triple shot', 1, ['Three straight shots', 'Faster fire', 'Piercing center shot', 'Add side volleys', 'Three piercing shots', 'Rapid piercing volleys']],
        ['missiles', 'Missiles', 7, ['Homing missile', 'Faster reload', 'Twin missiles', 'Quick twin launch', 'Heavier warheads', 'Triple missile salvo']],
        ['ricochet', 'Ricochet', 10, ['Two bank shots', 'Faster fire', 'Four bank shots', 'Stronger rebounds', 'Six bank shots', 'Rapid rebounds']],
        ['laser', 'Laser', 15, ['Piercing beam', 'Wider beam', 'Stronger beam', 'Faster pulses', 'Extra-wide beam', 'High-power pulses']],
        ['nova', 'Nova', 21, ['Explode on impact', 'Larger blast', 'Stronger direct hits', 'Hotter blast', 'Extra-wide blast', 'Heavy shockwave']],
        ['arc', 'Arc', 27, ['Zap two targets', 'Zap three targets', 'Zap four targets', 'Zap five targets', 'Zap six targets', 'Stronger chain lightning']],
        ['drones', 'Drones', 35, ['One escort', 'Twin escorts', 'Faster escorts', 'Double drone damage', 'Three escorts', 'Four escorts']],
    ].map(([id, name, cost, perks]) => ({ id, name, cost, perks })),
};
const rewards = Object.values(catalog).flat().filter(item => item.cost).sort((a, b) => a.cost - b.cost);
export const starSum = book => Object.values(book.ratings).reduce((sum, count) => sum + count, 0);
export const allStars = log => starSum(log.solo) + starSum(log.duo);
export const nextReward = log => rewards.find(item => item.cost > allStars(log));

// A campaign win earns one shared badge. Existing saves already track each win.
export const rushLevels = log => Array.from({ length: worlds.length * 4 }, (_, i) => i + 1)
    .filter(level => log.solo.ratings[level] || log.duo.ratings[level]);

export function equip(log, type, id) {
    if (!Array.isArray(catalog[type])) return false;
    const item = catalog[type].find(entry => entry.id === id);
    if (!item || allStars(log) < item.cost) return false;
    log.gear[type] = id;
    return true;
}

const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
function readBook(saved = {}) {
    const limit = worlds.length * 4;
    const unlocked = Math.min(limit, count(saved.unlocked) || 1);
    const level = Math.min(unlocked, count(saved.level) || 1);
    const best = {}, ratings = {};
    for (let i = 1; i <= unlocked; i++) {
        if (count(saved.best?.[i])) best[i] = saved.best[i];
        // Old saves only prove a win when the following mission was unlocked.
        const stars = Math.min(3, count(saved.ratings?.[i])) || (i < unlocked ? 1 : 0);
        if (stars) ratings[i] = stars;
    }
    const endless = { score: count(saved.endless?.score), waves: count(saved.endless?.waves),
        bosses: count(saved.endless?.bosses) };
    const rush = { score: count(saved.rush?.score), bosses: Math.min(limit, count(saved.rush?.bosses)) };
    return { level, unlocked, best, ratings, endless, rush };
}

export function readLog(saved) {
    const log = {
        solo: readBook(saved?.solo || {}), duo: readBook(saved?.duo || {}), muted: saved?.muted === true,
        gear: {}, linked: saved?.linked === true, rescued: saved?.rescued === true,
    };
    for (const [type, options] of Object.entries(catalog)) {
        log.gear[type] = options[0].id;
        if (saved?.gear?.[type]) equip(log, type, saved.gear[type]);
    }
    return log;
}

export function badges(log) {
    const records = [log.solo, log.duo];
    return [
        ['First flight', 'Clear a mission', 'play', allStars(log) > 0],
        ['All stars', 'Get three stars in one flight', 'star', records.some(b => Object.values(b.ratings).includes(3))],
        ['Wingmates', 'Fire the team laser', 'zap', log.linked],
        ['To the rescue', 'Save a teammate with a heart', 'heart', log.rescued],
        ['Explorer', 'Unlock all five worlds in one campaign', 'map', records.some(b => b.unlocked >= 17)],
        ['Marathon', 'Reach wave 10 in Endless', 'infinity', records.some(b => b.endless.waves >= 10)],
        ['Sky champion', 'Beat the Storm Fortress in Mission 20', 'cup', records.some(b => b.ratings[20] > 0)],
        ['Double ace', 'Clear both campaigns', 'pair', records.every(b => b.ratings[20] > 0)],
    ];
}

export function rating(game) {
    if (game.endless || game.rush || game.status !== 'won') return 0;
    return 1 + Number(game.stars >= 5) + Number(game.damage <= game.players.length * 2);
}

// On pause or app backgrounding we can keep the record without finishing the run.
export function saveEndless(log, game) {
    const record = log[game.mode].endless;
    record.score = Math.max(record.score, game.score);
    record.waves = Math.max(record.waves, game.totalWaves);
    record.bosses = Math.max(record.bosses, game.bosses);
}

export function saveRush(log, game) {
    if (game.practice) return;
    const record = log[game.mode].rush;
    record.score = Math.max(record.score, game.score);
    record.bosses = Math.max(record.bosses, game.bosses);
}

export function recordFlight(log, game) {
    const book = log[game.mode], level = game.level;
    if (game.rush) {
        saveRush(log, game);
        return [];
    }
    if (game.endless) {
        saveEndless(log, game);
        return [];
    }
    book.best[level] = Math.max(book.best[level] || 0, game.score);
    const earned = rating(game);
    if (!earned) return [];
    const before = allStars(log);
    book.ratings[level] = Math.max(book.ratings[level] || 0, earned);
    book.level = Math.min(level + 1, worlds.length * 4);
    book.unlocked = Math.max(book.unlocked, book.level);
    return rewards.filter(item => before < item.cost && item.cost <= allStars(log));
}
