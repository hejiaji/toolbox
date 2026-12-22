import React, { useLayoutEffect, useRef } from "react";
import { characters, drawCharacter, wear } from "./characters/character.js";
import { cape, dinosaur, glasses } from "./characters/accessories.js";

const { sin, cos, PI } = Math;
const durations = {
    idle: 0, sad: 1.55, hint: 1.65, happy: 1.25, dance: 2.2, win: 3.2,
    giggle: 1.1, laugh: 1.65, sneeze: 1.3, sleep: 3.4, wink: 1.35, bounce: .84,
};
const waveInterval = 5.5, waveDelay = .55, waveLength = 2.45;
const faces = [
    { x: 456, y: 350, tilt: .17, eyeY: -71, browY: -100, skin: "#fcac76" },
    { x: 1052, y: 234, tilt: -.075, eyeY: -79, browY: -116, skin: "#fdb17b" },
];

function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
}

// The face artwork moves with the sweater. Draw in the original sheet's
// coordinates, with local axes along each boy's smile.
function shade(ctx, x, y, w, h, color, solid) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const wash = ctx.createRadialGradient(0, 0, solid, 0, 0, 1);
    wash.addColorStop(0, color);
    wash.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = wash;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

function expression(ctx, index, { sad, joy, blink, wink, snooze, whisper }) {
    const { x, y, tilt, eyeY, browY, skin } = faces[index];
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.lineCap = ctx.lineJoin = "round";
    shade(ctx, 0, 1, 48, 24, skin, .72);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        shade(ctx, 56, -33, 29, 17, joy ? "#ff5356b0" : "#ff696666", 0);
        if (sad) {
            shade(ctx, 44, browY + 2, 36, 16, skin, .76);
            ctx.fillStyle = "#75452e";
            ctx.fill(new Path2D(`M19 ${browY - 9} q6 10 25 11 q18 1 23 10 q-7 -5 -24 -4 q-25 1 -24 -17`));
        }
        if (joy || blink || (wink && side === 1)) {
            shade(ctx, index ? 43 : 40 - 2 * side, eyeY, 33, 23, skin, .75);
            ctx.strokeStyle = "#3c211d";
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(23, eyeY + 4);
            ctx.quadraticCurveTo(42, eyeY + (joy || wink ? -19 : 10), 61, eyeY + 3);
            ctx.stroke();
        }
        ctx.restore();
    }

    ctx.lineWidth = sad ? 6 : 4;
    ctx.strokeStyle = "#522021";
    if (snooze || whisper) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 13, 0, 0, 2 * PI);
        ctx.fillStyle = "#731f32";
        ctx.fill();
        ctx.stroke();
        return;
    }
    if (sad) {
        ctx.stroke(new Path2D("M-26 9 Q-2 -14 26 9"));
        return;
    }
    const mouth = joy ? new Path2D("M-37 -10 Q0 0 37 -10 C30 34 -28 34 -37 -10Z")
        : new Path2D("M-29 -6 Q0 4 29 -6 C21 21 -19 21 -29 -6Z");
    ctx.save();
    ctx.clip(mouth);
    ctx.fillStyle = "#651929";
    ctx.fillRect(-40, -12, 80, 40);
    ctx.fillStyle = "#ff8586";
    ctx.fill(new Path2D(joy ? "M-25 24 Q0 -3 25 24Z" : "M-18 16 Q0 1 18 16Z"));
    ctx.fillStyle = "#fffaf3";
    ctx.fill(new Path2D("M-33 -11 H33 L25 -2 Q0 7 -25 -2Z"));
    ctx.restore();
    ctx.stroke(mouth);
    if (wink) {
        const tongue = new Path2D("M-10 9Q3 5 16 6Q18 27 2 26Q-12 25 -10 9Z");
        ctx.fillStyle = "#ff8098";
        ctx.fill(tongue);
        ctx.stroke(tongue);
    }
}

