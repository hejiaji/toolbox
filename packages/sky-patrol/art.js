import { drawBoss } from './boss-art.js';
import { drawBeams, drawHazards, drawMissile } from './effects.js';
import { powerLabel } from './progress.js';
export { paintBoss } from './boss-art.js';

// Rectangles in the shared transparent aircraft sheets. Nose is up for players.
const cells = {
    prop: [74, 26, 596, 385], red: [711, 43, 431, 308],
    blue: [45, 434, 384, 291], drone: [466, 462, 322, 250],
    amber: [819, 436, 393, 288],
    falcon: [14, 83, 599, 502], falcon2: [634, 83, 599, 502],
    comet: [14, 685, 607, 443], comet2: [633, 685, 612, 443],
    dart: [56, 97, 384, 356], sniper: [542, 54, 451, 412],
    bomber: [1008, 106, 528, 321], guard: [5, 560, 491, 402],
    splitter: [515, 606, 496, 316], carrier: [1012, 554, 524, 408],
};

export function sprite(ctx, art, name, x, y, width, height) {
    const cell = cells[name];
    height ||= width * cell[3] / cell[2];
    ctx.drawImage(art, ...cell, x - width / 2, y - height / 2, width, height);
}

export function paintEnemy(canvas, sheet) {
    const { width, height } = canvas;
    const kind = canvas.dataset.enemy;
    const [, , w, h] = cells[kind];
    sprite(canvas.getContext('2d'), sheet, kind, width / 2, height / 2, Math.min(width, height * w / h));
}

// Paint only the colored panels, preserving the canopy, reflections and trim.
// The two pilots use complementary colors even when wearing the same skin.
const liveries = {
    mint: [[0, .98, .65], [.59, .25, 1]],
    rose: [[1, .08, .49], [.19, .67, 1]],
    gold: [[1, .69, .03], [1, .04, .14]],
};

function aircraft(art, gear, duo, index) {
    const classic = gear.aircraft === 'classic';
    const id = classic ? (duo ? index ? 'amber' : 'blue' : 'prop') : gear.aircraft + (index ? '2' : '');
    const [, , width, height] = cells[id];
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    const ctx = image.getContext('2d');
    sprite(ctx, classic ? art.planes : art.fleet, id, width / 2, height / 2, width);
    const tint = liveries[gear.skin]?.[index];
    if (tint) {
        const pixels = ctx.getImageData(0, 0, width, height);
        const p = pixels.data;
        for (let j = 0; j < p.length; j += 4) {
            const r = p[j], g = p[j + 1], b = p[j + 2];
            if (index ? r <= b + 24 || g > .82 * r : b <= r + 24 || g > .83 * b) continue;
            const shade = Math.min(r, g, b), range = Math.max(r, g, b) - shade;
            for (let k = 0; k < 3; k++) p[j + k] = shade + range * tint[k];
        }
        ctx.putImageData(pixels, 0, 0);
    }
    return image;
}

function placeShip(ctx, image, x, y, width) {
    const height = width * image.height / image.width;
    ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
}

export function paintPreview(canvas, art, gear) {
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    placeShip(ctx, aircraft(art, gear, false, 0), width / 2, height / 2, width * .96);
}

export function paintModes(art, gear) {
    for (const canvas of document.querySelectorAll('.mode-icon')) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.translate(139, 120);
        ctx.rotate(.46);
        if (canvas.dataset.icon === 'solo') {
            placeShip(ctx, aircraft(art, gear, false, 0), 0, 0, 248);
        } else {
            placeShip(ctx, aircraft(art, gear, true, 0), -47, -27, 155);
            placeShip(ctx, aircraft(art, gear, true, 1), 52, 36, 148);
        }
        ctx.restore();
    }
}

const tau = Math.PI * 2;
const white = '#ffffff';
const blue = '#36dfff';
const orange = '#ffae21';
function circle(c, x, y, radius, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, radius, 0, tau);
    c.fill();
}

function ring(c, x, y, r, color, thickness, fraction = 1) {
    c.lineWidth = thickness;
    c.strokeStyle = color;
    c.beginPath();
    c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + fraction * tau);
    c.stroke();
}

