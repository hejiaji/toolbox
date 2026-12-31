import { alphabet } from './lessons';
import { words } from './pictures';

export const activities = { find: '找找字母', pair: '大小写连线', picture: '字母找图', gap: '补全字母' };
export const meanings = {
    A: '苹果', B: '熊', C: '猫', D: '狗', E: '大象', F: '鱼', G: '葡萄', H: '帽子', I: '冰淇淋',
    J: '杰瑞米', K: '风筝', L: '狮子', M: '月亮', N: '诺伦', O: '橙子', P: '企鹅', Q: '女王',
    R: '彩虹', S: '赛亚', T: '乌龟', U: '雨伞', V: '小提琴', W: '鲸鱼', X: '木琴', Y: '悠悠球', Z: '斑马',
};

export function promptFor({ mode, world, letter, options, sequence, left, right }, t) {
    if (mode === 'find' && world === 0) {
        return { keys: ['letter' + letter], text: letter, prompt: t('Drag the train to write', '拖动火车写字母') };
    }
    if (mode === 'sub') {
        return {
            keys: t([], [`sub${left}_${right}`]),
            text: t(`What is ${left} minus ${right}?`, `${left} 减 ${right} 等于几？`),
        };
    }
    if (mode === 'add') {
        return {
            keys: t([], [`add${left}_${right}`]),
            text: t(`What is ${left} plus ${right}?`, `${left} 加 ${right} 等于几？`),
        };
    }
    const keys = [mode + letter];
    let prompt, text;
    if (mode === 'gap') {
        prompt = t('What’s missing?', '缺哪个字母？');
        const line = [...sequence].map(l => l === letter ? 'blank' : l).join(', ');
        const missing = letter === sequence[0] ? `${sequence[1]} 前面是哪个字母？` :
            letter === sequence[2] ? `${sequence[1]} 后面是哪个字母？` :
            `${sequence[0]} 和 ${sequence[2]} 中间是哪个字母？`;
        text = t(`Which letter is missing? ${line}.`, missing);
    } else if (mode === 'pair') {
        prompt = t('Connect the pairs', '大小写连线');
        text = t(`Find the lowercase letter ${letter}.`, `小写的 ${letter} 在哪里？`);
    } else if (mode === 'picture') {
        prompt = t('What starts with', '首字母是');
        keys.push(...options.map(l => 'word' + l));
        text = t(`Which word starts with ${letter}? `, `哪个单词是 ${letter} 开头的？`) + options.map(l => words[l]).join(', ');
    } else {
        prompt = t('Find the letter', '找出字母');
        text = t(`Can you find the letter ${letter}?`, `字母 ${letter} 藏在哪儿呢？`);
    }
    return { prompt, keys, text };
}

export function wordExample(letter, t) {
    const text = t(`${letter} is for ${words[letter]}!`, `${letter} · ${words[letter]} · ${meanings[letter]}`);
    return { keys: t(['for' + letter], ['word' + letter, 'for' + letter]), text };
}

export function compliment(mode, letter, trip, t) {
    if (mode === 'picture') return wordExample(letter, t);
    if (mode === 'gap') {
        const feedback = t(`Yes, the letter ${letter}!`, alphabet.indexOf(letter) % 2 ? `没错，是 ${letter}！` : `对啦，就是 ${letter}！`);
        return { keys: ['answer' + letter], text: feedback };
    }
    const n = (trip.index - 1) % 4;
    const praise = t(['Great job!', 'You got it!', 'Well done!', 'Exactly right!'],
        ['太棒了！', '答对啦！', '你真厉害！', '就是它！']);
    const streak = trip.streak === 5;
    const feedback = streak ? t('Five in a row!', '哇，你连对了五道题！') : praise[n];
    return { keys: [streak ? 'five' : 'praise' + n], text: feedback };
}