// Small vector accents stay legible even on devices without music glyphs.
const accents = {
    sleep: new Path2D("M-15-17H15V-9L-3 8H15V17H-15V9L3-8H-15Z"),
    whisper: new Path2D("M-6 0A6 6 0 1 0 6 0A6 6 0 1 0 -6 0"),
    laugh: new Path2D("M1-23Q14-15 15-3L6-9V11C6 25-22 25-18 12Q-16 3-2 4V-23Z"),
    spark: new Path2D("M0-23Q4-3 18 0Q3 4 0 22Q-4 2-18 0Q-3-4 0-23Z"),
};

function flourish(ctx, index, { snooze, whisper, laugh, sneeze, wink, t }) {
    if (!snooze && !whisper && !laugh && !sneeze && !wink) return;
    const direction = (index ? 1 : -1) * (whisper ? -1 : 1);
    const sign = snooze ? accents.sleep : whisper ? accents.whisper : laugh ? accents.laugh : accents.spark;
    for (let i = 0; i < 3; i++) {
        const age = (t * (snooze ? .6 : 1.25) + i / 3) % 1;
        const x = direction * (143 + age * 70);
        const y = snooze ? -130 - 80 * age : -16 - (i - 1) * 47 - 27 * age;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(.7 + age * .65, .7 + age * .65);
        ctx.globalAlpha = sin(age * PI);
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#142752";
        ctx.fillStyle = snooze || whisper || sneeze ? "#eefcff" : i === 1 ? "#ff879f" : "#ffed69";
        ctx.stroke(sign);
        ctx.fill(sign);
        ctx.restore();
    }
}

// Each sleeve uses one silhouette around the shoulder, elbow and cuff.
// The old cutouts contain straight edges at the joints. Sample only the
// fabric inside them, keeping the original sweater texture and outfit.
const textures = new WeakMap();
const wristOffset = 33;
const models = characters.map(character => {
    const layer = joint => character.layers.find(part => part.from === joint);
    const limb = prefix => [layer(prefix + "Shoulder"), layer(prefix + "Elbow")];
    return {
        legs: { ...character, layers: character.layers.filter(part => /Knee|Foot/.test(part.to)) },
        body: { ...character, layers: [layer("neck")] },
        arms: [limb("left"), limb("right")],
    };
});

// Turn the sprite so the arm runs along the x axis, origin at (60, 80).
function texture(layer) {
    let strip = textures.get(layer.sprite);
    if (!strip) {
        strip = document.createElement("canvas");
        strip.width = 270;
        strip.height = 160;
        const ctx = strip.getContext("2d");
        ctx.save();
        ctx.translate(60, 80);
        ctx.rotate(-layer.rest);
        ctx.drawImage(layer.sprite, -layer.sprite.width / 2, -layer.pivotY);
        ctx.restore();
        if (layer.from.endsWith("Elbow")) {
            // Fade the overlapping cloth into the upper sleeve, leaving
            // the ink along the outside of the elbow fully opaque.
            const fade = ctx.createLinearGradient(62, 0, 81, 0);
            fade.addColorStop(0, "transparent");
            fade.addColorStop(1, "black");
            ctx.globalCompositeOperation = "destination-in";
            ctx.fillStyle = fade;
            ctx.fillRect(0, 0, strip.width, strip.height);
        }
        textures.set(layer.sprite, strip);
    }
    return strip;
}

function bone(points, layer, upper) {
    const a = points[layer.from], b = points[layer.to];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const end = upper ? length : length - wristOffset - 19;
    const radius = upper ? 42 : 36;
    const edge = new Path2D();
    edge.moveTo(0, -radius);
    if (upper) {
        edge.quadraticCurveTo(end * .5, -42, end, -36);
        edge.arc(end, 0, 36, -PI / 2, PI / 2);
        edge.quadraticCurveTo(end * .46, 40, 0, radius);
    } else {
        // A little gathered fabric above the narrower knit cuff.
        edge.quadraticCurveTo(end * .5, -39, end - 16, -35);
        edge.bezierCurveTo(end + 9, -39, end + 4, -31, end + 7, 0);
        edge.bezierCurveTo(end + 4, 31, end + 9, 39, end - 16, 35);
        edge.quadraticCurveTo(end * .5, 39, 0, 36);
    }
    edge.arc(0, 0, radius, PI / 2, 1.5 * PI);
    edge.closePath();
    return { a, length, angle, edge, strip: texture(layer) };
}

