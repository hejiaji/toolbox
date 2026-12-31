import React, { useRef } from 'react';
import { Ragdoll } from './Buddy';

const paints = [
    ['#ffa942', '#c55318'], ['#41baef', '#0867bd'], ['#ff657a', '#be2751'],
    ['#76d346', '#249459'], ['#af88ff', '#663fd7'], ['#19d3ba', '#087684'],
];

const rainbow = [
    ['#ff5e6f', '#be2751'], ['#ffa942', '#c55318'], ['#ffdb32', '#b2700a'],
    ['#47d48d', '#147c5b'], ['#41baff', '#0757c6'], ['#b177ff', '#652db8'],
];

function Wheel({ x, y = 104, scale = 1 }) {
    return <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="none">
        <circle r="18" fill="#24324e"/>
        <circle r="11" fill="#637ca2" stroke="white" strokeWidth="3"/>
        <circle r="5" fill="#ffe26c"/>
    </g>;
}

function Wagon({ paint: [color, rim], letter, skin }) {
    // Lobby and resumed letters are already in place when the wagon mounts.
    const startedEmpty = useRef(letter == null).current;
    return <span aria-hidden="true" className={startedEmpty && letter != null ? 'wagon loaded' : 'wagon'}>
        <svg viewBox="0 0 140 124">
            <rect y="82" width="144" height="10" rx="3" fill="#30304a"/>
            <rect x="10" y="20" width="120" height="80" rx="15" fill={color} stroke={rim} strokeWidth="5"/>
            <rect x="10" y="76" width="120" height="13" fill={rim} opacity=".4"/>
            <rect x="30" y="14" width="80" height="67" rx="13" fill="#fff9de" stroke={rim} strokeWidth="4"/>
            <rect x="5" y="88" width="130" height="11" rx="5" fill="#ffd04c" stroke="#a74d25" strokeWidth="3"/>
            <path d="M6 19Q6 3 22 3H118Q134 3 134 19Q134 23 129 23H11Q6 23 6 19Z" fill={color} stroke={rim} strokeWidth="5"/>
            <path d="M17 12Q20 8 30 8H110" fill="none" strokeLinecap="round" stroke="white" opacity=".5" strokeWidth="4"/>
            {skin === 'rainbow' && <path fill="white" d="M8 86Q5 73 15 74Q18 63 27 73Q36 71 38 86ZM103 86Q100 75 109 76Q115 63 123 71Q135 68 133 86Z"/>}
            {skin === 'rocket' && <path fill="#50e8ff" d="M14 32L24 26V71L14 78Z M116 26L126 32V78L116 71Z M35 8H104V14H35Z"/>}
            <Wheel x={34}/><Wheel x={106}/>
            <text x="70" y="73" textAnchor="middle" fill={rim} fontSize="59" opacity={letter != null ? 1 : .3}>
                {letter ?? '·'}
            </text>
        </svg>
    </span>;
}

function Passenger({ happy, bow, onPet, t }) {
    const pet = <Ragdoll happy={happy} bow={bow}/>;
    return <div className="passenger">
        <svg viewBox="0 0 180 172" aria-hidden="true">
            <rect x="130" y="130" width="54" height="11" fill="#24324e"/>
            <Wheel x={50} y={153}/><Wheel x={130} y={153}/>
            <g stroke="#7b2942" strokeWidth="5">
                <rect x="12" y="119" width="156" height="30" rx="14" fill="#de295b"/>
                <rect x="5" y="112" width="170" height="24" rx="12" fill="#ff8195"/>
                <path d="M22 124H158" stroke="#ffe2a9" strokeLinecap="round" strokeWidth="6"/>
                <path d="M90 145Q55 125 70 115Q80 109 90 119Q100 109 110 115Q125 125 90 145Z" fill="#ffcf35"/>
            </g>
        </svg>
        {onPet ? <button className="pet-seat" onClick={onPet} aria-label={t('Visit the Ragdoll', '看看布偶猫')}>
            {pet}
        </button> : <span className="pet-seat">{pet}</span>}
    </div>;
}

