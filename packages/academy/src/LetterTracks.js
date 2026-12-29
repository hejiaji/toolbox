import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Artwork';
import { tracks, advance, distance } from './trackMotion';
import { promptFor } from './prompts';
import { play } from './sound';

const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const path = stroke => 'M' + stroke.map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L');
const stops = stroke => {
    const count = Math.max(1, Math.round((stroke.length - 1) / 58));
    return Array.from({ length: count }, (_, i) => Math.round((i + 1) * (stroke.length - 1) / count));
};

function Star({ x, y, small, filled = true }) {
    return <g transform={`translate(${x} ${y}) scale(${small ? .59 : 1})`}>
        <g className={filled ? small ? 'lt-earned' : 'lt-goal' : ''}>
            {!small && <circle r="20" fill="#fffcee" stroke="#ffc334" strokeWidth="2"/>}
            <path d="M-2-15Q0-20 2-15L6-7 15-6Q20-5 16-1L9 5 11 14Q12 18 8 16L0 12-8 16Q-12 18-11 14L-9 5-16-1Q-20-5-15-6L-6-7Z"
                strokeLinejoin="round" fill={filled ? '#ffdb2a' : '#e6e1c9'} stroke={filled ? '#e6840a' : '#c3b69f'} strokeWidth="2.4"/>
            {filled && <path d="M-10-3L-4-4-1-10" stroke="#fffdb4" strokeWidth="3" fill="none" strokeLinecap="round"/>}
        </g>
    </g>;
}

function Engine({ point, left, moving, help }) {
    return <g transform={`translate(${point.x} ${point.y})`}>
        <g className="lt-engine">
            {!moving && <circle className="lt-pulse" r="28" fill="none" stroke={help ? '#f15d31' : '#0783ed'} strokeWidth="5"/>}
            <circle r="30" fill={help ? '#fff1aa' : '#fffef5'} stroke="#ffb025" strokeWidth="4"/>
            <g transform={left ? 'scale(-1 1)' : undefined}>
                <image href="engine.svg" x="-28" y="-19" width="56" height="42"/>
                <g fill="white" stroke="#b6dff9" strokeWidth="1">
                    <circle className="lt-puff" cx="12" cy="-19" r="4"/>
                    <circle className="lt-puff" cx="12" cy="-19" r="5"/>
                </g>
            </g>
        </g>
    </g>;
}

// The sleeper and rail layers are stationary. Later letters leave gaps to
// trace from memory. The full guide comes back when a child needs help.
const Track = React.memo(function Track({ stroke, active, level }) {
    const d = path(stroke);
    const dash = [undefined, undefined, '60 9', '38 14', '19 18'][level];
    return <g fill="none" strokeLinejoin="round" opacity={active ? 1 : .55}>
        <path d={d} stroke="#a86b40" strokeWidth="33" strokeDasharray="7 7" opacity={dash ? .48 : 1}/>
        <g strokeDasharray={dash}>
            <path d={d} stroke="#254775" strokeWidth="24"/>
            <path d={d} stroke="#ecfaff" strokeWidth="19"/>
            <path d={d} stroke={active ? '#0c96db' : '#a8c5d8'} strokeWidth="14"/>
        </g>
    </g>;
});

function Arrows({ stroke, step, level, stars }) {
    // Fewer direction cues at each stop. The last letter uses the stars alone.
    const gap = [14, 18, 22, 24, 0][level];
    if (!gap) return null;
    return stroke.map((point, i) => {
        if (i % gap || i < step + 9 || i >= stroke.length - 6 ||
            stars.some(j => Math.abs(i - j) < 8)) return null;
        const next = stroke[i + 1];
        const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
        return <g key={i} transform={`translate(${point.x} ${point.y}) rotate(${angle})`}>
            <path d="M-4-5L2 0-4 5" fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3"/>
        </g>;
    });
}

function position(event) {
    const matrix = event.currentTarget.getScreenCTM();
    return { x: (event.clientX - matrix.e) / matrix.a, y: (event.clientY - matrix.f) / matrix.d };
}

