import React, { useRef } from 'react';
import { Icon, Picture } from './Artwork';
import { SpaceDefender } from './SpaceDefender';

const games = [
    ['Letter Tracks', '字母轨道'],
    ['Bubble Pop', '戳泡泡', 'Pop the bubble', '戳破泡泡'],
    ['Animal Rescue', '营救动物', 'Unlock the cage', '用钥匙打开笼子'],
    ['Space Defender', '太空保卫战'],
    ['Treasure Hunt', '寻宝记', 'Find the key', '找到宝箱的钥匙'],
    ['Balloon Party', '气球派对', 'Pop in order', '按顺序戳气球'],
];

export function arcadeName(world, t) {
    const [name, zh] = games[world];
    return t(name, zh);
}

function Letter({ children, y = 106, size = 78, dark }) {
    return <text x="80" y={y} fontSize={size} textAnchor="middle" fill={dark ? '#173b77' : '#fffef3'}
        stroke={dark ? '#fffef3' : '#302653'} strokeWidth={size * .088} paintOrder="stroke">{children}</text>;
}

function Bubble({ letter }) {
    return <svg viewBox="0 0 160 160" fill="none">
        <circle cx="80" cy="80" r="72" fill="#d5feff" fillOpacity=".84" stroke="#fff" strokeWidth="4"/>
        <circle cx="80" cy="80" r="65" stroke="#56dbff" strokeWidth="10"/>
        <path d="M32 125Q75 170 125 130" stroke="#ff98e3" strokeWidth="8"/>
        <path d="M24 74Q27 41 60 28M77 24H82M114 125L125 114" stroke="#fff" strokeWidth="11"/>
        <Letter dark>{letter}</Letter>
    </svg>;
}

function Balloon({ letter, color }) {
    return <svg viewBox="0 0 160 190" fill={color} stroke="#fffcee" strokeWidth="5">
        <path d="M80 140C55 160 103 162 76 187" fill="none" stroke="#6056ae"/>
        <path d="M80 130L67 149H93Z"/>
        <path d="M80 137C53 137 18 102 18 63A62 58 0 1 1 142 63C142 102 107 137 80 137Z"/>
        <path d="M30 88Q80 150 130 88Q80 178 30 88" fill="#32105a" opacity=".19" stroke="none"/>
        <path d="M36 49Q41 31 61 23" fill="none" strokeWidth="10" opacity=".8"/>
        <Letter y={92}>{letter}</Letter>
    </svg>;
}

function Cage({ animal, letter }) {
    return <svg viewBox="0 0 160 174">
        <rect x="16" y="21" width="128" height="120" rx="19" fill="#fff3ce" stroke="#834221" strokeWidth="6"/>
        <g className="ac-pet"><g transform="translate(29 16) scale(.6)"><Picture letter={animal}/></g></g>
        <g className="ac-door" stroke="#71381c" strokeWidth="5" fill="#ed993b">
            {[24, 51, 78, 105, 132].map(x => <rect x={x} y="20" width="8" height="107" rx="4" key={x} strokeWidth="3" opacity=".8"/>)}
            <rect x="7" y="9" width="146" height="20" rx="8"/>
            <rect x="7" y="119" width="146" height="20" rx="8"/>
            <path d="M20 16H84M97 16H127M20 126H114" stroke="#ffd977"/>
            <path d="M60 113V97A20 20 0 1 1 100 97V113" fill="none" strokeWidth="9"/>
            <rect x="40" y="94" width="80" height="74" rx="17" fill="#ffd83d"/>
            <Letter dark size={65} y={153}>{letter}</Letter>
        </g>
    </svg>;
}

function Key({ letter, color = '#7745c6' }) {
    return <svg viewBox="0 0 160 195" stroke="#964516" strokeWidth="6" fill="#ffce36">
        <path d="M67 90H93V137H112V155H93V167H112V186H67Z"/>
        <path d="M75 121V177" stroke="#fff684"/>
        <circle cx="80" cy="61" r="56"/>
        <path d="M39 42Q50 19 75 16" fill="none" stroke="#fff9ad" strokeWidth="9"/>
        <circle cx="80" cy="61" r="40" fill={color} stroke="#d98419" strokeWidth="4"/>
        <Letter size={69} y={84}>{letter}</Letter>
    </svg>;
}

function Chest({ letter }) {
    return <svg viewBox="0 0 200 154" stroke="#742d3c" strokeWidth="5" fill="#ffca3d">
        <g className="ac-lid">
            <path d="M9 68V45Q9 11 46 11H154Q191 11 191 45V68Z" fill="#ec5863"/>
            <path d="M23 68V38Q23 23 39 15H59Q44 25 44 41V68ZM177 68V38Q177 23 161 15H141Q156 25 156 41V68Z"/>
            <rect x="4" y="53" width="192" height="19" rx="8"/>
        </g>
        <g className="ac-gems">
            <path fill="#54effe" d="M42 49L52 36H79L89 49L66 77Z"/>
            <path fill="#ff61aa" d="M79 24L89 11H116L126 24L103 52Z"/>
            <path fill="#6af98a" d="M111 46L121 33H148L158 46L135 74Z"/>
        </g>
        <path d="M12 71H188V134Q188 148 174 148H26Q12 148 12 134Z" fill="#cb3952"/>
        <path d="M24 71H44V131H156V71H176V148H24Z"/>
        <rect x="60" y="60" width="80" height="80" rx="17"/>
        <g transform="translate(20 0)"><Letter dark size={68} y={123}>{letter}</Letter></g>
    </svg>;
}

