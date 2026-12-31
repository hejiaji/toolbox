import React, { useMemo, useRef, useState } from 'react';
import { alphabet, modes, worlds, countingPictures, sumLimit, mathStation } from './lessons';
import { ActivityArt, Icon, Logo, Picture } from './Artwork';
import { place, range, outfit } from './labels';
import { activities, meanings, promptFor } from './prompts';
import { words } from './pictures';
import { RunnerCat } from './RunnerCat';
import { arcadeName } from './Arcade';

export function Subjects({ t, onSelect }) {
    return <section id="lobby" className="academy">
        <h1 aria-label={t('NS Academy', 'NS 快乐学院')}><Logo subject="academy" zh={t(false, true)}/></h1>
        <nav className="subjects" aria-label={t('Choose a subject', '选择科目')}>
            <button className="tile letters" onClick={() => onSelect('abc')}>
                <ActivityArt mode="learn"/>
                <span>{t('ABCs', '字母')}</span>
                <Icon name="arrow"/>
            </button>
            <button className="tile numbers" onClick={() => onSelect('math')}>
                <ActivityArt mode="add"/>
                <span>{t('Math', '数学')}</span>
                <Icon name="arrow"/>
            </button>
        </nav>
    </section>;
}

function MathRoute({ mode, t, trips, onStart }) {
    const add = mode === 'add';
    const station = mathStation(trips, mode);
    const title = add ? t('Add it up', '趣味加法') : t('Take away', '趣味减法');
    return <div className={'math-route ' + mode}>
        <button className={add ? 'addition-title' : 'subtraction-title'} onClick={() => onStart(mode, station)}>
            <b aria-hidden="true">{add ? '+' : '−'}</b>{title}<Icon name="arrow"/>
        </button>
        <nav aria-label={add ? t('Choose an addition level', '选择加法关卡') : t('Choose a subtraction level', '选择减法关卡')}>
            {worlds.map(({ name }, i) => {
                const trip = trips[i + mode];
                const locked = i > station && !trip?.deck && !trip?.completed;
                const limit = sumLimit(i);
                const label = t('Up to ' + limit, limit + ' 以内');
                return <button className="math-level" key={name} disabled={locked}
                    aria-label={title + ' · ' + place(i, t) + ' · ' + label} onClick={() => onStart(mode, i)}>
                    <div className="scene" style={{ backgroundImage: `url(${name.toLowerCase()}.svg)` }}>
                        <Picture letter={countingPictures[i]}/>
                    </div>
                    <span>{label}</span>
                    <small>{trip?.deck && trip.index ? `${trip.index}/${trip.deck.length}` :
                        <Icon name={locked ? 'lock' : trip?.completed ? 'star' : 'arrow'}/>}</small>
                </button>;
            })}
        </nav>
    </div>;
}

export function MathLobby({ t, trips, onStart, onNumbers }) {
    return <section id="lobby" className="math">
        <h1 aria-label={t('123 Math', '数学列车')}><Logo subject="math" zh={t(false, true)}/></h1>
        <div className="math-routes">
            <nav className="number-activities" aria-label={t('Numbers 1 to 20', '数字 1 到 20')}>
                <button className="tile learn-numbers" onClick={() => onNumbers(false)}>
                    <b aria-hidden="true">123</b><span>{t('Learn numbers', '认识数字')}</span>
                </button>
                <button className="tile number-puzzle-start" onClick={() => onNumbers(true)}>
                    <Icon name="puzzle"/><span>{t('Number puzzle', '数字拼图')}</span>
                </button>
            </nav>
            <MathRoute mode="add" t={t} trips={trips} onStart={onStart}/>
            <MathRoute mode="sub" t={t} trips={trips} onStart={onStart}/>
        </div>
    </section>;
}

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

