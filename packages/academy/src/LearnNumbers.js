import React, { useEffect, useRef, useState } from 'react';
import { Icon, Picture } from './Artwork';
import { numbers } from './lessons';

const english = [
    'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
];
const mandarin = [
    '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
];

function TenFrame({ start, total, count }) {
    return <span className="ten-frame" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => {
            const n = start + i;
            return n > total ? <span key={i} className="empty-slot"/> :
                <span key={i} className="counter" data-next={!!count && n > count} data-current={n === count}>
                    <Picture letter="A"/>
                </span>;
        })}
    </span>;
}

export function LearnNumbers({ current, found, t, paused, sound, onLearn, onHear, onReplay, onStop }) {
    const [count, setCount] = useState(0);
    const timer = useRef(null);
    const total = Number(current);
    const display = count || total;
    const name = t(english[display - 1], mandarin[display - 1]);

    function cancel() {
        clearTimeout(timer.current);
        setCount(0);
    }
    useEffect(() => {
        if (paused) cancel();
    }, [paused]);
    useEffect(() => {
        const hide = () => { if (document.hidden) cancel(); };
        document.addEventListener('visibilitychange', hide);
        return () => {
            clearTimeout(timer.current);
            document.removeEventListener('visibilitychange', hide);
        };
    }, []);

    // Let each spoken number finish before moving on to the next apple.
    function step(n) {
        setCount(n);
        const duration = onHear(String(n));
        timer.current = setTimeout(() => {
            if (n < total) step(n + 1);
            else setCount(0);
        }, Math.max(800, duration + 170));
    }
    function toggleCount() {
        if (count) {
            cancel();
            onStop();
        } else step(1);
    }

    return <section id="learn" className="number-lesson" aria-label={t('Learn numbers', '认识数字')}>
        <div className="number-card">
            <button className="hear-number" onClick={() => { cancel(); onReplay(); }}
                aria-label={t(`Hear ${total}`, `听一听 ${total}`)}>
                <strong lang="en">{display}</strong>
                <span>{name}</span>
                <Icon name={sound ? 'speaker' : 'mute'}/>
            </button>
            <button className="count-along" onClick={toggleCount} aria-pressed={!!count}>
                <span className="frames">
                    <TenFrame start={1} total={total} count={count}/>
                    {total > 10 && <TenFrame start={11} total={total} count={count}/>}
                </span>
                <span className="count-label">
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        {count ? <rect x="3" y="3" width="14" height="14" rx="3"/> : <path d="M4 1L19 10 4 19Z"/>}
                    </svg>
                    {count ? t('Stop', '停止') : t(`Count to ${total}`, `数到 ${total}`)}
                </span>
            </button>
        </div>
        <div className="keys">
            {numbers.map(n => <button key={n} data-number={n} className="tile" aria-pressed={current === n}
                onClick={() => { cancel(); onLearn(n); }}>
                <span lang="en">{n}</span>
                {found.includes(n) && <Icon name="check"/>}
            </button>)}
        </div>
    </section>;
}