const band = new Path2D("M-27 -32 Q-16 -30 0 -30 Q-5 0 0 30 Q-17 30 -27 32 Q-35 0 -27 -32Z");

function sleeve(ctx, index, points, side, open, wrist, pointing) {
    const [upper, lower] = models[index].arms[side === 1 ? 1 : 0];
    const arm = bone(points, upper, true);
    const forearm = bone(points, lower, false);
    const cuff = forearm.length - wristOffset;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#10172c";
    ctx.lineWidth = 8;

    // Both pieces share a round elbow. Outline both before filling either
    // so there is no seam or exposed cut edge at any bend angle.
    for (const part of [arm, forearm]) {
        ctx.save();
        ctx.translate(part.a.x, part.a.y);
        ctx.rotate(part.angle);
        ctx.stroke(part.edge);
        ctx.restore();
    }
    for (const part of [arm, forearm]) {
        ctx.save();
        ctx.translate(part.a.x, part.a.y);
        ctx.rotate(part.angle);
        ctx.clip(part.edge);
        ctx.fillStyle = index ? "#6c6977" : "#c6bfc6";
        // The round end of the upper sleeve already covers the elbow.
        ctx.fillRect(part === arm ? -50 : 0, -50, 240, 100);
        if (part === arm) {
            ctx.drawImage(part.strip, 66, 55, part.length - 6, 50, -43, -43, part.length + 80, 86);
        } else {
            ctx.drawImage(part.strip, 62, 56, cuff - 34, 48, -37, -42, cuff + 38, 84);
            ctx.scale(1, side);
            ctx.fillStyle = "#1e112e28";
            ctx.fill(new Path2D("M-25 34 Q1 19 11 4 Q10 20 33 13 Q22 27 48 32 L54 42H-25Z"));
            ctx.fillStyle = "#ffffff35";
            ctx.fill(new Path2D("M48 -34Q64 -24 38 -18Q62 -18 74 -34Z"));
        }
        ctx.restore();
    }

    // Draw the hand first. The ribbed cuff covers the wrist pivot in
    // every pose, including when the palm tilts towards the face.
    if (open) gesture(ctx, points, side, false, open, wrist);
    ctx.translate(forearm.a.x, forearm.a.y);
    ctx.rotate(forearm.angle);
    if (!open) {
        ctx.drawImage(forearm.strip, cuff + 52, 24, 90, 112, cuff - 8, -56, 90, 112);
    }
    ctx.translate(cuff, 0);
    ctx.lineWidth = 4;
    ctx.fillStyle = index ? "#74707e" : "#c8c1ca";
    ctx.fill(band);
    ctx.stroke(band);
    ctx.clip(band);
    ctx.drawImage(forearm.strip, 60 + cuff - 24, 59, 16, 42, -32, -33, 34, 66);
    ctx.restore();
    if (pointing) gesture(ctx, points, side, true, 0, 0);
}