export function LetterTracks({ round, t, onChoose, onRepeat, paused }) {
    const { letter, golden, feedback } = round;
    const strokes = tracks[letter];
    const [{ part, step }, setProgress] = useState({ part: 0, step: 0 });
    const [moving, setMoving] = useState(false);
    const [help, setHelp] = useState(false);
    const pointer = useRef(null);
    const stroke = strokes[part];
    const checkpoints = useMemo(() => strokes.map(stops), [strokes]);
    const stars = checkpoints[part];
    const point = stroke[step];
    const complete = step === stroke.length - 1;
    const locked = paused || !!feedback || complete;
    const level = help ? 0 : round.index;
    const { prompt } = promptFor(round, t);

    function release() {
        pointer.current = null;
        setMoving(false);
    }
    useEffect(() => {
        if (locked) release();
    }, [locked]);
    useEffect(() => {
        window.addEventListener('blur', release);
        document.addEventListener('visibilitychange', release);
        return () => {
            window.removeEventListener('blur', release);
            document.removeEventListener('visibilitychange', release);
        };
    }, []);

    function ride(next) {
        if (next <= step) return;
        setHelp(false);
        if (next === stroke.length - 1) {
            release();
            if (part + 1 < strokes.length) {
                play('star');
                setProgress({ part: part + 1, step: 0 });
            } else {
                setProgress({ part, step: next });
                onChoose(letter);
            }
        } else {
            if (stars.some(stop => step < stop && next >= stop)) play('star');
            setProgress({ part, step: next });
        }
    }

    // Only moving the captured pointer advances the train. Lifting a finger
    // parks it on the current rail, including halfway around a curve.
    function start(event) {
        if (locked || pointer.current !== null || !event.isPrimary || event.button !== 0) return;
        if (distance(point, position(event)) > 41) return setHelp(true);
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        setMoving(true);
    }

    function move(event) {
        if (event.pointerId !== pointer.current || locked) return;
        const finger = position(event);
        const next = advance(stroke, step, finger);
        if (next === step) {
            if (distance(point, finger) > 38) setHelp(true);
            return;
        }
        ride(next);
    }

    function lift(event) {
        if (pointer.current === event.pointerId) release();
    }

    function steer(event) {
        const direction = arrows[event.key];
        if (!direction || pointer.current !== null || locked) return;
        event.preventDefault();
        if (!step && event.repeat) return;
        const next = stroke[step + 1];
        const along = (next.x - point.x) * direction[0] + (next.y - point.y) * direction[1];
        if (along >= .55 * distance(point, next)) ride(Math.min(step + 3, stroke.length - 1));
        else if (!event.repeat) setHelp(true);
    }

    const collected = checkpoints.flatMap((list, i) => list.map(stop =>
        i < part || (i === part && stop <= step)));
    const instruction = help ? t('Start at the train', '从火车这里开始') : prompt;
    return <section id="letter-tracks" aria-label={t('Letter Tracks', '字母轨道')}>
        <button className={'ac-prompt' + (golden ? ' ac-gold' : '')} onClick={onRepeat} disabled={locked}>
            {golden && <span className="ac-bonus"><Icon name="star"/>×2</span>}
            <span aria-live="polite">{feedback || instruction}</span>
            <strong>{letter}</strong><Icon name="speaker"/>
        </button>
        <div className="lt-board">
            <svg viewBox="0 0 360 320" role="application" tabIndex={locked ? -1 : 0}
                aria-label={t('Drag the train or use the arrow keys to trace ', '拖动小火车或用方向键描出字母 ') + letter}
                onPointerDown={start} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift}
                onLostPointerCapture={lift} onKeyDown={steer}>
                <path d="M15 50H345 M15 270H345" stroke="#92cfef" strokeWidth="1.6" opacity=".6"/>
                <path d="M15 160H345" stroke="#f4ada8" strokeWidth="1.6" strokeDasharray="6 6"/>
                {strokes.map((line, i) => i > part && <Track key={i} stroke={line} level={level}/>)}
                {!complete && <Track stroke={stroke} active level={level}/>}
                {strokes.slice(0, part + 1).map((line, i) => {
                    if (i === part && !step) return null;
                    const d = path(i === part ? line.slice(0, step + 1) : line);
                    return <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
                        <path d={d} stroke="#087c67" strokeWidth="24"/>
                        <path d={d} stroke="#acffd4" strokeWidth="19"/>
                        <path d={d} stroke="#1fbd88" strokeWidth="14"/>
                    </g>;
                })}
                <Arrows stroke={stroke} step={step} level={level} stars={stars}/>
                {stars.map(i => i > step && <Star key={i} x={stroke[i].x} y={stroke[i].y}/>)}
                {!complete && <Engine key={part} point={point} left={stroke[step + 1].x < point.x}
                    moving={moving && !help} help={help}/>}
                {collected.map((filled, i) => <Star key={i} small filled={filled}
                    x={180 + (i - (collected.length - 1) / 2) * 28} y={301}/>)}
            </svg>
        </div>
    </section>;
}
