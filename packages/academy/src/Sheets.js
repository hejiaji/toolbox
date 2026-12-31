import React, { useLayoutEffect, useRef } from 'react';
import { characters } from './characters/character.js';
import { outfits } from './characters/outfits.js';
import { alphabet, numbers, worlds, cleared, unlocked, countingPictures } from './lessons';
import { Icon, Avatar, Picture } from './Artwork';
import { place, range, outfit, starsLabel } from './labels';
import { Shop } from './Buddy';
import { HuntPicker, Album } from './Extras';
import { useOfflineLabel } from './offline';

function Players({ state, t, onSelect, onOutfits }) {
    return <>
        <div className="players">
            {characters.map(({ label }, i) => (
                <button key={label} className={`tile ${i ? 'pair' : 'find'}`} data-player={i}
                    aria-pressed={state.active === i} onClick={() => onSelect('player', i)}>
                    <Avatar index={i} /> {label} <small><Icon name="star" /> {state.players[i].stars}</small>
                </button>
            ))}
        </div>
        <button className="pill" data-action="outfits" onClick={onOutfits}>
            {t('Change outfits', '换装')} <Icon name="arrow" />
        </button>
    </>;
}

function Wardrobe({ player, t, onSelect }) {
    return <div className="grid outfits">
        {outfits.map(({ name, cloth, trim }, i) => {
            const open = !i || cleared(player, i - 1);
            return <button key={name} data-outfit={i} disabled={!open} aria-pressed={player.outfit === i}
                onClick={() => onSelect('outfit', i)}>
                <svg viewBox="0 0 96 80" aria-hidden="true">
                    <path d="M30 4Q48 23 66 4L92 19 82 42 72 36V75H24V36L14 42 4 19Z"
                        stroke="#243653" strokeLinejoin="round" strokeWidth="5" fill={cloth || '#aab5c9'} />
                    <path d="M29 8Q48 32 67 8M27 64H69" strokeWidth="6" stroke={trim || '#fff'} fill="none" />
                </svg>
                {outfit(i, t)}
                {!open && <small><Icon name="lock" /> {place(i - 1, t)}</small>}
            </button>;
        })}
    </div>;
}

function WorldMap({ player, t, onSelect }) {
    return <>
        <div className="grid worlds">
            {worlds.map(({ name }, i) => {
                const open = unlocked(player, i);
                return <button key={name} data-world={i} disabled={!open} aria-pressed={player.world === i}
                    onClick={() => onSelect('world', i)}>
                    <div style={{ backgroundImage: `url(${name.toLowerCase()}.svg)` }}>
                        {cleared(player, i) ? <Icon name="star" /> : !open && <Icon name="lock" />}
                    </div>
                    {place(i, t)}<small>{range(i)}</small>
                </button>;
            })}
        </div>
        <p>{t('Finish one activity to open the next world.', '完成一个游戏，就能解锁下一站。')}</p>
    </>;
}

function Progress({ player, t, saved, onReplay, onGift, subject, trips }) {
    const offline = useOfflineLabel(t);
    const math = subject === 'math';
    const additions = player.additionHits || 0;
    const subtractions = player.subtractionHits || 0;
    const sums = additions + subtractions;
    const letters = Object.values(player.letters).reduce((n, letter) => n + letter.hits, 0);
    const hits = math ? sums : subject === 'abc' ? letters : letters + sums;
    return <>
        <div className="stickers">
            {worlds.map(({ sticker }, i) => (
                <div key={sticker} className={(math ? trips[i + 'add']?.completed || trips[i + 'sub']?.completed : cleared(player, i)) ? '' : 'empty'}>
                    <Picture letter={math ? countingPictures[i] : sticker} />{place(i, t)}
                </div>
            ))}
        </div>
        <p><Icon name="star" /> {starsLabel(player, t)} · {t(`${hits} right on the first try`, `一次答对 ${hits} 题`)}</p>
        {subject !== 'abc' && sums > 0 && <p>{t('First try', '一次答对')} · {t('Addition', '加法')} {additions} · {t('Subtraction', '减法')} {subtractions}</p>}
        {math && <p>{t('Numbers collected', '已收集的数字')} · {player.numbers?.length || 0}/{numbers.length}</p>}
        {math && onGift && player.gifts > 0 && <button className="pill" onClick={onGift}>
            <Icon name="present"/>{t('Open a present', '拆礼物')} · {player.gifts}
        </button>}
        {!math && <>
            <div className="alphabet">
                {[...alphabet].map(letter => {
                    const stats = player.letters[letter];
                    return <span key={letter} className={!stats ? '' : stats.run >= 2 ? 'known' : 'learning'}>{letter}</span>;
                })}
            </div>
            <p className="legend">
                <b className="learning" />{t('Practising', '练习中')} <b className="known" />{t('Two in a row', '连续答对两次')}
            </p>
            <Album player={player} t={t} onReplay={onReplay} onGift={onGift}/>
        </>}
        <small>
            {saved ? t('Saved on this device', '已保存在本机') : t('Storage unavailable · This session only', '无法保存进度')}
            {' · '}<span id="offline">{offline}</span>
        </small>
    </>;
}

export function Sheets({ sheet, state, turn, saved, t, onSelect, onClose, onOutfits,
    onBuy, onFeed, onReplay, onGift, trips, onStart, together, subject }) {
    const dialog = useRef(null);
    useLayoutEffect(() => {
        if (!sheet) return;
        const box = dialog.current;
        box.showModal();
        return () => box.close();
    }, [sheet]);

    if (!sheet) return null;
    const index = turn ?? state.active;
    const player = state.players[index];
    const name = characters[index].label;
    const treasure = t(name + '’s treasures', name + ' 的百宝箱');
    const titles = {
        shop: treasure,
        pet: treasure,
        hunt: t('Letter hunt', '找找字母'),
        players: t('Who’s playing?', '谁来玩？'),
        outfits: t('Choose an outfit', '选择服装'),
        map: t('Choose a world', '选择车站'),
        progress: t(`${name}’s progress`, `${name} 的学习进度`),
    };

    function backdrop(event) {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) onClose();
    }

    return <dialog id="sheet" data-sheet={sheet} ref={dialog} aria-labelledby="heading" onCancel={onClose} onClick={backdrop}>
        <button className="close-button pill round" data-action="close" aria-label={t('Close', '关闭')} onClick={onClose}>
            <Icon name="close" />
        </button>
        <h2 id="heading">{titles[sheet]}</h2>
        {(sheet === 'shop' || sheet === 'pet') && <Shop player={player} t={t} tab={sheet} onBuy={onBuy} onFeed={onFeed}/>}
        {sheet === 'hunt' && <HuntPicker t={t} trips={trips} onStart={onStart} together={together}/>}
        {sheet === 'players' && <Players state={state} t={t} onSelect={onSelect} onOutfits={onOutfits} />}
        {sheet === 'outfits' && <Wardrobe player={player} t={t} onSelect={onSelect} />}
        {sheet === 'map' && <WorldMap player={player} t={t} onSelect={onSelect} />}
        {sheet === 'progress' && <Progress player={player} t={t} saved={saved} onReplay={onReplay} onGift={onGift}
            subject={subject} trips={trips}/>}
    </dialog>;
}
