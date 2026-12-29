import React, { useRef, useState } from 'react';
import { Avatar, Icon } from './Artwork';

export function Starship() {
    return <svg className="sd-ship" viewBox="0 0 320 194" aria-hidden="true"
        stroke="#192758" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <defs>
            <linearGradient id="sd-glass" x2="0" y2="1">
                <stop stopColor="#b7ffff"/><stop offset=".5" stopColor="#33c9ff"/><stop offset="1" stopColor="#1277cc"/>
            </linearGradient>
            <clipPath id="sd-helm"><circle cx="35" cy="35" r="33"/></clipPath>
        </defs>
        {[82, 238].map(x => <g key={x} transform={'translate(' + x + ' 126)'}>
            <g className="sd-exhaust" stroke="none">
                <path d="M-16 0Q-16 38 0 62Q16 38 16 0" fill="#38dbff"/>
                <path d="M-10 0Q-9 30 0 45Q9 30 10 0" fill="#fffcd5"/>
            </g>
            <rect x="-22" y="-17" width="44" height="28" rx="8" fill="#4359a6"/>
            <path d="M-14 9H14" stroke="#6cfeff"/>
        </g>)}
        <path d="M83 68L14 107Q-4 124 20 126L160 116L300 126Q324 124 306 107L237 68" fill="#fa415b"/>
        <path d="M24 109L73 82M296 109L247 82" stroke="#ffb44e"/>
        <path d="M144 37L152 10Q160 -1 168 10L176 37" fill="#fff"/>
        <circle cx="160" cy="11" r="8" fill="#72faff" stroke="#2566c9"/>
        <path d="M68 109Q56 25 139 25H181Q264 25 252 109Z" fill="url(#sd-glass)"/>
        <path d="M80 77Q86 41 129 34M139 34H150" stroke="#fff" strokeWidth="6"/>
        {[0, 1].map(i => <g key={i} transform={'translate(' + (88 + i * 74) + ' 36)'}>
            <circle cx="35" cy="35" r="35" fill="#fdf3d6" strokeWidth="4"/>
            <g clipPath="url(#sd-helm)" stroke="none">
                <svg width="70" height="70"><Avatar index={i}/></svg>
            </g>
        </g>)}
        <path d="M36 108Q160 137 284 108L261 138Q160 175 59 138Z" fill="#495fb0"/>
        <path d="M45 91Q160 118 275 91Q304 96 283 120Q160 153 37 120Q16 96 45 91Z" fill="#f4ffff"/>
        <path d="M47 113Q160 141 273 113" stroke="#a1c7f8" strokeWidth="8"/>
        {[55, 81, 239, 265].map(x => <circle key={x} cx={x} cy={x === 81 || x === 239 ? 114 : 109}
            r="6" fill="#3df7ff" stroke="#34549c" strokeWidth="3"/>)}
        <path d="M123 106L144 93H176L197 106L184 142L160 151L136 142Z" fill="#ff4156"/>
        <path d="M160 98L167 112L182 115L171 125L174 139L160 132L146 139L149 125L138 115L153 112Z"
            fill="#ffde41" stroke="#ac3843" strokeWidth="3"/>
    </svg>;
}

