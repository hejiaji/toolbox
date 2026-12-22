import React, { useState, useEffect, useRef } from 'react';
import { Icon } from './art';
import { play } from './sound';

export const items = [
    { id: 'ragdoll', slot: 'pet', price: 30, name: ['Ragdoll', '布偶猫'] },
    { id: 'bow', slot: 'collar', price: 5, name: ['Kitty bow', '猫咪领结'] },
    { id: 'glasses', slot: 'face', price: 10, name: ['Shades', '墨镜'] },
    { id: 'dino', slot: 'head', price: 20, name: ['Dino hat', '恐龙帽'] },
    { id: 'hero', slot: 'suit', price: 40, name: ['Superhero', '超人装'] },
    { id: 'rainbow', slot: 'train', price: 50, name: ['Rainbow train', '彩虹列车'] },
    { id: 'rocket', slot: 'train', price: 100, name: ['Rocket train', '火箭列车'] },
];

function Bow() {
    return <g stroke="#a22350" strokeWidth="3">
        <path fill="#fc4771" d="M0 0Q-32-26-33-11Q-37 14-29 14Q-20 15 0 6Q20 15 29 14Q37 14 33-11Q32-26 0 0"/>
        <path fill="none" d="M-7 1L-20-3M7 1L20-3M-7 4L-16 6M7 4L16 6" />
        <path fill="none" stroke="#ffbbbc" d="M-28-6Q-29-14-19-9M16-8Q24-13 27-10"/>
        <rect fill="#ffc237" stroke="#c65838" x="-8" y="-8" width="16" height="18" rx="6"/>
        <path stroke="#fff699" d="M-3-3L0-4"/>
    </g>;
}

function Eye({ x }) {
    return <g transform={`translate(${x} 85)`}>
        <ellipse rx="16" ry="18" fill="#222346"/>
        <ellipse rx="13.5" ry="15.5" fill="#1676ca"/>
        <path d="M-13 1A13 15 0 0 0 13 1Q2 11-13 1" fill="#56ebff"/>
        <ellipse cy="-2.5" rx="10" ry="13" fill="#191d42"/>
        <circle cx="-5.5" cy="-8.5" r="5.4" fill="white"/>
        <circle cx="6" cy="6.5" r="2.8" fill="white"/>
    </g>;
}

