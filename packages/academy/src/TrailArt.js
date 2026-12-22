import React from 'react';

// Each ledge keeps its corners and details the same size, even on long runs.
// Surface, front lip, rim, ground, shadow and outline for the six stations.
const colors = [
    ['#b8f54c', '#51c846', '#14683d', '#c97943', '#91412d', '#61322d'],
    ['#ffed97', '#ffbf59', '#ac6033', '#48e4ec', '#219bcc', '#1268a1'],
    ['#ffe963', '#eeac35', '#9b4d24', '#f08a53', '#c44837', '#863240'],
    ['#baffff', '#2cdde7', '#224b93', '#6258ae', '#3c3275', '#241b57'],
    ['#fe9bcd', '#dd4e8d', '#843560', '#ab93e2', '#7664b8', '#443672'],
    ['#ffffff', '#e4f5ff', '#5c83c8', '#a888fa', '#765bd7', '#55409d'],
];

// Repeat a small piece of scenery as one path, with no cropped end tiles.
function repeat(width, spacing, draw) {
    const n = Math.max(1, Math.round(width / spacing));
    return Array.from({ length: n }, (_, i) => draw(Math.round((i + .5) * width / n), i, width / n)).join('');
}

function Facade({ world, w, shade }) {
    const strip = (step, shape) => repeat(w - 54, step, (x, i) => `M${x + 27} 45${shape(i)}`);
    switch (world) {
        case 0: return <>
            <path fill={shade} d={strip(68, i => i % 2
                ? 'm-19 2l5-7h8l5 7-8 5h-6z m24 6l4-5h5l4 5-7 4z'
                : 'm-15 5l7-6 7 5-4 5h-8z m20-4l4-7h9l4 5-9 6z')}/>
            <path fill="#ffb466" d={strip(68, i => i % 2 ? 'm-16-1l4-4h6l-5 4z' : 'm7-3l3-3h7l-5 3z')}/>
            <path fill="#45c45f" stroke="#14683d" strokeWidth="2.5" d={`M21 22q-3 23 16 31q6-13-3-23q11 14 25 6q-4-14-18-14Z
                M${w-47} 24q-7 13-22 13q2 15 19 8q0 10 12 15q12-19 3-36Z`}/>
            <path stroke="#aff578" fill="none" strokeWidth="3" d={`M26 28l8 14M${w-39} 33q-5 7-1 17`}/>
        </>;
        case 1: return <>
            <path fill={shade} d={strip(75, () => 'm-26 6q16-13 29-6t25-1q-5 16-25 9t-29-2')}/>
            <path fill="#e5ffff" d={strip(68, () => 'm-15-5a5 5 0 1 0 1 0m9 8a2.5 2.5 0 1 0 1 0')}/>
            <g transform={`translate(${w-40} 43) rotate(16)`}>
                <path fill="#ff8589" stroke="#ad405b" strokeWidth="2.5" d="M-4 12Q-25-1-12-7Q-10-14-5-11Q1-18 7-11Q13-12 13-7Q25-1 4 12Z"/>
                <path fill="none" stroke="#ffe2c0" strokeWidth="3" d="M-10-3L-4 5M0-8V4M10-3L4 5"/>
            </g>
        </>;
        case 2: return <>
            <path fill={shade} d={strip(57, i => i % 2
                ? 'm-27 3l7-14h18l7 8-11 11h-15z m33-14h15l4 9-13 6z'
                : 'm-25-8h13l5 10-12 3-5-3z m21-3h19l7 6-4 12h-16l-7-7z')}/>
            <path stroke="#ffb362" strokeWidth="4" fill="none" d={`M33 57L${w*.4} 52L${w*.6} 59L${w-33} 54`}/>
        </>;
        case 3: return <>
            <rect x="20" y="35" width={w-40} height="18" rx="9" fill="#261955"/>
            <path stroke="#79fff7" strokeWidth="7" d={strip(29, () => 'm-5 2l7-6')}/>
            <path fill="#f88deb" stroke="#362479" strokeWidth="3" d={`M23 30h35l7 10-11 16H29Z M${w-23} 30h-35l-7 10 11 16h25Z`}/>
            <path stroke="#ffe8fd" strokeWidth="4" d={`M35 39h12 M${w-35} 39h-12`}/>
        </>;
        case 4: return <>
            <path fill="none" stroke={shade} strokeWidth="4"
                d={`M16 45H${w-16}` + strip(57, () => 'v-19m-26 19v15')}/>
            <path stroke="#d9c7ff" strokeWidth="3" d={strip(57, () => 'm-17 5h19')}/>
            <g transform={`translate(${w/2} 30)`}>
                <path fill="#fa446f" stroke="#ffd74c" strokeWidth="4" d="M-17 0H17V23L0 34L-17 23Z"/>
                <path fill="#ffef8c" d="M0 4L8 14L0 24L-8 14Z"/>
            </g>
        </>;
        default: return <>
            {['#ff578c', '#ffb446', '#ffe855', '#46dc9b', '#34bdff'].map((fill, i) =>
                <rect key={fill} fill={fill} x={17 + i * 4} y={24 + i * 7} width={w - 34 - i * 8} height="8" rx="4"/>)}
            <path fill="#fff" d={`M20 41Q12 23 32 26Q38 13 46 28Q61 25 61 39Q48 44 20 41Z
                M${w-85} 56q-1-18 17-12q6-23 22-7q20-4 17 16q-25 7-56 3`}/>
        </>;
    }
}

