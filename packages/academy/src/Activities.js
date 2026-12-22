import React, { useMemo } from 'react';
import { alphabet, modes, worlds } from './lessons';
import { ActivityArt, Icon, Logo, Picture } from './Artwork';
import { place, range, outfit } from './labels';
import { activities, meanings, promptFor } from './prompts';
import { words } from './pictures';
import { RunnerCat } from './RunnerCat';
import { arcadeName } from './Arcade';

export function Lobby({ player, trips, t, onMap, onLearn, onStart, onHunt, onRun, progress }) {
    const level = progress?.level || 0;
    const best = progress?.best || {};
    const world = player.world;
    return <section id="lobby">
        <h1 aria-label={t('ABC Express', 'ABC 字母列车')}><Logo zh={t(false, true)} /></h1>
        <button id="station" className="pill" onClick={onMap}
            aria-label={`${t('Choose a world', '选择车站')} · ${place(world, t)} ${range(world)}`}>
            <Icon name="map" /> {place(world, t)} <span>{range(world)}</span> <Icon name="down" />
        </button>
        <nav id="modes" aria-label={t('Choose an activity', '选择游戏')}>
            <button className="tile run-banner" onClick={onRun}
                aria-label={t('Ragdoll Run', '布偶猫大冒险')}>
                <RunnerCat pose="jump" bow={!!player.gear?.collar} scarf={1 in best} crown={11 in best}/>
                <span>{t('Ragdoll Run', '布偶猫大冒险')}
                    <b>{t('Level ' + (level + 1), '第 ' + (level + 1) + ' 关')}</b>
                </span>
                <svg className="play-run" viewBox="0 0 60 60" aria-hidden="true">
                    <circle cx="30" cy="30" r="27" fill="#ffca39" stroke="#fff8d1" strokeWidth="5"/>
                    <path d="M24 17L44 30L24 43Z" fill="#773320" stroke="#773320" strokeWidth="4" strokeLinejoin="round"/>
                </svg>
            </button>
            <button className="tile learn" data-mode="learn" onClick={onLearn}>
                <ActivityArt mode="learn" /><span>{t('Learn ABCs', '认识字母')}</span>
            </button>
            {modes.map(({ id, name }) => {
                const hunt = id === 'find';
                const last = !hunt && trips[world + id];
                return <button key={id} data-mode={id} className={`tile ${id}`} onClick={hunt ? onHunt : () => onStart(id)}>
                    <ActivityArt mode={id} /><span>{t(name, activities[id])}</span>
                    {last?.index && last.deck ? <small>{last.index}/{last.deck.length}</small> :
                        last?.completed ? <small><Icon name="check" /></small> : null}
                </button>;
            })}
        </nav>
    </section>;
}

export function Learn({ explored, t, sound, onLearn, onExample }) {
    const letter = explored.at(-1);
    const word = words[letter];
    return <section id="learn" aria-label={t('Learn ABCs', '认识字母')}>
        <button className="example" onClick={onExample}
            aria-label={t(`Hear ${letter} is for ${word}`, `听一听 ${letter}，${word}，${meanings[letter]}`)}>
            <strong lang="en">{letter}<b>{letter.toLowerCase()}</b></strong>
            <Picture letter={letter} />
            <span><span lang="en">{word}</span>{t(null, <small>{meanings[letter]}</small>)}</span>
            <i><Icon name={sound ? 'speaker' : 'mute'} /></i>
        </button>
        <div className="keys" lang="en">
            {[...alphabet].map(l => (
                <button key={l} className="tile" aria-pressed={letter === l} onClick={() => onLearn(l)}>
                    <span>{l}</span>
                    {explored.includes(l) && <Icon name="check" />}
                </button>
            ))}
        </div>
    </section>;
}

export function Lesson({ round, trip, t, onRepeat, onChoose }) {
    const { mode, letter, options, sequence, missed, feedback } = round;
    const { prompt, text } = promptFor(round, t);
    const hint = trip.misses >= 2;
    const retry = hint ? t('Follow the glow!', '试试发光的那个！') : t('Try again!', '别急，再试试。');
    return <section id="lesson" aria-label={t('Play', '开始游戏')}>
        <button id="prompt" className={round.golden ? 'golden' : ''} onClick={onRepeat} aria-label={t('Hear again. ', '再听一遍。') + text}>
            {round.golden && <em><Icon name="star"/>×2</em>}
            <span>{prompt}</span>
            <b>{mode === 'gap' ? [...sequence].map(l => l === letter
                ? <strong key={l} className="blank">{feedback ? letter : '?'}</strong>
                : <strong key={l}>{l}</strong>) : <strong>{letter}</strong>}</b>
            <i><Icon name="speaker" /></i>
        </button>
        <div id="options">
            {options.map(l => {
                const drawing = mode === 'picture';
                const status = missed.includes(l) ? 'missed' : l !== letter ? '' :
                    feedback ? 'right' : hint ? 'hint' : '';
                return <button key={l} className={`tile choice ${drawing ? 'drawing' : ''} ${status}`}
                    data-option={l} disabled={missed.includes(l)} onClick={() => onChoose(l)}>
                    {drawing ? <>
                        <Picture letter={l} /><span lang="en">{words[l]}</span>
                        {t(null, <small>{meanings[l]}</small>)}
                    </> : mode === 'pair' ? l.toLowerCase() : l}
                </button>;
            })}
        </div>
        <div id="message" role="status">{feedback || (trip.misses ? retry : '')}</div>
    </section>;
}

export function Finish({ name, trip, round, together, t, onNext, onHome, onGift }) {
    const { world: i, mode, opened, unlock } = round;
    const hunt = mode === 'find';
    const next = hunt ? arcadeName((i + 1) % worlds.length, t) : worlds[i + 1] ?
        t('Next stop · ' + place(i + 1, t), '下一站 · ' + place(i + 1, t)) : t('Ride again', '再玩一次');
    const label = hunt ? arcadeName(i, t) : place(i, t);
    const message = unlock ? t(outfit(i + 1, t) + ' outfit unlocked', '解锁了「' + outfit(i + 1, t) + '」服装') :
        together ? t('Great teamwork!', '合作真棒！') : t('Great job, ' + name + '!', name + '，真棒！');
    return <section id="finish" aria-live="polite">
        <div className="prize"><Picture letter={worlds[i].sticker} /></div>
        <h2>{t(label + ' complete!', label + '完成啦！')}</h2>
        <p><Icon name="star" /> +{trip.earned} · {message}</p>
        {opened ? <p className="opened"><Icon name="present"/>{t('+' + opened + ' stars & 1 fish', '+' + opened + ' 颗星和 1 条小鱼')}
            {together && t(' each', '（每人）')}</p> :
            <button className="pill open-gift" onClick={onGift}><Icon name="present"/>{t('Open present', '拆礼物')}</button>}
        <button className="tile find" onClick={onNext}>{next} <Icon name="arrow" /></button>
        <button className="pill" onClick={onHome}>{t('Choose activity', '选择游戏')}</button>
    </section>;
}

export function Confetti({ big }) {
    const pieces = useMemo(() => {
        const colors = ['#ffb009', '#ff4165', '#16abff', '#a950ff', '#65ef57'];
        return Array.from({ length: big ? 68 : 23 }, (_, i) => ({
            left: `${Math.random() * 100}%`, background: colors[i % colors.length],
            animationDelay: `${Math.random() * 0.48}s`,
        }));
    }, [big]);
    return <div id="confetti" aria-hidden="true">
        {pieces.map((style, i) => <i key={i} style={style} />)}
    </div>;
}
