import React, { useLayoutEffect, useRef, useState } from 'react';
import { RunnerCat } from './RunnerCat';
import { FinishGate, Island, Spring, Treasure } from './TrailArt';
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

export function RunField({ course, run, paused, onPickup, gear, sky, t }) {
    const [pad] = useState(controls);
    const [pose, setPose] = useState(run.pose);
    const [start] = useState(() => ({ count: run.count, picked: new Set(run.picked) }));
    const scene = useRef(), cat = useRef(), shadow = useRef(), stands = useRef([]);
    const pickup = useRef(onPickup);
    useLayoutEffect(() => { pickup.current = onPickup; });

    useLayoutEffect(() => {
        if (paused) return;
        let frame, previous, dirty;
        let scale, span, base;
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
            const x = Math.max(0, Math.min(run.x - span * .24, course.gate - span * .72));
            scene.current.style.transform = move(-x * scale, base) + ' scale(' + scale + ')';
            sky.current.style.transform = move(-x * scale * .04, 0);
            cat.current.style.transform = move(run.x, -run.y) + ' scaleX(' + run.facing + ')';
            shadow.current.style.transform = move(run.x, run.platform ? -run.y : 0);
            shadow.current.style.opacity = run.platform ? .35 : Math.max(.08, .35 - run.y / 900);
            course.letters.forEach(({ stand }, i) => {
                if (stand.lift) stands.current[i].style.transform = move(0, stand.height - altitude(stand, run.time));
            });
        }

        function notify(event, letter) {
            if (event === 'letter') speak('en', ['letter' + letter], letter);
            else play(event);
            if (event !== 'spring' && event !== 'jump') dirty = true;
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
    const hint = !next ? t('Run to the gate!', '跑到终点！') :
        next.stand.height ? t('Jump to ', '跳起来收集 ') + next.letter :
            t('Run to ', '跑去收集 ') + next.letter;

    return <>
        <div className="run-field" aria-hidden="true">
            <div className="run-scene" ref={scene}>
                <div className="run-path"/>
                <div className="run-gate" style={{ left: course.gate - 69 }}>
                    <FinishGate world={course.world} open={!next}/>
                    {!next && <Icon name="down"/>}
                </div>
                {course.springs.map(x => <div key={x} style={{ left: x - 35 }}><Spring/></div>)}
                {course.letters.map(({ stand, letter }, i) =>
                    <div key={i} ref={el => { stands.current[i] = el; }} className="run-stand"
                        style={{ left: stand.x, bottom: stand.height }}>
                        {stand.height > 0 && <div style={{ left: -stand.width / 2 }}>
                            <Island world={course.world} width={stand.width}/>
                        </div>}
                        {i >= start.count && i < run.count && <i className="run-spark" aria-hidden="true"/>}
                        {i >= run.count && <span className={'run-letter' + (i === run.count ? ' next' : '')}>
                            {i === run.count && <Icon name="down"/>}{letter}
                        </span>}
                    </div>
                )}
                {course.loot.map(({ kind, x, y }, i) => !start.picked.has(i) &&
                    <div key={i} className={'run-treasure' + (run.picked.has(i) ? ' collected' : '')}
                        style={{ left: x - 25, bottom: y - 25 }}>
                        <Treasure kind={kind}/>
                    </div>)}
                <div ref={shadow} className="run-shadow"/>
                <div ref={cat} className="run-cat"><RunnerCat pose={pose} {...gear}/></div>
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
