import React from "react";

const icons = {
    puzzle: <path d="M4 5H12C9 -1 23 -1 20 5H27V13C34 9 34 23 27 20V27H20C24 20 9 20 12 27H4V20C11 24 11 9 4 13Z"
        fill="#b688ff" stroke="#54249d" strokeWidth="2" transform="translate(0 1)"/>,
    bulb: <g stroke="#784017" strokeWidth="2">
        <path d="M12 23C12 19 6 18 6 11A10 10 0 1 1 26 11C26 18 20 19 20 23Z" fill="#ffda42"/>
        <path d="M12 24H20V27L17 30H15L12 27Z" fill="#87d5ff"/>
        <path d="M10 11Q10 7 15 6" stroke="white" strokeWidth="3"/>
    </g>,
    shop: <g stroke="#473469" strokeWidth="1.8">
        <rect x="5" y="11" width="22" height="17" rx="2" fill="#ffce53"/>
        <path d="M10 28V18H17V28" fill="#ac6554"/><path d="M20 18H25V23H20Z" fill="#7ef1ff"/>
        <path d="M3 11L7 4H25L29 11V12Q26 18 22 13Q19 17 16 13Q13 17 10 13Q5 17 3 12Z" fill="#ff535f"/>
        <path d="M12 5L10 12Q12 15 15 12L15 5ZM20 5L22 12Q20 15 17 12V5Z" fill="white" stroke="none"/>
    </g>,
    present: <g stroke="#ac295a" strokeWidth="2">
        <path d="M16 10C-6 8 12-8 16 10C20-8 38 8 16 10" fill="#ffbd36" stroke="#eb711e"/>
        <rect x="5" y="13" width="22" height="16" rx="2" fill="#ff536f"/>
        <rect x="3" y="9" width="26" height="7" rx="2" fill="#ff7c87"/>
        <path d="M16 10V28" stroke="#ffdf36" strokeWidth="5" strokeLinecap="butt"/>
    </g>,
    speaker: <><path d="M4 12H9L17 5V27L9 20H4Z" fill="currentColor"/><path d="M21 11Q26 16 21 21M25 6Q34 16 25 26"/></>,
    mute: <><path d="M4 12H9L17 5V27L9 20H4Z" fill="currentColor"/><path d="M22 12L30 20M30 12L22 20"/></>,
    star: <><path stroke="#f49011" strokeWidth="2" fill="#ffd331" d="M14 4Q16 0 18 4L21 10 28 11Q32 12 29 15L24 20 25 27Q26 31 22 29L16 26 10 29Q6 31 7 27L8 20 3 15Q0 12 4 11L11 10Z"/><path d="M11 13L13 12L16 6" stroke="#fff7a9" strokeWidth="2"/></>,
    down: <><path d="M7 12L16 21 25 12" strokeWidth="5"/></>,
    arrow: <><path d="M12 7L21 16 12 25" strokeWidth="5"/></>,
    close: <><path d="M8 8L24 24M24 8L8 24" strokeWidth="5"/></>,
    check: <><path d="M5 17L13 25 28 7" strokeWidth="5"/></>,
    lock: <><rect x="6" y="14" width="20" height="15" rx="4" fill="currentColor"/><path d="M10 14V10Q10 3 16 3T22 10V14"/><path d="M16 20V23" stroke="white"/></>,
    home: <><path d="M3 15L16 4 29 15M7 13V28H13V20H19V28H25V13" fill="currentColor" strokeWidth="3.5"/></>,
    map: <><path d="M2 9L11 6 21 9 30 6V25L21 28 11 25 2 28Z" fill="#83db88" stroke="#257b64" strokeWidth="2"/><path d="M11 8V24M21 11V26" stroke="#e4ffce" strokeWidth="2"/><path d="M5 22Q9 16 15 20T27 16" stroke="#257b64" strokeWidth="2" strokeDasharray="2 4"/><path fill="#ff574d" stroke="#ac3434" strokeWidth="1.6" d="M17 20Q4 9 11 3Q17-2 23 3Q30 9 17 20Z"/><circle cx="17" cy="8" r="3.4" fill="#fffaed" stroke="none"/></>,
};

export function Icon({ name }) {
    return <svg aria-hidden="true" viewBox="0 0 32 32" className={`icon ${name}`}
        fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3">
        {icons[name]}
    </svg>;
}

