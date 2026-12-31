// Transparent sprite bounds in the four shared sheets, in mission order.
// The last cell is the reactor revealed in the final Fortress phase.
const sprites = [
    ['rivals', 33, 56, 447, 293], ['rivals', 523, 25, 487, 314],
    ['rivals', 43, 400, 425, 344], ['planes', 23, 748, 1207, 477],
    ['rivals', 555, 394, 423, 361], ['rivals', 14, 789, 484, 339],
    ['rivals', 522, 788, 490, 340], ['bosses', 30, 6, 1026, 358],
    ['rivals', 11, 1170, 491, 333], ['rivals', 523, 1182, 478, 325],
    ['titans', 34, 49, 455, 311], ['bosses', 4, 364, 1078, 330],
    ['titans', 528, 10, 480, 367], ['titans', 10, 420, 501, 327],
    ['titans', 526, 392, 486, 340], ['bosses', 30, 695, 1026, 340],
    ['titans', 18, 787, 486, 319], ['titans', 514, 767, 508, 346],
    ['titans', 9, 1175, 503, 331], ['bosses', 4, 1036, 1078, 404],
    ['titans', 539, 1142, 458, 385],
];
const tau = Math.PI * 2;
const navy = '#18154d';
const gold = '#ffda39';

function sprite(c, art, level, x, y, w, h) {
    const [key, sx, sy, sw, sh] = sprites[level - 1];
    const height = h || w * sh / sw;
    c.drawImage(art[key], sx, sy, sw, sh, x - w / 2, y - height / 2, w, height);
}

export function paintBoss(canvas, art, level) {
    const { width, height } = canvas;
    const c = canvas.getContext('2d');
    const [, , , sw, sh] = sprites[level - 1];
    c.clearRect(0, 0, width, height);
    const w = Math.min(width, height * sw / sh) * .95;
    if (level === 2) {
        for (const x of [.26, .74]) sprite(c, art, level, x * width, height / 2, Math.min(width * .48, w));
    } else sprite(c, art, level, width / 2, height / 2, w);
}

function stroke(c, color, line) {
    c.strokeStyle = color;
    c.lineWidth = line;
    c.stroke();
}

function disc(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
}

function rim(c, x, y, r, color, line, fraction = 1) {
    c.beginPath();
    c.arc(x, y, r, -tau / 4, tau * (fraction - .25));
    stroke(c, color, line);
}

function orb(c, x, y, r, light, dark) {
    const shine = c.createRadialGradient(x - r * .28, y - r * .32, .04 * r, x, y, r);
    shine.addColorStop(0, '#fff');
    shine.addColorStop(.28, light);
    shine.addColorStop(1, dark);
    disc(c, x, y, r, shine);
    stroke(c, navy, .004);
}

function target(c, p, t, fill = p.hp / p.maxHp) {
    const r = p.radius * (.91 + .04 * Math.sin(5 * t));
    const y = p.y - r - .012 - .006 * Math.cos(5 * t);
    if (p.flash) disc(c, p.x, p.y, r, '#fff9');
    rim(c, p.x, p.y, r, '#1c0f3fb3', .013);
    rim(c, p.x, p.y, r, '#fff5be', .009, fill);
    rim(c, p.x, p.y, r, gold, .0055, fill);
    // The chevron and the health rim always indicate the same target.
    c.beginPath();
    c.moveTo(p.x - .018, y - .016);
    c.lineTo(p.x, y);
    c.lineTo(p.x + .018, y - .016);
    stroke(c, navy, .018);
    stroke(c, '#fff56f', .009);
}

function cable(c, x, y, tx, ty, width, color) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(tx, ty);
    stroke(c, color, width);
}

function shattered(c, p) {
    disc(c, p.x, p.y, .046, '#1c134de3');
    rim(c, p.x, p.y, .043, '#571c46', .007);
    for (const side of [-1, 1]) cable(c, p.x - .016, p.y - .016 * side, p.x + .016, p.y + .016 * side, .008, '#f85c3c');
}