export function Learn({ explored, t, sound, onLearn, onExample, onSong }) {
    const [singing, setSinging] = useState(null);
    const [failed, setFailed] = useState(false);
    const letter = singing || explored.at(-1);
    const word = words[letter];
    function toggleSong() {
        if (singing) return onSong(null);
        setFailed(false);
        onSong((next, error) => {
            setSinging(next);
            if (error) setFailed(true);
        });
    }
    return <section id="learn" aria-label={t('Learn ABCs', '认识字母')}>
        <button className="example" onClick={() => onExample(letter)}
            aria-label={t(`Hear ${letter} is for ${word}`, `听一听 ${letter}，${word}，${meanings[letter]}`)}>
            <strong lang="en">{letter}<b>{letter.toLowerCase()}</b></strong>
            <Picture letter={letter} />
            <span><span lang="en">{word}</span>{t(null, <small>{meanings[letter]}</small>)}</span>
            <i><Icon name={sound ? 'speaker' : 'mute'} /></i>
        </button>
        <div className="keys">
            {[...alphabet].map(l => (
                <button key={l} lang="en" className="tile" aria-pressed={letter === l} onClick={() => onLearn(l)}>
                    <span>{l}</span>
                    {explored.includes(l) && <Icon name="check" />}
                </button>
            ))}
            <button className="tile song" onClick={toggleSong} aria-label={singing ?
                t('Stop ABC song', '停止字母歌') : t('Play ABC song', '播放字母歌')}>
                <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
                    {singing ? <rect x="5" y="5" width="22" height="22" rx="4"/> :
                        <path d="M11 6 29 2v19a6 5 0 1 1-3-4.33V10l-12 2.7V24a6 5 0 1 1-3-4.33Z"/>}
                </svg>
                <span>{singing ? t('Stop', '停止') : failed ? t('Retry', '重试') : t('ABC Song', '字母歌')}</span>
            </button>
        </div>
    </section>;
}

function IllustratedSum({ toy, left, sum }) {
    return <div className="add-total" aria-hidden="true"
        style={{ '--columns': Math.min(5, sum), '--rows': Math.ceil(sum / 5) }}>
        {Array.from({ length: sum }, (_, i) => (
            <span key={i} className={i < left ? 'from-left' : 'from-right'}>
                <Picture letter={toy}/>
            </span>
        ))}
    </div>;
}

const counters = { A: '个', F: '条', O: '个', M: '个', K: '只', I: '支' };

function Addition({ round, t, text, counted, count, onRepeat }) {
    const { left, right, sum, world, feedback, golden } = round;
    const toy = countingPictures[world];
    const unit = counters[toy] + meanings[toy];
    const plural = toy === 'F' ? 'fish' : words[toy] + 's';
    const showTotal = !!feedback || counted.length === sum;
    function group(size, start) {
        return <div className="add-group" data-size={size}>
            {Array.from({ length: size }, (_, i) => {
                const index = start + i;
                const number = counted.indexOf(index) + 1;
                const label = t(words[toy], meanings[toy]);
                return <button key={index} onClick={() => count(index)}
                    aria-label={number ? t(`Counted ${number}`, `已数到 ${number}`) : t(`Count this ${label}`, `数一数${label}`)}
                    aria-pressed={!!number}>
                    <Picture letter={toy}/>
                    {!!number && <b>{number}</b>}
                </button>;
            })}
        </div>;
    }
    return <div className={'add-board' + (golden ? ' golden' : '')}>
        <button className="add-question" aria-label={feedback ? undefined : t('Hear again. ', '再听一遍。') + text}
            onClick={onRepeat} disabled={!!feedback}>
            {golden && <em><Icon name="star"/>×2</em>}
            {showTotal ? t(`${sum} ${plural} in all!`, `一共 ${sum} ${unit}！`) : t('How many in all?', `一共有几${unit}？`)}
            {!feedback && <Icon name="speaker"/>}
        </button>
        {showTotal ? <IllustratedSum toy={toy} left={left} sum={sum}/> :
            <div className="add-pictures">
                {group(left, 0)}<span aria-hidden="true">+</span>{group(right, left)}
            </div>}
        <div className="equation" aria-live="polite">
            <b>{left}</b> + <b>{right}</b> = <strong className={showTotal ? 'solved' : ''}>{showTotal ? sum : '?'}</strong>
        </div>
    </div>;
}

function Basket({ toy, taken, target }) {
    return <div className="basket" aria-hidden="true">
        <svg viewBox="0 0 120 110">
            <path d="M20 56C20 -6 100 -6 100 56" fill="none" stroke="#a05129" strokeWidth="12"/>
            <path d="M20 55C20 -7 100 -7 100 55" fill="none" stroke="#ffbf50" strokeWidth="6"/>
            <ellipse cx="60" cy="53" rx="53" ry="11" fill="#863528"/>
        </svg>
        <div className="packed">
            {taken.map(i => <span key={i}><Picture letter={toy}/></span>)}
        </div>
        <svg viewBox="0 0 120 110">
            <path d="M10 55H110L100 92Q98 102 88 102H32Q22 102 20 92Z" fill="#ffa538" stroke="#9d4727" strokeWidth="5"/>
            <path d="M17 73H103M21 88H99M31 59L38 99M89 59L82 99M60 59V99" fill="none" stroke="#db7228" strokeWidth="5"/>
            <rect x="5" y="47" width="110" height="14" rx="7" stroke="#9d4727" fill="#ffdb6a" strokeWidth="4"/>
        </svg>
        <b>{taken.length} / {target}</b>
    </div>;
}

