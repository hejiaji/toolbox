import React, { useEffect, useRef, useState } from 'react';
import { characters } from './characters/character';
import { alphabet, numbers, worlds, newPlayer, board, question, answer, cleared, migrateHunts, mathStation, letterSequence } from './lessons';
import { place, starsLabel } from './labels';
import { words } from './pictures';
import { promptFor, compliment, wordExample } from './prompts';
import { speak, stop, setSound, play, playAlphabet, wake } from './sound';
import { Cast, Train, Avatar, Icon } from './Artwork';
import { Subjects, Lobby, MathLobby, Learn, Lesson, Finish, Confetti } from './Activities';
import { Sheets } from './Sheets';
import { Adventure } from './Adventure';
import { useMenuUpdates, version } from './offline';
import { Arcade } from './Arcade';
import { LetterTracks } from './LetterTracks';
import { Connect } from './Connect';
import { SequencePuzzle, newPuzzle, clue } from './AlphabetPuzzle';
import { LearnNumbers } from './LearnNumbers';
import { items } from './Buddy';
import { Moment, HidingAnimal } from './Extras';
import { animals, family, collect, collectNumber, finishTrip, openGift, equipItem } from './rewards';

const key = 'ns-academy:abc:1';
const translate = lang => (en, zh) => lang === 'zh' ? zh : en;

function load() {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        if (data?.players?.[data.active]) return migrateHunts({ ...data, lang: data.lang === 'zh' ? 'zh' : 'en' });
    } catch {
        // Some browsers block storage. The game still runs for this session.
    }
    return { active: 0, sound: true, lang: 'en', players: [newPlayer(), newPlayer()] };
}

function narrate(lang, round) {
    const t = translate(lang);
    if (!round) return speak(lang, ['hello'], t('Ready to play?', '一起来找字母吧！'));
    const { world, turn } = round;
    if (round.finished) {
        return speak(lang, ['stop' + world], t(`Great work! You finished ${place(world, t)} Station!`, `${place(world, t)}站，过关啦！`));
    }
    const { keys, text } = promptFor(round, t);
    if (turn !== undefined) {
        return speak(lang, keys.length ? ['turn' + turn, ...keys] : [], characters[turn].label + '! ' + text);
    }
    return speak(lang, keys, text);
}