// Separate the tail, paws and face so small movements still read on a carriage.
export function Ragdoll({ happy, bow }) {
    return <svg className={happy ? 'ragdoll joyful' : 'ragdoll'} aria-hidden="true" viewBox="0 0 240 224"
        strokeLinejoin="round" strokeLinecap="round">
        <g stroke="#3a3047" strokeWidth="4">
            <g className="kitty-tail">
                <path fill="#926e65" d="M137 190Q194 190 191 151L184 154C188 128 211 116 222 136Q233 152 221 171L228 169Q215 217 149 207Z"/>
                <path fill="#b59886" stroke="none" d="M186 174Q199 159 197 143L192 147Q201 125 215 134Q226 142 216 162L219 160Q211 181 183 184L193 176Z"/>
                <path fill="none" stroke="#efd0b3" d="M204 137Q212 132 216 142"/>
            </g>
            <path fill="#e2d5d3" d="M70 119Q48 128 46 154L53 151Q32 168 40 183L34 180Q43 216 81 208H145Q180 213 185 181L178 184Q185 168 165 151L172 154Q172 134 148 119Z"/>
            <path fill="#fffdf5" stroke="#b6a4a2" strokeWidth="3" d="M69 163Q76 180 69 193Q60 212 83 214Q100 217 105 206H115Q125 220 145 210Q154 204 147 191Q142 186 147 160"/>
            <path fill="#fffcf3" d="M67 119L51 146L61 143Q62 159 76 167L75 159Q83 171 95 174L94 167Q101 177 111 180Q123 175 128 167L125 174Q143 168 147 159L146 167Q160 157 159 143L170 146L153 117" stroke="#c0ada9" strokeWidth="2.8"/>
            <path fill="#ebdfde" stroke="none" d="M60 134Q108 161 160 134V124H60Z"/>
            <path fill="none" stroke="#b6a4a2" strokeWidth="3" d="M106 183L105 200M115 183L115 200"/>
            {[0, 46].map(dx => <g key={dx} transform={`translate(${dx} 0)`}>
                <path fill="#fffdf6" d="M63 202C64 186 99 182 109 202Q113 217 86 216Q61 217 63 202Z"/>
                <path d="M72 211Q68 202 74 201M84 213Q80 207 85 203" stroke="#c1aeac" strokeWidth="2.7" fill="none"/>
            </g>)}
        </g>
        <g className="kitty-face">
            <path stroke="#3a3047" strokeWidth="4.5" fill="#fffcf2" d="M34 58Q22 18 34 11Q42 5 76 31Q94 25 104 27L100 21Q112 21 119 27L121 22L131 28L144 31Q177 5 186 11Q198 16 187 58Q198 70 198 84L204 82Q205 92 198 100L206 102Q199 115 182 119L188 123Q165 140 110 141Q55 140 32 123L38 119Q20 115 14 102L22 100Q16 93 16 82L22 84Q22 70 34 58Z"/>
            {[false, true].map(right => <g key={String(right)} transform={right ? 'translate(220 0) scale(-1 1)' : undefined}>
                <path fill="#95746a" d="M36 58Q25 20 35 13Q42 8 76 33Q90 29 110 29V44Q104 43 96 65Q89 91 69 102Q52 111 32 102L40 101Q27 94 26 80L31 84Q28 71 36 58"/>
                <path fill="#694d50" d="M36 56Q26 14 39 14Q46 13 70 35L49 52Z"/>
                <path fill="#f7adb0" d="M40 51Q32 21 41 22Q46 23 63 40Z"/>
                <path fill="#ffe9d8" d="M44 53L38 37L50 44L52 38L58 43L70 38L61 47L67 48Z"/>
                <path fill="#bc9b83" d="M37 69Q39 49 82 38L77 44L95 42L83 49L90 50Q60 49 37 69Z"/>
                <path fill="#efdcc4" d="M55 57Q61 49 73 51Q80 52 77 56Q64 55 55 60"/>
                <path fill="#dfcfcd" d="M27 108Q34 114 54 114L46 117Q58 125 74 126L68 128Q86 133 110 133V139Q60 139 37 123L45 119Q33 116 27 108"/>
                <ellipse fill="#ffac9d" cx="54" cy="107" rx="12" ry="5.4"/>
                <path d="M24 95L6 91M26 102L6 106M86 107L85 107M78 111L78 111" stroke="#6e5153" strokeWidth="3"/>
            </g>)}
            <path fill="#96746a" d="M91 33L104 29L121 29L130 33Q116 34 110 45Q105 36 91 33"/>
            {happy ? <path fill="none" stroke="#271d3d" strokeWidth="6" d="M49 88Q65 65 81 88M139 88Q155 65 171 88"/> :
                <g className="kitty-eyes"><Eye x={65}/><Eye x={155}/></g>}
            {happy && <path fill="#f97a87" stroke="#533344" strokeWidth="3" d="M100 110Q110 139 120 110Z"/>}
            <path fill="none" stroke="#533344" strokeWidth="3.3" d="M93 109Q101 118 110 108Q119 118 127 109M110 108V102"/>
            <path fill="#ff95a1" stroke="#823943" strokeWidth="2.5" d="M103 99Q101 94 110 95Q119 94 117 99Q110 111 103 99"/>
            <path d="M106 98H109" stroke="#fff8d9" strokeWidth="2"/>
            {bow && <g transform="translate(110 146) scale(.96)"><Bow/></g>}
        </g>
    </svg>;
}

