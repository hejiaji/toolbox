// Points are about 3.5 units apart in the 360 × 320 drawing area.
function sample(length, at) {
    const steps = Math.round(length / 3.5);
    return Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
}

function line(x, y, endX, endY) {
    const dx = endX - x, dy = endY - y;
    return sample(Math.hypot(dx, dy), t => ({ x: x + dx * t, y: y + dy * t }));
}

function arc(x, y, radius, start, sweep) {
    return sample(radius * Math.abs(sweep), t => ({
        x: x + radius * Math.cos(start + sweep * t),
        y: y + radius * Math.sin(start + sweep * t),
    }));
}

// B's lower curve starts where the upper one meets the middle bar, so the
// child needs to draw the shared bar just once.
function bowl(x, y, shoulder, radius, startOnCurve = false) {
    const bottom = y + 2 * radius;
    const top = startOnCurve ? [] : line(x, y, shoulder, y).slice(0, -1);
    return [
        ...top,
        ...arc(shoulder, y + radius, radius, -Math.PI / 2, Math.PI),
        ...line(shoulder, bottom, x, bottom).slice(1),
    ];
}

export const tracks = {
    A: [line(180, 50, 70, 270), line(180, 50, 290, 270), line(112, 186, 248, 186)],
    B: [line(102, 50, 102, 270), bowl(102, 50, 190, 52), bowl(102, 154, 190, 58, true)],
    C: [arc(192, 160, 110, -Math.PI / 4, -1.5 * Math.PI)],
    D: [line(92, 50, 92, 270), bowl(92, 50, 158, 110)],
    E: [line(104, 50, 104, 270), line(104, 50, 256, 50), line(104, 160, 231, 160), line(104, 270, 256, 270)],
};

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function advance(stroke, index, point, radius = 28) {
    let best = index;
    let nearest = distance(stroke[index], point);
    // Ignore jumps entirely. Searching only the next short stretch also keeps
    // the engine on the current bend if the finger strays across the letter.
    if (nearest > 64) return index;
    const last = stroke.length - 1;
    const limit = Math.min(index + 20, last);
    // The target is the whole star, even when the finger covers its centre.
    if (limit === last && distance(stroke[last], point) <= Math.min(20, radius)) return last;
    for (let i = index + 1; i < last && i <= limit; i++) {
        const gap = distance(stroke[i], point);
        if (gap < nearest) {
            nearest = gap;
            best = i;
        }
    }
    return nearest <= radius ? best : index;
}