function Subtraction({ round, t, text, taken, take, counted, count, onRepeat }) {
    const { left, right, difference, world, feedback, golden } = round;
    const basket = useRef(null);
    const toy = countingPictures[world];
    const unit = counters[toy] + meanings[toy];
    const name = n => words[toy] + (n === 1 || toy === 'F' ? '' : 's');
    const taking = taken.length < right;
    const solved = !!feedback || (!taking && counted.length === difference);
    const more = right - taken.length;
    const heading = taking && taken.length ? t(`Take away ${more} more`, `再拿走 ${more} ${unit}`) :
        taking ? t(`Take away ${right} ${name(right)}`, `拿走 ${right} ${unit}`) :
        !solved ? t('How many are left?', `还剩几${unit}？`) :
        difference ? t(`${difference} ${name(difference)} left!`, `还剩 ${difference} ${unit}！`) : t('All gone!', '一个也不剩啦！');

    function move(button, index) {
        if (!taking) return count(index);
        const item = button.getBoundingClientRect();
        const bin = basket.current.getBoundingClientRect();
        button.style.setProperty('--dx', bin.left + bin.width / 2 - item.left - item.width / 2 + 'px');
        button.style.setProperty('--dy', bin.top + bin.height * .35 - item.top - item.height / 2 + 'px');
        take(index);
    }

    return <div className={'add-board sub-board' + (golden ? ' golden' : '')}>
        <button className="add-question" disabled={!!feedback} onClick={onRepeat}
            aria-label={feedback ? undefined : t('Try this again. ', '再试一遍。') + text}>
            {golden && <em><Icon name="star"/>×2</em>}
            {heading}
            {!feedback && <Icon name="speaker"/>}
        </button>
        <div className="sub-pictures" data-taking={taking}>
            {feedback && difference > 0 ? <IllustratedSum toy={toy} left={difference} sum={difference}/> :
                <div className="sub-tray" style={{ '--columns': Math.min(5, Math.max(3, left)), '--rows': Math.ceil(left / 5) }}>
                    {Array.from({ length: left }, (_, i) => {
                        const removed = taken.includes(i);
                        const number = counted.indexOf(i) + 1;
                        const label = removed ? t('In the basket', '已放进篮子') :
                            taking ? t('Take away ' + words[toy], '拿走' + meanings[toy]) :
                            number ? t(`Counted ${number}`, `已数到 ${number}`) : t('Count this ' + words[toy], '数一数' + meanings[toy]);
                        return <button key={i} className="sub-object" disabled={removed || !!feedback} data-taken={removed}
                            aria-label={label} aria-pressed={!!number} onClick={e => move(e.currentTarget, i)}>
                            <Picture letter={toy}/>
                            {!i && !taken.length && <span className="tap-hint" aria-hidden="true">
                                <svg viewBox="0 0 56 68" fill="white" stroke="#183661" strokeWidth="3" strokeLinejoin="round">
                                    <path d="M19 55C13 48 8 40 4 34Q0 24 10 26L17 33V8C17 1 27 1 27 8V21Q32 16 37 23Q42 20 46 26Q54 25 53 34L48 55Z"/>
                                    <rect x="16" y="53" width="34" height="12" rx="5" fill="#49baff"/>
                                </svg>
                            </span>}
                            {!!number && <b>{number}</b>}
                        </button>;
                    })}
                </div>}
            <Icon name={taking ? 'arrow' : 'check'}/>
            <div ref={basket} className="basket-slot" role="status"
                aria-label={t(`${taken.length} of ${right} in the basket`, `篮子里放了 ${taken.length} ${unit}，共要放 ${right} ${unit}`)}>
                <Basket toy={toy} taken={taken} target={right}/>
            </div>
        </div>
        <div className="equation" aria-live="polite">
            <b>{left}</b> − <b>{right}</b> = <strong className={solved ? 'solved' : ''}>{solved ? difference : '?'}</strong>
        </div>
    </div>;
}

