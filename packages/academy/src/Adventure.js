import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Avatar, Cast, Icon, Picture } from './Artwork';
import { characters } from './characters/character';
import { Confetti } from './Activities';
import { worlds } from './lessons';
import { play, speak, stop } from './sound';
import { chapterSize, makeCourse, newRun, tally, trails } from './trail';
import { RunField } from './RunField';
import { Treasure } from './TrailArt';

const levelName = (i, t) => t('Level ' + (i + 1), '第 ' + (i + 1) + ' 关');
const background = world => ({ backgroundImage: 'url(' + worlds[world].name.toLowerCase() + '.svg)' });

function LevelMap({ level, best, onSelect, onClose, t }) {
    const dialog = useRef();
    const [chapter, setChapter] = useState(Math.floor(level / chapterSize));
    const start = chapter * chapterSize;
    useLayoutEffect(() => { dialog.current.showModal(); }, []);
    return <dialog className="run-map" ref={dialog} aria-labelledby="levels-title" onCancel={onClose}>
        <button className="close-button pill round" aria-label={t('Close', '关闭')} onClick={onClose}>
            <Icon name="close"/>
        </button>
        <h2 id="levels-title">{t('Ragdoll Run', '布偶猫大冒险')}</h2>
        <div className="run-chapters">
            {[t('Trail', '探险'), t('Challenge', '挑战')].map((name, i) =>
                <button key={i} aria-pressed={chapter === i} onClick={() => setChapter(i)}>
                    {name} · {i * chapterSize + 1}–{(i + 1) * chapterSize}
                </button>)}
        </div>
        <div className="grid">
            {trails.slice(start, start + chapterSize).map(({ word, picture, world }, index) => {
                const i = start + index;
                const locked = index > 0 && best[i - 1] === undefined;
                return <button key={word} disabled={locked} aria-pressed={level === i} onClick={() => onSelect(i)}>
                    <span style={background(world)}><Picture letter={picture}/></span>
                    <b>{i + 1} · {word}</b>
                    {locked ? <Icon name="lock"/> : best[i] !== undefined &&
                        <small><Icon name="star"/>{best[i]}/{word.length}</small>}
                </button>;
            })}
        </div>
        <p>{chapter ? t('Step on paws and land on the right letters.', '踩爪印，落到正确的字母上。') :
            t('Win a scarf at level 2 and a crown at level 12.', '第 2 关赢围巾，第 12 关赢皇冠。')}</p>
    </dialog>;
}

function readWord(course, lang) {
    const zh = lang === 'zh';
    speak(lang, zh ? course.audio : course.audio.slice(0, 1), zh ? course.word + '，' + course.zh : course.word);
}

function Score({ total, won }) {
    return <span className="run-score">
        <Treasure kind="star"/>{won ? '+' + (total.star + 2) : total.star}
        <Treasure kind="fish"/>{won ? '+' + total.fish : total.fish}
    </span>;
}

