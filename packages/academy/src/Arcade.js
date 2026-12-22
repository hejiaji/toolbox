import React, { useRef } from 'react';
import { Icon, Picture } from './Artwork';

const games = [
    ['Apple Catch', '接苹果', 'Catch the apple', '移动篮子接苹果'],
    ['Bubble Pop', '戳泡泡', 'Pop the bubble', '戳破泡泡'],
    ['Animal Rescue', '营救动物', 'Unlock the cage', '用钥匙打开笼子'],
    ['Rocket Adventure', '火箭冒险', 'Fly through', '驾驶火箭穿过'],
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

function Apple({ letter }) {
    return <svg viewBox="0 0 160 160">
        <path d="M77 51Q84 25 68 12" fill="none" stroke="#753b1d" strokeWidth="10"/>
        <path d="M81 40Q80 4 126 9Q121 43 81 40" fill="#9fe644" stroke="#237e39" strokeWidth="5"/>
        <path d="M80 45C16 11 -1 91 38 138Q55 155 80 144Q105 155 122 138C161 91 144 11 80 45Z"
            fill="#ff4752" stroke="#a91a39" strokeWidth="6"/>
        <path d="M27 99Q42 134 80 125Q118 134 133 99Q123 155 80 141Q37 155 27 99" fill="#db2343"/>
        <path d="M35 73Q38 56 55 53" fill="none" stroke="#ffc1b0" strokeWidth="9"/>
        <Letter y={118} size={72}>{letter}</Letter>
    </svg>;
}

function Basket() {
    return <svg viewBox="0 0 180 94" fill="#ffc65b" stroke="#7c391f" strokeWidth="5">
        <path d="M17 14H163L149 77Q147 89 135 89H45Q33 89 31 77Z" fill="#e68b30"/>
        <path d="M26 37H154L151 51H29ZM31 64H149L144 78H36Z" stroke="none"/>
        <path d="M47 25L57 87M76 25L79 87M104 25L101 87M133 25L123 87" fill="none" stroke="#9d5020" strokeWidth="7"/>
        <rect x="5" y="5" width="170" height="23" rx="11"/>
        <path d="M18 12H128M141 12H157" stroke="#fff4ae"/>
        <circle cx="90" cy="52" r="24" fill="#fff8ce" stroke="#b95821"/>
        <path d="M77 49Q80 42 90 47Q100 42 103 49Q108 60 96 66H84Q72 60 77 49" fill="#f04c3b" stroke="none"/>
        <path d="M88 43Q89 32 100 35Q98 43 88 43" fill="#35975b" stroke="none"/>
    </svg>;
}

function Portal({ letter }) {
    return <svg viewBox="0 0 160 160">
        <circle cx="80" cy="80" r="70" fill="#121456" stroke="#b5aaff" strokeWidth="6"/>
        <circle cx="80" cy="80" r="62" fill="#3849c8" stroke="#484286" strokeWidth="8"/>
        <circle cx="80" cy="80" r="55" fill="#1f2e89" stroke="#65ffff" strokeWidth="6"/>
        <g className="ac-spin" fill="none">
            <circle cx="80" cy="80" r="65" stroke="#ffce47" strokeWidth="8" strokeDasharray="23 45"/>
            <circle cx="80" cy="80" r="47" stroke="#849eff" strokeWidth="3" strokeDasharray="9 28"/>
        </g>
        <Letter>{letter}</Letter>
    </svg>;
}

function Rocket() {
    return <svg viewBox="0 0 112 166" stroke="#242661" strokeWidth="5">
        <path className="ac-fire" fill="#ff963b" stroke="#ffe865" d="M38 109Q37 146 56 162Q75 146 74 109Z"/>
        <path d="M49 115Q49 132 56 140Q63 132 63 115Z" fill="white" stroke="none"/>
        <rect x="33" y="98" width="46" height="21" rx="8" fill="#8ca2ec"/>
        <path d="M31 60Q4 76 7 118L34 98H78L105 118Q108 76 81 60Z" fill="#ff4a67"/>
        <path d="M56 4Q14 38 32 103H80Q98 38 56 4Z" fill="#fbffff"/>
        <path d="M56 4Q43 15 35 32H77Q69 15 56 4Z" fill="#ff4a67"/>
        <circle cx="56" cy="63" r="18" fill="#399eee"/>
        <path d="M47 60L53 54" stroke="white"/>
        <path d="M33 91H79" stroke="#ff4a67" strokeWidth="8"/>
    </svg>;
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

// An entire lane can be tapped or focused. Dragging is an alternate way to steer
// the basket/rocket or carry a key. No choice is committed until the finger lifts.
function useControls(world, round, onChoose, locked) {
    const drag = useRef();
    const rider = useRef();
    const apple = useRef();
    const steering = world === 0 || world === 3;
    const { options, missed } = round;

    function select(letter) {
        if (locked || missed.includes(letter)) return;
        if (steering) rider.current.style.left = (options.indexOf(letter) + .5) * 100 / options.length + '%';
        if (world === 0 && letter === round.letter) {
            // Catch from this apple's current height, even halfway through a fall.
            const lane = apple.current.parentElement.getBoundingClientRect();
            const offset = apple.current.getBoundingClientRect().top - lane.top;
            apple.current.style.setProperty('--fall-from', offset + 'px');
        }
        onChoose(letter);
    }

    function start(event) {
        if (locked || !event.isPrimary || event.button !== 0) return;
        const key = event.target.closest('[data-key]');
        if (!steering && !key) return;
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
        if (steering) {
            const offset = (event.clientX - d.field.left) / d.field.width;
            rider.current.style.left = Math.max(0.1, Math.min(.9, offset)) * 100 + '%';
        } else {
            d.key.style.translate = dx + 'px ' + dy + 'px';
            d.key.classList.add('ac-drag');
        }
    }

    function release(event) {
        const d = drag.current;
        if (!d || d.pointerId !== event.pointerId) return;
        drag.current = null;
        if (!d.moving) return;
        if (d.key) {
            d.key.style.translate = '';
            d.key.classList.remove('ac-drag');
        }
        const x = (event.clientX - d.field.left) / d.field.width;
        const y = (event.clientY - d.field.top) / d.field.height;
        if (locked || event.type === 'pointercancel' || x < 0 || x > 1 || y < 0 || y > 1) return;
        if (world === 4) {
            if (y > .48 && Math.abs(x - .5) < .26) select(d.key.dataset.key);
        } else if (steering || y < .68) {
            select(options[Math.min(options.length - 1, Math.floor(x * options.length))]);
        }
    }

    return { rider, apple, select, events: { onPointerDown: start, onPointerMove: move, onPointerUp: release, onPointerCancel: release } };
}

const colors = ['#eb3e62', '#3a8afb', '#13c487', '#9c64ec', '#ff9b28', '#13acc9'];
const animals = 'LEZBDPT';
const themes = ['orchard', 'bubbles', 'rescue', 'orbit', 'treasure', 'balloons'];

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
        case 0: return <Apple letter={letter}/>;
        case 1: return <Bubble letter={letter}/>;
        case 2: return <Cage letter={letter} animal={animals[(index + step) % animals.length]}/>;
        case 3: return <Portal letter={letter}/>;
        case 4: return <Key letter={letter} color={colors[index]}/>;
        default: return <Balloon letter={letter} color={colors[index]}/>;
    }
}

