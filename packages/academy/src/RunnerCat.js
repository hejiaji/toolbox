import React from 'react';

// Both legs use the same two 26-unit bones. Reflect the back pair at the hip
// so the hocks bend the other way, then turn the paws back towards the nose.
function Leg({ back, far }) {
    const x = (back ? 75 : 134) + (far ? 11 : 0);
    return <g className={`rc-leg ${back ? 'rc-hind' : 'rc-front'} ${far ? 'rc-far' : 'rc-near'}`}
        transform={`translate(${x} 118) scale(${back ? -1 : 1} 1)`}
        fill={far ? '#c9b8b7' : '#fffcf2'}>
        <g className="rc-upper">
            <path d="M-14-1Q-15 16-10 30Q-7 38 4 35Q11 33 12 24L15 0"/>
            <g transform="translate(0 26)">
                <g className="rc-lower">
                    <path d="M-10 2L-8 28Q1 33 8 27L10 1"/>
                    <g transform="translate(0 26)">
                        <g className="rc-paw">
                            <g transform={back ? 'scale(-1 1)' : undefined}>
                                <path d="M-9 0Q-9-7-2-8Q12-11 15 0Q18 9 5 9H-2Q-11 9-9 0"/>
                                <path d="M7 7Q9 2 6 0" stroke={far ? '#927875' : '#bda9a7'} strokeWidth="2" fill="none"/>
                            </g>
                        </g>
                    </g>
                </g>
            </g>
        </g>
    </g>;
}

function Ear({ far }) {
    return <g transform={far ? 'translate(183 42) scale(-.85 .95)' : 'translate(124 44)'}>
        <g className={far ? 'rc-ear rc-far' : 'rc-ear'}>
            <path fill="#805d59" d="M-15 9Q-27-34-16-34Q-10-35 21-8Z"/>
            <path fill="#ffb0aa" stroke="none" d="M-11 1Q-19-29-13-26L10-7Z"/>
            <path fill="#ffedda" stroke="none" d="M-11 3L-15-12L-7-8L-7-14L3-5L9-7L4 4Z"/>
        </g>
    </g>;
}

function Eye({ far }) {
    return <g transform={far ? 'translate(193 69) scale(.77 .9)' : 'translate(143 69)'} stroke="none">
        <g className="rc-eye">
            <ellipse rx="11.4" ry="13" fill="#222346"/>
            <ellipse rx="9.5" ry="11" fill="#1676ca"/>
            <path d="M-9 1A9 10 0 0 0 9 1Q1 9-9 1" fill="#56ebff"/>
            <ellipse cx="1.5" cy="-1" rx="7" ry="9" fill="#181d40"/>
            <circle cx="-3" cy="-5" r="3.6" fill="white"/>
            <circle cx="4.8" cy="4.7" r="1.9" fill="white"/>
        </g>
    </g>;
}

function Head({ crown, joy }) {
    return <g transform="translate(144 99)">
        <g className="rc-head">
            <g transform="translate(-144 -99)">
                <Ear/><Ear far/>
                <path fill="#fffcf2" d="M103 68Q105 40 139 31L134 25Q143 25 149 29L150 24L158 29Q195 28 201 61L205 64L202 69Q211 77 207 84L211 85Q203 104 161 106Q121 110 101 95L107 93Q97 90 93 79L99 80L96 68Z"/>
                <g stroke="none">
                    <path fill="#95746a" d="M102 74Q104 35 130 29Q156 23 184 32Q200 37 201 65L204 78Q202 84 195 85Q181 83 177 66Q171 42 165 63Q157 88 127 86L133 82Q111 83 102 74"/>
                    <path fill="#bd9a81" d="M110 59Q119 39 151 34L143 39L160 38L151 43L157 44Q128 43 110 59"/>
                    <path fill="#f3dac2" d="M129 54Q136 46 148 49L149 52L141 52L129 56M184 52Q190 46 195 55L192 54L184 55"/>
                    <path fill="#e3d5d2" d="M105 85Q117 90 129 89L124 93Q132 97 152 97L144 100Q175 106 198 94C185 110 121 106 106 95L114 94Z"/>
                    <ellipse fill="#ffab9e" cx="133" cy="85" rx="9" ry="3.7"/>
                    <ellipse fill="#ffab9e" cx="196" cy="83" rx="6" ry="3.3"/>
                </g>
                {joy ? <>
                    <path fill="#ff7788" stroke="#5c3348" strokeWidth="2.3" d="M165 89Q173 109 181 89Z"/>
                    <path fill="none" strokeWidth="4.2" d="M133 73Q143 57 154 73M186 72Q193 60 200 72"/>
                </> : <><Eye/><Eye far/></>}
                <path fill="none" stroke="#62434c" strokeWidth="2.5" d="M162 87Q168 93 173 86Q178 92 184 86M173 86V81M121 78L99 75M121 83L97 87M199 81L211 78M200 85L211 88"/>
                <path fill="#ff98a1" stroke="#823943" strokeWidth="2" d="M168 78Q168 75 174 76Q182 75 178 80Q173 86 168 78"/>
                {crown && <g stroke="#a6531b" strokeWidth="2.4" transform="rotate(5 153 30)">
                    <path fill="#ffbd24" d="M136 34L130 12L144 20L152 7L161 20L174 11L170 32Q155 28 136 34Z"/>
                    <path fill="#fff38b" d="M152 2L155 8L162 9L157 14L158 21L152 18L146 21L147 14L142 9L149 8Z"/>
                    <path d="M140 27Q153 24 166 26" stroke="#fff6ac" fill="none"/>
                    <circle cx="153" cy="27" r="3.6" fill="#2cd3cf"/>
                </g>}
            </g>
        </g>
    </g>;
}

