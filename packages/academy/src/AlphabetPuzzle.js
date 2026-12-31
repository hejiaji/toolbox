import React, { useEffect, useRef, useState } from 'react';
import { alphabet, numbers, shuffle } from './lessons';
import { Icon } from './Artwork';

export function newPuzzle(count = 3, previous = [], sequence = alphabet) {
    // Number clues use the immediate neighbours. ABC recordings also need
    // both B and C beside A, and both X and Y beside Z.
    const spacing = sequence === alphabet ? 3 : 2;
    const pieces = [];
    const choices = shuffle(sequence).sort((a, b) => Number(previous.includes(a)) - Number(previous.includes(b)));
    for (const item of choices) {
        const index = sequence.indexOf(item);
        if (pieces.every(p => Math.abs(sequence.indexOf(p) - index) >= spacing)) pieces.push(item);
        if (pieces.length === Math.min(count, 6)) break;
    }
    // The tray should never reveal the answers from left to right.
    if (pieces.every((p, i) => !i || sequence.indexOf(p) > sequence.indexOf(pieces[i - 1]))) pieces.push(pieces.shift());
    return { open: true, pieces, placed: [] };
}

export function clue(item, t, sequence = alphabet) {
    const i = sequence.indexOf(item);
    const before = sequence[i - 1], after = sequence[i + 1];
    if (!before) return t(`Before ${after}`, `${after} 前面`);
    if (!after) return t(`After ${before}`, `${before} 后面`);
    return t(`Between ${before} and ${after}`, `${before} 和 ${after} 中间`);
}

