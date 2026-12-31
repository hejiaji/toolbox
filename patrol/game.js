import { createGame, fitGame, missionCount, step, useSpecial as blast } from './engine.js';
import { controls, move } from './controls.js';
import { createScene, paintModes, paintBoss, paintPreview, paintEnemy } from './art.js';
import * as sound from './audio.js';
import { setupOffline } from './offline.js';
import { version } from './version.js';

import { worlds, worldFor, scenery, readLog, recordFlight, allStars, saveEndless, saveRush, rushLevels, equip, modes, catalog, maxPower, powerLabel } from './progress.js';
import { icon, button, pad, howTo, pauseMenu, missionPicker, endlessMenu, rushMenu, hangarMenu, summary, highScore } from './menus.js';
import { bosses } from './bosses.js';

const $ = selector => document.querySelector(selector);
$('#version').textContent = 'v' + version;
const home = $('#hangar'), sky = $('#sky'), canvas = $('#board'), panel = $('#panel');
const pilots = [$('.nolan'), $('.saiya')], hearts = $('.scorebox .lives');
const score = $('#score'), bolt = $('#bolt'), bossbar = $('#bossbar'), hints = $('#hints');
const bossTip = $('#boss-tip'), intro = $('#boss-intro');
const message = $('#callout'), mission = $('.mission span');
const names = ['Nolan', 'Saiya'];
const storage = 'ns-sky-patrol.1';
function loadProgress() {
    try {
        return readLog(JSON.parse(localStorage.getItem(storage)));
    } catch {
        return readLog();
    }
}
const log = loadProgress();
let unsaved = false;
function save() {
    $('#total span').textContent = allStars(log);
    try {
        localStorage.setItem(storage, JSON.stringify(log));
        unsaved = false;
    } catch {
        unsaved = true;
    }
}
$('#total span').textContent = allStars(log);

let game, renderer, state = 'menu', lastTime, endTime = 0, frameId, currentPanel;
const atMenu = () => state === 'menu' && !panel.open;
const checkOffline = setupOffline(atMenu, () => !unsaved);
panel.addEventListener('close', () => { if (atMenu()) checkOffline(); });
let mapMode = 'solo', fromPause = false;
let rewards, newBadge, previousBest, lastWave, lastLevel;
const joined = new Set();
const art = {}, loadingArt = {};
const bossSheets = ['planes', 'bosses', 'rivals', 'titans'];
function loadArt(key) {
    if (!loadingArt[key]) {
        const image = new Image();
        image.src = 'assets/' + key + '.png';
        loadingArt[key] = image.decode().then(() => {
            art[key] = image;
            return true;
        }, () => {
            delete loadingArt[key];
            return false;
        });
    }
    return loadingArt[key];
}

async function refreshPlanes() {
    if (!await loadArt('planes')) return;
    if ((log.gear.aircraft !== 'classic' || currentPanel === 'gear') && !await loadArt('fleet')) return;
    paintModes(art, log.gear);
    for (const canvas of panel.querySelectorAll('[data-ship]')) {
        paintPreview(canvas, art, { ...log.gear, aircraft: canvas.dataset.ship });
    }
}
async function refreshBosses() {
    const portraits = panel.querySelectorAll('[data-boss]');
    if (!portraits.length || !(await Promise.all(bossSheets.map(loadArt))).every(Boolean)) return;
    for (const canvas of portraits) {
        if (canvas.isConnected) paintBoss(canvas, art, Number(canvas.dataset.boss));
    }
}
async function refreshEnemies() {
    const portraits = panel.querySelectorAll('[data-enemy]');
    if (!portraits.length || !await loadArt('enemies')) return;
    for (const canvas of portraits) {
        if (canvas.isConnected) paintEnemy(canvas, art.enemies);
    }
}
refreshPlanes();
loadArt('galaxy');
loadArt('planets');

function audioUI() {
    for (const button of document.querySelectorAll('.sound')) {
        button.setAttribute('aria-label', log.muted ? 'Turn on sound' : 'Mute sound');
        button.innerHTML = icon(log.muted ? 'mute' : 'speaker');
    }
}
sound.mute(log.muted);
audioUI();
function notify(text) {
    message.classList.remove('flash');
    message.textContent = text;
    if (text) {
        void message.offsetWidth;
        message.classList.add('flash');
    }
}

