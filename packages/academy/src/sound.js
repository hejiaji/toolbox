import { voices } from './audio/voices.js';

const speech = window.speechSynthesis;
const buffers = new Map();
const speaking = new Set();
const effects = new Set();
let context, enabled;
let utterance = 0;
let effectId = 0;
const variations = { tap: 0, happy: 0 };

export function wake() {
    if (!enabled) return;
    try {
        context ??= new (window.AudioContext || window.webkitAudioContext)();
        if (context.state !== 'running') context.resume().catch(() => {});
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
    for (const node of speaking) node.stop();
    speaking.clear();
    speech?.cancel();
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
    if (!context) {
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