function balloon(c, x, y, i) {
    c.save();
    c.translate(x, y);
    c.scale(.88, 1);
    orb(c, 0, 0, .056, ['#ff8498', '#ffe279', '#75fff4', '#ffc7ff'][i],
        ['#bf034e', '#f95d00', '#136ce3', '#7f19db'][i]);
    disc(c, 0, .055, .007, '#ffc975');
    c.restore();
}

function waterTank(c, x, y) {
    const glass = c.createLinearGradient(x - .048, y, x + .048, y);
    ['#154399', '#8bfaff', '#30acff', '#034790'].forEach((color, i) => glass.addColorStop(i / 3, color));
    c.fillStyle = glass;
    c.fillRect(x - .046, y - .048, .092, .096);
    for (const end of [-1, 1]) {
        const cy = y + end * .048;
        cable(c, x - .045, cy, x + .045, cy, .022, navy);
        cable(c, x - .045, cy - .002, x + .045, cy - .002, .011, '#c7faff');
    }
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(x, y - .032);
    c.bezierCurveTo(x + .075, y + .05, x - .075, y + .05, x, y - .032);
    c.fill();
}

function arm(c, start, p, t) {
    const x = p.x, y = p.y;
    const bend = .055 * Math.sin(t * 4 + p.i);
    c.beginPath();
    c.moveTo(0, start);
    c.bezierCurveTo(x + bend, start, x - bend, y, x, y);
    stroke(c, navy, .057);
    stroke(c, '#8229dd', .049);
    c.setLineDash([.002, .024]);
    stroke(c, '#62ffff', .014);
    c.setLineDash([]);
    orb(c, x, y, .043, '#d287ff', '#7829c5');
}

// Blue means line up. A filled lock changes to red and the chevrons point OUT.
function guideLane(c, b, p, yMin, yMax) {
    const hot = b.locked;
    const shade = hot ? '#ff4366' : '#4afaff';
    const x = p.x;
    c.fillStyle = shade + '42';
    c.fillRect(x - .094, yMin, .188, yMax - yMin);
    c.setLineDash([.026, .018]);
    for (const d of [-1, 1]) cable(c, x + d * .094, yMin, x + d * .094, yMax, .005, shade);
    c.setLineDash([]);
    const mid = yMin + (yMax - yMin) * .62;
    for (const d of [-1, 1]) {
        const tip = x + d * (hot ? .164 : .068);
        const tail = x + d * .116;
        c.beginPath();
        c.moveTo(tail, mid - .03);
        c.lineTo(tip, mid);
        c.lineTo(tail, mid + .03);
        stroke(c, navy, .021);
        stroke(c, shade, .011);
    }
    if (b.focus || hot) {
        disc(c, x, mid, .037, navy);
        rim(c, x, mid, .033, shade, .008, hot ? Math.max(0, 1 - b.clock / b.dodgeTime) : b.focus);
        if (hot) {
            cable(c, x, mid - .014, x, mid + .002, .008, '#fff');
            disc(c, x, mid + .015, .004, '#fff');
        }
    }
}

function frostWings(c, art, b, w, h) {
    // Fold the two wings behind the body during the feather volley.
    const [key, sx, sy, sw, sh] = sprites[13];
    const wing = .29 * w * (.27 + b.spread * .73);
    for (const dir of [-1, 1]) {
        const left = dir < 0 ? -.21 * w - wing : .21 * w;
        c.drawImage(art[key], sx + (dir < 0 ? 0 : sw * .71), sy, sw * .29, sh, left, -h / 2, wing, h);
    }
    c.drawImage(art[key], sx + sw * .29, sy, sw * .42, sh, -.21 * w, -h / 2, .42 * w, h);
}

