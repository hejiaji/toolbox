import { voices } from './audio/voices.js';
import { alphabet } from './lessons';

const speech = window.speechSynthesis;
const buffers = new Map();
const speaking = new Set();
const effects = new Set();
let context, enabled;
let utterance = 0;
let finishSong;
let effectId = 0;
const variations = { tap: 0, happy: 0 };

export function wake() {
    if (!enabled) return;
    try {
        context ??= new (window.AudioContext || window.webkitAudioContext)();
        if (context.state !== 'running') return context.resume().catch(() => {});
    } catch {
        // Speech synthesis can still read prompts on devices without Web Audio.
    }
}

// Decode only the activities being played. Keep no more than four narration
// files in memory, including the picture words shared by both languages.
function buffer(file) {
    const url = './audio/' + file;
    if (buffers.has(file)) return buffers.get(file);
    if (file.endsWith('.mp3')) {
        const banks = [...buffers.keys()].filter(key => key.endsWith('.mp3'));
        if (banks.length >= 4) buffers.delete(banks[0]);
    }
    const pending = fetch(url).then(response => {
        if (!response.ok) throw new Error(file);
        return response.arrayBuffer();
    }).then(bytes => context.decodeAudioData(bytes)).catch(error => {
        buffers.delete(file);
        throw error;
    });
    buffers.set(file, pending);
    return pending;
}

function source(audio, group, volume) {
    const node = context.createBufferSource();
    node.buffer = audio;
    const gain = context.createGain();
    gain.gain.value = volume;
    node.connect(gain).connect(context.destination);
    group.add(node);
    node.onended = () => group.delete(node);
    return node;
}

export function stop() {
    utterance++;
    finishSong?.();
    for (const node of speaking) node.stop();
    speaking.clear();
    speech?.cancel();
}

// Letter starts in the classroom recording, in seconds. The children sing
// A, B, C again in the closing line. Follow the audio clock on slower tablets.
const songLetters = alphabet + 'ABC';
const songTimes = [
    0, .92, 1.38, 2.01, 2.56, 3.08, 3.58,
    4.48, 5.10, 5.62, 6.12, 6.67, 6.96, 7.20, 7.45, 7.71,
    8.56, 9.21, 9.71, 10.82, 11.31, 11.76, 12.71, 13.72, 14.79, 15.84,
    18.91, 19.43, 19.92,
];

export async function playAlphabet(onLetter) {
    stop();
    const waking = wake();
    const id = utterance;
    let timer;
    finishSong = (failed = false) => {
        clearTimeout(timer);
        finishSong = null;
        onLetter(null, failed);
    };
    onLetter('A');
    try {
        if (waking) await waking;
        if (id !== utterance) return;
        if (!enabled || context?.state !== 'running') return finishSong(true);
        const audio = await buffer('abc-song.mp3');
        if (id !== utterance) return;
        const node = source(audio, speaking, .87);
        const start = context.currentTime;
        let current = 0;
        function follow() {
            const elapsed = context.currentTime - start;
            const previous = current;
            while (current + 1 < songTimes.length && songTimes[current + 1] <= elapsed) current++;
            if (current !== previous) onLetter(songLetters[current]);
            if (current + 1 < songTimes.length) timer = setTimeout(follow, 40);
        }
        node.addEventListener('ended', () => {
            if (id === utterance) finishSong();
        });
        node.start(start);
        follow();
    } catch {
        if (id === utterance) finishSong(true);
    }
}

function silence() {
    stop();
    effectId++;
    for (const node of effects) node.stop();
    effects.clear();
    context?.suspend().catch(() => {});
}

export function setSound(on) {
    enabled = on;
    if (!enabled) silence();
}

export async function play(effect) {
    if (!enabled || !context || document.hidden) return;
    const id = ++effectId;
    if (effect in variations && variations[effect]++ % 2) effect += '2';
    try {
        const audio = await buffer(`fx/${effect}.wav`);
        if (id === effectId) source(audio, effects, 0.54).start();
    } catch {
        // A missing effect should never block the lesson.
    }
}

function deviceVoice(lang, text) {
    if (!speech || !window.SpeechSynthesisUtterance) return;
    const message = new SpeechSynthesisUtterance(text);
    message.lang = lang === 'zh' ? 'zh-CN' : 'en-US';
    const local = speech.getVoices().filter(v => v.localService && v.lang.startsWith(lang));
    const voice = local.find(v => v.lang === message.lang) || local[0];
    if (voice) message.voice = voice;
    message.rate = 0.92;
    speech.speak(message);
}

// Fetches can finish after a new answer, language change or mute. Only the
// latest request may schedule narration. Return its length for feedback timing.
export function speak(lang, keys, text, volume = .83) {
    stop();
    if (!enabled || document.hidden) return 0;
    const id = utterance;
    const clips = keys.map(key => voices[lang][key]);
    if (!context || !clips.length) {
        deviceVoice(lang, text);
    } else {
        Promise.all(clips.map(([file]) => buffer(file.endsWith('.wav') ? file : file + '.mp3'))).then(audio => {
            if (id !== utterance) return;
            let when = context.currentTime + 0.04;
            clips.forEach(([, offset, duration], i) => {
                source(audio[i], speaking, volume).start(when, offset, duration);
                when += duration;
            });
        }).catch(() => {
            if (id === utterance) deviceVoice(lang, text);
        });
    }
    return clips.reduce((ms, [, , duration]) => ms + duration * 1000, 0);
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence();
});
document.addEventListener('pointerdown', wake, { passive: true });
document.addEventListener('keydown', wake);
