const tau = 2 * Math.PI;
// Tight source rectangles from hazards.png, excluding the transparent gutters.
const cells = {
    asteroid: [51, 54, 536, 536],
    mine: [649, 42, 560, 556],
    ice: [36, 651, 565, 568],
    missile: [767, 668, 338, 525],
};

function stroke(c, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
}

function disc(c, x, y, radius, color) {
    c.beginPath();
    c.arc(x, y, radius, 0, tau);
    c.fillStyle = color;
    c.fill();
}

// The dashed edges and eventual strike use exactly the same lane as the hit test.
function drawLane(c, hazard, r, h, t) {
    const lava = hazard.kind === 'lava';
    const hue = lava ? '#ff5824' : '#aa6dff';
    if (hazard.warn > 0) {
        const urgency = hazard.age / (hazard.age + hazard.warn);
        c.fillStyle = hue + '40';
        c.fillRect(-r, 0, 2 * r, h);
        c.setLineDash([.46 * r, .25 * r]);
        c.lineDashOffset = -t * r * 2;
        c.beginPath();
        for (const x of [-r, r]) {
            c.moveTo(x, 0);
            c.lineTo(x, h);
        }
        stroke(c, '#48173a', .13 * r);
        stroke(c, lava ? '#ffbd55' : '#f2c8ff', .07 * r);
        c.setLineDash([]);
        c.translate(0, h * .43);
        const size = Math.min(r * .76, h * .034) * (1 + .07 * Math.sin(10 * t));
        disc(c, 0, 0, size, '#be213f');
        stroke(c, '#591536', .23 * size);
        c.beginPath();
        c.arc(0, 0, size, -Math.PI / 2, tau * urgency - Math.PI / 2);
        stroke(c, '#fff392', size * .17);
        c.beginPath();
        c.moveTo(0, -.53 * size);
        c.lineTo(0, .11 * size);
        c.lineCap = 'round';
        stroke(c, '#fff', size * .26);
        disc(c, 0, .5 * size, size * .15, '#fff');
        return;
    }
    const glow = c.createLinearGradient(-r, 0, r, 0);
    glow.addColorStop(0, hue + 'a0');
    glow.addColorStop(.5, lava ? '#ffbe25' : '#82d8ff');
    glow.addColorStop(1, hue + 'a0');
    c.fillStyle = glow;
    c.fillRect(-r, 0, 2 * r, h);
    if (lava) {
        for (let i = 0; i < 25; i++) {
            const x = r * .79 * Math.sin(i * 34 + t * 2);
            const y = h * ((i * .618 + t * (.74 + (i % 3) * .2)) % 1);
            disc(c, x, y, r * (.06 + .04 * (i % 4)), '#fff5a6db');
        }
    } else {
        // Keep the bright core inside the warning edges and vary it over time.
        c.beginPath();
        c.lineJoin = 'round';
        const segments = Math.ceil(h / r);
        for (let i = 0; i <= segments; i++) {
            c.lineTo(.72 * r * Math.sin(i * 17 + Math.floor(t * 16)), h * i / segments);
        }
        stroke(c, '#666aff', r * .42);
        stroke(c, '#ffffff', r * .2);
    }
}

export function drawHazards(c, g, art, w, h, u, t) {
    for (const hazard of g.hazards) {
        const r = hazard.r * u;
        c.save();
        c.translate(hazard.x * w, 0);
        if (hazard.duration) {
            drawLane(c, hazard, r, h, t);
        } else if (hazard.hp) {
            const { kind, age } = hazard;
            c.translate(0, hazard.y * h);
            c.rotate(kind === 'mine' ? Math.sin(age * 4) * .16 : age * (kind === 'ice' ? -.93 : 1.37));
            c.drawImage(art.hazards, ...cells[kind], -r, -r, r * 2, r * 2);
            if (kind === 'mine' || kind === 'ice') {
                c.globalAlpha = .35 * (1 + Math.sin(age * 14));
                disc(c, 0, 0, .21 * r, kind === 'mine' ? '#ffec8f' : '#ffe8ff');
            }
        }
        c.restore();
    }
}

