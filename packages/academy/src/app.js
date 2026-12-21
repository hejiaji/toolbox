import React, { useEffect, useRef, useState } from 'react';
import { characters } from './characters/character';
import { alphabet, worlds, newPlayer, board, question, answer } from './lessons';
import { place, starsLabel } from './labels';
import { words } from './pictures';
import { promptFor, compliment, wordExample } from './prompts';
import { speak, stop, setSound, play, wake } from './sound';
import { Cast, Train, Avatar, Icon } from './Artwork';
import { Lobby, Learn, Lesson, Finish, Confetti } from './Activities';
import { Sheets } from './Sheets';

const key = 'ns-academy:abc:1';
const translate = lang => (en, zh) => lang === 'zh' ? zh : en;

function load() {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        if (data?.players?.[data.active]) return { ...data, lang: data.lang === 'zh' ? 'zh' : 'en' };
    } catch {
        // Some browsers block storage. The game still runs for this session.
    }
    return { active: 0, sound: true, lang: 'en', players: [newPlayer(), newPlayer()] };
}

function narrate(lang, round, world) {
    const t = translate(lang);
    if (!round) return speak(lang, ['hello'], t('Ready to play?', '一起来找字母吧！'));
    if (round.finished) {
        return speak(lang, ['stop' + world], t(`Great work! You finished ${place(world, t)} Station!`, `${place(world, t)}站，过关啦！`));
    }
    const { keys, text } = promptFor(round, t);
    return speak(lang, keys, text);
}

