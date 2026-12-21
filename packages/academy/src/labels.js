import { worlds } from './lessons';
import { outfits } from './characters/outfits';

export const place = (i, t) => t(worlds[i].name, ['森林', '海滩', '草原', '太空', '城堡', '彩虹'][i]);
export const outfit = (i, t) => t(outfits[i].name, ['经典', '闪电', '冰川', '烈焰', '星际飞行员', '皇家卫士', '冠军'][i]);
export const range = i => worlds[i].letters[0] + '–' + worlds[i].letters.at(-1);
export const starsLabel = ({ stars }, t) => t(`${stars} ${stars === 1 ? 'star' : 'stars'}`, `${stars} 颗星`);
