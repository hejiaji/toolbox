import { modes, worlds, worldFor, scenery, catalog, allStars, starSum, nextReward, badges, rating, rushLevels, maxPower, powerLabel } from './progress.js';
import { bosses } from './bosses.js';

export const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
export const button = (action, symbol, label, style = '') =>
    '<button class="' + style + '" data-action="' + action + '">' + icon(symbol) + label + '</button>';
export const pad = n => String(n).padStart(6, '0');
const ratingStars = count => '<div class="rating" aria-label="' + count + ' of 3 stars">' +
    [1, 2, 3].map(i => '<i class="' + (count >= i ? 'lit' : '') + '">' + icon('star') + '</i>').join('') + '</div>';
const tab = (action, id, selected, label) => '<button data-action="' + action + '" data-id="' + id +
    '" aria-pressed="' + (id === selected) + '">' + label + '</button>';
const portrait = level => '<canvas aria-hidden="true" width="320" height="180" data-boss="' + level + '"></canvas>';

const tactics = {
    dart: ['Dart', 'Dodge the red dive path once the crosshair appears.'],
    sniper: ['Sniper', 'Move off the pink line before the cannon fires.'],
    guard: ['Guard', 'Dodge the burst and fire while the blue shield is down.'],
    bomber: ['Bomber', 'Shoot the mines before they burst.'],
    splitter: ['Splitter', 'Expect two scouts when it breaks apart. A lightning blast clears both.'],
    carrier: ['Carrier', 'Take it down early to stop more scouts launching.'],
};
function enemyGuide(kinds) {
    return kinds.map(kind => {
        const [name, tip] = tactics[kind];
        return '<div class="instructions foe"><canvas aria-hidden="true" width="156" height="132" data-enemy="' +
            kind + '"></canvas><div><h3>' + name + '</h3><p>' + tip + '</p></div></div>';
    }).join('');
}

export function howTo() {
    const row = (id, title, body) => '<div class="instructions">' + icon(id) + '<div><h3>' + title +
        '</h3><p>' + body + '</p></div></div>';
    return row('swipe', 'Drag to fly', 'Drag anywhere to steer. Your plane fires automatically. Dodge pink shots and striped lanes.') +
        row('pair', 'Twin Jets', 'Nolan flies on the left and Saiya on the right. Touch both sides to start. Fly close to charge a team laser!') +
        row('heart', 'Help each other', 'Shields protect both jets. After a hit, your jet returns to your starting spot with two seconds of protection. Grab a heart to rescue a fallen teammate.') +
        row('bossMark', 'Boss battles', 'Aim for the gold rings. Dodge when a pink crosshair appears. Follow the hint at the bottom or pause for a closer look. Win a badge to add that boss to Boss Rush.') +
        row('zap', 'Lightning blast', 'Stars charge the bolt. Tap it in Solo Patrol. Twin Jets fires it automatically.') +
        row('arrows', 'Power up', 'Catch orange arrows to upgrade your own jet up to MAX. Power lasts the whole flight. An unshielded hit drops you one level.') +
        row('triple', 'Weapons', 'Mission stars unlock eight weapon types in the Hangar. Pick one for both pilots. Each new flight starts at level 1.') +
        row('star', 'Earn three stars', 'Win for one star. Collect 5 stars for another. Take at most 2 hits solo or 4 as a team for the third. Equip rewards in the Hangar.') +
        '<h3 class="foe-heading">Enemy guide</h3>' + enemyGuide(Object.keys(tactics)) +
        '<p class="keys">WASD for Nolan · Arrows for Saiya · Space for solo blast · P to pause</p>' +
        button('close', 'play', 'Got it!', 'primary');
}

export function missionPicker(log, mode, index, switchMode) {
    const book = log[mode], world = worlds[index];
    const tabs = switchMode ? '<div class="tabs">' + Object.entries(modes).map(([key, label]) =>
        tab('route', key, mode, icon(key === 'solo' ? 'single' : 'pair') + label)).join('') + '</div>' : '';
    const map = worlds.map((item, i) =>
        '<button class="' + scenery(item, mode) + '" data-action="world" data-id="' + i +
        '" aria-label="World ' + (i + 1) + ' ' + item.name + '" aria-pressed="' + (i === index) + '">' +
        (i + 1) + (book.unlocked < 4 * i + 1 ? icon('lock') : '') + '</button>').join('');
    const flights = world.stops.map((label, i) => {
        const level = index * 4 + i + 1;
        const locked = level > book.unlocked;
        return '<button class="' + scenery(world, mode) + '" data-action="mission" data-level="' + level +
            '" aria-current="' + (book.level === level) + '"' + (locked ? ' disabled' : '') + '>' +
            '<span class="stop"><b>' + level + '</b>' + label + '</span>' + ratingStars(book.ratings[level] || 0) +
            '<small>' + (locked ? icon('lock') + 'Locked' : icon('cup') + pad(book.best[level] || 0)) + '</small></button>';
    }).join('');
    return tabs + '<div class="world-list">' + map + '</div>' +
        '<h3 class="destination">' + world.name + '</h3><p class="hazard-tip">' + world.hint + '</p>' +
        '<div class="flight-log">' + flights + '</div>' +
        '<p class="tip">' + (book.unlocked <= index * 4 ? 'Clear Mission ' + index * 4 + ' to unlock this world.' :
            'Win · Collect 5 stars · Take at most ' + (mode === 'solo' ? 2 : 4) + ' hits') + '</p>';
}