export function drawMissile(c, shot, art, w, h, u, t) {
    const height = .077 * u, width = height * cells.missile[2] / cells.missile[3];
    c.save();
    c.translate(shot.x * w, shot.y * h);
    c.rotate(Math.atan2(shot.vx * w, -shot.vy * h));
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, .44 * height);
    c.lineTo(0, (.88 + .08 * Math.sin(40 * t)) * height);
    stroke(c, '#ff5122bb', width * .43);
    stroke(c, '#ffd437', width * .28);
    stroke(c, '#ffffec', width * .13);
    c.drawImage(art.hazards, ...cells.missile, -width / 2, -height / 2, width, height);
    c.restore();
}

function drawLink(c, g, w, h, u, t) {
    const [a, b] = g.players;
    const x = (a.x + b.x) * w / 2, y = Math.min(a.y, b.y) * h - .085 * u;
    const tint = c.createLinearGradient(a.x * w, 0, b.x * w, 0);
    tint.addColorStop(0, '#34d6ff');
    tint.addColorStop(1, '#ff81cc');
    c.beginPath();
    c.moveTo(a.x * w, a.y * h);
    c.lineTo(x, y);
    c.lineTo(b.x * w, b.y * h);
    stroke(c, '#06135699', .013 * u);
    c.setLineDash([.003 * u, .014 * u]);
    c.lineDashOffset = -t * .069 * u;
    stroke(c, tint, .009 * u);
    c.setLineDash([]);
    c.translate(x, y);
    c.scale(.026 * u, .026 * u);
    disc(c, 0, 0, 1, '#171e5d');
    stroke(c, '#788bc4', .13);
    const fraction = g.teamCooldown ? 1 - g.teamCooldown / 5 : g.linkCharge;
    c.beginPath();
    c.arc(0, 0, 1, -Math.PI / 2, tau * fraction - Math.PI / 2);
    stroke(c, g.teamCooldown ? '#bdc7ed' : '#58faff', .2);
    c.beginPath();
    c.moveTo(.28, -.77);
    c.lineTo(-.5, .13);
    c.lineTo(-.08, .13);
    c.lineTo(-.27, .77);
    c.lineTo(.52, -.13);
    c.lineTo(.08, -.13);
    c.fillStyle = g.teamCooldown ? '#9baadd' : '#ffdd5a';
    c.fill();
}

export function drawBeams(c, g, w, h, u, t) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    for (const ray of g.beams) {
        const arc = ray.kind === 'arc';
        const color = arc ? ray.owner ? '#ffab39' : '#7e86ff' :
            ray.owner === -1 ? '#fd68f3' : ray.owner ? '#ff9b27' : '#23d8ff';
        const width = ray.width * u;
        c.globalAlpha = Math.sqrt(ray.life);
        c.beginPath();
        c.moveTo(ray.x * w, ray.y * h);
        if (arc) {
            const dx = (ray.toX - ray.x) * w, dy = (ray.toY - ray.y) * h;
            const length = Math.hypot(dx, dy);
            const steps = Math.ceil(length / (.042 * u));
            for (let i = 1; i < steps; i++) {
                const jolt = Math.sin(i * 15.1 + Math.floor(t * 17)) * width * .45 / length;
                c.lineTo(ray.x * w + dx * i / steps - dy * jolt, ray.y * h + dy * i / steps + dx * jolt);
            }
        }
        c.lineTo(ray.toX * w, ray.toY * h);
        stroke(c, color + '56', width);
        stroke(c, color, width * .5);
        stroke(c, '#ffffff', width * (.14 + .09 * ray.life));
    }
    c.globalAlpha = 1;
    if (g.linked && !g.teamLaser && !g.intermission) drawLink(c, g, w, h, u, t);
    c.restore();
}