function dialog(kind, title, content) {
    input.reset();
    currentPanel = kind;
    panel.dataset.view = kind;
    if (kind !== 'gear') delete panel.dataset.page;
    if (game) sound.scene('paused');
    panel.innerHTML = (kind === 'result' ? '' :
        '<button class="x" aria-label="Close" data-action="close">' + icon('close') + '</button>') +
        '<h2 id="heading">' + title + '</h2>' + content;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    audioUI();
    refreshBosses();
    refreshEnemies();
}
function dismiss() {
    if (panel.open) panel.close();
    currentPanel = null;
    lastTime = undefined;
    if (state === 'playing') sound.scene(game.boss ? 'boss' : game.mode);
}
function exit() {
    cancelAnimationFrame(frameId);
    input.reset();
    const closingPanel = panel.open;
    state = 'menu';
    dismiss();
    game = renderer = null;
    sky.hidden = true;
    home.hidden = false;
    sound.scene('menu');
    if (!closingPanel) checkOffline();
}
function pause() {
    if (!game || panel.open || state === 'ending' || state === 'loading') return;
    if ((game.endless || game.rush) && !game.practice && state === 'playing') {
        recordFlight(log, game);
        save();
    }
    dialog('pause', 'Paused', pauseMenu(game, log[game.mode]));
}

function missions(mode, index = Math.floor((log[mode].level - 1) / 4)) {
    if (currentPanel !== 'missions') fromPause = currentPanel === 'pause';
    mapMode = mode;
    dialog('missions', game ? modes[mode] : 'Missions', missionPicker(log, mode, index, !game));
}

// A separate flight shows the actual firing pattern. It has no audio or saves.
async function previewWeapon(weapon, power) {
    const view = $('#demo');
    const sheets = ['planes', 'galaxy', 'planets'];
    if (log.gear.aircraft !== 'classic') sheets.push('fleet');
    if (weapon === 'missiles' || (weapon === 'standard' && power === maxPower)) sheets.push('hazards');
    const ready = await Promise.all(sheets.map(loadArt));
    if (!view?.isConnected || !panel.open) return;
    if (!ready.every(Boolean)) {
        view.parentElement.querySelector('figcaption').textContent = 'Preview unavailable';
        return;
    }
    const demo = createGame('solo', 1, { ...log.gear, weapon });
    demo.players[0].power = power;
    fitGame(demo, 1);
    const scene = createScene(view, art, demo, 'galaxy');
    const row = demo.enemies.map(e => ({ ...e, speed: .09, fire: Infinity }));
    demo.pickups.length = 0;
    demo.bossAt = demo.interval = Infinity;
    let last = 0, waveAt = 0;
    function frame(now) {
        if (!view.isConnected || !panel.open) return;
        requestAnimationFrame(frame);
        if (now - last < 1000 / 30) return;
        const dt = Math.min(.06, (now - last) / 1000);
        last = now;
        if (demo.time >= waveAt) {
            demo.enemies = row.map(e => ({ ...e }));
            waveAt += 2.7;
        }
        demo.players[0].x = .5 + .265 * Math.sin(demo.time * 1.55);
        for (let remaining = dt; remaining > 0; remaining -= 1 / 60) step(demo, Math.min(remaining, 1 / 60));
        demo.pickups.length = demo.bullets.length = 0;
        for (const event of demo.events) if (event.type !== 'shoot') scene.burst({ ...event, points: 0 });
        demo.events.length = 0;
        scene.draw(demo, demo.time, dt, false);
    }
    requestAnimationFrame(frame);
}

function hangar(page, id = log.gear.weapon, power = 1) {
    const scroll = currentPanel === 'gear' && panel.dataset.page === page ? panel.scrollTop : 0;
    panel.dataset.page = page;
    dialog('gear', 'Hangar', hangarMenu(log, page, id, power));
    panel.scrollTop = scroll;
    if (page === 'weapons') previewWeapon(id, power);
    else if (page === 'gear') refreshPlanes();
}

function result() {
    const win = game.status === 'won', last = game.level === missionCount;
    const title = game.practice ? win ? 'Boss defeated!' : 'Try again!' : game.rush ? win ? 'Rush complete!' : 'Rush over!' :
        game.endless ? 'Flight complete!' : win ? last ? 'Sky champions!' : 'Mission complete!' : 'Try again!';
    dialog('result', title, summary(game, log[game.mode], rewards, last, game.score > previousBest, newBadge));
}
function finish() {
    state = 'ending';
    input.reset();
    newBadge = !game.rush && !game.endless && game.status === 'won' && !rushLevels(log).includes(game.level);
    rewards = recordFlight(log, game);
    save();
    endTime = .95;
    notify('');
    sound.scene('paused');
    sound.play(game.status === 'won' ? 'win' : 'lose');
}

