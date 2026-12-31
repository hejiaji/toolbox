import React from 'react';
import { Icon, Picture } from './Artwork';
import { arcadeName } from './Arcade';
import { Starship } from './SpaceDefender';
import { worlds } from './lessons';
import { place, range } from './labels';
import { meanings } from './prompts';
import { words } from './pictures';
import { animals, family, collection } from './rewards';

export function HuntPicker({ trips, t, onStart, together }) {
    return <>
        <div className="grid arcades">
            {worlds.map(({ name }, i) => {
                const trip = trips[i + 'find'];
                return <button key={name} onClick={() => onStart('find', i)}>
                    <span className="scene" style={{ backgroundImage: 'url(' + name.toLowerCase() + '.svg)' }}>
                        {i === 0 ? <svg viewBox="0 0 230 172" aria-hidden="true">
                            <image href="engine.svg" width="230" height="172"/>
                        </svg> : i === 3 ? <Starship/> : <Picture letter={'AFLMQR'[i]} />}
                        {trip?.completed > 0 && <Icon name="check"/>}
                    </span>
                    <span>{arcadeName(i, t)}</span>
                    <small>{place(i, t)} · {range(i)} {trip?.deck && ' · ' + trip.index + '/' + trip.deck.length}</small>
                </button>;
            })}
        </div>
        {together && <p>{t('Take turns to fill the train!', '轮流答题，一起装满列车！')}</p>}
    </>;
}

export function Album({ player, t, onReplay, onGift }) {
    const found = collection(player);
    return <div className="album">
        <div className="album-row">
            <span>{t('Family album', '家庭相册')}</span>
            {[...family].map(l => <button key={l} disabled={!found.includes(l)}
                onClick={() => onReplay(l)} aria-label={l + ' · ' + t(words[l], meanings[l])}>
                <Picture letter={l}/><span>{l}</span>
            </button>)}
            {onGift && player.gifts > 0 && <button className="pill" onClick={onGift} aria-label={t('Open a present', '拆礼物')}>
                <Icon name="present"/>{player.gifts}
            </button>}
        </div>
        <small>{t('Letters collected', '已收集的字母')} {found.length}/26 · {t('Hidden animals', '隐藏动物')} {player.animals?.length || 0}/6</small>
    </div>;
}

export function HidingAnimal({ world, t, onFind }) {
    const l = animals[world];
    return <button className={'peek spot-' + world} onClick={onFind}
        aria-label={t('Find the ' + words[l], '找到' + meanings[l])}>
        <Picture letter={l}/>
    </button>;
}

export function Moment({ event, t }) {
    const { type, letter, bonus } = event;
    const caption = {
        J: t('Jeremy’s song', '杰瑞米的歌'),
        N: t('That’s me!', '是我呀！'),
        S: t('Dance with Saiya!', '和赛亚一起跳舞！'),
        gift: t('Surprise!', '惊喜！'),
        alphabet: t('All 26 letters!', '集齐了 26 个字母！'),
        numbers: t('All 20 numbers!', '集齐了 20 个数字！'),
        animal: t('You found me!', '找到我啦！'),
    };
    return <aside role="status" className={'moment moment-' + type}>
        {letter && <Picture letter={letter}/>}
        {type === 'J' && <svg className="ukulele" aria-hidden="true" viewBox="0 0 96 76" stroke="#743f29" strokeWidth="3.5">
            <g transform="rotate(-34 49 39)">
                <path d="M11 22Q22 13 32 25Q43 19 49 31V47Q43 59 32 53Q22 65 11 56Q-3 40 11 22" fill="#ffb02b"/>
                <circle cx="32" cy="39" r="8" fill="#5f352f" stroke="#ffdc73"/>
                <path d="M43 34H75L80 30H95V48H80L75 44H43Z" fill="#c86e38"/>
                <path d="M17 33V45" strokeWidth="6"/>
                <path d="M17 37H89M17 41H89" strokeWidth="1.4" stroke="white"/>
            </g>
        </svg>}
        <span>{caption[type]}</span>
        {bonus > 0 && <b>+{bonus}<Icon name="star"/></b>}
        {(type === 'J' || type === 'S') && <i aria-hidden="true">♫ ♪</i>}
    </aside>;
}
