// Keep the most prominent destination at its real coordinates. Only combine
// markers that would collide at the current scale, independent of panning.
export function groupPlaces(places, pins, scale, compact) {
    const groups = [];
    const rest = [];
    for (const place of places) {
        const [x, y] = pins[place.id];
        const size = place.featured || places.length === 1 ? (compact ? 28 : 42) : 28;
        const overlaps = groups.some(g => Math.hypot(g.x - x, g.y - y) * scale < (size + g.size) / 2 + 7);
        if (overlaps) rest.push(place);
        else groups.push({ x, y, size, places: [place] });
    }
    // Find the nearest visible pin after all anchors are known. Two neighbors
    // on either side of a cutoff should stay together (e.g. Airlie and Hamilton).
    for (const place of rest) {
        const [x, y] = pins[place.id];
        const distance = g => Math.hypot(g.x - x, g.y - y);
        const nearest = groups.reduce((a, b) => distance(a) <= distance(b) ? a : b);
        nearest.places.push(place);
    }
    return groups;
}

// Try each side of a pin before omitting a label. A label must never cover
// another pin, its count, the zoom controls or another label.
export function placeLabels(markers, width, height, compact) {
    const occupied = markers.map(({ x, y, size }) => {
        const r = size / 2 + 3;
        return [x - r, y - r, x + r, y + r];
    });
    occupied.push(compact ? [0, 0, 54, 125] : [width - 80, height - 166, width, height],
        [width - 75, 0, width, 84]);
    const font = compact ? 11 : 14;
    const h = font + 10;
    const labels = {};
    for (const marker of markers) {
        const { id, x, y, size, name } = marker;
        const w = font * name.length + 14;
        const offset = size / 2 + 6;
        const side = offset + w / 2, end = offset + h / 2;
        const options = [[0, end], [side, 0], [-side, 0], [0, -end],
            [-side, end / 2], [side, end / 2], [-side, -end / 2], [side, -end / 2]];
        for (const [dx, dy] of options) {
            const left = x + dx - w / 2, top = y + dy - h / 2;
            const right = left + w, bottom = top + h;
            if (left < 4 || right > width - 4 || top < 4 || bottom > height - 22) continue;
            if (occupied.some(([l, t, r, b]) => left < r && right > l && top < b && bottom > t)) continue;
            occupied.push([left - 3, top - 3, right + 3, bottom + 3]);
            labels[id] = { left: dx, top: dy, fontSize: font };
            break;
        }
    }
    return labels;
}

// Put the card beside its pin on wide maps, or above/below it on narrow ones.
// Leave space for the zoom controls (top left on compact maps, bottom right otherwise).
export function popupLayout({ x, y, size }, { width, height, compact }) {
    const gap = size / 2 + 16;
    const left = x - gap - 12;
    const right = width - x - gap - 86;
    if (!compact && Math.max(left, right) >= 260) {
        const onLeft = left >= right;
        const anchor = Math.max(32, Math.min(y, height - 32));
        return {
            side: onLeft ? "left" : "right",
            style: {
                [onLeft ? "right" : "left"]: (onLeft ? width - x : x) + gap,
                width: Math.min(342, onLeft ? left : right),
                top: anchor,
                "--pointer": (anchor - 12) / (height - 40) * 100 + "%",
                "--limit": height - 40 + "px",
            },
        };
    }
    const spaceAbove = y - gap - 10;
    const spaceBelow = height - y - gap - 24;
    const above = spaceAbove >= spaceBelow;
    const inset = compact && (above || y + gap < 125) ? 56 : 10;
    const available = width - inset - (compact || above ? 10 : 86);
    const cardWidth = Math.min(342, available);
    const start = Math.max(inset, Math.min(x - cardWidth / 2, inset + available - cardWidth));
    return {
        side: above ? "above" : "below",
        style: {
            [above ? "bottom" : "top"]: (above ? height - y : y) + gap,
            width: cardWidth, left: start,
            "--pointer": Math.max(18, Math.min(cardWidth - 18, x - start)) + "px",
            "--limit": Math.max(spaceAbove, spaceBelow) + "px",
        },
    };
}
