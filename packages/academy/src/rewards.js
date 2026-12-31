import { alphabet, numbers, cleared } from './lessons';

export const family = 'JNS';
export const animals = 'BFLPTC';

export function collection(player) {
    // Include answers saved before the album existed without counting unfinished attempts.
    return player.album ?? [...alphabet].filter(l => {
        const entry = player.letters[l];
        return entry?.hits || entry?.run;
    }).join('');
}

export function collect(player, letter) {
    const album = collection(player);
    if (album.includes(letter)) return false;
    player.album = album + letter;
    if (player.album.length !== alphabet.length) return false;
    player.stars += 10;
    return true;
}

export function collectNumber(player, number) {
    const found = player.numbers ??= [];
    if (found.includes(number)) return false;
    found.push(number);
    if (found.length !== numbers.length) return false;
    player.stars += 10;
    return true;
}

export function finishTrip(player, world, shared) {
    player.gifts = (player.gifts || 0) + 1;
    player.treats = (player.treats || 0) + 1;
    if (shared && !cleared(player, world)) {
        (player.teamWins ??= []).push(world);
    }
}

export function openGift(player, bonus) {
    if (!player.gifts) return;
    player.gifts--;
    player.stars += bonus;
}

export function equipItem(player, item) {
    if (!item) return false;
    const { id, slot, price } = item;
    const owned = player.owned ??= [];
    const gear = player.gear ??= {};
    if (id === 'bow' && !owned.includes('ragdoll')) return false;
    if (!owned.includes(id)) {
        const spent = player.spent || 0;
        if (player.stars - spent < price) return false;
        player.spent = spent + price;
        owned.push(id);
        if (id === 'ragdoll') player.treats = (player.treats || 0) + 1;
    }
    if (id === gear[slot]) delete gear[slot];
    else gear[slot] = id;
    if (slot === 'collar') gear.pet = 'ragdoll';
    return true;
}
