import React, { useRef } from 'react';

const paints = [
    ['#ffa942', '#c55318'], ['#41baef', '#0867bd'], ['#ff657a', '#be2751'],
    ['#76d346', '#249459'], ['#af88ff', '#663fd7'], ['#19d3ba', '#087684'],
];

function Wheel({ x }) {
    return <g transform={`translate(${x} 104)`}>
        <circle r="18" fill="#24324e"/>
        <circle r="11" fill="#637ca2" stroke="white" strokeWidth="3"/>
        <circle r="5" fill="#ffe26c"/>
    </g>;
}

function Wagon({ paint: [color, rim], letter }) {
    // Lobby and resumed letters are already in place when the wagon mounts.
    const startedEmpty = useRef(!letter).current;
    return <span className={startedEmpty && letter ? 'wagon loaded' : 'wagon'}>
        <svg viewBox="0 0 140 124">
            <rect y="82" width="144" height="10" rx="3" fill="#30304a"/>
            <rect x="10" y="20" width="120" height="80" rx="15" fill={color} stroke={rim} strokeWidth="5"/>
            <rect x="10" y="76" width="120" height="13" fill={rim} opacity=".4"/>
            <rect x="30" y="14" width="80" height="67" rx="13" fill="#fff9de" stroke={rim} strokeWidth="4"/>
            <rect x="5" y="88" width="130" height="11" rx="5" fill="#ffd04c" stroke="#a74d25" strokeWidth="3"/>
            <path d="M6 19Q6 3 22 3H118Q134 3 134 19Q134 23 129 23H11Q6 23 6 19Z" fill={color} stroke={rim} strokeWidth="5"/>
            <path d="M17 12Q20 8 30 8H110" fill="none" strokeLinecap="round" stroke="white" opacity=".5" strokeWidth="4"/>
            <Wheel x={34}/><Wheel x={106}/>
            <text x="70" y="73" textAnchor="middle" fill={rim} fontSize="59" opacity={letter ? 1 : .3}>
                {letter || '·'}
            </text>
        </svg>
    </span>;
}

export function Train({ letters, total = letters.length, depart }) {
    return <div id="railway" aria-hidden="true">
        <div id="track"/>
        <div id="train" className={depart ? 'depart' : ''}>
            {paints.slice(0, total).map((paint, index) => (
                <Wagon key={index} paint={paint} letter={letters[index]}/>
            ))}
            <div className="engine"><i/><i/><i/><img src="engine.svg" alt=""/></div>
        </div>
    </div>;
}