export function Academy() {
    const [state, setState] = useState(load);
    const [saved, setSaved] = useState(true);
    const [sheet, setSheet] = useState(null);
    const [subject, setSubject] = useState(null);
    const [round, setRound] = useState(null);
    // Free play keeps whole tiles in order, including two-digit numbers.
    const [explored, setExplored] = useState(null);
    const [puzzle, setPuzzle] = useState(null);
    const puzzling = puzzle?.open;
    const puzzleDone = puzzling && puzzle.placed.length === puzzle.pieces.length;
    const [reaction, setReaction] = useState({ mood: 'idle', id: 0 });
    const [together, setTogether] = useState(false);
    const [running, setRunning] = useState(false);
    const [moment, setMoment] = useState(null);
    const timer = useRef();
    const momentTimer = useRef();
    const { active, lang, sound } = state;
    const t = translate(lang);
    const player = state.players[active];
    const name = characters[active].label;
    const trips = together ? state.shared || {} : player.trips;
    const math = subject === 'math';
    const sequence = math ? numbers : alphabet;
    const learnTitle = math ? t('Learn numbers', '认识数字') : t('Learn ABCs', '认识字母');
    const puzzleTitle = math ? t('Number puzzle', '数字拼图') : t('ABC puzzle', '字母拼图');
    const station = round?.world ?? (math ? mathStation(trips) : player.world);
    const world = worlds[station];
    const trip = round && trips[station + round.mode];
    const page = explored ? 'learn' : !round ? 'home' : round.finished ? 'finish' :
        round.mode !== 'find' ? 'lesson' : station === 0 ? 'tracks' : 'arcade';
    const playing = !!round && !round.finished;
    const defending = page === 'arcade' && station === 3;
    const locked = playing && !!round.feedback;
    const turn = playing ? round.turn : undefined;
    const scoring = state.players[turn ?? active];
    // Both children share one train on a team trip. Keep its passenger aboard between turns.
    const rider = together && round && !player.gear?.pet ? state.players[1 - active] : player;
    const trainGear = { ...player.gear, pet: rider.gear?.pet, collar: rider.gear?.collar };

    useMenuUpdates(page === 'home' && !running && !sheet && !moment && saved);
    useEffect(() => {
        document.documentElement.lang = translate(lang)('en', 'zh-CN');
        const title = math ? t('123 Math', '数学列车') : t('ABC Express', 'ABC 字母列车');
        document.title = subject ? title + ' · NS Academy' : 'NS Academy';
    }, [lang, subject]);
    useEffect(() => {
        setSound(sound);
    }, [sound]);
    useEffect(() => () => {
        clearTimeout(timer.current);
        clearTimeout(momentTimer.current);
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

    function react(mood, actor) {
        setReaction(previous => ({ mood, actor, id: previous.id + 1 }));
    }

    function celebrate(type, letter, bonus) {
        clearTimeout(momentTimer.current);
        setMoment({ type, letter, bonus });
        momentTimer.current = setTimeout(() => setMoment(null), type === 'alphabet' ? 3200 : 2100);
    }

    function home() {
        play('tap');
        clearTimeout(timer.current);
        clearTimeout(momentTimer.current);
        stop();
        setMoment(null);
        setSheet(null);
        setRunning(false);
        setExplored(null);
        setPuzzle(null);
        setRound(null);
        react('idle');
    }

    function chooseSubject(next) {
        home();
        setSubject(next);
    }

    function showSheet(value) {
        if (explored && value) stop();
        play('tap');
        setSheet(value);
    }

    function select(kind, index) {
        const next = window.structuredClone(state);
        if (kind === 'player') {
            next.active = index;
            setTogether(false);
        } else {
            next.players[active][kind] = index;
            if (kind === 'outfit' && next.players[active].gear) delete next.players[active].gear.suit;
        }
        save(next);
        home();
    }

    function buy(id) {
        const next = window.structuredClone(state);
        const p = next.players[active];
        if (!equipItem(p, items.find(item => item.id === id))) return;
        save(next);
        play(id === 'ragdoll' ? 'purr' : 'happy');
        react('win');
    }

    function feed() {
        if (!player.treats || !player.owned?.includes('ragdoll')) return;
        const next = window.structuredClone(state);
        const p = next.players[active];
        p.treats--;
        p.fed = (p.fed || 0) + 1;
        save(next);
        play('purr');
    }

    function gift() {
        if (!player.gifts || round?.opened) return;
        const next = window.structuredClone(state);
        const bonus = 2 + Math.floor(Math.random() * 3);
        const both = together && round?.finished;
        for (const p of both ? next.players : [next.players[active]]) openGift(p, bonus);
        if (round?.finished) setRound({ ...round, opened: bonus });
        save(next);
        setSheet(null);
        celebrate('gift', null, bonus);
        play('finish');
        react('dance');
    }

    function findAnimal() {
        const next = window.structuredClone(state);
        const p = next.players[active];
        (p.animals ??= []).push(station);
        p.stars += 2;
        save(next);
        celebrate('animal', animals[station], 2);
        play('happy');
        react('win');
    }

    function familyMoment(letter) {
        celebrate(letter, letter);
        if (letter === 'J') play('ukulele');
        react(letter === 'S' ? 'dance' : 'win', letter === 'J' ? undefined : Number(letter === 'N'));
    }

    function explore(item) {
        setExplored([...(explored || []).filter(value => value !== item), item]);
        const next = window.structuredClone(state);
        const complete = math ? collectNumber(next.players[active], item) : collect(next.players[active], item);
        save(next);
        setMoment(null);
        if (complete) celebrate(math ? 'numbers' : 'alphabet', null, 10);
        return complete;
    }

    function learn(letter) {
        const complete = explore(letter);
        speak(lang, letter === 'N' ? ['letterN', 'me'] : ['letter' + letter],
            letter === 'N' ? t('N! That’s me!', 'N！是我呀！') : letter);
        if (complete) {
            play('finish');
            react('win');
        } else if (family.includes(letter)) familyMoment(letter);
        else react('happy');
    }

    function hearNumber(value, language = lang) {
        return speak(language, ['count' + value], value);
    }

    function learnNumber(value) {
        const complete = explore(value);
        hearNumber(value);
        if (complete) play('finish');
        react(complete ? 'win' : 'happy');
    }

    function openNumbers(asPuzzle) {
        if (!asPuzzle) return learnNumber('1');
        setExplored([]);
        switchPuzzle();
    }

    function switchPuzzle() {
        stop();
        play('tap');
        setMoment(null);
        react('idle');
        if (math && puzzling && !explored.length) learnNumber('1');
        setPuzzle(puzzle ? { ...puzzle, open: !puzzling } : newPuzzle(3, [], sequence));
    }

    function puzzleClue(item) {
        if (!math) return narrate(lang, { mode: 'gap', letter: item, sequence: letterSequence(item) });
        const position = clue(item, t, numbers);
        speak(lang, ['numGap' + item], t(`What comes ${position.toLowerCase()}?`, `${position}是几？`));
    }

    function placePiece(item) {
        const placed = [...puzzle.placed, item];
        setPuzzle({ ...puzzle, placed });
        const win = explore(item) || placed.length === puzzle.pieces.length;
        if (math) hearNumber(item);
        else {
            const { keys, text } = compliment('gap', item, null, t);
            speak(lang, keys, text);
        }
        play(win ? 'finish' : 'happy');
        react(win ? 'win' : 'happy');
    }

    function example(language, letter = explored.at(-1)) {
        if (math) return hearNumber(letter, language);
        const { keys, text } = wordExample(letter, translate(language));
        if (language === 'zh') keys.unshift('letter' + letter);
        speak(language, keys, text);
        if (family.includes(letter)) familyMoment(letter);
        else react('happy');
    }

    function song(onLetter) {
        if (!onLetter) return stop();
        if (!sound) {
            save({ ...state, sound: true });
            setSound(true);
        }
        setMoment(null);
        playAlphabet(onLetter);
    }

    function ask(p, journey, mode, world) {
        const next = {
            mode, world, deck: journey.deck, index: journey.index, missed: [],
            turn: together ? (journey.first + journey.index) % 2 : undefined,
            golden: journey.index === journey.gold,
            train: world + '-' + mode + '-' + journey.completed,
            ...question(p, journey, mode, world),
        };
        setRound(next);
        narrate(lang, next);
    }

    function start(mode, world = player.world) {
        const next = window.structuredClone(state);
        const p = next.players[active];
        // Shared games keep a separate deck. A retry belongs to the same child.
        if (mode !== 'find' && !math) p.world = world;
        const journey = board(p, mode, world, together ? (next.shared ??= {}) : p.trips);
        if (together && !journey.index && !journey.misses) journey.first = active;
        save(next);
        setSheet(null);
        setMoment(null);
        react('idle');
        ask(p, journey, mode, world);
    }

    function advance() {
        if (round.mode === 'find') start('find', (station + 1) % worlds.length);
        else start(round.mode, Math.min(station + 1, worlds.length - 1));
    }

    function choose(chosen, upper) {
        if (locked || round.missed.includes(chosen)) return;
        const { mode } = round;
        const letter = mode === 'pair' ? upper : round.letter;
        const next = window.structuredClone(state);
        const p = next.players[turn ?? active];
        const journey = (together ? next.shared : p.trips)[station + mode];
        const deck = journey.deck;
        const unlock = !cleared(player, station);
        const complete = !math && chosen === letter && collect(p, letter);
        const result = answer(p, journey, chosen, letter);
        if (!result) return;
        const last = result === 'finish';
        if (last) {
            for (const child of together ? next.players : [p]) {
                finishTrip(child, station, together);
            }
        }
        save(next);
        play(defending ? (result === 'retry' ? 'shield' : 'laser') : result);
        if (result === 'retry') {
            // The same lowercase letter can still be linked to a different capital.
            const keepAll = mode === 'pair';
            setRound({ ...round, deck, letter, missed: keepAll ? [] : [...round.missed, chosen] });
            const hint = !keepAll && journey.misses >= 2;
            react(hint ? 'hint' : 'sad');
            const retry = t('Try again!', '别急，再试试。');
            if (hint) speak(lang, ['hint'], t('Tap the glowing one.', '试试发光的那个！'), .66);
            else if (mode === 'picture') speak(lang, ['word' + chosen, 'retry'], words[chosen] + '. ' + retry);
            else speak(lang, ['retry'], retry);
            return;
        }

        if (complete) celebrate('alphabet', null, 10);
        if (!complete && mode === 'picture' && family.includes(letter)) familyMoment(letter);
        else react(last || complete ? 'win' : result);
        const { keys, text } = compliment(mode, letter, journey, t);
        const linked = mode === 'pair' && !last;
        const duration = linked ? 0 : speak(lang, keys, text);
        setRound({ ...round, deck, letter, feedback: text, last, unlock });
        const delay = linked ? 620 : math ? 2700 : last || mode === 'picture' || result === 'dance' ? 2100 : 1400;
        timer.current = setTimeout(() => {
            if (!last) return ask(p, journey, mode, station);
            const finished = { ...round, deck, finished: true, unlock };
            setRound(finished);
            narrate(lang, finished);
        }, Math.max(delay, duration + 260));
    }

    function changeLanguage() {
        play('tap');
        const next = t('zh', 'en');
        save({ ...state, lang: next });
        if (puzzling) stop();
        else if (explored) example(next);
        else if (!running && (round || subject === 'abc')) narrate(next, round);
    }

    function toggleSound() {
        save({ ...state, sound: !sound });
        if (sound) return;
        // Unlock audio during the gesture on iPad.
        setSound(true);
        wake();
        play('tap');
        if (explored && !puzzling) example(lang);
        else if (playing && !locked) narrate(lang, round);
    }

    function repeat() {
        if (!sound) toggleSound();
        else if (!locked) narrate(lang, round);
    }

    function hearLetter(letter) {
        speak(lang, ['letter' + letter], letter);
    }

    if (running) return <Adventure state={state} save={save} t={t} together={together}
        onHome={home} onLanguage={changeLanguage} onSound={toggleSound}/>;

    return <main id="game" data-subject={subject} data-page={page} data-mode={round?.mode} aria-label="NS Academy">
        <div id="landscape" style={{ backgroundImage: `url(${world.name.toLowerCase()}.svg)` }} />
        <div id="stage">
            <header>
                {!subject ? <button id="profile" className="pill" onClick={() => showSheet('players')}
                    aria-label={`${t('Change player', '切换玩家')} · ${name}`}>
                    <Avatar index={active} />{name}<Icon name="down" />
                </button> :
                <button id="home" className="pill round" onClick={page === 'home' ? () => chooseSubject(null) : home}
                    aria-label={page === 'home' ? t('Choose a subject', '选择科目') : t('Home', '主页')}>
                    <Icon name="home" />
                </button>}
                {explored && <button id="puzzle-toggle" className="pill" onClick={switchPuzzle}
                    aria-label={puzzling ? learnTitle : puzzleTitle}>
                    {puzzling ? <><span aria-hidden="true">{math ? '123' : 'Aa'}</span>{t('Learn', learnTitle)}</> :
                        <><Icon name="puzzle"/>{t('Puzzle', puzzleTitle)}</>}
                </button>}
                {page === 'home' && <>
                    <button id="team" className="pill" aria-pressed={together} onClick={() => {
                        setTogether(!together);
                        play(together ? 'tap' : 'dance');
                        react(together ? 'idle' : 'dance');
                    }} aria-label={t('Play together', '双人合作')}>
                        <Avatar index={0}/><Avatar index={1}/>
                        <span>{together ? t('Team on', '合作中') : t('Play together', '双人合作')}</span>
                        {together && <Icon name="check"/>}
                    </button>
                    <button id="shop" className="pill" onClick={() => showSheet('shop')}
                        aria-label={t('Star shop', '星星商店')}>
                        <Icon name="shop"/><span>{t('Shop', '商店')}</span>
                    </button>
                </>}
                {playing && <div id="trip" aria-live="polite">
                    {together ? <b><Avatar index={turn}/>{characters[turn].label}</b> :
                        <span className="place">{place(station, t)}</span>}
                    <span>{round.index + 1} / {round.deck.length}</span>
                </div>}
                <button id="stars" className="pill" onClick={() => showSheet('progress')}
                    aria-label={`${t('Progress', '学习进度')} · ${starsLabel(scoring, t)}`}>
                    <Icon name="star" />{scoring.stars}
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
            {page !== 'arcade' && <Cast mood={reaction.mood} reactionId={reaction.id} actor={reaction.actor}
                outfit={scoring.outfit} gear={scoring.gear} turn={turn} t={t}
                interactive={page === 'home' && !sheet}
                onPlay={(index, action) => {
                    if (action !== 'sleep') play(action === 'bounce' ? 'tap' : action);
                }}/>}
            {page === 'home' && <>
                {!subject ? <Subjects t={t} onSelect={chooseSubject}/> :
                    math ? <MathLobby t={t} trips={trips} onStart={start} onNumbers={openNumbers}/> :
                    <Lobby player={player} trips={trips} t={t} onMap={() => showSheet('map')}
                        onLearn={() => learn('A')} onHunt={() => showSheet('hunt')} onStart={start}
                        onRun={() => { stop(); setRunning(true); }}
                        progress={together ? state.teamRun : player.run} />}
                {!player.animals?.includes(station) && <HidingAnimal world={station} t={t} onFind={findAnimal}/>}
            </>}
            {puzzling && <SequencePuzzle puzzle={puzzle} sequence={sequence} t={t} paused={!!sheet}
                onListen={math ? hearNumber : hearLetter} onClue={puzzleClue}
                onPlace={placePiece} onWrong={() => {
                    play('retry');
                    react('sad');
                    speak(lang, ['retry'], t('Try again!', '别急，再试试。'));
                }} onNext={() => {
                    stop();
                    play('tap');
                    react('idle');
                    setPuzzle(newPuzzle(puzzle.pieces.length + 1, puzzle.pieces, sequence));
                }}/>}
            {page === 'learn' && !puzzling && (math ?
                <LearnNumbers key={lang + sound} current={explored.at(-1)} found={player.numbers || []} t={t}
                    sound={sound} paused={!!sheet} onLearn={learnNumber} onHear={hearNumber} onStop={stop}
                    onReplay={() => sound ? example(lang) : toggleSound()}/> :
                <Learn explored={explored} t={t} sound={sound} onLearn={learn}
                    onSong={song} onExample={letter => sound ? example(lang, letter) : toggleSound()} />)}
            {page === 'lesson' && round.mode === 'pair' && <Connect round={round} t={t}
                onListen={hearLetter} onChoose={choose} paused={!!sheet} onRepeat={letter => {
                    if (!letter) return repeat();
                    if (!sound) toggleSound();
                    hearLetter(letter);
                }} />}
            {page === 'lesson' && round.mode !== 'pair' && <Lesson key={round.index} round={round} trip={trip} t={t}
                onRepeat={repeat} onChoose={choose} onCount={(n, taken) => {
                    play('tap');
                    if (taken && n === round.right) {
                        if (!round.difference) speak(lang, t([], ['count0']), t('Zero left!', '零！'));
                        else if (round.difference > 3) speak(lang, t([], ['countLeft']), t('Count how many are left.', '数一数还剩多少。'));
                        else speak(lang, t([], ['leftQuestion']), t('How many are left?', '还剩几个？'));
                    } else speak(lang, t([], ['count' + n]), String(n));
                }} />}
            {page === 'tracks' && <LetterTracks key={round.index} round={round} t={t}
                onChoose={choose} onRepeat={repeat} paused={!!sheet}/>}
            {page === 'arcade' && <Arcade world={station} round={round} t={t}
                onChoose={choose} onRepeat={repeat} paused={!!sheet}/>}
            {page === 'finish' && <Finish round={round} together={together} name={name} trip={trip} t={t}
                onHome={home} onNext={advance} onGift={gift} />}
            {moment && <Moment key={reaction.id} event={moment} t={t}/>}
        </div>
        {!defending && <Train key={puzzling ? puzzle.pieces.join('-') : explored ? 'learn' : round?.train ?? 'lobby'}
            letters={puzzling ? puzzle.placed : explored ? explored.slice(-6) : round ? round.deck.slice(0, trip.index) :
                !subject ? 'ABC123' : math ? '12345' : world.letters.slice(0, 6)}
            total={puzzling ? puzzle.pieces.length : explored ? 6 : round?.deck.length} depart={round?.last}
            gear={trainGear} owned={player.owned} t={t} happy={locked || puzzleDone || !!moment}
            onPet={page === 'home' ? () => showSheet('pet') : undefined}/>}
        {page === 'home' && <small className="academy-version">{version}</small>}
        {(locked || page === 'finish' || moment?.bonus || (puzzling ? puzzleDone : explored?.length === sequence.length)) &&
            <Confetti key={'confetti-' + page + (moment?.type || '')} big={!locked || round.last || !!moment?.bonus} />}
        <Sheets sheet={sheet} state={state} turn={turn} saved={saved} t={t} onSelect={select} subject={subject}
            onBuy={buy} onFeed={feed} onGift={!round ? gift : undefined}
            onReplay={letter => { setSheet(null); example(lang, letter); }}
            trips={trips} together={together} onStart={start}
            onClose={() => showSheet(null)} onOutfits={() => showSheet('outfits')} />
    </main>;
}