export const Island = React.memo(function Island({ world, width: w }) {
    const [light, lip, rim, ground, shade, ink] = colors[world];
    // Shorten the two bottom curves on narrow ledges so they never cross.
    const foot = Math.min(70, w / 2 - 8);
    const scallops = repeat(w - 28, 39, (_, i, step) => {
        if (world === 3) return `l6 5h${step-12}l6-5`;
        if (world === 4) return `v4h${step-9}v-4h9`;
        return `q${step/2} ${i % 2 ? 14 : 9} ${step} 0`;
    });
    const fleck = [
        'l-8-5 9 2 6-6-2 7z', 'a3 2 0 1 0 1 0m7 3a2 1 0 1 0 1 0',
        'l-5-8 7 5 4-9 2 7 6-2-7 7z', 'l6-10h6l-6 10zm11 0l6-10h6l-6 10z',
        'l5-7 5 7-5 7z', 'q4 0 5-6q1 6 6 6q-5 1-6 6q-1-5-5-6',
    ];
    return <svg aria-hidden="true" width={w} height="74" viewBox={`0 0 ${w} 74`} strokeLinejoin="round" strokeLinecap="round">
        <path fill={shade} stroke={ink} strokeWidth="4" d={`M9 17H${w-9}l-7 28q-2 9-14 13l-26 10Q${w-68} 72 ${w-10-foot} 72H${foot}Q55 72 46 67L26 57q-10-4-12-14Z`}/>
        <path fill={ground} d={`M12 22H${w-12}l-7 24q-6 10-36 12L${w*.55} 63L51 58Q18 54 17 41Z`}/>
        <Facade world={world} w={w} shade={shade}/>
        <path fill={lip} stroke={rim} strokeWidth="4"
            d={`M14 26${scallops}q12 0 12-12Q${w-2} 2 ${w-14} 2H14Q2 2 2 14Q2 26 14 26Z`}/>
        <rect x="4" y="4" width={w-8} height="14" rx="7" fill={light}/>
        <path fill={rim} opacity=".32" d={repeat(w-56, 66, x => `M${28+x} ${world===4 ? 18 : 21}${fleck[world]}`)}/>
        <path stroke="#fff" opacity=".7" strokeWidth="4" d={`M15 8H${w*.28}m10 0h9 M${w-42} 8h23`}/>
    </svg>;
});

const star = <g>
    <path fill="#ffaa15" stroke="#b65112" strokeWidth="3"
        d="M22 5Q25-1 28 5L34 15L45 17Q51 18 46 23L38 31L40 42Q40 49 34 46L25 41L15 46Q9 49 10 42L12 31L4 23Q-1 18 5 17L16 15Z"/>
    <path fill="#ffe938" d="M25 5L32 18L45 20L35 29L36 41L25 35L14 41L15 29L5 20L18 18Z"/>
    <path fill="none" stroke="#fffeca" strokeWidth="3" d="M10 21L19 20L24 11"/>
    <path fill="none" stroke="#a95b1c" strokeWidth="2.5" d="M19 25V27M31 25V27M23 30Q25 33 27 30"/>
</g>;

const fish = <g transform="rotate(-13 25 25)">
    <g stroke="#164478" strokeWidth="2.8">
        <path fill="#ffb522" d="M18 18Q17 3 25 9L35 15L36 35L25 42Q21 43 20 34Z"/>
        <path fill="#36e6ca" d="M16 21Q-3 5 5 25Q-3 45 16 30Z"/>
        <path fill="#38d6ed" d="M12 25Q26 3 44 18Q51 25 44 32Q26 47 12 25Z"/>
    </g>
    <path fill="#fff4ae" d="M17 28Q31 34 46 26Q35 44 17 28"/>
    <path fill="none" stroke="#187ec1" strokeWidth="3" d="M21 20Q17 25 21 29M28 18Q24 23 27 27"/>
    <path fill="none" stroke="#d4ffff" strokeWidth="3" d="M26 18Q32 14 37 16"/>
    <circle cx="37" cy="23" r="4" fill="#152f59"/><circle cx="38" cy="21.5" r="1.4" fill="white"/>
    <path fill="none" stroke="#152f59" strokeWidth="2" d="M40 29Q42 31 44 28"/>