function launchCards(log, rush, practice = 0) {
    return '<div class="endless-cards">' + Object.entries(modes).map(([mode, title]) => {
        const best = rush ? log[mode].rush : log[mode].endless;
        const progress = rush ? 'Bosses ' + best.bosses : 'Wave ' + best.waves;
        const detail = practice ? 'Practice only' : 'Best ' + pad(best.score) + ' · ' + progress;
        return '<button class="launch ' + mode + '" data-action="' + (rush ? 'gauntlet' : 'survival') +
            '" data-id="' + mode + '"' + (practice ? ' data-practice="' + practice + '"' : '') +
            '><canvas class="mode-icon" width="288" height="245" data-icon="' + mode + '"></canvas>' +
            '<span><small>' + (mode === 'solo' ? '1 PLAYER' : '2 PLAYERS') + '</small>' + title +
            '<em>' + detail + '</em></span>' + icon('play') + '</button>';
    }).join('') + '</div>';
}

export function endlessMenu(log) {
    return '<p>A new boss every four waves. Face all ' + bosses.length + ' in random order before they shuffle again!</p>' +
        launchCards(log, false);
}

function bossBadges(log, practice) {
    const earned = rushLevels(log);
    return '<h3 class="badge-title">Boss badges <span>' + earned.length + ' / ' + bosses.length + '</span></h3>' +
        '<div class="boss-badges">' + bosses.map(({ name }, i) => {
            const won = earned.includes(i + 1);
            const face = '<span class="medal">' + portrait(i + 1) + '<i role="img" aria-label="' +
                (won ? 'Earned' : 'Locked') + '">' + icon(won ? 'check' : 'lock') + '</i></span>' +
                '<span class="boss-label">' + name + '</span>';
            if (!won || practice === undefined) return '<div class="' + (won ? 'won' : '') + '">' + face + '</div>';
            const selected = practice === i + 1;
            return '<button class="won" data-action="practice" data-id="' + (selected ? 0 : i + 1) +
                '" aria-label="Practice ' + name + '" aria-pressed="' + selected + '">' + face + '</button>';
        }).join('') + '</div>';
}

export function rushMenu(log, practice = 0) {
    const count = rushLevels(log).length;
    if (!count) return '<p>Win a mission in Solo Patrol or Twin Jets to unlock Boss Rush for both modes.</p>' +
        button('missions', 'map', 'Choose a mission', 'primary') + bossBadges(log);
    const boss = bosses[practice - 1];
    const description = boss ? '<h3>' + boss.name + '</h3><p>' + boss.hint + '</p>' +
        button('rush', 'bossMark', 'Back to all bosses', 'all-bosses') :
        '<p>' + (count === 1 ? 'Replay your first boss. Clear more missions to add bosses.' :
            'Face all ' + count + ' bosses in a row. Get a heart after each win.') + ' Faster wins score more.</p>';
    return description + launchCards(log, true, practice) + '<p class="tip">Tap a badge to practice one fight.</p>' +
        bossBadges(log, practice);
}

const starsNeeded = count => count + (count === 1 ? ' star' : ' stars');
function earnings(log) {
    const total = allStars(log), next = nextReward(log);
    return '<div class="earnings"><b>' + icon('star') + total + '</b>' +
        (next ? 'Next · ' + next.name + ' at ' + starsNeeded(next.cost) : 'All gear unlocked!') + '</div>';
}

