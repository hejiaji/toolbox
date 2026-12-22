// Artwork is measured in the same native pixels as the character sheet.
const paths = new Map();
function paint(ctx, shape, fill, edge = "#142044", width = 5) {
    if (!paths.has(shape)) paths.set(shape, new Path2D(shape));
    const path = paths.get(shape);
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (edge) {
        ctx.lineWidth = width;
        ctx.strokeStyle = edge;
        ctx.stroke(path);
    }
}

function tint(ctx, top, bottom, light, dark) {
    const wash = ctx.createLinearGradient(0, top, 0, bottom);
    wash.addColorStop(0, light);
    wash.addColorStop(1, dark);
    return wash;
}

// The cape hangs from the moving shoulders. The bottom edge lags the torso.
export function cape(ctx, { neck }, lean, ripple) {
    ctx.save();
    ctx.translate(neck.x, neck.y);
    ctx.transform(1, 0, -.5 * lean + .06 * ripple, 1, 0, 0);
    ctx.lineJoin = "round";
    paint(ctx, "M-97 9 Q0 -42 97 9 Q157 137 247 425 Q167 390 126 456 Q39 401 0 465 Q-44 407 -120 451 Q-176 395 -247 425 Q-147 157 -97 9Z",
        tint(ctx, 20, 425, "#ff4050", "#9b0f47"), "#54163c", 9);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        paint(ctx, "M98 56 Q191 281 230 409 Q187 395 161 410Z", "#f6314f", null);
        paint(ctx, "M100 86 Q111 268 123 438 Q151 401 159 401Z", "#71123b", null);
        paint(ctx, "M124 427 Q174 376 229 396 L233 406 Q173 386 126 441Z", "#ffc348", null);
        ctx.restore();
    }
    ctx.restore();
}

// A soft green dinosaur cap with a yellow crest and a toothy brim.
export function dinosaur(ctx, index) {
    ctx.save();
    ctx.translate(index ? 1056 : 456, index ? 93 : 211);
    ctx.rotate(index ? -.06 : .09);
    ctx.scale(index ? 1 : .94, 1);
    const leaf = tint(ctx, -100, 36, "#c1ff68", "#1cbf86");
    const crest = tint(ctx, -157, -68, "#fff689", "#ff8d25");
    paint(ctx, "M-103 -70 Q-104 -108 -98 -114 Q-94 -122 -49 -97 Q-33 -143 -16 -145 Q-6 -147 22 -104 Q52 -138 62 -131 Q73 -125 72 -84Z", crest);
    paint(ctx, "M-137 45 Q-139 -105 -14 -115 Q127 -118 138 15 L134 54 Q44 -13 -130 55Z", leaf, "#143d3e", 7);
    paint(ctx, "M-116 -19 Q-88 -99 10 -101 Q-68 -83 -116 -19Z", "#fff9ad", null);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        paint(ctx, "M44 5 Q25 -75 72 -77 Q117 -76 113 6Z", "white", "#215353");
        paint(ctx, "M62 -34 A16 23 0 1 1 94 -34 A16 23 0 1 1 62 -34", "#192146", null);
        paint(ctx, "M79 -42 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0", "white", null);
        paint(ctx, "M67 0 L87 32 Q91 38 96 31 L111 4Z M17 -5 L35 19 Q41 25 45 18 L57 -6Z", "#fff9da", "#154754", 4);
        ctx.restore();
    }
    paint(ctx, "M-143 20 Q-144 -17 -78 -20 Q0 -55 80 -21 Q151 -13 145 16 Q141 33 120 20 Q20 -24 -119 23 Q-135 31 -143 20Z", leaf, "#195052", 6);
    paint(ctx, "M-39 -23 q7 -10 17 3 q0 8 -17 3Z M39 -23 q-7 -10 -17 3 q0 8 17 3Z", "#166852", null);
    ctx.restore();
}

export function glasses(ctx, eyeY, lifted) {
    ctx.save();
    ctx.translate(0, eyeY - (lifted ? 51 : 0));
    const gold = tint(ctx, -28, 37, "#fff694", "#ff9532");
    const lens = tint(ctx, -25, 34, "#2c266e", "#0e9ccd");
    paint(ctx, "M-117 -14 L-73 -26 L0 -13 L73 -26 L117 -14 V-1 L86 -4 L10 6 Q0 -2 -10 6 L-86 -4 L-117 -1Z", gold);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        const star = "M49 -44 L64 -23 L94 -24 L78 1 L83 33 L52 24 L29 43 L21 13 L-2 -4 L26 -17Z";
        paint(ctx, star, gold);
        ctx.translate(10, 0);
        ctx.scale(.77, .75);
        paint(ctx, star, lens, "#c15336", 3);
        paint(ctx, "M24 4 L47 -22 L53 -15 L31 11Z M42 7 L59 -12 L62 -8 L46 11Z", "#fff9f0", null);
        ctx.restore();
    }
    ctx.restore();
}