export function Arcade({ world, round, t, onChoose, onRepeat, paused }) {
    const { letter, feedback, missed, options, deck, index, golden } = round;
    const locked = paused || Boolean(feedback);
    const { rider, apple, select, events } = useControls(world, round, onChoose, locked);
    const [, , prompt, zh] = games[world];
    const targets = world === 5 ? balloons(deck) : options;
    const hint = missed.length >= 2;
    const action = hint ? t('Follow the glow!', '试试发光的那个！') : t(prompt, zh);
    const guide = world === 0 ? t('Slide the basket or tap an apple', '拖动篮子或轻点苹果') :
        world === 2 ? t('Drag the key or tap a lock', '拖动钥匙或轻点锁') :
        world === 3 ? t('Steer the rocket or tap a ring', '拖动火箭或轻点光环') :
        world === 4 ? t('Drag a key to the chest or tap it', '拖动钥匙到宝箱或轻点钥匙') : null;

    return <section className={'arcade ac-' + themes[world]} aria-label={arcadeName(world, t)}
        data-paused={paused} data-win={!!feedback}>
        <button className={'ac-prompt' + (golden ? ' ac-gold' : '')} onClick={onRepeat} disabled={locked}>
            {golden && <span className="ac-bonus"><Icon name="star"/>×2</span>}
            <span aria-live="polite">{feedback || action}</span>
            <strong>{letter}</strong><Icon name="speaker"/>
        </button>
        <div className="ac-field" {...events}>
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
                        <span className="ac-item" aria-hidden="true" ref={world === 0 && right ? apple : null}>
                            <Target world={world} letter={l} index={i} step={index}/>
                        </span>
                    </button>;
                })}
            </div>
            {(world === 0 || world === 3) && <div className="ac-rider" ref={rider} aria-hidden="true">
                {world === 0 ? <Basket/> : <Rocket/>}
            </div>}
            {world === 2 && <div className="ac-tool" aria-hidden="true" data-key={letter}><Key letter={letter}/></div>}
            {world === 4 && <div className="ac-tool" aria-hidden="true"><Chest letter={letter}/></div>}
        </div>
        {guide && <p className="ac-guide">{guide}</p>}
    </section>;
}
