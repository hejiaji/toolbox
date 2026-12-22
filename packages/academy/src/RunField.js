import React, { useLayoutEffect, useRef, useState } from 'react';
import { RunnerCat } from './RunnerCat';
import { Bramble, FinishGate, Island, JumpCue, PawLock, PawSwitch, Spring, Treasure } from './TrailArt';
import { altitude, step } from './trail';
import { Icon } from './Artwork';
import { play, speak } from './sound';

const keys = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: 0, Space: 0, KeyW: 0 };

function controls() {
    const input = { direction: 0, jump: false };
    const held = new Map();
    let pulseUntil = 0;

    function press(id, direction) {
        if (!direction) {
            input.jump = true;
            return;
        }
        held.set(id, direction);
        input.direction = direction;
        pulseUntil = performance.now() + 160;
    }
    function reset() {
        held.clear();
        pulseUntil = 0;
        input.direction = 0;
        input.jump = false;
    }

    // A short tap takes a step. An interrupted hold should stop immediately.
    function cancel(event) {
        if (held.delete(event.pointerId) && !held.size) {
            pulseUntil = 0;
            input.direction = 0;
        }
    }

    function bind(direction) {
        return {
            onPointerDown(event) {
                event.currentTarget.setPointerCapture(event.pointerId);
                press(event.pointerId, direction);
            },
            onPointerUp: event => held.delete(event.pointerId),
            onPointerCancel: cancel,
            onLostPointerCapture: cancel,
            onClick(event) {
                if (!event.detail) {
                    press('assist', direction);
                    held.delete('assist');
                }
            },
        };
    }

    return {
        input, reset, bind,
        down(event) {
            if (!(event.code in keys) || event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.code === 'Space' && event.target.matches('button:focus-visible')) return;
            event.preventDefault();
            if (!event.repeat) press(event.code, keys[event.code]);
        },
        up: event => held.delete(event.code),
        update(now) {
            if (held.size) input.direction = [...held.values()].at(-1);
            else if (now > pulseUntil) input.direction = 0;
        },
    };
}

const move = (x, y) => 'translate3d(' + x + 'px,' + y + 'px,0)';

const arrow = <svg viewBox="0 0 64 48" aria-hidden="true">
    <path d="M6 17H33V6L58 24 33 42V31H6Z" fill="currentColor"
        stroke="currentColor" strokeWidth="6" strokeLinejoin="round"/>
</svg>;

function guidance(course, run) {
    if (run.retry) return run.retry.reason;
    const next = course.letters[run.count];
    if (!next) return 'finish';
    const locked = next.pad && !run.unlocked;
    const goal = locked ? next.pad.x : next.stand.x;
    if (course.thorns.some(x => x > run.x && x < goal && x - run.x < 240)) return 'jump';
    if (course.thorns.some(x => x < run.x && x > goal && run.x - x < 240)) return 'jumpBack';
    if (run.x > goal + 60) return locked ? 'pawBack' : 'back';
    if (locked) return 'paw';
    if (next.decoy) return 'choose';
    if (next.double && !run.platform) return 'double';
    if (!next.stand.height) return 'run';
    return course.training ? 'up' : 'land';
}

function hintFor(cue, letter, t) {
    switch (cue) {
        case 'finish': return t('Run to the gate!', '跑到终点！');
        case 'letter': return t('Try the other path!', '换条路试试！');
        case 'thorns': return t('Ouch! Jump over!', '哎呀！跳过去！');
        case 'jump': return t('Jump over the thorns!', '跳过荆棘！');
        case 'jumpBack': return t('← Jump back over!', '← 往回跳过荆棘！');
        case 'paw': return t('Step on the paw!', '踩一下爪印！');
        case 'pawBack': return t('← Back to the paw!', '← 回去踩爪印！');
        case 'back': return t('← Back to ', '← 回去找 ') + letter;
        case 'choose': return t('Find ', '找出 ') + letter;
        case 'double': return t('Jump twice!', '连跳两次！');
        case 'up': return t('Jump to ', '跳起来收集 ') + letter;
        case 'land': return t('Land on ', '跳到平台上收集 ') + letter;
        default: return t('Run to ', '跑去收集 ') + letter;
    }
}