export const RunnerCat = React.memo(function RunnerCat({ pose = 'idle', bow, scarf, crown }) {
    return <svg className="runner-cat" data-pose={pose} viewBox="0 0 212 170" aria-hidden="true"
        stroke="#3a3047" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <g className="rc-frame">
            <g transform="translate(73 108)">
                <g className="rc-tail">
                    <path fill="#906e67" d="M4-9C-33-3-40-24-35-41L-28-37Q-27-53-35-60L-30-60C-44-78-68-60-66-34L-70-37Q-69 8-29 14L-32 18Q-7 21 4 10Z"/>
                    <path stroke="none" fill="#b59989" d="M-57-24Q-64-57-45-59Q-37-59-35-51L-41-52Q-37-42-44-33L-46-39Q-47-18-31-9Q-48-10-54-27Z"/>
                    <path fill="none" stroke="#f4cfb3" strokeWidth="3" d="M-56-43Q-55-52-46-53"/>
                </g>
            </g>
            <Leg back far/><Leg far/>
            <g className="rc-body">
                <path fill="#fffcf2" d="M52 117Q48 88 79 84Q109 84 137 78Q164 77 165 111Q168 129 142 139L144 135Q133 144 102 140L105 145L86 139Q59 146 52 117Z"/>
                <path fill="#dac8be" stroke="none" d="M55 112Q56 87 80 86L124 82Q116 97 96 97L101 100L83 103L85 107Q66 103 55 116Z"/>
                {scarf && <g transform="translate(117 93)" stroke="#105969" strokeWidth="3">
                    <g className="rc-ribbon">
                        <path fill="#10b7a6" d="M8-4C-21 1-32-29-57-21L-48-13L-59-7Q-42-11-25 2Q-10 12 6 9Z"/>
                        <path d="M-35-17L-39-6M-29-15L-33-3" stroke="#ffe980"/>
                    </g>
                </g>}
            </g>
            <Leg back/><Leg/>
            <g className="rc-body">
                <path fill="#fffdf5" stroke="#c2aaa7" strokeWidth="2.5" d="M112 93L106 109L116 106Q110 119 131 127L128 121Q139 132 148 132L145 126L155 130Q171 121 168 99"/>
                {scarf && <path fill="#18d1c1" stroke="#105969" strokeWidth="3" d="M115 92Q104 106 117 112Q145 126 165 108L162 99Z"/>}
            </g>
            <Head joy={pose === 'cheer'} crown={crown}/>
            {bow && <g className="rc-body">
                <g stroke="#a22350" strokeWidth="2.5" transform="translate(148 113) rotate(-6)">
                    <path fill="#fa4772" d="M0-2Q-21-19-22-7Q-24 14-18 11L0 4L18 11Q25 11 22-7Q21-18 0-2Z"/>
                    <path fill="none" d="M-5 1L-13-2M5 1L13-2"/>
                    <rect fill="#ffcd39" x="-5.5" y="-5" width="11" height="12" rx="4"/>
                </g>
            </g>}
        </g>
    </svg>;
});