export function Academy() {
    const [state, setState] = useState(load);
    const [saved, setSaved] = useState(true);
    const [sheet, setSheet] = useState(null);
    const [round, setRound] = useState(null);
    // Free play is independent of the saved trips. The most recent letter comes last.
    const [explored, setExplored] = useState('');
    const [reaction, setReaction] = useState({ mood: 'idle', id: 0 });
    const timer = useRef();
    const { active, lang, sound } = state;
    const t = translate(lang);
    const player = state.players[active];
    const name = characters[active].label;
    const world = worlds[player.world];
    const trip = round && player.trips[player.world + round.mode];
    const page = explored ? 'learn' : !round ? 'home' : round.finished ? 'finish' : 'lesson';
    const locked = page === 'lesson' && !!round.feedback;

    useEffect(() => {
        document.documentElement.lang = translate(lang)('en', 'zh-CN');
        document.title = translate(lang)('ABC Express', 'ABC 字母列车') + ' · NS Academy';
    }, [lang]);
    useEffect(() => {
        setSound(sound);
    }, [sound]);
    useEffect(() => () => {
        clearTimeout(timer.current);
        stop();
    }, []);

    function save(next) {
        setState(next);
        try {
            localStorage.setItem(key, JSON.stringify(next));
            setSaved(true);
        } catch {
            setSaved(false);
        }
    }

    function react(mood) {
        setReaction(previous => ({ mood, id: previous.id + 1 }));
    }

    function home() {
        play('tap');
        clearTimeout(timer.current);
        stop();
        setSheet(null);
        setExplored('');
        setRound(null);
        react('idle');
    }

    function showSheet(value) {
        play('tap');
        setSheet(value);
    }

    function select(kind, index) {
        const next = window.structuredClone(state);
        if (kind === 'player') next.active = index;
        else next.players[active][kind] = index;
        save(next);
        home();
    }

    function learn(letter) {
        const next = explored.replace(letter, '') + letter;
        const complete = next.length === alphabet.length && explored.length < next.length;
        setExplored(next);
        react(complete ? 'win' : 'happy');
        speak('en', ['letter' + letter], letter);
    }

    function example(language) {
        const letter = explored.at(-1);
        const { keys, text } = wordExample(letter, translate(language));
        if (language === 'zh') keys.unshift('letter' + letter);
        speak(language, keys, text);
        react('happy');
    }

    function ask(p, journey, mode) {
        const next = {
            mode, deck: journey.deck, index: journey.index, missed: [],
            train: `${p.world}-${mode}-${journey.completed}`,
            ...question(p, journey, mode),
        };
        setRound(next);
        narrate(lang, next, p.world);
    }

    function start(mode, advance = false) {
        const next = window.structuredClone(state);
        const p = next.players[active];
        if (advance && worlds[p.world + 1]) p.world++;
        const journey = board(p, mode);
        save(next);
        react('idle');
        ask(p, journey, mode);
    }

    function choose(chosen) {
        if (locked || round.missed.includes(chosen)) return;
        const { mode, letter } = round;
        // Lesson rules update the player's trip and letter records together.
        const next = window.structuredClone(state);
        const p = next.players[active];
        const journey = p.trips[p.world + mode];
        const result = answer(p, journey, chosen);
        save(next);
        play(result);
        if (result === 'retry') {
            setRound({ ...round, missed: [...round.missed, chosen] });
            const hint = journey.misses >= 2;
            react(hint ? 'hint' : 'sad');
            const retry = t('Try again!', '别急，再试试。');
            if (hint) speak(lang, ['hint'], t('Tap the glowing one.', '试试发光的那个！'));
            else if (mode === 'picture') speak(lang, ['word' + chosen, 'retry'], `${words[chosen]}. ${retry}`);
            else speak(lang, ['retry'], retry);
            return;
        }

        const last = result === 'finish';
        react(last ? 'win' : result);
        const { keys, text } = compliment(mode, letter, journey, t);
        const duration = speak(lang, keys, text);
        setRound({ ...round, feedback: text, last });
        const delay = last || mode === 'picture' || result === 'dance' ? 2100 : 1400;
        timer.current = setTimeout(() => {
            if (!last) return ask(p, journey, mode);
            const finished = { ...round, finished: true };
            setRound(finished);
            narrate(lang, finished, p.world);
        }, Math.max(delay, duration + 260));
    }

    function changeLanguage() {
        play('tap');
        const next = t('zh', 'en');
        save({ ...state, lang: next });
        if (explored) example(next);
        else narrate(next, round, player.world);
    }

    function toggleSound() {
        save({ ...state, sound: !sound });
        if (sound) return;
        // Unlock audio during the gesture on iPad.
        setSound(true);
        wake();
        play('tap');
        if (explored) example(lang);
        else if (page === 'lesson' && !locked) narrate(lang, round, player.world);
    }

    function repeat() {
        if (!sound) toggleSound();
        else if (!locked) narrate(lang, round, player.world);
    }

    return <main id="game" data-page={page} aria-label="NS Academy">
        <div id="landscape" style={{ backgroundImage: `url(${world.name.toLowerCase()}.svg)` }} />
        <div id="stage">
            <header>
                <button id="profile" className="pill" onClick={() => showSheet('players')}
                    aria-label={`${t('Change player', '切换玩家')} · ${name}`}>
                    <Avatar index={active} />{name}<Icon name="down" />
                </button>
                <button id="home" className="pill round" onClick={home} aria-label={t('Home', '主页')}>
                    <Icon name="home" />
                </button>
                {round && <div id="trip">
                    <span className="place">{place(player.world, t)}</span>
                    <span>{round.index + 1} / {round.deck.length}</span>
                </div>}
                <button id="stars" className="pill" onClick={() => showSheet('progress')}
                    aria-label={`${t('Progress', '学习进度')} · ${starsLabel(player, t)}`}>
                    <Icon name="star" />{player.stars}
                </button>
                <button id="language" className="pill" disabled={locked} onClick={changeLanguage}
                    lang={t('zh-CN', 'en')} aria-label={t('切换到中文', 'Switch to English')}>
                    {t('中文', 'EN')}
                </button>
                <button id="sound" className="pill round" onClick={toggleSound}
                    aria-label={sound ? t('Mute sound', '静音') : t('Turn on sound', '打开声音')}>
                    <Icon name={sound ? 'speaker' : 'mute'} />
                </button>
            </header>
            <Cast mood={reaction.mood} reactionId={reaction.id} outfit={player.outfit} />
            {page === 'home' && <Lobby player={player} t={t} onMap={() => showSheet('map')}
                onLearn={() => learn('A')} onStart={start} />}
            {page === 'learn' && <Learn explored={explored} t={t} sound={sound} onLearn={learn}
                onExample={() => sound ? example(lang) : toggleSound()} />}
            {page === 'lesson' && <Lesson key={round.index} round={round} trip={trip} t={t}
                onRepeat={repeat} onChoose={choose} />}
            {page === 'finish' && <Finish player={player} name={name} trip={trip} t={t}
                onHome={home} onNext={() => start(round.mode, true)} />}
        </div>
        {explored ? <Train key="learn" letters={explored.slice(-6)} total={6} /> :
            <Train key={round?.train ?? 'lobby'}
                letters={round ? round.deck.slice(0, trip.index) : world.letters.slice(0, 6)}
                total={round?.deck.length} depart={round?.last} />}
        {explored.length === alphabet.length && <Confetti big />}
        {(locked || page === 'finish') && <Confetti key={page} big={round.last || round.finished} />}
        <Sheets sheet={sheet} state={state} saved={saved} t={t} onSelect={select}
            onClose={() => showSheet(null)} onOutfits={() => showSheet('outfits')} />
    </main>;
}