function Course({ state, save, together, t, book, level, select, onHome, onLanguage, onSound }) {
    const sky = useRef();
    const [course] = useState(() => makeCourse(level));
    const [run] = useState(() => newRun(course, book.checkpoints?.[level]));
    const [pilot] = useState(together ? book.pilot ?? state.active : state.active);
    const [map, setMap] = useState(false);
    const player = state.players[pilot];
    const best = book.best || {};
    const gear = { bow: !!player.gear?.collar, scarf: 1 in best, crown: 11 in best };
    const { sound, lang } = state;
    const { word, world, picture, zh } = course;
    const { won, count } = run;
    const total = tally(course, run);
    const final = level === trails.length - 1;

    useEffect(() => {
        if (sound) readWord(course, lang);
        return stop;
    }, [course, lang, sound, won]);

    function pickup() {
        const next = window.structuredClone(state);
        const record = together ? (next.teamRun ??= {}) : (next.players[pilot].run ??= {});
        record.checkpoints ??= {};
        if (run.won) {
            const { star, fish } = tally(course, run);
            record.best ??= {};
            record.best[level] = Math.max(record.best[level] || 0, star);
            record.level = final ? level : level + 1;
            delete record.checkpoints[level];
            if (together) record.pilot = 1 - pilot;
            for (const child of together ? next.players : [next.players[pilot]]) {
                child.stars += star + 2;
                child.treats = (child.treats || 0) + fish;
            }
        } else {
            record.level = level;
            record.checkpoints[level] = { count: run.count, picked: [...run.picked], unlocked: run.unlocked };
        }
        save(next);
    }

    const listen = () => sound ? readWord(course, lang) : onSound();
    const name = t('Ragdoll Run', '布偶猫大冒险');
    return <main id="game" data-page="run" data-zone={world} aria-label={name}>
        <div ref={sky} className="run-sky" style={background(world)}/>
        {!won && <RunField course={course} run={run} paused={map} onPickup={pickup} t={t} gear={gear} sky={sky}/>}
        <div className="run-bar">
            <button className="pill round" onClick={onHome} aria-label={t('Home', '主页')}><Icon name="home"/></button>
            <button className="pill" onClick={() => { play('tap'); setMap(true); }}
                aria-label={t('Choose a level', '选择关卡')}>
                <Icon name="map"/>{levelName(level, t)}
            </button>
            {!won && <Score total={total}/>}
            <button className="pill" onClick={onLanguage} aria-label={t('切换到中文', 'Switch to English')}>
                {t('中文', 'EN')}
            </button>
            <button className="pill round" onClick={onSound}
                aria-label={sound ? t('Mute sound', '静音') : t('Turn on sound', '打开声音')}>
                <Icon name={sound ? 'speaker' : 'mute'}/>
            </button>
        </div>
        {won ? <>
            <Cast mood="win" reactionId={1} outfit={player.outfit} gear={player.gear} t={t}/>
            <section className="run-result" aria-live="polite">
                <h2>{final ? t('Challenge complete!', '挑战成功！') : t('You spelled it!', '拼对啦！')}</h2>
                <button onClick={listen}><Picture letter={picture}/>{word}{t('', ' · ' + zh)}<Icon name="speaker"/></button>
                <Score total={total} won/>
                {level === 1 && <p>{t('Scarf unlocked!', '获得围巾！')}</p>}
                {level === 11 && <p>{t('Crown unlocked!', '获得皇冠！')}</p>}
                <button className="tile" onClick={() => select(final ? 0 : level + 1)}>
                    {together && <><Avatar index={1 - pilot}/>{characters[1 - pilot].label} · </>}
                    {final ? t('Play again', '再玩一次') : levelName(level + 1, t)}<Icon name="arrow"/>
                </button>
            </section>
            <Confetti big/>
        </> : <div className={'run-goal' + (word.length >= 8 ? ' long' : '')}>
            <button className="run-word" onClick={listen} aria-label={t('Hear ', '听一听 ') + word}>
                <Picture letter={picture}/>
                {[...word].map((letter, i) =>
                    <b key={i} lang="en" className={i < count ? 'got' : i === count ? 'next' : ''}>{letter}</b>)}
                <Icon name="speaker"/>
            </button>
            {(together || lang === 'zh') && <span>
                {together && <><Avatar index={pilot}/>{characters[pilot].label}</>} {t('', zh)}
            </span>}
        </div>}
        {map && <LevelMap level={level} best={best} t={t} onClose={() => setMap(false)} onSelect={select}/>}
    </main>;
}

export function Adventure(props) {
    const { state, together, save } = props;
    const book = (together ? state.teamRun : state.players[state.active].run) || {};
    const [level, setLevel] = useState(book.level || 0);
    const [attempt, setAttempt] = useState(0);
    function select(i) {
        play('tap');
        const next = window.structuredClone(state);
        const record = together ? (next.teamRun ??= {}) : (next.players[next.active].run ??= {});
        record.level = i;
        save(next);
        setLevel(i);
        setAttempt(attempt + 1);
    }
    return <Course key={attempt} level={level} select={select} book={book} {...props}/>;
}