</g>;

export const Treasure = React.memo(function Treasure({ kind }) {
    return <svg aria-hidden="true" width="50" height="50" viewBox="0 0 50 50" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'fish' ? fish : star}
        <path className="trail-glint" fill="white" stroke="#ffdf68" d="M9 2Q10 9 16 10Q10 11 9 18Q8 11 2 10Q8 9 9 2Z"/>
    </svg>;
});

export const Spring = React.memo(function Spring() {
    return <svg aria-hidden="true" width="70" height="38" viewBox="0 0 70 38" strokeLinecap="round" strokeLinejoin="round">
        <path fill="#ffb42a" stroke="#562940" strokeWidth="3" d="M19 16H51L55 36H15Z"/>
        <path stroke="#aa4530" strokeWidth="3" d="M17 29L53 23"/>
        <path fill="#ff5369" stroke="#7c1e43" strokeWidth="3" d="M3 15Q5 2 19 2H51Q65 2 67 15Q69 21 62 21H8Q1 21 3 15Z"/>
        <path fill="#fff6d2" d="M11 15Q6 10 16 6Q27 5 20 13Q15 18 11 15M59 15Q64 10 54 6Q43 5 50 13Q55 18 59 15"/>
        <path fill="none" stroke="white" strokeWidth="4" d="M28 14L35 8L42 14"/>
        <rect x="10" y="31" width="50" height="5" rx="2.5" fill="#c97236" stroke="#622a3b" strokeWidth="2.5"/>
    </svg>;
});

const paw = <g>
    <ellipse cx="-14" cy="-3" rx="3.5" ry="5"/><ellipse cx="14" cy="-3" rx="3.5" ry="5"/>
    <ellipse cx="-5" cy="-10" rx="4" ry="6"/><ellipse cx="5" cy="-10" rx="4" ry="6"/>
    <path d="M-12 9Q-10 3-4 0Q0-3 4 0Q10 3 12 9Q13 16 5 14Q0 12-5 14Q-13 16-12 9Z"/>
</g>;

export const PawSwitch = React.memo(function PawSwitch({ active }) {
    const rim = active ? '#135647' : '#85391e';
    return <svg aria-hidden="true" width="108" height="32" viewBox="0 0 108 32" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="21" width="104" height="9" rx="4" fill="#80516c" stroke="#422740" strokeWidth="3"/>
        <g transform={active ? 'translate(0 7)' : undefined}>
            <rect x="10" y="7" width="88" height={active ? 14 : 20} rx="8" fill={active ? '#15865d' : '#e5721d'} stroke={rim} strokeWidth="3"/>
            <rect x="9" y="2" width="90" height="21" rx="10" fill={active ? '#69ed91' : '#ffce39'} stroke={rim} strokeWidth="3"/>
            <path fill="none" stroke="#fff5bd" strokeWidth="3" d="M15 10Q17 6 23 6H33M75 6H87"/>
            <g transform="translate(54 13) scale(.61)" fill={rim}>{paw}</g>
            {active ? <path stroke={rim} strokeWidth="3.5" fill="none" d="M22 13L27 17L34 9M74 13L79 17L86 9"/> :
                <path fill={rim} d="M23 9L33 13L23 17ZM85 9L75 13L85 17Z"/>}
        </g>
    </svg>;
});

export const PawLock = React.memo(function PawLock() {
    return <svg aria-hidden="true" width="34" height="38" viewBox="0 0 34 38" strokeLinecap="round">
        <path d="M8 18V13A9 9 0 1 1 26 13V18" fill="none" stroke="#572643" strokeWidth="8"/>
        <path d="M8 18V13A9 9 0 1 1 26 13V18" fill="none" stroke="#fff2c3" strokeWidth="3"/>
        <rect x="2" y="14" width="30" height="22" rx="6" fill="#ffcb36" stroke="#67302b" strokeWidth="3"/>
        <path fill="#e68024" d="M4 28Q4 31 10 31H24Q30 31 30 28Q31 35 24 34H10Q3 35 4 28Z"/>
        <path fill="none" stroke="#fff8b0" strokeWidth="2.5" d="M6 21Q6 18 10 18"/>
        <g transform="translate(17 25) scale(.49)" fill="#79331e">{paw}</g>
    </svg>;
});

