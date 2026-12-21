import React, { useEffect, useRef, useState } from "react";
import { createGame, initialRound } from "./game";
import { characters } from "./character";
import playersUrl from "./players.png";
import "./rogdoll.css";

const key = "toolbox.whipRush.";

function read(name, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key + name)) ?? fallback;
    } catch {
        return fallback;
    }
}

function store(name, value) {
    try {
        localStorage.setItem(key + name, JSON.stringify(value));
    } catch {
        // Storage can be unavailable in private browsing. Keep the current session playable.
    }
}

const icons = {
    home: <path d="m2.5 11 9.5-8 9.5 8M5 9v11h5v-7h4v7h5V9" strokeWidth="2.6"/>,
    reset: <path d="M4.5 9a8 8 0 1 1 0 6M4 4v5.5h5.5" strokeWidth="2.7"/>,
    time: <><circle cx="12" cy="13.5" r="8.2"/><path d="M10 2h4m-2 0v3m7 2 1.5-1.5M12 9v5l3 1"/></>,
    trophy: <><path d="M6 3h12v5q0 7-6 8-6-1-6-8z" fill="currentColor"/><path d="M6 5H2q0 8 6 8m10-8h4q0 8-6 8m-4 3v4m-4 1h8"/></>,
    hand: <><path d="M7 13V6a1.6 1.6 0 0 1 3.2 0v4l1-1.1q1.3-.8 2.3.9 2-.9 3 1 3-.5 3 2.5V16q0 6-6.2 6H12q-3 0-5.4-3l-4-5q-.1-3.4 3-1.9L7 13Z" fill="currentColor" strokeWidth="1.3"/><path d="M3.6 7a5 5 0 1 1 10-.5" strokeWidth="1.5"/></>,
    close: <path d="m6 6 12 12M18 6 6 18" strokeWidth="3"/>,
};