export function Avatar({ index }) {
    return <svg className="face" aria-hidden="true" viewBox={index ? "890 -2 352 352" : "277 100 352 352"}>
        <image href="players.png" width="1536" height="1024"/>
    </svg>;
}

export function Logo({ zh = false, subject = 'abc' }) {
    const academy = subject === 'academy';
    const math = subject === 'math';
    const label = math ? '123' : 'ABC';
    const letters = academy ? <>
        <text x="219" y="136" transform="rotate(-7 219 100)">N</text>
        <text x="346" y="136" transform="rotate(7 346 100)">S</text>
    </> : <><text x="163" y="147" transform="rotate(-10 163 100)">{label[0]}</text>
        <text x="280" y="135" transform="rotate(1 280 100)">{label[1]}</text>
        <text x="396" y="147" transform="rotate(10 396 100)">{label[2]}</text></>;
    const title = <><path id="ribbon" d="M53 161L101 155 97 210 36 221 55 190 31 167ZM507 161L459 155 463 210 524 221 505 190 529 167Z"/>
        <path id="banner" d="M79 157Q79 145 93 142Q280 109 467 142Q481 145 481 157L470 226Q469 237 454 234Q280 202 106 234Q91 237 90 226Z"/></>;
    return <svg viewBox={academy ? '0 -66 560 329' : '0 0 560 263'} aria-hidden="true" className="wordmark" strokeLinejoin="round" textAnchor="middle">
      <defs>
        <linearGradient id="sign" x2="0" y2="1"><stop stopColor="#158df0"/><stop offset=".55" stopColor="#1464d6"/><stop offset="1" stopColor="#253aad"/></linearGradient>
        <path id="arch" d="M90 219Q280 184 470 219"/>
        <path id="spark" d="M0-21Q3-3 16 0Q3 3 0 21Q-3 3-16 0Q-3-3 0-21Z"/>
        <g id="abc" fontSize="190">{letters}</g>
      </defs>
      <g stroke="#fffdf0" strokeWidth="8" fill="#ffd231">
        <use href="#spark" x="68" y="79"/><use href="#spark" x="490" y="104"/>
        <use href="#spark" transform="translate(99 37) scale(.52)"/><use href="#spark" transform="translate(504 53) scale(.56)"/>
      </g>
      <g fill="#143664" stroke="#143664" strokeWidth="33" transform="translate(0 6)"><use href="#abc"/></g>
      <use href="#abc" stroke="#fffced" strokeWidth="24" fill="#fffced"/>
      <g fontSize="190" className="majors" transform="translate(0 4)">{letters}</g>
      {academy && <g transform="translate(194 -13) rotate(-15)" strokeWidth="6" stroke="#142c65">
        <path d="M-55-9V31Q0 13 55 31V-9" fill="#293fa2"/>
        <path d="M-94-10L0-40 94-10 0 19Z" fill="#4163cd"/>
        <path d="M-72-12L0-34 55-16" fill="none" strokeWidth="4" stroke="#8dafff"/>
        <path d="M0-11L-74-5V36" fill="none" stroke="#ffe464" strokeLinecap="round"/>
        <path d="M-81 36Q-74 22-67 36L-62 60H-86Z" fill="#ffc539" strokeWidth="4"/>
        <ellipse cy="-10" rx="12" ry="7" fill="#ffdb38" strokeWidth="4"/>
      </g>}
      <g stroke="#13386b" strokeWidth="17" fill="#13386b" transform="translate(0 4)">{title}</g>
      <use href="#ribbon" fill="#15439d" stroke="#fffdeb" strokeWidth="6"/>
      <use href="#banner" fill="url(#sign)" stroke="#fffdeb" strokeWidth="7"/>
      <path d="M93 157Q280 121 467 157" fill="none" stroke="#53c6ff" strokeWidth="5" strokeLinecap="round"/>
      {zh
        ? <text fill="white" fontFamily="'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Heiti SC', sans-serif" fontWeight="900" fontSize="62" letterSpacing="12" transform="translate(6 -5)" stroke="#143687" strokeWidth="6" paintOrder="stroke"><textPath href="#arch" startOffset="50%">{academy ? '快乐学院' : math ? '数学列车' : '字母列车'}</textPath></text>
        : <text fill="white" fontSize={academy ? 74 : 79} letterSpacing="3" stroke="#143687" strokeWidth="8" paintOrder="stroke"><textPath href="#arch" startOffset="50%">{academy ? 'ACADEMY' : math ? 'MATH' : 'EXPRESS'}</textPath></text>}
    </svg>;
}