export function Lesson({ round, trip, t, onRepeat, onChoose, onCount }) {
    const { mode, letter, options, sequence, missed, feedback } = round;
    const { prompt, text } = promptFor(round, t);
    const [counted, setCounted] = useState([]);
    const [taken, setTaken] = useState([]);
    const subtract = mode === 'sub';
    const math = mode === 'add' || subtract;
    const taking = subtract && taken.length < round.right;
    const target = math ? round.sum ?? round.difference : letter;
    function count(index) {
        if (counted.includes(index)) return onCount(counted.indexOf(index) + 1);
        setCounted([...counted, index]);
        onCount(counted.length + 1);
    }
    function take(index) {
        setTaken([...taken, index]);
        onCount(taken.length + 1, true);
    }
    function replay() {
        setCounted([]);
        setTaken([]);
        onRepeat();
    }
    const hint = trip.misses >= 2;
    const retry = hint ? t('Follow the glow!', '试试发光的那个！') : t('Try again!', '别急，再试试。');
    const instruction = taking ? t('Tap to fill the basket!', '点图放进篮子') :
        !subtract && counted.length === round.sum ? t('Choose the total!', '选出总数！') :
        trip.misses ? retry : subtract && counted.length === target ? t('Pick the answer!', '选出答案！') :
        math ? t('Tap to count!', '点一点，数一数') : '';
    return <section id="lesson" aria-label={subtract ? t('Take away', '趣味减法') : math ? t('Add it up', '趣味加法') : t('Play', '开始游戏')}>
        {subtract ? <Subtraction round={round} t={t} text={text} counted={counted} count={count}
            taken={taken} take={take} onRepeat={replay}/> :
        math ? <Addition round={round} t={t} text={text} counted={counted} count={count} onRepeat={replay}/> :
        <button id="prompt" className={round.golden ? 'golden' : ''} onClick={onRepeat} aria-label={t('Hear again. ', '再听一遍。') + text}>
            {round.golden && <em><Icon name="star"/>×2</em>}
            <span>{prompt}</span>
            <b>{mode === 'gap' ? [...sequence].map(l => l === letter
                ? <strong key={l} className="blank">{feedback ? letter : '?'}</strong>
                : <strong key={l}>{l}</strong>) : <strong>{letter}</strong>}</b>
            <i><Icon name="speaker" /></i>
        </button>}
        <div id="options">
            {options.map(l => {
                const drawing = mode === 'picture';
                const status = missed.includes(l) ? 'missed' : l !== target ? '' :
                    feedback ? 'right' : hint ? 'hint' : '';
                return <button key={l} className={`tile choice ${drawing ? 'drawing' : ''} ${status}`}
                    data-option={l} disabled={taking || missed.includes(l)} onClick={() => onChoose(l)}>
                    {drawing ? <>
                        <Picture letter={l} /><span lang="en">{words[l]}</span>
                        {t(null, <small>{meanings[l]}</small>)}
                    </> : l}
                </button>;
            })}
        </div>
        <div id="message" role="status">{feedback || instruction}</div>
    </section>;
}

export function Finish({ name, trip, round, together, t, onNext, onHome, onGift }) {
    const { world: i, mode, opened, unlock } = round;
    const hunt = mode === 'find';
    const math = mode === 'add' || mode === 'sub';
    const next = hunt ? arcadeName((i + 1) % worlds.length, t) : worlds[i + 1] ?
        t('Next stop · ' + place(i + 1, t), '下一站 · ' + place(i + 1, t)) : t('Ride again', '再玩一次');
    const label = hunt ? arcadeName(i, t) : place(i, t);
    const message = unlock ? t(outfit(i + 1, t) + ' outfit unlocked', '解锁了「' + outfit(i + 1, t) + '」服装') :
        together ? t('Great teamwork!', '合作真棒！') : t('Great job, ' + name + '!', name + '，真棒！');
    return <section id="finish" aria-live="polite">
        <div className="prize"><Picture letter={math ? countingPictures[i] : worlds[i].sticker} /></div>
        <h2>{t(label + ' complete!', label + '完成啦！')}</h2>
        <p><Icon name="star" /> +{trip.earned} · {message}</p>
        {opened ? <p className="opened"><Icon name="present"/>{t('+' + opened + ' stars & 1 fish', '+' + opened + ' 颗星和 1 条小鱼')}
            {together && t(' each', '（每人）')}</p> :
            <button className="pill open-gift" onClick={onGift}><Icon name="present"/>{t('Open present', '拆礼物')}</button>}
        <button className="tile find" onClick={onNext}>{next} <Icon name="arrow" /></button>
        <button className="pill" onClick={onHome}>{math ? t('Choose level', '选择关卡') : t('Choose activity', '选择游戏')}</button>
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