function gesture(ctx, points, side, pointing, open, wrist) {
    const arm = side === 1 ? "right" : "left";
    const hand = points[arm + "Hand"], elbow = points[arm + "Elbow"];
    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.scale(side, 1);
    ctx.rotate(Math.atan2(hand.y - elbow.y, side * (hand.x - elbow.x)) + (pointing ? 0 : PI / 2));
    if (!pointing) {
        // The palm faces the viewer, with the thumb towards the face.
        ctx.translate(0, wristOffset);
        ctx.rotate(wrist);
        ctx.scale(-1, 1);
    }
    const skin = ctx.createRadialGradient(1, -25, 12, 1, -25, 68);
    skin.addColorStop(0, "#ffcf9f");
    skin.addColorStop(.75, "#ffb174");
    skin.addColorStop(1, "#df7948");
    ctx.fillStyle = skin;
    ctx.strokeStyle = "#0a1629";
    ctx.lineWidth = 4.5;
    ctx.lineCap = ctx.lineJoin = "round";
    if (pointing) {
        const finger = new Path2D("M-13 -27 Q-7 -32 16 -31 L58 -29 C72 -29 72 -9 58 -9 L24 -8");
        ctx.fill(finger);
        ctx.stroke(finger);
    } else {
        // Uncurl the fingers from their knuckles as the arm rises.
        ctx.beginPath();
        ctx.moveTo(-24, 15);
        ctx.quadraticCurveTo(-35, -18, -34, -46);
        function finger(x, spread, length) {
            const tip = -52 - open * length;
            const center = x + spread * open;
            ctx.lineTo(center - 7, tip);
            ctx.bezierCurveTo(center - 7, tip - 11, center + 7, tip - 11, center + 7, tip);
            ctx.lineTo(x + 8, -46 - 8 * open);
        }
        finger(-26, -9, 21);
        finger(-10, -5, 36);
        finger(6, 1, 43);
        finger(22, 7, 35);
        ctx.lineTo(30, -39);
        const thumb = 34 + 12 * open;
        ctx.lineTo(thumb, -43 - 11 * open);
        ctx.bezierCurveTo(thumb + 9, -52 - 11 * open, thumb + 20, -42 - 10 * open, thumb + 12, -32 - 10 * open);
        ctx.quadraticCurveTo(30, -7, 24, 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#df7b48";
        ctx.lineWidth = 3;
        ctx.stroke(new Path2D("M28 -39 Q7 -32 10 -17 M-20 -39 Q-10 -35 1 -39"));
    }
    ctx.restore();
}

// Keep the length of each bone from Whip NS. The lower limbs rotate around
// the *new* elbow and knee positions, never the old sheet pivots.
function pose(character, index, time, mood, elapsed, reduced, idleTime) {
    const { unit, pose: rest } = character;
    const inward = index ? -1 : 1;
    const phase = reduced ? 0 : time * 2.6 + index * 1.7;
    const t = reduced ? .35 : elapsed;
    const strength = ease(t / .18) * ease((durations[mood] - t) / .28);
    const hint = mood === "hint" ? strength : 0;
    const sad = mood === "sad" ? strength * ease((1 - t) / .27) : hint * ease((.46 - t) / .24);
    // Cup the hand to whisper, then extend the same arm to point at the hint.
    const point = hint * (reduced ? 0 : ease((t - .96) / .33));
    const whisper = hint * (reduced ? 1 : ease((t - .24) / .35)) - point;
    const snooze = mood === "sleep" ? strength : 0;
    const wink = mood === "wink" ? strength : 0;
    const sneeze = mood === "sneeze" ? strength * ease((t - .22) / .16) * ease((1.1 - t) / .48) : 0;
    const laugh = mood === "laugh" || mood === "giggle" ? strength : 0;
    const bounce = mood === "bounce" ? strength : 0;
    const chuckle = laugh * sin(t * 18) * (mood === "laugh" ? 1 : .54);
    const dance = mood === "dance" ? strength : 0;
    const win = mood === "win" ? strength : 0;
    const cheer = mood === "happy" ? strength : win + dance;
    // A half-second lift and return frame two small sweeps of the wrist.
    // Blend out a greeting when an answer interrupts it.
    const waveTime = (idleTime + index * waveInterval) % (2 * waveInterval) - waveDelay;
    const blend = reduced ? 0 : mood === "idle" ? 1 : 1 - ease(t / .18);
    const lift = ease(waveTime / .48) * ease((waveLength - waveTime) / .5);
    // Bend the elbow first so the arm stays close on the way up and down.
    const shoulderLift = (.86 + .14 * index) * lift * lift * blend;
    const elbowLift = 2.3 * lift * (1 + .4 * (1 - lift)) * blend;
    const sweep = ease((waveTime - .4) / .26) * ease((2.04 - waveTime) / .26) * blend;
    const swing = (waveTime - .43) * 2 * PI / .78;
    const wrist = sweep * (.25 * sin(swing - .42) - .12);
    const waveOpen = ease((lift * blend - .31) / .59);
    const beat = sin(t * 11 + index * .55);
    const lean = inward * (.024 + .023 * sin(phase) - .13 * sad + .13 * beat * dance + .105 * win
        + .11 * chuckle - .14 * snooze + .17 * sneeze + .12 * whisper - .08 * wink);
    const flight = ((t + index * .06) % .55) / .55;
    const jump = reduced ? 0 : 4 * flight * (1 - flight) * (cheer + .4 * bounce) + .35 * Math.abs(chuckle);
    const points = { hip: { x: 0, y: rest.hip.y / unit } };
    function turn(from, to, angle) {
        const dx = (rest[to].x - rest[from].x) / unit;
        const dy = (rest[to].y - rest[from].y) / unit;
        points[to] = {
            x: points[from].x + dx * cos(angle) - dy * sin(angle),
            y: points[from].y + dx * sin(angle) + dy * cos(angle),
        };
    }
    turn("hip", "neck", lean);
    for (const side of [-1, 1]) {
        const inside = side === inward;
        const prefix = side === 1 ? "right" : "left";
        const shoulder = prefix + "Shoulder", elbow = prefix + "Elbow";
        const hip = prefix + "Hip", knee = prefix + "Knee";
        const pump = side * beat * dance + (inside ? win : -win);
        const upper = -.14 + .06 * sin(phase) - .32 * sad + 1.34 * cheer + .36 * pump
            + (inside ? (index ? .88 : .44) * whisper + .66 * point : shoulderLift)
            + .23 * chuckle + .48 * laugh + .49 * bounce - .32 * snooze;
        const lower = -.19 + .06 * cos(phase) - .36 * sad + 2.25 * cheer + .28 * pump
            + (inside ? (index ? 3.11 : 2.84) * whisper + 1.1 * point : elbowLift - .083 * sweep * sin(swing))
            + .46 * chuckle + .48 * laugh + .95 * bounce - .31 * snooze;
        turn("hip", shoulder, lean);
        turn(shoulder, elbow, lean - side * upper);
        turn(elbow, prefix + "Hand", lean - side * lower);

        const bend = .05 * (1 + sin(phase)) + .15 * sad + .31 * sneeze + .09 * Math.abs(chuckle);
        const kick = (.23 + side * beat * .13) * jump;
        turn("hip", hip, 0);
        turn(hip, knee, -side * (bend + kick));
        turn(knee, prefix + "Foot", side * (.82 * bend + .3 * kick));
    }
    return {
        points, lean, jump, ripple: sin(phase),
        hand: waveOpen > 0 ? -inward : win > .5 || whisper > .26 || point > .9 ? inward : 0,
        open: waveOpen || ease((win - .5) * 2) || (whisper > .26 ? .28 * whisper : 0),
        pointing: point > .9,
        wrist: wrist - .21 * whisper,
        whisper: whisper > .7, snooze: snooze > .3, laugh: laugh > .3,
        sneeze: sneeze > .4, wink: wink > .3, t,
        sad: sad > .3,
        joy: cheer + laugh + sneeze + bounce > .3,
        blink: snooze > .3 || (!reduced && (time + index * 1.2) % 3.8 > 3.67),
    };
}

function paint(canvas, index, gear, ...args) {
    const character = characters[index];
    const frame = pose(character, index, ...args);
    const { points, lean, jump, hand, open, wrist } = frame;
    const hat = gear.head === "dino";
    const ctx = canvas.getContext("2d");
    const scale = Math.min(canvas.width / 914, canvas.height * .00088) * (hat ? .94 : 1);
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height * .95);
    ctx.scale(scale, scale);
    shade(ctx, 0, -3, 288 - 28 * jump, 37, "#3a212644", .28);
    const ground = Math.max(points.leftFoot.y, points.rightFoot.y) + (index ? 55 : 53);
    ctx.translate(0, -ground - (index ? 48 : 86) * jump);
    const model = models[index];
    if (gear.suit === "hero") cape(ctx, points, lean, frame.ripple);
    drawCharacter(ctx, model.legs, points, 1 / character.unit);
    for (const side of [-1, 1]) {
        sleeve(ctx, index, points, side, side === hand ? open : 0, wrist, side === hand && frame.pointing);
    }
    drawCharacter(ctx, model.body, points, 1 / character.unit);
    const torso = model.body.layers[0];
    ctx.translate(points.neck.x, points.neck.y);
    ctx.rotate(lean);
    ctx.translate(-torso.x, -torso.y);
    ctx.save();
    expression(ctx, index, frame);
    if (gear.face === "glasses") glasses(ctx, faces[index].eyeY, frame.sad || frame.wink || frame.snooze);
    flourish(ctx, index, frame);
    ctx.restore();
    if (hat) dinosaur(ctx, index);
}