function glow(c, x, y, radius, color) {
    const light = c.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = light;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// Blend the last strip of each environment into the next copy. All buildings
// and the little lighthouse remain upright on every loop.
function landscape(image) {
    const tile = document.createElement('canvas');
    const w = tile.width = image.width;
    const h = tile.height = image.height;
    const c = tile.getContext('2d');
    c.drawImage(image, 0, 0);
    const fade = c.createLinearGradient(0, 0, 0, h * .1);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(1, '#000');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
    return tile;
}

function drawSky(c, tile, t, w, h, duo) {
    const height = Math.max(h, w * (duo ? .66 : 1.03));
    const period = height * .9;
    const base = (t * Math.min(w, h) * (duo ? .042 : .061)) % period;
    for (let y = base - period * 2; y < h; y += period) c.drawImage(tile, 0, y, w, height);
    const u = Math.min(w, h);
    for (let i = 0; i < 31; i++) {
        const x = w * (.04 + .92 * ((.618 * i) % 1));
        const y = (h * i * .239 + t * u * (.07 + (i % 4) * .029)) % h;
        const size = Math.max(0, Math.sin(t * 2 + i * 13.67)) ** 4 * u * .006;
        if (size < .5) continue;
        c.fillStyle = '#ffffffa0';
        c.fillRect(x - size, y, size * 2, 1.2);
        c.fillRect(x, y - size, 1.2, size * 2);
    }
}

// A slow orbit behind the much faster foreground stars and ships.
function drawOrbit(c, sheet, level, t, w, h) {
    const unit = Math.min(w, h), frame = sheet.width / 2;
    const index = level - 1;
    const size = unit * .32;
    const inset = unit * (.162 + .008 * Math.sin(t * .13));
    const x = index % 2 ? inset : w - inset;
    const y = h * (.636 - .28 * Math.sin(t * .048));
    c.save();
    c.translate(x, y);
    c.globalAlpha = .77;
    c.drawImage(sheet, index % 2 * frame, Math.floor(index / 2) * frame, frame, frame,
        -size / 2, -size / 2, size, size);
    c.restore();
}

function star(c) {
    const points = Array.from({ length: 10 }, (_, i) => {
        const a = i * Math.PI / 5, r = i % 2 ? .56 : 1;
        return [Math.sin(a) * r, -Math.cos(a) * r];
    });
    c.lineJoin = 'round';
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    c.closePath();
    c.strokeStyle = '#af5214';
    c.lineWidth = .19;
    c.stroke();
    c.strokeStyle = '#ffe761';
    c.lineWidth = .12;
    c.stroke();
    for (let i = 0; i < 10; i++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(...points[i]);
        c.lineTo(...points[(i + 1) % 10]);
        c.fillStyle = ['#ffa318', '#ffed57', '#ffbb0b', '#ff851b', '#ffd71a',
            '#ffaf0d', '#ffec3a', '#ffb926', '#fffd95', '#fff890'][i];
        c.fill();
    }
    circle(c, -.09, -.42, .08, white);
}

const icons = {
    heart: new Path2D('M0 .61C-1.29 -.21 -.42 -.96 0 -.4C.42 -.96 1.29 -.21 0 .61Z'),
    shield: new Path2D('M0 -.62Q.25 -.4 .51 -.37Q.5 .37 0 .61Q-.5 .37 -.51 -.37Q-.25 -.4 0 -.62Z'),
    boost: new Path2D('M-.6 .22V-.08L0 -.64L.6 -.08V.22L0 -.22ZM-.52 .65V.38L0 -.06L.52 .38V.65L0 .32Z'),
};
const colors = { star: '#ffc51a', heart: '#ff375a', shield: '#09d3ff', boost: '#ff8f12' };

function bonus(c, kind, x, y, size, t) {
    const color = colors[kind];
    glow(c, x, y, size * 1.66, color + 'bb');
    c.save();
    c.translate(x, y);
    const r = size * (.98 + .045 * Math.sin(t * 5 + x));
    c.scale(r, r);
    if (kind === 'star') {
        c.rotate(.13 * Math.sin(t * 4 + x));
        star(c);
    } else {
        circle(c, 0, 0, .95, '#07295ebb');
        circle(c, 0, 0, .88, color + 'a0');
        ring(c, 0, 0, .93, white, .069);
        ring(c, 0, 0, .8, color, .07);
        c.fillStyle = kind === 'boost' ? white : color;
        c.strokeStyle = white;
        c.lineWidth = .085;
        c.fill(icons[kind]);
        if (kind !== 'boost') c.stroke(icons[kind]);
        circle(c, -.44, -.55, .107, '#fffa');
    }
    c.restore();
}

// The warning and the attack use the same frozen point, even if the jet moves.
function drawLock(c, e, lock, w, h, u) {
    const origin = lock.part || e;
    const x = lock.x * w, y = lock.y * h;
    const time = lock.left / lock.duration;
    const tint = e.kind === 'dart' ? '#ff552c' : '#ff319c';
    const r = (.045 + .035 * time) * u;
    c.save();
    c.beginPath();
    c.moveTo(origin.x * w, origin.y * h);
    c.lineTo(x, y);
    c.lineWidth = u * .009;
    c.strokeStyle = '#3509308c';
    c.stroke();
    c.setLineDash([.025 * u, .017 * u]);
    c.lineDashOffset = time * .3 * u;
    c.lineWidth = u * .005;
    c.strokeStyle = time < .28 ? '#fff68e' : tint;
    c.stroke();
    c.setLineDash([]);
    c.translate(x, y);
    ring(c, 0, 0, r, '#47082a', .012 * u);
    ring(c, 0, 0, r, tint, .007 * u);
    ring(c, 0, 0, r, '#fff59b', .006 * u, 1 - time);
    for (let i = 0; i < 4; i++) {
        c.rotate(tau / 4);
        c.fillStyle = '#630b21';
        c.fillRect(-.007 * u, r * .59, .014 * u, r * .75);
        c.fillStyle = '#fff';
        c.fillRect(-.003 * u, r * .65, .006 * u, r * .63);
    }
    c.restore();
}

function enemy(c, art, e, x, y, w, h, drones, t) {
    c.save();
    c.translate(x, y);
    c.rotate(e.tilt);
    const special = cells[e.kind];
    const kind = special ? e.kind : (e.kind === 'ace') !== drones ? 'drone' : 'red';
    if (e.kind === 'tank' || e.kind === 'carrier') {
        glow(c, 0, 0, .68 * w, '#ff561c');
        ring(c, 0, 0, h * .61, '#ffd766', w * .024, e.hp / e.maxHp);
    }
    sprite(c, special ? art.enemies : art.planes, kind, 0, 0, w, h);
    if (e.guarded) {
        circle(c, 0, 0, .56 * w, '#16f8ff44');
        ring(c, 0, 0, .56 * w, '#00eaff', w * .05);
        ring(c, 0, 0, .56 * w, '#f0ffff', w * .025, e.guardLeft);
    }
    if (e.lock) glow(c, 0, h * .38, w * (.36 - .21 * e.lock.left / e.lock.duration), '#fff48d');
    if (e.dive) {
        c.rotate(Math.PI);
        for (const side of [-1, 1]) jetstream(c, w * side * .11, h * .3, w * .73, '#ff4a21', t, true);
    }
    if (e.flash > 0) glow(c, 0, 0, w * .6, white);
    c.restore();
}

function jetstream(c, x, y, size, tint, t, jet) {
    const length = size * (jet ? .9 + Math.sin(t * 44) * .055 : 1.15);
    const trail = c.createLinearGradient(x, y, x, y + length);
    trail.addColorStop(0, white);
    trail.addColorStop(.26, jet ? tint : '#ffffffb0');
    trail.addColorStop(1, tint + '00');
    c.fillStyle = trail;
    const r = size * (jet ? .054 : .025);
    c.beginPath();
    c.moveTo(x - r, y);
    c.lineTo(x - r * (jet ? .12 : 1.7), y + length);
    c.lineTo(x + r * (jet ? .12 : 1.7), y + length);
    c.lineTo(x + r, y);
    c.fill();
    if (jet) {
        glow(c, x, y + size * .09, size * .15, tint);
        c.fillStyle = white;
        c.beginPath();
        c.moveTo(x - r * .48, y);
        c.lineTo(x, y + length * .38);
        c.lineTo(x + r * .48, y);
        c.fill();
    }
}

function plane(c, ship, p, i, duo, model, t, w, h, u) {
    if (!p.hp) return;
    const pw = u * (duo ? .18 : .28), x = w * p.x, y = h * p.y + Math.sin(t * 4) * .003 * u;
    c.save();
    c.translate(x, y);
    if (p.shield > 0) {
        const r = pw * (.54 + Math.sin(t * 6) * .015);
        circle(c, 0, 0, r, '#31fcff2a');
        ring(c, 0, 0, r, '#dfffffff', .004 * u);
        ring(c, 0, 0, r + .006 * u, '#43eaff', .007 * u, p.shield / 6);
    }
    if (p.invuln > 0) c.globalAlpha = .64 + .33 * Math.sin(t * 34);
    c.rotate(p.bank || 0);
    c.scale(1 - Math.abs(p.bank || 0) * .49, 1);
    const prop = !duo && model === 'classic';
    const offset = prop ? .206 : model === 'classic' ? .153 : .108;
    const exhaust = prop ? .03 : model === 'falcon' ? .24 : .31;
    for (const side of [-1, 1]) {
        jetstream(c, pw * side * offset, pw * exhaust, pw, i ? orange : blue, t, !prop);
    }
    placeShip(c, ship, 0, 0, pw);
    if (prop) {
        // Blades turn in the plane perpendicular to the direction of travel.
        for (const side of [-1, 1]) {
            c.beginPath();
            c.ellipse(pw * side * .201, -pw * .25, .13 * pw * Math.abs(Math.cos(t * 40)), .01 * pw, 0, 0, tau);
            c.fillStyle = '#f9fcff9a';
            c.fill();
        }
    }
    if (p.power > 1) {
        for (const side of [-1, 1]) glow(c, pw * .36 * side, 0, pw * (.07 + .015 * p.power), '#fff976');
    }
    c.restore();
}

function escorts(c, art, p, i, w, h, u, t) {
    const size = .081 * u, color = i ? '#ffac43' : '#34faff';
    for (const drone of p.drones) {
        const x = drone.x * w, y = drone.y * h;
        glow(c, x, y, size * .73, color);
        jetstream(c, x, y + size * .25, size, color, t, true);
        sprite(c, art.planes, i ? 'amber' : 'blue', x, y, size);
    }
}

const shotColors = { ricochet: '#b690ff', drone: '#45ffbf', pierce: '#51eaff' };
function drawShot(c, shot, u, w, h, duo) {
    const color = shotColors[shot.kind] || (duo && !shot.owner ? '#1dbfff' : '#ffac13');
    c.save();
    c.translate(shot.x * w, shot.y * h);
    c.rotate(Math.atan2(shot.vx * w, -shot.vy * h));
    if (shot.kind === 'nova') {
        glow(c, 0, 0, .074 * u, '#ff672b');
        ring(c, 0, 0, .033 * u, '#ff8035', .008 * u);
        circle(c, 0, 0, .027 * u, '#ffe25a');
        circle(c, 0, -.005 * u, .017 * u, white);
        c.restore();
        return;
    }
    if (shot.kind === 'ricochet') {
        const size = shot.vx ? .012 * u : .018 * u;
        c.scale(size, size);
        c.rotate(Math.PI / 4);
        c.fillStyle = '#6434df';
        c.fillRect(-1, -1, 2, 2);
        c.strokeStyle = '#d8bdff';
        c.lineWidth = .36;
        c.strokeRect(-1, -1, 2, 2);
        c.fillStyle = white;
        c.fillRect(-.5, -.5, 1, 1);
        c.restore();
        return;
    }
    if (shot.kind === 'pierce') c.scale(1.16, 1.65);
    if (shot.kind === 'drone') c.scale(.9, .78);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -.013 * u);
    c.lineTo(0, .013 * u);
    for (const [size, shade] of [[.022, color + '42'], [.013, color], [.007, '#ffffe2']]) {
        c.strokeStyle = shade;
        c.lineWidth = u * size;
        c.stroke();
    }
    c.restore();
}