export const Bramble = React.memo(function Bramble() {
    return <svg aria-hidden="true" width="84" height="40" viewBox="0 0 84 40" strokeLinecap="round" strokeLinejoin="round">
        <path fill="#ff315b" stroke="#76123f" strokeWidth="3"
            d="M10 33L4 11Q3 6 8 8Q21 14 28 24L39 4Q42-1 45 4L56 24Q63 14 76 8Q81 6 80 11L74 33Z"/>
        <path fill="#c30e52" d="M17 17L27 30L36 26L42 4L53 28L62 30L78 10L73 32H16Z"/>
        <path fill="none" stroke="#ffc7bf" strokeWidth="3" d="M10 14L14 24M41 9L35 21M72 15L64 23"/>
        <path fill="#883260" stroke="#501838" strokeWidth="3"
            d="M3 28Q16 24 21 32Q25 24 34 29Q42 19 50 29Q59 24 63 32Q68 24 81 28Q78 38 68 38H16Q6 38 3 28Z"/>
        <path stroke="#ed87ab" strokeWidth="3" d="M10 31L15 33M39 30H44M69 33L74 31"/>
    </svg>;
});

export const JumpCue = React.memo(function JumpCue() {
    return <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="20" cy="20" r="18" fill="#6739c9" stroke="#302061" strokeWidth="3"/>
        <path d="M5 18A15 15 0 0 1 35 18Q20 25 5 18" fill="#9464fe"/>
        <path d="M11 18L20 10L29 18" fill="none" stroke="#fff" strokeWidth="5"/>
        <path d="M11 29L20 21L29 29" fill="none" stroke="#71fff0" strokeWidth="5"/>
    </svg>;
});

export const FinishGate = React.memo(function FinishGate({ world, open }) {
    const [light, lip, rim] = colors[world];
    return <svg aria-hidden="true" width="138" height="157" viewBox="0 0 138 157" strokeLinecap="round" strokeLinejoin="round">
        <path fill="#643453" stroke="#392348" strokeWidth="4" d="M13 152V81A56 56 0 0 1 125 81V152Z"/>
        <path fill={open ? '#fff6ad' : '#c87540'} d="M31 149V87A38 38 0 0 1 107 87V149Z"/>
        {open ? <g>
            <path fill="#ffce5e" d="M32 143L31 86L54 128L46 54L69 120L92 54L84 128L107 86V143Z"/>
            <path fill="white" className="trail-glint" d="M69 72Q71 95 87 96Q71 99 69 120Q66 99 51 96Q66 94 69 72Z"/>
            <path fill="#fff" d="M46 105L49 111L55 113L49 115L46 121L44 115L38 113L44 111Z M91 71L94 78L100 80L94 82L91 89L89 82L83 80L89 78Z"/>
        </g> : <g stroke="#813f32" strokeWidth="4">
            <path d="M69 52V149M48 56V149M90 56V149M31 81H107M31 134H107"/>
            <path fill="none" stroke="#492543" strokeWidth="8" d="M56 102V94A13 13 0 0 1 82 94V102"/>
            <rect x="49" y="99" width="40" height="29" rx="8" fill="#ffcb3c"/>
            <path d="M69 110V117" strokeWidth="6"/>
        </g>}
        <path d="M20 145V81A49 49 0 0 1 118 81V145" fill="none" stroke={lip} strokeWidth="17"/>
        <path d="M15 135V84Q15 63 27 52M113 86V135" fill="none" stroke={light} strokeWidth="5"/>
        <path fill="#ffd850" stroke="#89401f" strokeWidth="3" d="M27 36L7 48L4 10L37 17ZM111 36L131 48L134 10L101 17Z"/>
        <path fill="#ed5171" d="M15 35L10 17L29 21ZM123 35L128 17L109 21Z"/>
        <path fill="#ff5060" stroke="#7c2d48" strokeWidth="4" d="M4 52Q69-18 134 52L127 67Q69 23 11 67Z"/>
        <path fill="none" stroke="#ffc47a" strokeWidth="5" d="M14 51Q69-4 124 51"/>
        <circle cx="69" cy="31" r="28" fill="#ffce39" stroke="#883a33" strokeWidth="4"/>
        <circle cx="69" cy="30" r="22" fill="#fff2ae"/>
        <g fill={open ? '#0d926f' : '#9c482d'} transform="translate(69 30)">{paw}</g>
        <rect x="26" y="144" width="86" height="11" rx="5" fill="#ffde58" stroke="#86422f" strokeWidth="3"/>
        <path fill={light} stroke={rim} strokeWidth="4" d="M5 154V134H34V154ZM104 154V134H133V154Z"/>
    </svg>;
});