// The boys react independently, so tapping one never resets the other's pose.
function createCast(left, right) {
    const stage = left.parentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const actors = [left, right].map((canvas, i) => ({
        canvas, i, mood: "idle", started: 0, idleStart: performance.now(),
    }));
    let frame, settle, last = 0;
    let options = {};
    let surprise = 0, nextSurprise = performance.now() + 12000;

    function schedule() {
        if (!frame) frame = requestAnimationFrame(draw);
    }
    function react(actor, mood) {
        actor.started = performance.now();
        if (actor.mood !== "idle") actor.idleStart = actor.started + 3000;
        actor.mood = mood;
        schedule();
    }
    function play(actor, mood) {
        react(actor, mood);
        nextSurprise = actor.started + 12000;
        if (mood !== "wink") options.onPlay?.(actor.i, mood);
    }
    function returnToPlace(actor, now) {
        const { x, y, started } = actor.spring;
        const t = (now - started) / 1000;
        if (t >= .84 || motion.matches) {
            actor.spring = null;
            actor.canvas.style.translate = "";
            return;
        }
        // Damped return from rest. A small overshoot gives the landing weight.
        const k = Math.exp(-8 * t) * (cos(14 * t) + 8 / 14 * sin(14 * t));
        actor.canvas.style.translate = `${k * x}px ${k * y}px`;
    }
    function draw(now) {
        frame = 0;
        clearTimeout(settle);
        if (!actors.some(({ canvas }) => canvas.width && canvas.height)) return;
        if (!characters[0].layers[0].sprite) return schedule();
        if (now >= nextSurprise && options.interactive && !motion.matches) {
            nextSurprise = now + 12000;
            const actor = actors[surprise % 2];
            if (!document.hidden && !document.querySelector("dialog[open]") && !actor.drag && actor.mood === "idle") {
                play(actor, ["wink", "sneeze", "sleep"][surprise++ % 3]);
            }
        }
        let nextSettle = Infinity;
        for (const actor of actors) {
            const { canvas, i } = actor;
            if (actor.spring) returnToPlace(actor, now);
            const elapsed = (now - actor.started) / 1000;
            if (actor.mood !== "idle" && elapsed >= durations[actor.mood]) {
                actor.mood = "idle";
                actor.idleStart = now + 3000;
            }
            const idleTime = Math.max(0, (now - actor.idleStart) / 1000);
            const waveTime = idleTime % waveInterval - waveDelay;
            const waving = waveTime > 0 && waveTime < waveLength;
            if (now - last > 30 || waving || actor.mood !== "idle" || motion.matches) {
                if (canvas.width && canvas.height) {
                    paint(canvas, i, options.gear, now / 1000, actor.mood, elapsed, motion.matches, idleTime);
                }
            }
            if (actor.mood !== "idle") nextSettle = Math.min(nextSettle, durations[actor.mood] - elapsed);
        }
        if (now - last > 30) last = now;
        if (!motion.matches) schedule();
        else if (isFinite(nextSettle)) settle = setTimeout(schedule, nextSettle * 1000 + 20);
    }

    function begin(actor, event) {
        if (!options.interactive || event.button !== 0 || actor.drag) return;
        const { canvas, i } = actor;
        const box = canvas.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        // Allow small fingers a little room around the head and shoes.
        const head = y < (i ? .37 : .45);
        if (Math.abs(x - .5) > (head || y > .67 ? .25 : .39) || y < (i ? .015 : .095)) return;
        canvas.setPointerCapture(event.pointerId);
        const bounds = stage.getBoundingClientRect();
        const start = canvas.style.translate.split(" ").map(parseFloat);
        actor.spring = null;
        actor.drag = {
            id: event.pointerId, head, x: start[0] || 0, y: start[1] || 0,
            clientX: event.clientX, clientY: event.clientY,
            left: bounds.left - box.left - box.width * .2, right: bounds.right - box.right + box.width * .2,
            top: bounds.top - box.top, bottom: bounds.bottom - box.bottom,
        };
    }
    function move(actor, event) {
        const { drag, canvas } = actor;
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.clientX, dy = event.clientY - drag.clientY;
        if (!drag.moving && Math.hypot(dx, dy) < 14) return;
        if (!drag.moving) {
            drag.moving = true;
            stage.classList.add("dragging");
            react(actor, "giggle");
        }
        drag.dx = Math.min(drag.right, Math.max(drag.left, dx));
        drag.dy = Math.min(drag.bottom, Math.max(drag.top, dy));
        canvas.style.translate = `${drag.x + drag.dx}px ${drag.y + drag.dy}px`;
    }
    function release(actor, event) {
        const drag = actor.drag;
        if (!drag || drag.id !== event.pointerId) return;
        actor.drag = null;
        if (!actors.some(a => a.drag?.moving)) stage.classList.remove("dragging");
        actor.spring = {
            x: drag.x + (drag.dx || 0), y: drag.y + (drag.dy || 0), started: performance.now(),
        };
        if (event.type === "pointerup") {
            const dragged = drag.moving && Math.hypot(drag.dx, drag.dy) > 36;
            play(actor, dragged ? "bounce" : drag.head ? "giggle" : "laugh");
        }
        schedule();
    }

    const size = new ResizeObserver(entries => {
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        for (const { target, contentRect } of entries) {
            target.width = Math.round(contentRect.width * ratio);
            target.height = Math.round(contentRect.height * ratio);
        }
        schedule();
    });
    for (const actor of actors) size.observe(actor.canvas);
    motion.addEventListener("change", schedule);
    return {
        configure(next) {
            if (options.interactive !== next.interactive) {
                nextSurprise = performance.now() + 12000;
                stage.classList.remove("dragging");
                for (const actor of actors) {
                    actor.drag = actor.spring = null;
                    actor.canvas.style.translate = "";
                }
            }
            options = next;
            schedule();
        },
        react(next, actorIndex) {
            for (const actor of actors) {
                if (actorIndex == null || actor.i === actorIndex) react(actor, next);
            }
        },
        handle(i, event) {
            const actor = actors[i];
            if (event.type === "pointerdown") begin(actor, event);
            else if (event.type === "pointermove") move(actor, event);
            else if (event.type === "click" && event.detail === 0) play(actor, "giggle");
            else release(actor, event);
        },
        destroy() {
            size.disconnect();
            motion.removeEventListener("change", schedule);
            cancelAnimationFrame(frame);
            clearTimeout(settle);
        },
    };
}