const input = controls(canvas, () => !panel.open && (state === 'ready' || state === 'playing') ? game : null, i => {
    sound.unlock();
    if (state !== 'ready') return;
    if (!joined.has(i)) {
        joined.add(i);
        if (game.mode === 'duo') {
            hints.children[i].textContent = names[i] + ' ready!';
            hints.children[i].classList.add('joined');
            sound.play('tap');
        }
    }
    if (joined.size < game.players.length) return;
    state = 'playing';
    hints.hidden = true;
    if (game.mode === 'duo' && !log.linked) notify('Fly close for a team laser!');
    lastTime = undefined;
    sound.scene(game.mode);
    sound.play('start');
});

function resize() {
    if (!game) return;
    input.reset();
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2, 1920 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    fitGame(game, width / height);
    game.players.forEach((p, i) => move(game, i, 0, 0));
    renderer.draw(game, game.time, 0, state === 'ready');
}

async function begin(mode, level, levels, practice = false) {
    if (state === 'loading') return;
    cancelAnimationFrame(frameId);
    input.reset();
    state = 'loading';
    dismiss();
    const loading = $('#loading');
    const timer = setTimeout(() => { loading.hidden = false; }, 170);
    const routes = !level ? worlds : levels ? levels.map(worldFor) : [worldFor(level)];
    const needed = [...bossSheets, 'pilots', 'hazards', 'enemies', ...new Set(routes.map(w => scenery(w, mode)))];
    if (routes.includes(worlds[0])) needed.push('planets');
    if (log.gear.aircraft !== 'classic') needed.push('fleet');
    const success = (await Promise.all(needed.map(loadArt))).every(Boolean);
    clearTimeout(timer);
    loading.hidden = true;
    if (!success) {
        exit();
        dialog('error', 'Couldn’t load the planes', '<p>Check your connection and try again.</p>' +
            button('reload', 'retry', 'Reload game', 'primary'));
        return;
    }
    const duo = mode === 'duo';
    game = createGame(mode, level, log.gear, levels);
    game.practice = practice;
    mapMode = mode;
    renderer = createScene(canvas, art, game, scenery(worldFor(game.level), mode));
    previousBest = highScore(game, log[mode]);
    lastLevel = lastWave = -1;
    if (!game.endless && !game.rush) {
        log[mode].level = level;
        save();
    }
    joined.clear();
    home.hidden = true;
    sky.hidden = false;
    sky.className = mode;
    sky.setAttribute('aria-label', modes[mode] + (practice ? ' Practice' : game.rush ? ' Boss Rush' : game.endless ? ' Endless' : ''));
    hints.hidden = false;
    hints.innerHTML = (duo ? ['Drag left side', 'Drag right side'] : ['Drag to fly']).map(label =>
        '<div class="hint">' + icon('swipe') + label + '</div>').join('');
    notify('');
    sound.scene(mode);
    state = 'ready';
    resize();
    hud();
    frameId = requestAnimationFrame(tick);
}