export function RunField({ course, run, paused, onPickup, gear, sky, t }) {
    const [pad] = useState(controls);
    const [cue, setCue] = useState(() => guidance(course, run));
    const [pose, setPose] = useState(run.pose);
    const [start] = useState(() => ({ count: run.count, picked: new Set(run.picked) }));
    const scene = useRef(), cat = useRef(), shadow = useRef(), stands = useRef([]);
    const pickup = useRef(onPickup);
    useLayoutEffect(() => { pickup.current = onPickup; });

    useLayoutEffect(() => {
        if (paused) return;
        let frame, previous, dirty;
        let scale, span, base, camera;
        let lastCue = guidance(course, run);
        const screen = scene.current.parentElement;

        function resize() {
            const { width, height } = screen.getBoundingClientRect();
            // Keep the next ledge and the entire gate in reach on narrow screens.
            // Portrait has a second row of controls above the play area.
            const portrait = width <= height * .9;
            scale = Math.min(width / 630, height / (portrait ? 825 : 648));
            span = width / scale;
            base = height * (portrait ? .715 : .748);
            draw();
        }

        function draw() {
            // Keep the letter in view when the cat passes it to reach a switch.
            const focus = course.letters[run.count]?.stand.x ?? course.gate;
            const ahead = Math.max(0, Math.min(run.x - focus, span * .44));
            const aim = Math.max(0, Math.min(run.x - span * .24 - ahead, course.gate - span * .72));
            camera = camera === undefined || Math.abs(aim - camera) > span / 2 ? aim :
                camera + (aim - camera) * .25;
            scene.current.style.transform = move(-camera * scale, base) + ' scale(' + scale + ')';
            sky.current.style.transform = move(-camera * scale * .04, 0);
            cat.current.style.transform = move(run.x, -run.y) + ' scaleX(' + run.facing + ')';
            shadow.current.style.transform = move(run.x, run.platform ? -run.y : 0);
            shadow.current.style.opacity = run.platform ? .35 : Math.max(.08, .35 - run.y / 900);
            course.letters.forEach(({ stand }, i) => {
                if (stand.lift) stands.current[i].style.transform = move(0, stand.height - altitude(stand, run.time));
            });
        }

        function notify(event, letter) {
            if (event === 'letter') speak('en', ['letter' + letter], letter);
            else play(event === 'unlock' ? 'happy' : event);
            if (event !== 'spring' && event !== 'jump' && event !== 'retry') dirty = true;
        }
        function tick(now) {
            let elapsed = Math.min((now - (previous ?? now)) / 1000, .067);
            previous = now;
            const last = run.pose;
            while (elapsed > 0) {
                const dt = Math.min(elapsed, 1 / 120);
                pad.update(now);
                step(course, run, pad.input, dt, notify);
                elapsed -= dt;
            }
            draw();
            if (last !== run.pose) setPose(run.pose);
            const currentCue = guidance(course, run);
            if (currentCue !== lastCue) {
                lastCue = currentCue;
                setCue(currentCue);
            }
            // One save even when multiple pickups land on the same frame.
            if (dirty) pickup.current();
            dirty = false;
            if (!run.won) frame = requestAnimationFrame(tick);
        }

        const release = () => pad.reset();
        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('keydown', pad.down);
        window.addEventListener('keyup', pad.up);
        window.addEventListener('blur', release);
        document.addEventListener('visibilitychange', release);
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            release();
            window.removeEventListener('resize', resize);
            window.removeEventListener('keydown', pad.down);
            window.removeEventListener('keyup', pad.up);
            window.removeEventListener('blur', release);
            document.removeEventListener('visibilitychange', release);
        };
    }, [course, run, pad, paused, sky]);

    const next = course.letters[run.count];
    const hint = hintFor(cue, next?.letter, t);

    return <>
        <div className="run-field" aria-hidden="true">
            <div className="run-scene" ref={scene}>
                <div className="run-path"/>
                <div className="run-gate" style={{ left: course.gate - 69 }}>
                    <FinishGate world={course.world} open={!next}/>
                    {!next && <Icon name="down"/>}
                </div>
                {course.springs.map(x => <div key={x} style={{ left: x - 35 }}><Spring/></div>)}
                {course.thorns.map(x => <div key={x} style={{ left: x - 42 }}><Bramble/></div>)}
                {next?.pad && <div className="run-switch" style={{ left: next.pad.x - next.pad.width / 2 }}>
                    <PawSwitch active={run.unlocked}/>
                    {!run.unlocked && <Icon name="down"/>}
                </div>}
                {course.letters.map(({ stand, letter, pad, other, decoy, double }, i) => {
                    const current = i === run.count;
                    const locked = pad && !(current && run.unlocked);
                    const active = current && !locked;
                    return <React.Fragment key={i}>
                        <div ref={el => { stands.current[i] = el; }} className="run-stand"
                            style={{ left: stand.x, bottom: stand.height }}>
                            {stand.height > 0 && <div style={{ left: -stand.width / 2 }}>
                                <Island world={course.world} width={stand.width}/>
                                {active && double && <JumpCue/>}
                            </div>}
                            {i >= start.count && i < run.count && <i className="run-spark"/>}
                            {(current || (i > run.count && !decoy)) &&
                                <span className={'run-letter' + (active ? ' next' : '')}>
                                    {active && !decoy && <Icon name="down"/>}{letter}
                                    {locked && <PawLock/>}
                                </span>}
                        </div>
                        {decoy && <div className="run-stand" style={{ left: stand.x, bottom: other?.height || 0 }}>
                            {other && <div style={{ left: -other.width / 2 }}>
                                <Island world={course.world} width={other.width}/>
                                {current && double && <JumpCue/>}
                            </div>}
                            {current && <span className="run-letter next">{decoy}</span>}
                        </div>}
                    </React.Fragment>;
                })}
                {course.loot.map(({ kind, x, y }, i) => !start.picked.has(i) &&
                    <div key={i} className={'run-treasure' + (run.picked.has(i) ? ' collected' : '')}
                        style={{ left: x - 25, bottom: y - 25 }}>
                        <Treasure kind={kind}/>
                    </div>)}
                <div ref={shadow} className="run-shadow"/>
                <div ref={cat} className={'run-cat' + (run.retry ? ' retry' : '')}><RunnerCat pose={pose} {...gear}/></div>
            </div>
        </div>
        <div className="run-pad">
            <button className="tile pair" aria-label={t('Move left', '向左跑')} {...pad.bind(-1)}>{arrow}</button>
            <button className="tile pair" aria-label={t('Move right', '向右跑')} {...pad.bind(1)}>{arrow}</button>
            <span aria-live="polite">{hint}</span>
            <button className="tile" {...pad.bind(0)}><Icon name="arrow"/>{t('Jump', '跳跃')}</button>
        </div>
    </>;
}