// Draw in short-edge units centered on the boss. There is no extra art-only
// motion on a weak point: the reticles follow the coordinates used by physics.
export function drawBoss(c, art, b, width, height) {
    const u = Math.min(width, height), w = b.w * width / u, h = b.h * height / u;
    const { level, age: t } = b;
    const parts = b.parts.map(p => ({ ...p, x: (p.x - b.x) * width / u, y: (p.y - b.y) * height / u }));
    const live = parts.filter(p => p.hp);
    const base = (size = w, high = h, y = 0) => sprite(c, art, level, 0, y, size, high);
    c.save();
    c.translate(b.x * width, b.y * height);
    c.scale(u, u);
    c.lineCap = c.lineJoin = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (b.enraged || b.flash) {
        const radius = .58 * w;
        const glow = c.createRadialGradient(0, 0, 0, 0, 0, radius);
        glow.addColorStop(0, b.flash ? '#fff' : '#ff351be3');
        glow.addColorStop(1, '#ff2e0000');
        disc(c, 0, 0, radius, glow);
    }
    switch (level) {
        case 1:
            base(.52, .337);
            break;
        case 2:
            for (const p of parts) {
                c.save();
                c.globalAlpha = p.hp ? 1 : .43;
                sprite(c, art, 2, p.x, p.y - .029, .302);
                c.restore();
                if (!p.hp) rim(c, p.x, p.y, .068, '#ff7373', .012, b.reboot / b.rebootWindow);
            }
            break;
        case 3:
            for (let i = 0; i < 3; i++) {
                const real = b.copy === i;
                if (!real && b.flicker[i]) continue;
                const x = (i - 1) * w * .36;
                const y = real ? parts[0].y : .034 * Math.sin(i + t * 2);
                c.globalAlpha = real ? 1 : .58 + .16 * Math.sin(i + t * 8);
                sprite(c, art, 3, x, y, w * .32);
            }
            c.globalAlpha = 1;
            break;
        case 4: case 8:
            base();
            if (b.phase === 0) {
                disc(c, 0, parts[2].y, .079, '#5c44ff85');
                rim(c, 0, parts[2].y, .079, '#aadcff', .005);
            }
            for (const p of parts.slice(0, 2)) if (!p.hp) shattered(c, p);
            break;
        case 5:
            for (const p of live) {
                cable(c, p.x, p.y, p.x * .38, h * .45, .007, navy);
                cable(c, p.x, p.y, p.x * .38, h * .45, .003, '#ffecb6');
            }
            base(.306, .246, .125);
            for (const p of live) balloon(c, p.x, p.y, p.i);
            break;
        case 6:
            base(.54, .31);
            for (const p of parts) {
                if (p.hp) {
                    cable(c, p.x < 0 ? -.175 : .175, -.09, p.x, p.y, .008, '#283b65');
                    const r = p.active ? .059 : .045;
                    c.drawImage(art.hazards, 649, 42, 560, 556, p.x - r, p.y - r, 2 * r, 2 * r);
                    if (p.active) disc(c, p.x, p.y, .016, '#ffed91');
                } else shattered(c, { x: p.x < 0 ? -.175 : .175, y: -.09 });
            }
            break;
        case 7:
            for (const p of live) arm(c, .014, p, t);
            base(.43, .291, -.035);
            break;
        case 9:
            base(.448, .287, .078);
            if (b.phase) disc(c, 0, .04, .11, '#30ecff59');
            for (const p of parts.slice(0, 3)) {
                if (p.hp) waterTank(c, p.x, p.y);
                else if (p.flash) {
                    for (let i = 0; i < 9; i++) disc(c, p.x * .77 + .053 * Math.cos(i * 7),
                        p.y + .15 * i / 9, .016, '#65efff');
                }
            }
            break;
        case 10:
            for (const p of live) {
                if (p.active || p.i === 0) sprite(c, art, 10, p.x, p.y, p.i === 0 ? .46 : p.i < 3 ? .289 : .17);
            }
            break;
        case 11: case 18: {
            const lane = live[0];
            const yMin = -b.y * height / u, yMax = (1 - b.y) * height / u;
            if (lane && !b.cooldown && b.age >= 1.35) {
                const x = level === 18 && b.locked ? (b.lane - b.x) * width / u : lane.x;
                guideLane(c, b, { x }, yMin, yMax);
                if (level === 18 && !b.locked) {
                    const aim = (b.lane - b.x) * width / u;
                    cable(c, aim, yMin, aim, yMax, .009, '#ffc0ffee');
                    rim(c, aim, lane.y, .047, '#fff', .007, b.focus);
                }
            }
            if (level === 11) {
                if (lane && !b.cooldown) c.drawImage(art.hazards, 51, 54, 536, 536, lane.x - .065, lane.y - .065, .13, .13);
                base(.39, .261);
            } else {
                base(.68, .35);
                if (b.lightning) {
                    const x = (b.lane - b.x) * width / u;
                    c.beginPath();
                    c.moveTo(x, yMin);
                    for (let i = 1; i <= 27; i++) c.lineTo(x + .059 * Math.sin(i * 7 + t * 53), yMin + i * (yMax - yMin) / 27);
                    stroke(c, '#824fff', .052);
                    stroke(c, '#e6faff', .023);
                }
            }
            break;
        }
        case 12: {
            base();
            const p = parts[0];
            if (p.active) {
                orb(c, p.x, p.y, .05 + .009 * Math.sin(12 * t), '#fff67b', '#ff2100');
                for (let i = 0; i < 9; i++) {
                    const r = .16 * (1 - ((i * .64 + t) % 1));
                    disc(c, Math.cos(3.58 * i) * r, p.y + .33 * r + Math.sin(3.58 * i) * r, .007, '#fff0ab');
                }
            }
            break;
        }
        case 13:
            base(.41, .288, -.026);
            if (live.length && b.age >= 1.45) {
                const p = live[0];
                for (let i = 1; i < 5; i++) {
                    disc(c, p.x, p.y + i * .031 * (b.returning ? 1 : -1), .05 - i * .009, b.returning ? '#ffd56dce' : '#87deffab');
                }
                orb(c, p.x, p.y, .06, '#fff', b.returning ? '#ffbd0c' : '#42a6fd');
            }
            break;
        case 14:
            frostWings(c, art, b, w * .88, h * 1.18);
            break;
        case 15:
            base(w * .84, h * 1.2);
            orb(c, parts[0].x, parts[0].y, .048, '#82fff9', '#007bff');
            break;
        case 16:
            for (const p of parts.slice(0, 2)) {
                if (p.hp) {
                    cable(c, p.x * .75, 0, p.x, p.y, .109, navy);
                    orb(c, p.x, p.y, .064, '#dfebff', '#1355c1');
                }
            }
            base(w, h * .82, -.035);
            break;
        case 17:
            base(.69, .336);
            for (const p of live) {
                disc(c, p.x, p.y, .047, p.active ? '#9a4804' : '#261357');
                rim(c, p.x, p.y, .047, p.active ? gold : '#afbbf6', .004);
                c.fillStyle = '#fff';
                c.font = '.063px Lilita, sans-serif';
                c.fillText(String(p.i + 1), p.x, p.y + .003);
            }
            break;
        case 19:
            c.save();
            c.rotate(.09 * Math.sin(3 * t));
            base(.40, .255);
            if (!b.turning) {
                disc(c, 0, 0, .193, '#555dff55');
                rim(c, 0, 0, .193, '#94faff', .006);
            }
            c.restore();
            break;
        case 20:
            if (!b.phase) {
                base();
                for (const p of parts.slice(0, 2)) if (!p.hp) shattered(c, p);
            } else {
                sprite(c, art, 21, 0, 0, b.phase === 1 ? .33 : .43);
                if (b.phase === 1) {
                    c.beginPath();
                    c.ellipse(0, 0, w * .32, h * .31, 0, 0, tau);
                    stroke(c, '#fee1ff', .006);
                    for (const p of parts.slice(2, 5)) if (p.hp) orb(c, p.x, p.y, .063, '#e9c9ff', '#7a29b8');
                }
            }
            break;
        default: break;
    }
    for (const p of parts) if (p.active && !(b.returning && level === 13)) target(c, p, t);
    c.restore();
}