function lives(el, hp) {
    if (el.dataset.hp === String(hp)) return;
    el.dataset.hp = hp;
    el.setAttribute('aria-label', hp + ' lives');
    el.innerHTML = Array.from({ length: 3 }, (_, i) =>
        '<svg class="' + (i >= hp ? 'empty' : '') + '"><use href="#heart"/></svg>').join('');
}
function hud() {
    if (lastWave !== game.totalWaves || lastLevel !== game.level) {
        lastWave = game.totalWaves;
        lastLevel = game.level;
        const stage = game.practice ? 'Practice' : game.rush ? 'Boss ' + (game.bosses + 1) + ' / ' + game.rushLevels.length :
            game.endless ? '∞ Wave ' + lastWave : 'Mission ' + game.level;
        mission.innerHTML = '<small>' + worldFor(game.level).name + '</small>' + stage;
        mission.parentElement.disabled = game.endless || game.rush;
        mission.parentElement.setAttribute('aria-label', game.rush ? 'Boss Rush · ' + stage :
            game.endless ? 'Endless wave ' + lastWave : 'Choose mission');
        if (game.endless && lastWave > 1) {
            saveEndless(log, game);
            save();
        }
    }
    const duo = game.mode === 'duo';
    if (score.textContent !== pad(game.score)) score.textContent = pad(game.score);
    if (!duo) {
        lives(hearts, game.players[0].hp);
        bolt.style.setProperty('--charged', Math.round(100 * game.charge) + '%');
        bolt.disabled = game.charge < 1 || state === 'ending';
    }
    pilots.forEach((pilot, i) => {
        const p = game.players[duo ? i : 0];
        const near = p.y > .725 && Math.abs(p.x - i) < .24 * Math.min(1, 1 / game.aspect);
        pilot.classList.toggle('dim', duo && near && p.hp > 0);
        pilot.classList.toggle('out', !p.hp);
        const name = pilot.querySelector('.name');
        const label = p.revive ? Math.ceil(p.revive) + 's' : names[i].toUpperCase();
        if (name.textContent !== label) name.textContent = label;
        if (duo) lives(pilot.querySelector('.lives'), p.hp);
        if (duo || i === 0) {
            const badge = pilot.querySelector('.power');
            const description = (duo ? names[i] + ' ' : '') + 'weapon power ' + p.power + ' of ' + maxPower;
            if (badge.getAttribute('aria-label') !== description) {
                badge.innerHTML = icon('arrows') + powerLabel(p.power);
                badge.setAttribute('aria-label', description);
                badge.classList.toggle('max', p.power === maxPower);
            }
        }
    });
    const boss = state === 'playing' && game.boss;
    bossbar.hidden = bossTip.hidden = !boss;
    intro.hidden = !boss || boss.age >= 1.8;
    sky.classList.toggle('boss', !!boss);
    sky.classList.toggle('enraged', !!boss?.enraged);
    if (boss) {
        bossbar.firstElementChild.style.transform = 'scaleX(' + boss.hp / boss.maxHp + ')';
        const hint = boss.hint || bosses[game.level - 1].hint;
        if (bossTip.lastElementChild.textContent !== hint) bossTip.lastElementChild.textContent = hint;
    }
}

const effects = { shoot: 'shot', hit: 'hit', kill: 'pop', break: 'pop', star: 'star', boost: 'boost', damage: 'damage',
    shield: 'shield', heart: 'revive', block: 'shield', special: 'special', revive: 'revive', boss: 'boss', team: 'special', clear: 'win', sector: 'start' };
function react() {
    for (const event of game.events) {
        renderer.burst(event);
        if (event.type === 'boss') {
            sound.scene('boss');
            intro.firstElementChild.textContent = game.practice ? 'PRACTICE' :
                game.rush ? 'BOSS RUSH · ' + (game.bosses + 1) + ' / ' + game.rushLevels.length :
                game.endless ? 'ENDLESS · BOSS ' + (game.bosses + 1) : 'MISSION ' + game.level + ' · BOSS';
            intro.lastElementChild.textContent = bosses[game.level - 1].name;
        }
        if (event.type === 'team') {
            notify('Team laser!');
            if (!game.practice && !log.linked) { log.linked = true; save(); }
        }
        if (event.type === 'rescue' && !game.practice && !log.rescued) { log.rescued = true; save(); }
        if (event.type === 'rage') notify('Power surge!');
        if (event.type === 'shield' && game.mode === 'duo' && !game.shieldTipShown) {
            game.shieldTipShown = true;
            notify('Shared shield!');
        }
        if (event.type === 'clear') {
            if (game.rush) {
                saveRush(log, game);
                save();
            }
            notify('Boss defeated!');
        }
        if (event.type === 'sector') {
            const world = worldFor(game.level);
            renderer = createScene(canvas, art, game, scenery(world, game.mode));
            sound.scene(game.mode);
            if (!game.rush) notify(world.name);
        }
        if (event.type === 'special') notify(game.mode === 'duo' ? 'Team blast!' : 'Lightning!');
        if (event.type === 'revive') notify(names[event.owner] + ' is back!');
        if (event.type === 'down' && game.status !== 'lost') notify('Catch a heart to rescue ' + names[event.owner] + '!');
        if (effects[event.type]) sound.play(effects[event.type]);
        if (['shield', 'boost', 'heart', 'star', 'revive'].includes(event.type)) {
            const pilot = pilots[event.owner];
            pilot.classList.remove('cheer');
            void pilot.offsetWidth;
            pilot.classList.add('cheer');
        }
    }
    game.events.length = 0;
}