const symbols = {
    add: <g transform="rotate(-7 53 53)">
        <rect x="12" y="6" width="82" height="94" rx="15" fill="#297bbd"/>
        <rect x="12" y="3" width="82" height="89" rx="15" fill="#75dcff"/>
        <rect x="21" y="13" width="64" height="32" rx="7" fill="#fffdee"/>
        <text x="53" y="38" fontSize="29" fill="#214179" stroke="none">1+1</text>
        <rect x="21" y="54" width="28" height="27" rx="7" fill="#ffcc3c" stroke="#bc6b0b" strokeWidth="3"/>
        <rect x="57" y="54" width="28" height="27" rx="7" fill="#fe647d" stroke="#b63460" strokeWidth="3"/>
        <path d="M28 67H42M35 60V74M64 64H78M64 71H78" stroke="white" strokeWidth="5"/>
    </g>,
    learn: <g transform="rotate(-6 52 56)">
        <path d="M4 21Q26 13 53 26Q79 13 102 21V94Q75 87 53 100Q29 87 4 94Z" fill="#4392fa" />
        <path d="M9 13Q31 7 53 19Q77 7 97 13V83Q77 77 53 89Q31 77 9 83Z" fill="#fffbe2" />
        <path d="M53 19V88" stroke="#c99764" strokeWidth="3" />
        <text x="31" y="65" fontSize="46" fill="#ef4946" stroke="none">A</text>
        <text x="75" y="63" fontSize="46" fill="#1770d7" stroke="none">a</text>
    </g>,
    find: <><path d="M66 63L91 91" stroke="#632949" strokeWidth="22"/><path d="M66 63L91 91" stroke="#fb475a" strokeWidth="14"/>
        <circle cx="42" cy="41" r="34" fill="#3b98ec"/><circle cx="42" cy="41" r="26" fill="#ebffff" stroke="#196abd"/>
        <text x="42" y="59" fontSize="51" fill="#1656bb">A</text><path d="M13 32Q19 15 37 12" stroke="#a2f8ff"/></>,
    pair: <><g transform="rotate(-10 36 42)"><rect x="4" y="11" width="59" height="64" rx="11" stroke="#bb6509" fill="#ffad22"/><rect x="4" y="7" width="59" height="60" rx="11" stroke="#d77809" fill="#ffe663"/><text x="34" y="56" fontSize="57" fill="#93431b">A</text></g>
        <g transform="rotate(9 71 64)"><rect x="43" y="39" width="55" height="61" rx="10" stroke="#9c2554" fill="#cf3257"/><rect x="43" y="35" width="55" height="57" rx="10" stroke="#c02751" fill="#ff6171"/><text x="70" y="82" fontSize="59" fill="#fff9e6">a</text></g></>,
    picture: <><g transform="rotate(8 52 52)"><rect x="7" y="14" width="92" height="78" rx="12" fill="white" stroke="#0e827f"/><rect x="14" y="21" width="78" height="61" rx="8" fill="#71e0fe" stroke="none"/><circle cx="70" cy="39" r="12" stroke="#fff6ac" fill="#ffcd24"/><path d="M14 59Q34 37 60 60L90 76Q90 82 83 82H22Q14 82 14 74Z" fill="#16b790" stroke="none"/><path d="M17 78Q43 70 66 58Q80 50 92 56V74Q92 82 84 82H22Z" fill="#92de44" stroke="none"/></g></>,
    gap: <><g transform="rotate(-9 52 55)"><path d="M11 25H42C32 3 67-5 63 25H91V52C118 44 112 81 91 73V96H58C69 72 30 72 39 96H11V68C35 75 35 40 11 48Z" fill="#915df7" stroke="#622abd"/><path d="M17 31H49M68 31H84" stroke="#dbbeff"/><text x="55" y="73" fontSize="53" fill="#fff8e5">?</text></g></>,
};

export function ActivityArt({ mode }) {
    return <svg className="symbol" viewBox="-5 -5 116 116" aria-hidden="true"
        stroke="#154576" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" textAnchor="middle">
        <g style={{ paintOrder: 'stroke' }}>{symbols[mode]}</g>
    </svg>;
}