const designs = {
    glasses: <g transform="rotate(-7 50 37)">
        <path d="M6 26L14 15M94 26L86 15M42 30Q50 26 58 30" fill="none" strokeWidth="7"/>
        {[26, 74].map(x => <g key={x} transform={`translate(${x} 36)`}>
            <path fill="#ffcd37" strokeWidth="3" d="M0-25L8-10L24-8L13 5L15 21L0 14L-15 21L-13 5L-24-8L-8-10Z"/>
            <path fill="#285799" stroke="none" d="M0-15L6-6L15-5L8 3L10 13L0 9L-10 13L-8 3L-15-5L-6-6Z"/>
            <path d="M-6 1L-1-4M-4 7L6-3" stroke="#a6fbff" strokeWidth="3"/>
        </g>)}
    </g>,
    dino: <>
        <path fill="#ff983c" d="M23 28L18 14L33 16L42 4L54 12L68 6L73 24"/>
        <path fill="#58d778" d="M12 54Q10 14 49 14Q88 14 88 54V63H72Q49 40 28 63H12Z"/>
        <path fill="white" d="M20 44L25 58L33 47L39 56L48 45L57 56L65 47L75 58L80 44Z"/>
        <path fill="#a9ee50" d="M18 46Q17 32 50 33Q83 32 82 46Z"/>
        <path strokeWidth="6" d="M33 25V29M67 25V29"/>
        <path strokeWidth="3" d="M44 39H45M55 39H56"/>
    </>,
    hero: <>
        <path fill="#f34257" d="M29 14Q28 53 8 64Q29 52 50 65Q71 52 92 64Q72 53 71 14Z"/>
        <path fill="#307aea" d="M39 7Q50 21 61 7L85 17L77 34L68 30V57H32V30L23 34L15 17Z"/>
        <path fill="#ffda45" stroke="#ac5530" strokeWidth="2.5" d="M50 17L55 28L68 29L58 37L61 49L50 43L39 49L42 37L32 29L45 28Z"/>
    </>,
    rainbow: <>
        {['#fb4d61', '#ff983c', '#ffdc43', '#3bd091', '#3492ff', '#9652e9'].map((color, i) =>
            <path key={color} fill="none" stroke={color} strokeWidth="6" d={`M${10 + i * 5} 52A1 1 0 0 1 ${90 - i * 5} 52`}/>)}
        <path fill="white" stroke="#80aada" strokeWidth="3" d="M11 61Q-4 56 8 48Q12 34 23 44Q35 40 36 51Q45 59 32 61ZM89 61Q104 56 92 48Q88 34 77 44Q65 40 64 51Q55 59 68 61Z"/>
    </>,
    rocket: <g transform="rotate(58 50 35) translate(0 -11)">
        <path fill="#ffcc31" stroke="#ed702a" d="M37 64L50 96L63 64Z"/>
        <path fill="#f93952" d="M34 40Q13 55 22 77L41 67H59L78 77Q85 55 66 40Z"/>
        <path fill="#fff" d="M36 66Q20 30 50 4Q80 30 64 66Z"/>
        <path fill="#fa3f55" d="M34 24L50 4L66 24Z"/>
        <circle fill="#3ecbff" cx="50" cy="42" r="11"/>
        <path stroke="white" d="M45 42L50 37"/>
    </g>,
    bow: <g transform="translate(50 38) scale(1.32)"><Bow/></g>,
    paw: <g transform="translate(14 0)" fill="currentColor" stroke="none">
        <path d="M32 28Q36 25 40 28C70 48 72 78 36 61C0 78 2 48 32 28Z"/>
        <ellipse cx="10" cy="30" rx="8" ry="11"/>
        <ellipse cx="26" cy="14" rx="8" ry="12"/>
        <ellipse cx="46" cy="14" rx="8" ry="12"/>
        <ellipse cx="62" cy="30" rx="8" ry="11"/>
    </g>,
    bag: <g stroke="currentColor" fill="none" strokeWidth="6">
        <path d="M28 21H72L77 64H23ZM38 29V16A12 12 0 0 1 62 16V29M40 44Q50 55 60 44"/>
    </g>,
    fish: <>
        <path fill="#41b9f7" d="M69 28C35-12 4 27 4 36C4 45 35 84 69 44L94 58Q87 36 94 14Z"/>
        <path fill="#87f6f8" stroke="none" d="M10 39Q30 57 61 43Q37 72 10 39"/>
        <path fill="none" stroke="#155398" d="M36 20Q49 36 36 52M49 24Q59 37 49 47"/>
        <circle cx="23" cy="32" r="3"/>
    </>,
};

function Design({ id }) {
    return id === 'ragdoll' ? <Ragdoll/> :
        <svg className="buddy-design" aria-hidden="true" viewBox="0 0 100 72"
            stroke="#24375d" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
            {designs[id]}
        </svg>;
}

function Cost({ amount }) {
    return <span className="buddy-cost"><Icon name="star"/>{amount}</span>;
}