function Icon({ name }) {
    return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

function Logo() {
    return <svg className="wr-logo" viewBox="0 0 268 98" aria-label="Whip NS" role="img">
        <defs>
            <linearGradient id="wr-gold" x2="0" y2="1">
                <stop stopColor="#ffff92"/><stop offset=".48" stopColor="#ffde32"/><stop offset="1" stopColor="#ff8318"/>
            </linearGradient>
            <linearGradient id="wr-frost" x2="0" y2="1">
                <stop stopColor="#fff"/><stop offset=".62" stopColor="#fff"/><stop offset="1" stopColor="#a9ddff"/>
            </linearGradient>
        </defs>
        <g transform="rotate(-4 130 46) skewX(-12)" stroke="#10182f" strokeLinejoin="round">
            <path fill="#151b35" strokeWidth="7" d="M19 22H261L256 64 230 69 246 75 92 73 37 80 59 69H23L39 60Z"/>
            <path fill="#3afaff" stroke="none" d="M9 37H48L44 42Z M6 54H43L45 59Z M43 77L104 66 236 71 114 73Z"/>
            <g fontSize="62" letterSpacing="-2" strokeWidth="8" paintOrder="stroke fill">
                <text x="28" y="64" fill="url(#wr-frost)" textLength="140" lengthAdjust="spacingAndGlyphs">WHIP</text>
                <text x="176" y="64" fill="url(#wr-gold)" textLength="80" lengthAdjust="spacingAndGlyphs">NS</text>
            </g>
        </g>
    </svg>;
}

function Menu({ level, choose }) {
    return <div className="wr-menu">
        <div className="wr-cast" aria-hidden="true">
            <i className="wr-silas"/><i className="wr-nolan"/>
        </div>
        <div className="wr-choices" role="group" aria-label="Choose a mode">
            <h1>Choose a mode</h1>
            <button className="wr-choice wr-levels" onClick={() => choose(false)}>
                <span>Levels</span>
                <small>{level > 1 ? "Continue at level " + level : "Clear each stage"}</small>
            </button>
            <button className="wr-choice wr-targets" onClick={() => choose(true)}>
                <span>Targets</span>
                <small>60-second challenge</small>
            </button>
        </div>
    </div>;
}

function Control({ label, icon, onClick }) {
    return <button type="button" className="wr-control" aria-label={label} title={label} onClick={onClick}>
        <Icon name={icon} />
    </button>;
}

function Dialog({ title, children, close }) {
    const dialog = useRef(null);
    useEffect(() => {
        const node = dialog.current;
        node.showModal();
        return () => node.close();
    }, []);
    return <dialog className="wr-dialog" ref={dialog} aria-label={title} onKeyDown={event => {
        if (title === "Paused" && event.key.toLowerCase() === "p" && !event.repeat) {
            event.stopPropagation();
            close();
        }
    }} onCancel={event => {
        event.preventDefault();
        if (close) close();
    }}>
        {close && <Control icon="close" label="Close" onClick={close}/>}
        <h2>{title}</h2>
        {children}
    </dialog>;
}

export default function Rogdoll() {
    const screen = useRef(null), game = useRef(null);
    const [session, setSession] = useState(null);
    const [round, setRound] = useState(initialRound);
    const [player, setPlayer] = useState(characters[0]);
    const [best, setBest] = useState(() => Number(read("best", 0)) || 0);
    const [sound, setSound] = useState(() => read("sound", true));
    const timed = round.timed;
    const [paused, setPaused] = useState(false);
    const finished = round.seconds === 0;
    const cleared = !timed && round.cleared === round.total;
    const level = round.level + (cleared ? 1 : 0);

    useEffect(() => {
        if (!session) return;
        game.current = createGame(screen.current, setRound, () => setPaused(true), session.timed, session);
        function toggleSound(event) {
            if (!event.repeat && !event.altKey && !event.metaKey && !event.ctrlKey && event.key.toLowerCase() === "m") {
                setSound(value => !value);
            }
        }
        window.addEventListener("keydown", toggleSound);
        return () => {
            window.removeEventListener("keydown", toggleSound);
            game.current.destroy();
            game.current = null;
        };
    }, [session]);
    useEffect(() => { game.current?.pause(paused); }, [paused]);
    useEffect(() => {
        if (round.score > best) {
            setBest(round.score);
            store("best", round.score);
        }
    }, [best, round.score]);
    useEffect(() => {
        if (!game.current) return;
        game.current.setSound(sound);
        store("sound", sound);
    }, [sound, session]);

    const reset = () => {
        game.current.reset(timed);
        setPaused(false);
    };
    const choose = timed => {
        setRound({ ...initialRound, timed, level });
        setSession({ timed, level, player });
    };
    const home = () => {
        setPaused(false);
        setSession(null);
    };
    const close = () => setPaused(false);
    const clock = round.seconds === 60 ? "1:00" : "0:" + String(round.seconds).padStart(2, "0");

    if (!session) return <section className="wr-game wr-at-home" aria-label="Whip NS">
        <Logo />
        <Menu level={level} choose={choose}/>
    </section>;

    return <section className={round.fair ? "wr-game wr-fair" : "wr-game"} aria-label="Whip NS">
        <Logo />
        <canvas ref={screen} className="wr-arena" aria-label="Drag any limb and release to throw. Arrow keys also launch your character. Press P to pause and M to toggle sound."/>
        <header className="wr-header">
            {timed ? <div className="wr-scoreboard">
                <div className={round.seconds <= 10 ? "wr-clock wr-urgent" : "wr-clock"} aria-label="Time left">
                    <Icon name="time"/><span>{clock}</span>
                </div>
                <div className="wr-score"><span>Score</span><strong>{round.score}</strong></div>
                <div className="wr-best" aria-label="Best score" title="Best score"><Icon name="trophy"/><span>{best}</span></div>
            </div> : <div className="wr-level" role="status">
                Level {round.level}
                <span aria-label={round.cleared + " of " + round.total + " cleared"}>
                    {Array.from({ length: round.total }, (_, i) =>
                        <i key={i} className={i < round.cleared ? "wr-lit" : ""}/>)}
                </span>
            </div>}
            <div className="wr-controls">
                <Control label="Home" icon="home" onClick={home}/>
                <Control label="Restart" icon="reset" onClick={reset}/>
            </div>
        </header>
        {cleared && <div className="wr-clear" role="status">Level clear!</div>}
        {!cleared && (timed || round.total === 1) && <div className="wr-players" role="group" aria-label="Choose character">
            {characters.map(character => <button key={character.label} type="button"
                aria-pressed={character === player} onClick={() => {
                    if (character === player) return;
                    game.current.placePlayer(character);
                    setPlayer(character);
                }}>
                <svg viewBox={character.portrait} aria-hidden="true">
                    <image href={playersUrl} width="1536" height="1024"/>
                </svg>
                <span>{character.label}</span>
            </button>)}
        </div>}
        {!cleared && (timed ? !round.started : round.hint) && <div className="wr-hint" role="status">
            <Icon name="hand"/><span>{timed ? <><b>Drag &amp; fling</b> to hit the targets!</> : round.hint}</span>
        </div>}
        {paused && <Dialog title="Paused" close={close}>
            <p>{timed ? "Fling your character into targets. Chain hits for up to 5× points."
                : "Follow the level hint. A miss returns that character to the platform."}</p>
            <p>Use the arrow keys to launch, P to pause and M to toggle sound.</p>
            <button className="wr-action" onClick={close}>Resume</button>
            <button className="wr-switch-mode" onClick={home}>Home</button>
        </Dialog>}
        {finished && !paused && <Dialog title="Time’s up!">
            <div className="wr-result">{round.score}</div>
            <p>Best score · {best}</p>
            <button className="wr-action" onClick={reset}>Play again</button>
            <button className="wr-switch-mode" onClick={home}>Home</button>
        </Dialog>}
    </section>;
}
