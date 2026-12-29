import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './Artwork';
import { promptFor } from './prompts';

const colors = ['#0787dc', '#f26826', '#0ba272', '#9451de', '#db3977', '#148f9f'];
const upper = tile => tile === tile.toUpperCase();

function Cord({ from, to, color, retry }) {
    const bend = (to.x - from.x) * .35;
    const curve = `M${from.x} ${from.y} C${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`;
    return <g className={retry ? 'retry' : ''}>
        <path d={curve} vectorEffect="non-scaling-stroke" stroke="white" />
        <path d={curve} vectorEffect="non-scaling-stroke" stroke={color} />
    </g>;
}

export function Connect({ round, t, onChoose, onRepeat, onListen, paused }) {
    const { deck, lower, index, feedback, letter, golden } = round;
    const rows = [...deck].sort();
    const solved = deck.slice(0, index + Number(!!feedback));
    const [selected, select] = useState(null);
    const [trace, setTrace] = useState(null);
    const [wrong, setWrong] = useState(null);
    const pointer = useRef(null);
    const active = trace?.tile || selected;
    const locked = !!feedback || paused;
    const { prompt, text } = promptFor(round, t);

    function cancel() {
        pointer.current = null;
        setTrace(null);
        select(null);
        setWrong(null);
    }
    useEffect(() => {
        if (locked) cancel();
    }, [locked]);
    useEffect(() => {
        if (!wrong) return;
        const timer = setTimeout(() => setWrong(null), 850);
        return () => clearTimeout(timer);
    }, [wrong]);
    useEffect(() => {
        window.addEventListener('blur', cancel);
        return () => window.removeEventListener('blur', cancel);
    }, []);

    // Both the button centres and the paths use the same 100 x 100 coordinate space.
    function socket(tile) {
        const left = upper(tile);
        const row = (left ? rows : lower).indexOf(tile.toUpperCase());
        return { x: left ? 20 : 80, y: (row + .5) * 100 / rows.length };
    }

    function connect(a, b) {
        const [big, small] = upper(a) ? [a, b] : [b, a];
        select(null);
        if (big !== small.toUpperCase()) setWrong([big, small]);
        onChoose(small.toUpperCase(), big);
    }

    function tap(tile) {
        if (locked) return;
        setWrong(null);
        if (selected && upper(tile) !== upper(selected)) return connect(selected, tile);
        select(selected === tile ? null : tile);
        if (selected !== tile) onListen(tile.toUpperCase());
    }

    function start(event, tile) {
        if (locked || !event.isPrimary || event.button !== 0 || pointer.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = { id: event.pointerId, tile, x: event.clientX, y: event.clientY };
        setWrong(null);
    }

    function move(event) {
        const start = pointer.current;
        if (start?.id !== event.pointerId) return;
        if (!start.dragging) {
            if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 12) return;
            start.dragging = true;
            select(null);
            onListen(start.tile.toUpperCase());
        }
        const box = event.currentTarget.getBoundingClientRect();
        setTrace({ tile: start.tile, x: (event.clientX - box.left) * 100 / box.width,
            y: (event.clientY - box.top) * 100 / box.height });
    }

    function drop(event) {
        const start = pointer.current;
        if (start?.id !== event.pointerId) return;
        pointer.current = null;
        setTrace(null);
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        const tile = hit?.closest('button[data-tile]:enabled')?.dataset.tile;
        if (!tile || locked) return;
        if (upper(tile) !== upper(start.tile)) connect(start.tile, tile);
        else if (!start.dragging && tile === start.tile) tap(tile);
    }

    function cancelPointer(event) {
        if (pointer.current?.id === event.pointerId) cancel();
    }

    function button(tile) {
        const big = tile.toUpperCase();
        const done = solved.includes(big);
        const suggested = !locked && !active && letter === tile;
        const label = upper(tile) ? t('Uppercase ', '大写字母 ') : t('Lowercase ', '小写字母 ');
        const state = done ? 'done' : wrong?.includes(tile) ? 'wrong' :
            tile === active ? 'selected' : suggested ? 'suggested' : '';
        return <button key={tile} data-tile={tile} className={state} disabled={done || paused}
            aria-label={label + tile + (done ? t(' matched', ' 已连线') : '')}
            aria-pressed={active === tile} style={{ '--cord': colors[rows.indexOf(big)] }}
            onPointerDown={event => start(event, tile)}
            onClick={event => { if (!event.detail) tap(tile); }}>
            <span lang="en">{tile}</span>
            <i>{done && <Icon name="check"/>}</i>
        </button>;
    }

    const instruction = feedback || (wrong ? t('Try again!', '再试一次！') :
        active ? t('Find its match!', '找一找它的伙伴！') : t('Drag or tap two letters', '拖动或点选字母配对'));
    return <section id="connect" aria-label={prompt} onKeyDown={e => { if (e.key === 'Escape') cancel(); }}>
        <button className="connect-prompt" disabled={locked} onClick={() => onRepeat(active?.toUpperCase())}
            aria-label={t('Hear again. ', '再听一遍。') + (active || text)}>
            <Icon name="speaker"/>
            <span role="status">{instruction}</span>
            {golden && <b><Icon name="star"/>×2</b>}
        </button>
        <div className="connect-board">
            <div className="connect-field" onPointerMove={move} onPointerUp={drop}
                onPointerCancel={cancelPointer} onLostPointerCapture={cancelPointer}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    {solved.map(l => <Cord key={l} from={socket(l)} to={socket(l.toLowerCase())}
                        color={colors[rows.indexOf(l)]}/>)}
                    {trace && <Cord from={socket(trace.tile)} to={trace} color={colors[rows.indexOf(trace.tile.toUpperCase())]}/>}
                    {wrong && <Cord from={socket(wrong[0])} to={socket(wrong[1])} color="#ed4153" retry/>}
                </svg>
                <div className="capitals">{rows.map(button)}</div>
                <div className="smalls">{lower.map(l => button(l.toLowerCase()))}</div>
            </div>
        </div>
    </section>;
}