function Asteroid({ letter, variant }) {
    return <svg className="sd-rock" viewBox="0 0 120 120" aria-hidden="true" strokeLinejoin="round">
        <g style={{ transform: 'rotate(' + variant * 57 + 'deg)' }}>
            <path d="M7 44L20 22L49 6L75 9L101 21L114 49L111 79L93 105L67 115L36 110L12 90L5 66Z"
                fill="currentColor" stroke="#222045" strokeWidth="5"/>
            <path d="M9 50L23 24L49 9L74 11L99 24L74 21L54 29L42 23L23 37L18 57Z" fill="white" opacity=".38"/>
            <path d="M10 72L30 91L49 96L70 91L94 80L110 51L108 78L91 102L67 112L37 107L14 88Z" fill="#251843" opacity=".47"/>
            <path d="M77 12L98 24L109 49L94 40ZM17 89L37 92L38 107Z" fill="#311b4f" opacity=".28"/>
            <g fill="#251740" opacity=".42" stroke="#fff" strokeOpacity=".42" strokeWidth="2">
                <ellipse cx="27" cy="40" rx="9" ry="7" transform="rotate(-40 27 40)"/>
                <ellipse cx="85" cy="88" rx="12" ry="8" transform="rotate(-30 85 88)"/>
                <circle cx="88" cy="31" r="5"/><circle cx="28" cy="79" r="6"/>
                <circle cx="69" cy="99" r="4"/>
            </g>
        </g>
        <text x="60" y="86" textAnchor="middle" fontSize="76" fill="#fffef4" stroke="#201b48"
            strokeWidth="8" paintOrder="stroke">{letter}</text>
    </svg>;
}

function Boss({ lives, t }) {
    return <div className="sd-boss" role="img" aria-label={t('Giant asteroid · ' + lives + (lives === 1 ? ' shield' : ' shields'), '巨型陨石 · 剩余护盾 ' + lives)}>
        <svg viewBox="0 0 220 210" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
            <path fill="#fa654c" stroke="#702454" strokeWidth="6" d="M16 114L3 56L37 71L24 20L80 48L112 3L156 54L201 23L187 72L216 65L200 125Z"/>
            <path fill="#524671" stroke="#281d50" strokeWidth="7" d="M12 120L20 73L46 43L82 28L108 32L142 25L178 43L206 88L203 128L176 170L133 186L76 184L34 160Z"/>
            <path d="M20 91L50 48L81 34L105 38L137 32L176 46L147 56L118 51L95 62L75 51L46 66Z" fill="#a889ba"/>
            <path d="M16 114L58 153L112 166L166 149L201 105L197 129L171 165L134 181L76 179L38 157Z" fill="#322653"/>
            <path d="M66 38L87 75L77 54L99 54M165 39L140 70L156 58L165 83M202 108L180 122L169 150M25 112L52 126L40 154" stroke="#ff8140" strokeWidth="6" fill="none"/>
            <path fill="#ff9647" stroke="#2a1741" strokeWidth="6" d="M40 83L98 102Q68 143 40 83ZM180 83L122 102Q152 143 180 83Z"/>
            <path d="M62 100L79 106M158 100L141 106" stroke="#fffda7" strokeWidth="7"/>
            <path d="M84 140Q110 119 136 140" fill="none" stroke="#291738" strokeWidth="9"/>
            {lives < 2 && <path d="M117 34L104 69L120 68L106 111" stroke="#ffb31b" strokeWidth="6" fill="none"/>}
            <rect x="41" y="164" width="138" height="32" rx="16" stroke="#c6f8ff" strokeWidth="4" fill="#231c4b"/>
            {[0, 1].map(i => <rect x={50 + i * 62} y="172" width="58" height="16" rx="8" key={i}
                fill={i < lives ? '#62faff' : '#524673'}/>)}
        </svg>
    </div>;
}

// Keep the letters separated as they descend, including on a narrow phone.
const formations = {
    5: [[12,31],[31,63],[50,30],[69,63],[88,31]],
    6: [[10,30],[26,63],[42,30],[58,63],[74,30],[90,63]],
    boss: [[10,23],[25,47],[12,73],[88,73],[75,47],[90,23],[50,78]],
};
const portrait = {
    5: [[18,27],[34,68],[50,27],[66,68],[82,27]],
    6: [[18,26],[18,68],[50,26],[50,68],[82,26],[82,68]],
    boss: [[15,19],[15,48],[20,77],[80,77],[85,48],[85,19],[50,77]],
};
const rockColors = ['#9672cc', '#bf6459', '#527ec8', '#408b99', '#b56a91', '#956b53', '#6765bf'];