function Pet({ player, t, onBuy, onFeed, wallet }) {
    const { treats = 0, fed = 0, gear = {}, owned = [] } = player;
    const cat = items.find(item => item.id === 'ragdoll');
    const adopted = owned.includes(cat.id);
    const riding = gear.pet === cat.id;
    const [reaction, setReaction] = useState(null);
    const timer = useRef();
    useEffect(() => () => clearTimeout(timer.current), []);

    function cheer(action) {
        clearTimeout(timer.current);
        setReaction({ action, id: Date.now() });
        timer.current = setTimeout(() => setReaction(null), 1250);
    }

    const feeding = reaction?.action === 'feed';
    return <div className="buddy-visit">
        <button className="buddy-garden" onClick={() => { play('purr'); cheer('pet'); }}
            aria-label={t('Pet the Ragdoll', '摸摸布偶猫')}>
            <Ragdoll happy={!!reaction} bow={gear.collar === 'bow'}/>
            <span>{reaction ? t('Purrr!', '呼噜噜！') : t('Tap to pet', '摸摸我吧')}</span>
            {reaction && <span className="buddy-burst" key={reaction.id} aria-hidden="true">
                <i>♥</i><i>♥</i><i>♥</i>{feeding && <Design id="fish"/>}
            </span>}
        </button>
        <div className="buddy-care">
            <h3>{t('Ragdoll', '布偶猫')}</h3>
            {adopted ? <>
                <div className="buddy-kibble">
                    <span><Design id="fish"/>{t(`${treats} fish`, `小鱼 × ${treats}`)}</span>
                    <span aria-live="polite"><b>♥</b>{t(`${fed} fed`, `已喂 ${fed} 条`)}</span>
                </div>
                <button className="buddy-action" disabled={treats < 1 || feeding}
                    onClick={() => { onFeed(); cheer('feed'); }}>
                    <Design id="fish"/>{t('Feed', '喂小鱼')}
                </button>
                <small>{t('Finish a game to earn fish.', '完成游戏就能获得小鱼。')}</small>
                <button className="buddy-toggle" aria-pressed={riding} onClick={() => onBuy(cat.id)}>
                    {riding && <Icon name="check"/>}
                    {riding ? t('Riding along', '一起坐车') : t('Ride with me', '上车吧')}
                </button>
            </> : <>
                <small>{t('Adopt a fluffy friend to ride the train and share fish treats!', '领养毛茸茸的小伙伴，一起坐火车，喂它吃小鱼！')}</small>
                <button className="buddy-action" disabled={wallet < cat.price}
                    onClick={() => { onBuy(cat.id); cheer('adopt'); }}>
                    {t('Adopt', '领养')} <Cost amount={cat.price}/>
                </button>
                {wallet < cat.price && <small>{t(`Earn ${cat.price - wallet} more stars`, `还差 ${cat.price - wallet} 颗星`)}</small>}
            </>}
        </div>
    </div>;
}

function Goods({ player, wallet, t, onBuy }) {
    const { owned = [], gear = {} } = player;
    return <div className="buddy-goods">
        {items.map(({ id, name, slot, price }) => {
            const mine = owned.includes(id);
            const active = gear[slot] === id;
            const needsCat = id === 'bow' && !owned.includes('ragdoll');
            const action = active ? t('On', '已使用') : t('Use', '使用');
            const buy = id === 'ragdoll' ? t('Adopt', '领养') : t('Buy', '购买');
            const label = needsCat ? t('Adopt first', '先领养猫') : mine
                ? (active ? t('Take off', '取下') : action) : t(`${buy} for ${price} stars`, `${price} 颗星${buy}`);
            return <button className="buddy-item" data-item={id} key={id} onClick={() => onBuy(id)}
                aria-pressed={mine ? active : undefined} aria-label={`${t(...name)} · ${label}`}
                disabled={needsCat || (!mine && wallet < price)}>
                <span className="buddy-art"><Design id={id}/></span>
                <span className="buddy-name">{t(...name)}</span>
                <span className="buddy-buy">
                    {needsCat ? <><Icon name="lock"/>{t('Adopt first', '先领养猫')}</> : mine ?
                        <>{active && <Icon name="check"/>}{action}</> :
                        <>{buy} <Cost amount={price}/></>}
                </span>
            </button>;
        })}
    </div>;
}

export function Shop({ player, t, onBuy, onFeed, tab = 'pet' }) {
    const [pane, setPane] = useState(tab);
    const wallet = Math.max(0, player.stars - (player.spent || 0));
    return <div className="buddy">
        <div className="buddy-menu">
            {[['pet', 'paw', t('Kitty', '猫咪')], ['shop', 'bag', t('Star shop', '星星商店')]].map(([id, icon, text]) =>
                <button key={id} aria-pressed={pane === id} onClick={() => { play('tap'); setPane(id); }}>
                    <Design id={icon}/>{text}
                </button>)}
            <div className="buddy-balance" aria-live="polite" aria-label={t('Stars to spend', '可用星星')}>
                <Cost amount={wallet}/>
            </div>
        </div>
        {pane === 'pet' ?
            <Pet player={player} wallet={wallet} t={t} onBuy={onBuy} onFeed={onFeed}/> :
            <Goods player={player} wallet={wallet} t={t} onBuy={onBuy}/>}
    </div>;
}