// One compact effects list per flight. The simulation owns all hit testing.
export function createScene(canvas, art, game, sky) {
    const tile = landscape(art[sky]);
    const space = sky === 'galaxy';
    const duo = game.mode === 'duo';
    const ships = game.players.map((p, i) => aircraft(art, game.loadout, duo, i));
    const c = canvas.getContext('2d', { alpha: false });
    const bursts = [];
    let lightning = 0;

    function burst(event) {
        if (event.type === 'special') lightning = .54;
        if (event.type === 'power') bursts.push({ ...event, life: 1, age: 0 });
        if (event.type === 'nova') bursts.push({ ...event, life: .31, age: 0 });
        if (['kill', 'damage', 'star', 'hit', 'break', 'won', 'boost', 'shield', 'heart', 'revive', 'block', 'clear', 'shatter'].includes(event.type)) {
            const big = event.type === 'won' || event.type === 'break' || event.type === 'clear';
            const life = big ? 1 : event.type === 'hit' ? .18 : .54;
            bursts.push({ ...event, big, life, age: 0, seed: Math.random() * tau });
        }
    }
    function drawEffects(dt, w, h, u) {
        if (lightning > 0) {
            lightning = Math.max(0, lightning - dt);
            const t = lightning / .54;
            c.fillStyle = 'rgba(255,246,183,' + .34 * t + ')';
            c.fillRect(0, 0, w, h);
            ring(c, w * .5, h * .73, (1 - t) * Math.max(w, h), 'rgba(255,250,135,' + t + ')', .03 * u);
            c.strokeStyle = 'rgba(255,255,255,' + t + ')';
            c.lineWidth = u * .006 * t;
            for (const x of [.24, .5, .76]) {
                c.beginPath();
                for (let i = 0; i < 16; i++) {
                    c.lineTo(w * x + (Math.random() - .5) * u * .14, i * h / 15);
                }
                c.stroke();
            }
        }
        for (let i = bursts.length - 1; i >= 0; i--) {
            const fx = bursts[i];
            fx.age += dt;
            if (fx.age >= fx.life) {
                bursts.splice(i, 1);
                continue;
            }
            const x = w * fx.x, y = h * fx.y;
            const pct = fx.age / fx.life;
            if (fx.type === 'power') {
                c.save();
                c.globalAlpha = Math.min(1, (1 - pct) * 3);
                const size = Math.max(18, u * .045);
                c.translate(x, y - (.16 + .085 * pct) * u);
                c.font = size + 'px Lilita, sans-serif';
                c.textAlign = 'center';
                c.lineWidth = size * .22;
                c.strokeStyle = fx.delta > 0 ? '#782e02' : '#650a39';
                c.fillStyle = fx.delta > 0 ? '#ffe77b' : '#ffb5bb';
                const label = powerLabel(fx.power);
                c.strokeText(label, 0, 0);
                c.fillText(label, 0, 0);
                c.restore();
                continue;
            }
            if (fx.type === 'nova') {
                const front = u * fx.r * (1 - (1 - pct) ** 3);
                c.globalAlpha = 1 - pct;
                ring(c, x, y, front, '#ff803763', .028 * u);
                ring(c, x, y, front, '#ffef8c', .006 * u);
                glow(c, x, y, front * .7, '#ff7b1b');
                c.globalAlpha = 1;
                continue;
            }
            const radius = u * (fx.big ? .24 : fx.type === 'hit' ? .034 : .1);
            const r = (.1 + Math.sqrt(pct)) * radius;
            const color = colors[fx.type] || (fx.type === 'damage' ? '#ff403e' : '#ffab25');
            c.globalAlpha = 1 - pct;
            glow(c, x, y, r, color);
            circle(c, x, y, r * .46 * (1 - pct), '#fff289');
            ring(c, x, y, r * .71, '#fffaca', radius * .035);
            const count = fx.big ? 20 : 10;
            for (let j = 0; j < count; j++) {
                const a = j * tau / count + fx.seed;
                const dx = Math.sin(a) * r, dy = Math.cos(a) * r;
                const length = .8 + .3 * Math.sin(j * 17);
                c.lineWidth = radius * .07;
                c.strokeStyle = j % 2 ? color : white;
                c.beginPath();
                c.moveTo(x + dx * length, y + dy * length);
                c.lineTo(x + dx * (length + .24), y + dy * (length + .24));
                c.stroke();
            }
            if (fx.points && fx.type !== 'hit') {
                const label = '+' + fx.points;
                c.font = Math.max(15, u * .035) + 'px Lilita, sans-serif';
                c.textAlign = 'center';
                c.lineWidth = Math.max(3, u * .006);
                c.strokeStyle = '#7f4216';
                c.strokeText(label, x, y - (.42 + pct) * radius);
                c.fillStyle = '#fff096';
                c.fillText(label, x, y - (.42 + pct) * radius);
            }
            c.globalAlpha = 1;
        }
    }
    function draw(g, t, dt, ready) {
        const w = canvas.width, h = canvas.height, u = Math.min(w, h);
        drawSky(c, tile, g.time, w, h, duo || space);
        if (space) drawOrbit(c, art.planets, g.level, g.time, w, h);
        if (duo && ready) {
            // The seam is a control guide, never an obstacle.
            c.strokeStyle = '#b1dfff9c';
            c.lineWidth = u * .003;
            c.setLineDash([u * .012, u * .018]);
            c.beginPath();
            c.moveTo(w * .5, h * .46);
            c.lineTo(w * .5, h);
            c.stroke();
            c.setLineDash([]);
        }
        drawHazards(c, g, art, w, h, u, t);
        for (const shot of g.shots) {
            if (shot.kind === 'missile') drawMissile(c, shot, art, w, h, u, t);
            else drawShot(c, shot, u, w, h, duo);
        }
        for (const e of g.enemies) {
            enemy(c, art, e, e.x * w, e.y * h + Math.sin(t * 3 + e.x * 7) * u * .005,
                e.w * w, e.h * h, duo || space, t);
        }
        if (g.boss && g.status !== 'won') drawBoss(c, art, g.boss, w, h);
        for (const item of g.pickups) {
            bonus(c, item.kind, item.x * w, item.y * h, u * (item.kind === 'star' ? .031 : .044), t);
        }
        drawBeams(c, g, w, h, u, t);
        g.players.forEach((p, i) => {
            if (p.respawn) {
                // Mark the landing point while the jet and its escorts fly in from below.
                const color = i ? '#ffbd49' : '#50efff';
                const radius = (.06 + .069 * p.respawn) * u;
                glow(c, p.x * w, p.y * h, radius, color);
                ring(c, p.x * w, p.y * h, radius, color, u * .005, 1 - p.respawn);
                c.save();
                c.translate(0, .46 * h * Math.min(1, p.respawn / .74) ** 2);
            }
            if (p.hp && p.drones) escorts(c, art, p, i, w, h, u, t);
            plane(c, ships[i], p, i, duo, g.loadout.aircraft, t, w, h, u);
            if (p.respawn) c.restore();
        });
        for (const e of g.enemies) if (e.lock) drawLock(c, e, e.lock, w, h, u);
        if (g.boss?.counterAim && g.status === 'playing') drawLock(c, g.boss, g.boss.counterAim, w, h, u);
        for (const b of g.bullets) {
            const x = b.x * w, y = b.y * h;
            glow(c, x, y, .042 * u, '#ff143e');
            circle(c, x, y, u * .016, '#ee084a');
            circle(c, x, y, u * .0115, '#ffbed3');
            circle(c, x, y, u * .0078, '#fff9ff');
        }
        drawEffects(dt, w, h, u);
    }
    return { draw, burst };
}