function useControls(world, round, onChoose, locked) {
    const drag = useRef();

    function select(letter) {
        if (locked || round.missed.includes(letter)) return;
        onChoose(letter);
    }

    function start(event) {
        if (locked || !event.isPrimary || event.button !== 0) return;
        const key = event.target.closest('[data-key]');
        if (!key) return;
        const { currentTarget, pointerId, clientX: x, clientY: y } = event;
        drag.current = { x, y, pointerId, key, field: currentTarget.getBoundingClientRect() };
    }

    function move(event) {
        const d = drag.current;
        if (!d || d.pointerId !== event.pointerId || locked) return;
        const dx = event.clientX - d.x;
        const dy = event.clientY - d.y;
        if (!d.moving) {
            if (Math.hypot(dx, dy) < 7) return;
            event.currentTarget.setPointerCapture(d.pointerId);
            d.moving = true;
        }
        d.key.style.translate = dx + 'px ' + dy + 'px';
        d.key.classList.add('ac-drag');
    }

    function release(event) {
        const d = drag.current;
        if (!d || d.pointerId !== event.pointerId) return;
        drag.current = null;
        if (!d.moving) return;
        d.key.style.translate = '';
        d.key.classList.remove('ac-drag');
        const x = (event.clientX - d.field.left) / d.field.width;
        const y = (event.clientY - d.field.top) / d.field.height;
        if (locked || event.type === 'pointercancel' || x < 0 || x > 1 || y < 0 || y > 1) return;
        if (world === 4) {
            if (y >= .58 && Math.abs(x - .5) < .26) select(d.key.dataset.key);
        } else {
            // The cages can wrap onto a second row in portrait.
            const lock = document.elementFromPoint(event.clientX, event.clientY)?.closest('button[data-option]:enabled');
            if (lock && event.currentTarget.contains(lock)) select(lock.dataset.option);
        }
    }

    return { select, events: { onPointerDown: start, onPointerMove: move, onPointerUp: release, onPointerCancel: release } };
}

const colors = ['#eb3e62', '#3a8afb', '#13c487', '#9c64ec', '#ff9b28', '#13acc9', '#ee519e', '#5b66dc', '#82ba22', '#fb673c'];
const animals = 'LEZBDPT';
const themes = [null, 'bubbles', 'rescue', null, 'treasure', 'balloons'];

// Moving the balloons between trips keeps the sequence a letter challenge.
// Using the deck itself as the seed preserves their positions on resume.
function balloons(deck) {
    const row = [...deck];
    for (let i = row.length - 1; i > 0; i--) {
        const j = deck[i].charCodeAt(0) % (i + 1);
        [row[i], row[j]] = [row[j], row[i]];
    }
    return row;
}

function Target({ world, letter, index, step }) {
    switch (world) {
        case 1: return <Bubble letter={letter}/>;
        case 2: return <Cage letter={letter} animal={animals[(index + step) % animals.length]}/>;
        case 4: return <Key letter={letter} color={colors[index]}/>;
        default: return <Balloon letter={letter} color={colors[index]}/>;
    }
}

export function Arcade(props) {
    if (props.world === 3) return <SpaceDefender key={props.round.index} {...props}/>;
    return <LetterGame {...props}/>;
}

function LetterGame({ world, round, t, onChoose, onRepeat, paused }) {
    const { letter, feedback, missed, options, deck, index, golden } = round;
    const locked = paused || Boolean(feedback);
    const { select, events } = useControls(world, round, onChoose, locked);
    const [, , prompt, zh] = games[world];
    const targets = world === 5 ? balloons(deck) : options;
    const hint = missed.length >= 2;
    const action = hint ? t('Follow the glow!', '试试发光的那个！') : t(prompt, zh);
    const guide = world === 2 ? t('Drag the key or tap a lock', '拖动钥匙或轻点锁') :
        world === 4 ? t('Drag a key to the chest or tap it', '拖动钥匙到宝箱或轻点钥匙') : null;

    return <section className={'arcade ac-' + themes[world]} aria-label={arcadeName(world, t)}
        data-paused={paused} data-win={!!feedback}>
        <button className={'ac-prompt' + (golden ? ' ac-gold' : '')} onClick={onRepeat} disabled={locked}>
            {golden && <span className="ac-bonus"><Icon name="star"/>×2</span>}
            <span aria-live="polite">{feedback || action}</span>
            <strong>{letter}</strong><Icon name="speaker"/>
        </button>
        <div className="ac-field" style={{ '--count': targets.length, '--half': Math.ceil(targets.length / 2) }} {...events}>
            <div className="ac-lanes">
                {targets.map((l, i) => {
                    const right = l === letter;
                    const popped = world === 5 && deck.indexOf(l) < index;
                    const wrong = missed.includes(l);
                    const state = popped ? 'gone' : wrong ? 'wrong' : right && feedback ? 'won' : right && hint ? 'hint' : '';
                    return <button type="button" key={world === 5 ? l : index + l}
                        className="ac-lane" aria-label={l} aria-hidden={popped || undefined} data-state={state} data-option={l}
                        data-key={world === 4 && !wrong ? l : undefined}
                        style={{ '--offset': -i * .69 + 's' }} disabled={locked || wrong || popped} onClick={() => select(l)}>
                        <span className="ac-item" aria-hidden="true">
                            <Target world={world} letter={l} index={i} step={index}/>
                        </span>
                    </button>;
                })}
            </div>
            {world === 2 && <div className="ac-tool" aria-hidden="true" data-key={letter}><Key letter={letter}/></div>}
            {world === 4 && <div className="ac-tool" aria-hidden="true"><Chest letter={letter}/></div>}
        </div>
        {guide && <p className="ac-guide">{guide}</p>}
    </section>;
}