export function Cast({ mood = "idle", reactionId, outfit = 0, interactive, gear = {}, actor, turn, onPlay, t }) {
    const left = useRef(null);
    const right = useRef(null);
    const cast = useRef(null);
    useLayoutEffect(() => {
        cast.current = createCast(left.current, right.current);
        return () => cast.current.destroy();
    }, []);
    useLayoutEffect(() => {
        cast.current.configure({ interactive, gear, onPlay });
    }, [interactive, gear, onPlay]);
    useLayoutEffect(() => {
        wear(gear.suit === "hero" ? "hero" : outfit);
    }, [outfit, gear.suit]);
    useLayoutEffect(() => {
        cast.current.react(mood, actor);
    }, [mood, reactionId, actor, outfit]);

    function controls(i) {
        const name = characters[i].label;
        if (!interactive) return { role: "img", "aria-label": name };
        const handle = event => cast.current.handle(i, event);
        return {
            role: "button", tabIndex: 0, "aria-label": t ? t(`Play with ${name}`, `和 ${name} 玩`) : name,
            onPointerDown: handle, onPointerMove: handle, onPointerCancel: handle, onLostPointerCapture: handle,
            onPointerUp: handle, onClick: handle,
            onKeyDown: event => {
                if (event.key === " " || event.key === "Enter") {
                    event.preventDefault();
                    if (!event.repeat) event.currentTarget.click();
                }
            },
        };
    }
    return <div id="cast" className={interactive ? "playable" : ""}>
        <canvas ref={left} id="silas" data-turn={turn === 0} {...controls(0)} />
        <canvas ref={right} id="nolan" data-turn={turn === 1} {...controls(1)} />
    </div>;
}