function Burst({ large }) {
    return <span className={'sd-burst' + (large ? ' sd-big' : '')} aria-hidden="true">
        {Array.from({length: 12}, (_, i) => <i key={i}
            style={{ '--angle': i * 30 + 'deg', background: ['#fff582', '#66ffff', '#ff829a', '#fff'][i % 4] }}/>)}
    </span>;
}

function Laser({ point, boss }) {
    return <svg className="sd-shot" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1="50" y1="77" x2={point.x} y2={point.y} vectorEffect="non-scaling-stroke"/>
        {boss && <line x1={point.x} y1={point.y} x2="50" y2="25" vectorEffect="non-scaling-stroke"/>}
    </svg>;
}

export function SpaceDefender({ round, t, onChoose, onRepeat, paused }) {
    const { index, options, letter, deck, missed, feedback, golden } = round;
    const field = useRef();
    const [point, setPoint] = useState(null);
    const remaining = deck.length - index;
    const boss = remaining <= 2;
    const formation = boss ? 'boss' : options.length;
    const locked = paused || !!feedback;
    const hint = missed.length >= 2;

    function fire(event, choice) {
        if (locked || missed.includes(choice)) return;
        if (choice === letter) {
            // Aim at the moving target's current centre, including a keyboard tap.
            const target = event.currentTarget.getBoundingClientRect();
            const sky = field.current.getBoundingClientRect();
            setPoint({
                x: 100 * (target.left + target.width / 2 - sky.left) / sky.width,
                y: 100 * (target.top + target.height / 2 - sky.top) / sky.height,
            });
        }
        onChoose(choice);
    }

    return <section className="arcade sd-game" aria-label={t('Space Defender', '太空保卫战')}
        data-paused={paused} data-win={!!feedback} data-boss={boss} data-final={remaining === 1}>
        <button className={'ac-prompt' + (golden ? ' ac-gold' : '')} onClick={onRepeat} disabled={locked}
            aria-label={feedback || t('Hear again. Tap asteroid ' + letter, '再听一遍。点陨石 ' + letter)}>
            {golden && <span className="ac-bonus"><Icon name="star"/>×2</span>}
            <span aria-live="polite">{feedback || <>
                {hint ? t('Tap the glowing ', '点发光的 ') : t('Tap ', '点 ')}<strong>{letter}</strong>
                {!hint && t(' to fire', ' 发射激光')}
            </>}</span>
            <Icon name="speaker"/>
        </button>
        <div className="sd-sky" ref={field}>
            <div className="sd-swarm" style={{ '--speed': (7.5 - index * 1.15) + 's' }}>
                {boss && <Boss lives={remaining - Number(!!feedback)} t={t}/>}
                {options.map((l, i) => {
                    const [x, y] = formations[formation][i];
                    const [px, py] = portrait[formation][i];
                    const hit = l === letter && feedback;
                    const wrong = missed.includes(l);
                    return <button key={l} type="button" className="sd-target" aria-label={l} data-option={l}
                        disabled={locked || wrong} data-state={hit ? 'won' : wrong ? 'wrong' : hint && l === letter ? 'hint' : ''}
                        style={{ '--x': x + '%', '--y': y + '%', '--px': px + '%', '--py': py + '%',
                            '--delay': -i * .57 + 's', color: rockColors[(i + index) % rockColors.length] }}
                        onClick={e => fire(e, l)}>
                        <Asteroid letter={l} variant={i + index}/>
                        {hit && <Burst/>}
                    </button>;
                })}
                {boss && feedback && remaining === 1 && <Burst large/>}
            </div>
            <div className="sd-base">
                <Starship/>
                {!!missed.length && !feedback && <span className="sd-shield" key={missed.length}/>}
            </div>
            {point && <Laser point={point} boss={boss}/>}
        </div>
    </section>;
}