function equipment(log) {
    const total = allStars(log);
    const rows = ['aircraft', 'skin'].map(type => {
        const options = catalog[type].map(item => {
            const locked = total < item.cost, selected = item.id === log.gear[type];
            const picture = type === 'aircraft' ? '<canvas width="270" height="224" data-ship="' + item.id + '"></canvas>' :
                '<i class="paint ' + item.id + '"></i>';
            return '<button data-action="equip" data-type="' + type + '" data-id="' + item.id +
                '" aria-pressed="' + selected + '"' + (locked ? ' disabled' : '') + '>' + picture + item.name +
                (locked ? '<small>' + icon('lock') + item.cost + icon('star') + '</small>' :
                    selected ? '<strong>' + icon('check') + '</strong>' : '') + '</button>';
        }).join('');
        return '<fieldset class="equipment ' + type + '"><legend>' +
            (type === 'aircraft' ? 'Aircraft' : 'Paint') + '</legend>' + options + '</fieldset>';
    }).join('');
    return earnings(log) + rows + '<p class="tip">Tap to equip for both modes. You keep your stars.</p>';
}

function weapons(log, id, preview) {
    const weapon = catalog.weapon.find(item => item.id === id);
    const total = allStars(log);
    const levels = weapon.perks.map((perk, i) => {
        const power = i + 1;
        return '<button data-action="inspect" data-id="' + id + '" data-power="' + power +
            '" aria-label="Preview ' + powerLabel(power) + ', ' + perk + '" aria-pressed="' + (power === preview) + '">' +
            (power === maxPower ? 'MAX' : power) + '</button>';
    }).join('');
    const cards = catalog.weapon.map(item => {
        const owned = total >= item.cost;
        const picked = item.id === log.gear.weapon;
        const badge = owned ? (picked ? 'Equipped' : 'Ready') : icon('lock') + ' ' + item.cost + icon('star');
        return '<button data-action="inspect" data-id="' + item.id + '" data-power="' + preview +
            '" aria-pressed="' + (item.id === id) + '" aria-label="' + item.name +
            (owned ? '' : ', unlock at ' + starsNeeded(item.cost)) + (picked ? ', equipped' : '') + '">' +
            (picked ? '<strong>' + icon('check') + '</strong>' : '') +
            '<span class="weapon-pic ' + item.id + '">' + (item.id === 'missiles' ? '' : icon(item.id)) + '</span>' +
            item.name + '<small class="' + (owned ? 'earned' : '') + '">' + badge + '</small></button>';
    }).join('');
    const needed = weapon.cost - total;
    const action = needed > 0 ? '<div class="locked-weapon">' + icon('lock') + 'Earn ' + needed +
        ' more ' + (needed === 1 ? 'star' : 'stars') + ' to unlock ' + weapon.name + '</div>' : log.gear.weapon === id ?
        button('close', 'check', weapon.name + ' equipped · Done', 'primary equipped') :
        '<button class="primary" data-action="equip" data-type="weapon" data-id="' + id + '">' +
        icon('check') + 'Equip ' + weapon.name + '</button>';
    return earnings(log) + '<div class="range"><figure><canvas id="demo" width="340" height="340" aria-hidden="true"></canvas>' +
        '<figcaption>Preview · ' + powerLabel(preview) + '</figcaption></figure><div><h3>' + weapon.name + '</h3>' +
        '<div class="perk">' + weapon.perks[preview - 1] + '</div><div class="levels">' + levels + '</div>' +
        '</div></div><div class="weapons">' + cards + '</div>' + action +
        '<p class="tip">Tap a level to preview it. Every flight starts at Lv 1.<br>Catch orange arrows to power up. An unshielded hit costs one level.</p>';
}

function records(log) {
    return '<div class="records">' + Object.entries(modes).map(([mode, title]) => {
        const book = log[mode];
        const score = Object.values(book.best).reduce((a, b) => a + b, 0);
        return '<section><h3>' + title + '</h3><b>' + icon('star') + starSum(book) + ' / 60</b>' +
            '<p>Mission bests · ' + pad(score) + '</p><p>Endless · ' + pad(book.endless.score) +
            '</p><p>Wave ' + book.endless.waves + ' · Bosses ' + book.endless.bosses + '</p>' +
            '<p>Boss Rush · ' + pad(book.rush.score) + '</p><p>Bosses beaten · ' + book.rush.bosses + '</p></section>';
    }).join('') + '</div><div class="badges">' + badges(log).map(([title, rule, symbol, unlocked]) =>
        '<div class="' + (unlocked ? 'earned' : '') + '">' + icon(unlocked ? symbol : 'lock') +
        '<span>' + title + '<small>' + rule + '</small></span></div>').join('') + '</div>' + bossBadges(log);
}

export function hangarMenu(log, page, id, preview) {
    return '<div class="tabs">' + tab('page', 'weapons', page, icon('triple') + 'Weapons') +
        tab('page', 'gear', page, icon('hangarIcon') + 'Gear') +
        tab('page', 'records', page, icon('cup') + 'Flight log') + '</div>' +
        (page === 'weapons' ? weapons(log, id, preview) :
            (page === 'gear' ? equipment(log) : records(log)) + button('close', 'check', 'Done', 'primary'));
}