function RainbowEngine() {
    return <>
        {rainbow.map(([paint], i) => {
            const r = 88 - 10 * i;
            return <path key={paint} d={`M${110 - r} 105a${r} ${r} 0 0 1 ${2 * r} 0`}
                fill="none" stroke={paint} strokeWidth="12"/>;
        })}
        <path d="M45 86Q39 39 98 53Q128 52 130 88L131 122H40Z" fill="#ffb526"/>
        <rect x="56" y="66" width="53" height="47" rx="13" fill="#195dbb"/>
        <path d="M61 99V80Q62 71 73 71H99Z" fill="#6decff" stroke="none"/>
        <path d="M5 117Q-1 96 20 95Q14 65 39 71Q55 76 52 95Q74 88 78 108Q96 89 122 100Q127 74 153 83Q157 49 189 63Q201 67 200 88Q229 83 225 112L216 129H13Z" fill="#fffdfa"/>
        <path d="M154 52L163 71L186 73L170 90L173 112L154 102L134 112L138 90L122 73L145 71Z" fill="#ffdd29" stroke="#d88523"/>
        <path d="M146 82V84M162 82V84M149 91Q154 96 159 91" fill="none" strokeWidth="4"/>
    </>;
}

function RocketEngine() {
    return <>
        <g className="thrust">
            <path d="M68 50Q44 18 4 31L20 45L2 57L21 70L8 86Q43 94 68 65Z" fill="#ff9334" stroke="#d3422c"/>
            <path d="M65 50Q46 36 26 42L37 53L19 60L39 64L31 74Q55 75 65 61Z" fill="#fff58e" stroke="none"/>
        </g>
        <path d="M64 30L48 28L42 88L72 85Z" fill="#6172a5"/>
        <path d="M80 50L42 4Q80 -4 125 35L123 80Q69 122 35 109L79 70Z" fill="#fa4556"/>
        <path d="M58 28Q162 -5 226 62Q198 109 81 117L56 81Z" fill="#fafcff"/>
        <path d="M66 80Q152 95 207 63L190 91Q165 115 87 119Z" fill="#99dfff" stroke="none"/>
        <path d="M180 32Q210 40 226 62Q217 77 189 92Q194 54 180 32Z" fill="#ff4858"/>
        <circle cx="133" cy="59" r="31" fill="#ffcc44"/>
        <circle cx="133" cy="59" r="22" fill="#1261aa" strokeWidth="4"/>
        <path d="M116 63Q111 43 136 42L137 45Z M125 72L144 50L148 57L132 74Z" fill="#89efff" stroke="none"/>
        <path d="M66 49H96M66 62H84M66 75H92" stroke="#354a94" strokeWidth="6"/>
        <path d="M11 119L49 94Q115 120 189 98L218 127H9Z" fill="#287cf0"/>
    </>;
}

function Engine({ skin }) {
    const special = skin === 'rocket' || skin === 'rainbow';
    return <div className="engine" aria-hidden="true">
        {!special ? <><i/><i/><i/><img src="engine.svg" alt=""/></> :
            <svg viewBox="0 0 230 172" stroke="#212e59" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
                {skin === 'rocket' ? <RocketEngine/> : <RainbowEngine/>}
                <rect x="5" y="117" width="216" height="17" rx="8" fill="#ffb42c"/>
                {[48, 113, 178].map(x => <Wheel key={x} x={x} y={142} scale={1.6}/>)}
                <path d="M48 142H178" stroke="#ffe899" strokeWidth="7"/>
            </svg>}
    </div>;
}

export function Train({ letters, total = letters.length, depart, gear = {}, happy, onPet, owned, t }) {
    const pet = gear.pet === 'ragdoll' || (onPet && !owned?.includes('ragdoll'));
    const skin = gear.train;
    const colors = skin === 'rainbow' ? rainbow : paints;
    return <div id="railway" className={pet ? 'with-cat' : ''} data-size={total} aria-hidden={!(pet && onPet)}>
        <div id="track"/>
        <div id="train" className={depart ? 'depart' : ''}>
            {pet && <Passenger happy={happy} bow={gear.collar === 'bow'} onPet={onPet} t={t}/>}
            {Array.from({ length: total }, (_, index) => (
                <Wagon key={index} paint={skin === 'rocket' ? ['#4c5bb3', '#253364'] : colors[index % colors.length]}
                    letter={letters[index]} skin={skin}/>
            ))}
            <Engine skin={skin}/>
        </div>
    </div>;
}