function tick(now) {
    const dt = Math.min(.075, (now - (lastTime ?? now)) / 1000);
    lastTime = now;
    if (!panel.open) {
        if (state === 'playing') {
            for (let remaining = dt; remaining > 0; remaining -= 1 / 60) {
                const delta = Math.min(remaining, 1 / 60);
                input.tick(game, delta);
                step(game, delta);
            }
            react();
            if (game.status !== 'playing') finish();
            hud();
        }
        renderer.draw(game, now / 1000, dt, state === 'ready');
        if (state === 'ending' && (endTime -= dt) <= 0) result();
    }
    frameId = requestAnimationFrame(tick);
}

function special() {
    if (game?.mode !== 'solo' || panel.open) return;
    if (state === 'ready') {
        hints.hidden = true;
        state = 'playing';
        lastTime = undefined;
    }
    if (state === 'playing') blast(game);
}
function closePanel() {
    if (currentPanel === 'result') return exit();
    if (state === 'ending') return result();
    const returnToPause = currentPanel === 'missions' && fromPause;
    dismiss();
    if (returnToPause) pause();
}
panel.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
// A second finger can tap the blast while the first is still steering.
// A multi-touch gesture may never produce an ordinary click.
bolt.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || bolt.disabled) return;
    event.preventDefault();
    sound.unlock();
    special();
});
document.addEventListener('click', event => {
    const target = event.target.closest('button[data-action]');
    if (!target || target.disabled || state === 'loading') return;
    sound.unlock();
    const action = target.dataset.action;
    if (action !== 'sound' && action !== 'special') sound.play('tap');
    switch (action) {
        case 'sound':
            log.muted = !log.muted;
            sound.mute(log.muted);
            sound.unlock();
            sound.play('tap');
            audioUI();
            save();
            break;
        case 'guide': dialog('guide', 'How to play', howTo()); break;
        case 'endless':
            dialog('endless', 'Endless', endlessMenu(log));
            refreshPlanes();
            break;
        case 'survival': begin(target.dataset.id, 0); break;
        case 'rush': case 'practice': {
            const practice = Number(target.dataset.id) || 0;
            dialog('rush', practice ? 'Boss practice' : 'Boss Rush', rushMenu(log, practice));
            refreshPlanes();
            break;
        }
        case 'gauntlet': {
            const levels = rushLevels(log);
            const practice = Number(target.dataset.practice);
            if (levels.includes(practice)) begin(target.dataset.id, practice, [practice], true);
            else if (levels.length) begin(target.dataset.id, levels[0], levels);
            break;
        }
        case 'gear': hangar('weapons'); break;
        case 'rewards': {
            const weapon = rewards.find(reward => catalog.weapon.some(item => item.id === reward.id));
            if (weapon) hangar('weapons', weapon.id);
            else hangar('gear');
            break;
        }
        case 'inspect': hangar('weapons', target.dataset.id, Number(target.dataset.power)); break;
        case 'page': hangar(target.dataset.id); break;
        case 'equip':
            if (equip(log, target.dataset.type, target.dataset.id)) {
                save();
                sound.play('star');
                hangar(target.dataset.type === 'weapon' ? 'weapons' : 'gear');
            }
            break;
        case 'solo': case 'duo': begin(action, log[action].level); break;
        case 'pause': pause(); break;
        case 'home': exit(); break;
        case 'close': closePanel(); break;
        case 'missions': missions(game?.mode || mapMode); break;
        case 'route': missions(target.dataset.id); break;
        case 'world': missions(mapMode, Number(target.dataset.id)); break;
        case 'mission':
            if (Number(target.dataset.level) <= log[mapMode].unlocked) begin(mapMode, Number(target.dataset.level));
            break;
        case 'again': begin(game.mode, game.rush ? game.rushLevels[0] : game.endless ? 0 : game.level, game.rushLevels, game.practice); break;
        case 'next': begin(game.mode, game.level + 1); break;
        case 'special': special(); break;
        case 'reload': window.location.reload(); break;
        default: break;
    }
});
window.addEventListener('keydown', event => {
    if (panel.open || !game || event.repeat) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
        event.preventDefault();
        pause();
    }
    if (event.code === 'Space' && !event.target.closest('button')) {
        event.preventDefault();
        special();
    }
});
window.addEventListener('resize', resize);
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('pagehide', pause);
function blockZoom(event) {
    if (event.touches && event.touches.length < 2) return;
    if (event.type === 'wheel' && !event.ctrlKey) return;
    if (event.cancelable) event.preventDefault();
}
for (const name of ['gesturestart', 'gesturechange', 'gestureend', 'touchstart', 'touchmove', 'dblclick', 'wheel']) {
    document.addEventListener(name, blockZoom, { passive: false, capture: true });
}