function objectives(game) {
    if (game.endless || game.rush) return '';
    const limit = game.players.length * 2;
    const goal = (met, text) => '<span' + (met ? ' class="met">' + icon('check') : '>') + text + '</span>';
    return '<div class="goals">' + goal(game.stars >= 5, 'Stars ' + game.stars + ' · Need 5') +
        goal(game.damage <= limit, 'Hits ' + game.damage + ' · Max ' + limit) + '</div>';
}

export function pauseMenu(game, book) {
    const wave = game.boss ? 'Boss' : 'Wave ' + (game.endless ? game.totalWaves : game.wave + ' of ' + game.waves);
    const world = worldFor(game.level);
    const place = game.endless ? 'Endless · ' + world.name : world.stops[(game.level - 1) % 4] + ' · Mission ' + game.level;
    const stage = game.practice ? 'Boss practice' : game.rush ?
        'Boss Rush · ' + game.bosses + ' of ' + game.rushLevels.length + ' defeated' : place + ' · ' + wave;
    const boss = bosses[game.level - 1];
    const tip = game.intermission ? '<p>Boss defeated!</p>' :
        '<h3 class="boss-name">' + boss.name + '</h3><p>' + (game.boss?.hint || boss.hint) + '</p>';
    const record = game.practice ? '' : '<div class="record">' + icon('cup') + 'Best ' + pad(highScore(game, book)) + '</div>';
    const weapon = catalog.weapon.find(item => item.id === game.loadout.weapon);
    const levels = game.players.map((p, i) => (game.mode === 'solo' ? '' : (i ? 'Saiya ' : 'Nolan ')) + powerLabel(p.power));
    const threats = Object.keys(tactics).filter(kind => game.enemies.some(e => e.kind === kind && e.y > 0 && e.y < 1));
    return '<p>' + stage + '</p><p class="tip">' + weapon.name + ' · ' + levels.join(' · ') + '</p>' + record +
        objectives(game) + (game.boss || game.rush ? tip : threats.length ? enemyGuide(threats) : '<p class="tip">' + world.hint + '</p>') +
        button('close', 'play', 'Resume', 'primary') + '<div id="actions">' + button('home', 'home', 'Home') +
        (game.endless || game.rush ? button('again', 'retry', 'Restart') : button('missions', 'map', 'Missions')) +
        button('sound', 'speaker', '', 'sound') + '</div>';
}

export function highScore(game, book) {
    if (game.rush) return book.rush.score;
    if (game.endless) return book.endless.score;
    return book.best[game.level] || 0;
}

export function summary(game, book, rewards, last, newRecord, newBadge) {
    if (game.practice) {
        const boss = bosses[game.level - 1];
        return portrait(game.level) + '<h3>' + boss.name + '</h3><p>' + boss.hint + '</p>' +
            button('again', 'retry', 'Practice again', 'primary') + '<div id="actions">' +
            button('home', 'home', 'Home') + button('rush', 'bossMark', 'Boss Rush') + '</div>';
    }
    const win = game.status === 'won', endless = game.endless;
    const top = game.rush ? 'Boss Rush · ' + game.bosses + ' of ' + game.rushLevels.length + ' defeated' :
        endless ? 'Wave ' + game.totalWaves + ' · ' + game.bosses + (game.bosses === 1 ? ' boss' : ' bosses') :
        'Mission ' + game.level + ' · ' + worldFor(game.level).name;
    const next = win && !last && !game.rush;
    const earned = rating(game);
    const stars = earned ? ratingStars(earned) + objectives(game) : '';
    const again = button('again', 'retry', game.rush ? 'Run again' : endless || win ? 'Fly again' : 'Retry mission', 'primary');
    const badge = newBadge ? '<button class="new-badge" data-action="rush">' + portrait(game.level) +
        '<span><small>NEW BOSS BADGE</small>' + bosses[game.level - 1].name + '</span>' + icon('bossMark') + '</button>' : '';
    return '<p>' + top + '</p>' + stars +
        '<div class="score-big">' + pad(game.score) + '</div><p>' +
        (newRecord ? 'New record!' : 'Best ' + pad(highScore(game, book))) + '</p>' + badge +
        (rewards.length ? button('rewards', 'star', 'Unlocked ' + rewards.map(r => r.name).join(' + '), 'reward') : '') +
        (next ? button('next', 'play', 'Mission ' + (game.level + 1), 'primary') : again) +
        '<div id="actions">' + button('home', 'home', 'Home') +
        (game.rush ? button('rush', 'bossMark', 'Boss Rush') :
            endless ? button('endless', 'infinity', 'Endless') : button('missions', 'map', 'Missions')) +
        (next ? button('again', 'retry', 'Replay') : '') + '</div>';
}