export function SequencePuzzle({ puzzle, sequence = alphabet, t, paused, onListen, onClue, onPlace, onWrong, onNext }) {
    const numeric = sequence === numbers;
    const { pieces, placed } = puzzle;
    const [piece, selectPiece] = useState(null);
    const [gap, selectGap] = useState(null);
    const [hint, setHint] = useState(null);
    const [wrong, setWrong] = useState(null);
    const [drag, setDrag] = useState(null);
    const pointer = useRef(null);
    const complete = placed.length === pieces.length;
    const remaining = pieces.filter(l => !placed.includes(l));

    function clear() {
        pointer.current = null;
        setDrag(null);
        selectGap(null);
        selectPiece(null);
        setHint(null);
        setWrong(null);
    }
    useEffect(() => {
        if (paused) clear();
    }, [paused]);
    useEffect(() => {
        window.addEventListener('blur', clear);
        return () => window.removeEventListener('blur', clear);
    }, []);
    useEffect(() => {
        if (!wrong) return;
        const timer = setTimeout(() => setWrong(null), 1000);
        return () => clearTimeout(timer);
    }, [wrong]);

    function match(letter, target) {
        clear();
        if (letter === target) return onPlace(letter);
        setWrong({ letter, target });
        onWrong();
    }

    function tapPiece(letter) {
        if (paused || pointer.current) return;
        if (gap) return match(letter, gap);
        clear();
        if (piece !== letter) {
            selectPiece(letter);
            if (hint === letter) setHint(letter);
            onListen(letter);
        }
    }

    function tapGap(letter) {
        if (paused || pointer.current) return;
        if (piece) return match(piece, letter);
        clear();
        if (gap !== letter) {
            selectGap(letter);
            if (hint === letter) setHint(letter);
            onClue(letter);
        }
    }

    function help() {
        if (pointer.current) return;
        const letter = piece || gap || remaining[0];
        setWrong(null);
        setHint(letter);
        onListen(letter);
    }

    // Capture the pointer on the original tile. The floating copy ignores hit
    // testing so a finger can cross the entire board and drop on a blank.
    function start(event) {
        if (paused || !event.isPrimary || event.button !== 0 || pointer.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
    function targetAt(event) {
        return document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-gap]')?.dataset.gap;
    }
    function move(event, letter) {
        const start = pointer.current;
        if (start?.id !== event.pointerId || paused) return;
        if (!start.moving) {
            if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 9) return;
            start.moving = true;
            selectGap(null);
            selectPiece(letter);
            setWrong(null);
            if (hint !== letter) setHint(null);
            onListen(letter);
        }
        setDrag({ x: event.clientX, y: event.clientY, target: targetAt(event) });
    }
    function drop(event, letter) {
        const start = pointer.current;
        if (start?.id !== event.pointerId || paused) return;
        pointer.current = null;
        const target = targetAt(event);
        if (target) match(letter, target);
        else if (!start.moving) tapPiece(letter);
        else clear();
    }
    function cancel(event) {
        if (pointer.current?.id === event.pointerId) clear();
    }

    const title = complete ? t('You did it!', '拼好啦！') : wrong ? t('Try again!', '再试一次！') :
        piece ? t(`Where does ${piece} go?`, `${piece} 放在哪里？`) : gap ? clue(gap, t, sequence) :
        numeric ? t('Drag or tap a number', '拖动或点选数字') :
        t('Drag or tap a letter', '拖动或点选字母');
    const helpButton = <button className="tile puzzle-hint" disabled={paused} onClick={help}
        aria-label={t('Hint', '提示')}>
        <Icon name="bulb"/><span>{t('Hint', '提示')}</span>
    </button>;
    return <section id="learn" className={numeric ? 'alphabet-puzzle number-puzzle' : 'alphabet-puzzle'}
        aria-label={numeric ? t('Number puzzle', '数字拼图') : t('ABC puzzle', '字母拼图')}
        onKeyDown={e => { if (e.key === 'Escape') clear(); }}>
        <div className="piece-tray">
            <div className="puzzle-title" role="status">
                <span>{title}</span>
                <b>{placed.length} / {pieces.length}</b>
                {numeric && !complete && helpButton}
            </div>
            {complete ? <button className="tile puzzle-next" onClick={onNext}>
                {t('Next puzzle', '下一题')} <Icon name="arrow"/>
            </button> :
            <div className="puzzle-pieces" data-size={pieces.length}>
                {pieces.map(letter => placed.includes(letter) ?
                    <span className="piece-done" key={letter} aria-hidden="true"><Icon name="check"/></span> :
                    <button className="tile puzzle-piece" key={letter} data-piece={letter}
                        aria-label={t(`Place ${letter}`, `放置 ${letter}`)} aria-pressed={piece === letter}
                        data-hint={hint === letter} data-wrong={wrong?.letter === letter} disabled={paused}
                        onClick={e => { if (!e.detail) tapPiece(letter); }} onPointerDown={start}
                        onPointerMove={e => move(e, letter)} onPointerUp={e => drop(e, letter)}
                        onPointerCancel={cancel} onLostPointerCapture={cancel}>
                        <span lang="en">{letter}</span>
                    </button>)}
            </div>}
        </div>
        <div className="keys">
            {[...sequence].map(l => remaining.includes(l) ?
                <button className="tile puzzle-gap" key={l} data-gap={l} aria-label={clue(l, t, sequence)}
                    aria-pressed={gap === l} data-hint={hint === l} data-over={drag?.target === l}
                    data-wrong={wrong?.target === l} disabled={paused} onClick={() => tapGap(l)}>
                    <span>?</span>
                </button> :
                <button key={l} className={placed.includes(l) ? 'tile placed' : 'tile fixed-letter'}
                    lang="en" onClick={() => onListen(l)}>
                    <span>{l}</span>{placed.includes(l) && <Icon name="check"/>}
                </button>)}
            {!numeric && (complete ? <div className="puzzle-stars" aria-hidden="true">
                <Icon name="star"/><Icon name="star"/><Icon name="star"/>
            </div> : helpButton)}
        </div>
        {drag && <div aria-hidden="true" className="tile puzzle-piece floating" lang="en"
            style={{ left: drag.x, top: drag.y }}><span>{piece}</span></div>}
    </section>;
}
