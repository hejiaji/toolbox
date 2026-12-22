// The name, spoken prompt and picture in each round all use the same letter key.
export const words = {
  A: 'apple', B: 'bear', C: 'cat', D: 'dog', E: 'elephant', F: 'fish',
  G: 'grapes', H: 'hat', I: 'ice cream', J: 'Jeremy', K: 'kite',
  L: 'lion', M: 'moon', N: 'Nolan', O: 'orange', P: 'penguin', Q: 'queen',
  R: 'rainbow', S: 'Saiya', T: 'turtle', U: 'umbrella', V: 'violin',
  W: 'whale', X: 'xylophone', Y: 'yo-yo', Z: 'zebra'
};

// Lit edge, body and shadow colors for the painted wooden toys.
const colors = {
  red: 'ff9d74 ff4558 c82147', orange: 'ffe078 ff9c22 ec5419',
  yellow: 'fff7a6 ffd43b f99e15', leaf: 'd9ff77 74d84c 17a261',
  green: '79ffd5 20c785 018572', sky: 'affffa 37d7ef 1181cd',
  blue: '86ddff 418df5 3658c0', violet: 'd7baff 9860f8 6435bb',
  pink: 'ffcee8 ff82b4 dc418c', brown: 'ffc78b cd7d44 904032',
  tan: 'fff0b7 f6bb75 c8774f', cream: 'ffffff fff5da ffd797',
  white: 'ffffff f6fbff badcec', ink: '59789d 344567 202342',
  slate: 'cfecff 91c0ed 6082be', rose: 'fcc6ff db82ee 9143b4'
};
const dark = '#302340';
const paint = color => colors[color] ? '@' + color : color;
const p = (color, d) => `<path fill="${paint(color)}" d="${d}"/>`;
const e = (color, x, y, rx, ry = rx) =>
  `<ellipse fill="${paint(color)}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
// A straight vertical or horizontal stroke has no area for an SVG bounding-box gradient.
const line = (color, width, d) => {
  const stroke = colors[color] ? '#' + colors[color].split(' ')[1] : color;
  return `<path fill="none" stroke="${stroke}" stroke-width="${width}" d="${d}"/>`;
};
const group = (transform, shape) => `<g transform="${transform}">${shape}</g>`;
const mirror = shape => shape + group('translate(160 0) scale(-1 1)', shape);
const soft = shape => `<g opacity=".6">${shape}</g>`;
const gloss = d => soft(line('#fff', 5, d));
const eye = (x, y, r = 6) => e(dark, x, y, r, r * 1.22) + e('white', x - r / 4, y - r / 2, r * .37);
const face = (x, y, gap = 19) =>
  eye(x - gap, y) + eye(x + gap, y) + line(dark, 4, `M${x-7} ${y+6} q7 10 14 0`) +
  soft(e('#ff6c88', x-gap-7, y+10, 7, 4) + e('#ff6c88', x+gap+7, y+10, 7, 4));
const muzzle = (color, y) => e(color, 80, y, 28, 21) +
  line(dark, 3, `M68 ${y+4} q7 8 12 0 q5 8 12 0 M80 ${y+4} v-7`) +
  p(dark, `M71 ${y-7} q0 -7 9 -7 t9 7 q-9 16 -18 0`) + soft(e('#fff', 77, y-10, 3, 1.5));
const stem = line('#81462c', 9, 'M80 47 Q77 22 66 15') +
  p('leaf', 'M85 39 Q86 4 132 11 Q120 46 85 39') + gloss('M94 28 Q101 19 115 17');
const gem = (x,y,r) => p('yellow', `M${x} ${y-r} q1 ${r-1} ${r} ${r} q-${r-1} 1 -${r} ${r} q-1 -${r-1} -${r} -${r} q${r-1} -1 ${r} -${r}`);

// Frame just the face, keeping the names on the game sweaters out of the cards.
const portraits = {
  J: { color: 'rose', x: 380, y: 282, size: 524, photo: true },
  N: { color: 'blue', x: 1058, y: 187, size: 390 },
  S: { color: 'green', x: 455, y: 283, size: 371 },
};

function portrait({ color, x, y, size, photo }, id) {
  const image = photo ? '<image href="jeremy.jpg" width="1079" height="1078"/>' :
    '<image href="players.png" width="1536" height="1024"/>';
  return e(color,80,81,74) + e('cream',80,80,68) + e('sky',80,80,64) +
    `<clipPath id="${id}"><circle cx="80" cy="80" r="64"/></clipPath>` +
    `<g clip-path="url(#${id})">` +
    group(`translate(80 80) scale(${128 / size}) translate(${-x} ${-y})`, image) +
    '</g>' + gem(137,32,16) + gem(20,116,12);
}

const shapes = {
  A: stem +
    p('red','M80 44 C23 10 -4 87 38 137 C56 158 68 142 80 142 C92 142 104 158 122 137 C164 87 137 10 80 44') +
    gloss('M32 77 Q35 54 54 50') + e('white',32,88,3) + face(80,94,23),

  B: mirror(e('brown',35,44,27) + e('#7f3831',35,44,17) + e('tan',35,47,14)) +
    e('brown',80,84,66,60) + mirror(eye(51,80,7) + e('#ffad89',39,93,9,5)) +
    muzzle('cream',105) + gloss('M54 39 Q63 34 74 34'),

  C: mirror(p('orange','M21 72 Q6 6 28 16 L70 43Z') + p('pink','M27 56 L25 27 L51 43Z')) +
    e('orange',80,89,67,54) + p('#d56a22','M58 38 Q63 73 68 36 L74 35 Q80 85 86 35 L92 36 Q97 73 102 38 Q79 31 58 38') +
    mirror(eye(51,84,8) + line('#754233',3,'M32 101 L8 97 M33 108 L13 114')) + muzzle('cream',109),

  D: e('tan',80,83,57,57) +
    mirror(p('brown','M48 27 C27 14 0 61 9 96 C19 132 43 92 48 27') + gloss('M17 67 Q20 50 29 42')) +
    e('brown',58,74,20,24) + mirror(eye(57,78,7)) +
    e('red',80,130,11,16) + line('#b62842',2,'M80 129 v9') + muzzle('cream',108),

  E: mirror(e('slate',35,79,31,47) + e('pink',34,78,22,35)) +
    e('slate',80,74,50,55) + mirror(eye(55,78,6) + e('#ff91ab',47,93,8,4)) +
    p('slate','M65 92 C64 177 136 154 132 114 Q123 104 115 114 Q102 147 95 92') +
    line('#638dca',3,'M73 103 h12 M76 113 h10') + gloss('M54 39 Q64 31 75 31'),

  F: p('orange','M110 84 Q163 15 149 75 L146 86 Q166 151 110 95Z M61 48 Q63 -6 105 49 L92 56Z M57 118 Q80 161 98 117Z') +
    e('orange',68,84,60,45) + p('cream','M49 42 Q77 82 49 126 Q56 129 66 129 Q95 83 66 39Z M86 41 Q111 83 86 127 L100 122 Q123 80 100 46Z') +
    eye(35,77,9) + line(dark,4,'M23 96 Q32 106 42 96') +
    p('red','M70 89 Q117 66 94 102 Q83 115 70 89') + e('sky',14,39,8) + e('sky',29,21,5),

  G: line('#885033',8,'M78 52 Q79 27 101 13') + p('leaf','M87 42 Q30 58 24 13 Q73 1 87 42') +
    [[80,131],[61,103],[100,103],[43,76],[116,76],[80,76],[60,49],[99,49]].map(([x,y]) =>
      e('violet',x,y,21) + soft(e('#fff',x-7,y-9,6,4))).join('') + gloss('M43 19 Q60 18 69 28'),

  H: e('brown',80,110,74,25) + e('tan',80,105,74,25) +
    p('tan','M26 103 L38 41 C43 11 69 32 80 32 S117 11 122 41 L134 103 Q80 126 26 103') +
    p('blue','M27 98 L31 76 Q79 96 129 76 L133 98 Q80 119 27 98') +
    gloss('M45 62 L49 43 Q50 38 57 39') + e('yellow',105,94,12) + gem(105,93,8),

  I: p('tan','M39 70 L73 147 Q80 158 87 147 L121 70Z') +
    line('#bc6d3e',3,'M58 111 L81 89 M68 131 L106 93 M100 112 L78 88 M91 130 L56 95') +
    e('pink',80,63,45) + p('pink','M36 61 C5 99 50 95 52 89 C62 85 58 108 70 108 C82 108 71 84 90 93 Q103 98 111 89 Q144 95 124 61Z') +
    line('#ba2d43',4,'M77 25 Q73 13 89 8') + e('red',78,25,13) + e('white',74,21,4) +
    gloss('M48 53 Q51 44 58 41') + face(80,62),

  K: line('#753e58',4,'M70 90 Q71 123 105 122 T148 141') +
    p('red','M67 109 L87 117 L67 131Z M108 112 L124 122 L109 133Z') +
    p('yellow','M63 108 L50 119 L65 129Z M105 112 L90 122 L104 132Z') +
    group('rotate(-13 70 72)',
      p('yellow','M70 7 L133 49 L70 111 L9 49Z') +
      p('red','M70 7 L70 49 L9 49Z') + p('blue','M70 49 L133 49 L70 111Z') +
      p('leaf','M70 49 L70 111 L9 49Z') + line('#fff8d7',4,'M70 9 V108 M13 49 H129') +
      e('white',70,49,9) + e('pink',70,49,6) + gloss('M36 43 L57 28')),

  L: e('brown',80,80,62) +
    Array.from({length:12}, (_,i) => group(`rotate(${i*30} 80 80)`,
      e('brown',80,31,22,23))).join('') +
    mirror(e('yellow',43,42,17) + e('orange',43,43,11)) + e('yellow',80,81,49,47) +
    mirror(eye(59,76,7) + e('#fe8b5e',46,88,7,4)) + muzzle('cream',100) +
    p('orange','M60 36 Q74 42 64 53 Q83 51 85 42 Q92 44 91 51 Q107 39 92 32 Q73 29 60 36'),

  M: p('yellow','M100 15 C-10 -5 -15 149 83 149 Q139 146 151 91 C94 131 51 48 100 15') +
    e('#efa328',48,106,10) + e('#ffb131',60,121,5) + e('#ffbd3c',51,44,6) +
    line(dark,4,'M40 67 Q48 76 56 67 M58 84 Q67 94 76 84') + e('#ff9271',43,84,10,5) +
    gloss('M27 57 Q34 38 53 29') + gem(116,48,23) + gem(140,22,10) + gem(129,78,9),

  O: stem + e('orange',80,92,58) +
    gloss('M36 79 Q40 61 61 51') + e('white',34,89,3) + face(80,93,22) +
    e('#eb6a1d',50,121,3) + e('#eb6a1d',60,125,2) + e('#eb6a1d',57,116,2) +
    e('#f57b17',104,53,3) + e('#f57b17',111,59,2),

  P: mirror(e('orange',53,140,24,11) + p('ink','M46 65 Q13 79 9 116 Q18 128 44 109Z')) +
    p('ink','M80 12 C18 12 -3 144 80 144 S142 12 80 12') +
    p('white','M80 51 C32 5 15 133 80 133 S128 5 80 51') +
    mirror(eye(59,67,7) + e('#ffadb1',54,80,7,4)) +
    p('orange','M65 75 Q80 64 95 75 Q80 99 65 75') + gloss('M58 29 Q63 23 75 22'),

  Q: e('brown',80,83,57,58) + mirror(e('brown',33,105,20,35)) +
    p('violet','M27 152 Q29 116 80 116 Q131 116 133 152Z') +
    mirror(e('white',60,128,20,11)) + e('yellow',80,137,11) + e('sky',80,137,7) +
    e('tan',80,83,44,43) + face(80,88,18) +
    mirror(p('brown','M79 49 Q75 72 29 80 L38 43Z') + e('yellow',33,103,7)) +
    p('yellow','M40 56 L29 17 L59 33 L80 7 L101 33 L131 17 L120 56 Q80 65 40 56') +
    mirror(e('yellow',29,18,6) + e('sky',52,44,6)) + e('yellow',80,9,6) +
    p('red','M80 21 L93 39 L80 53 L67 39Z') + e('white',77,34,3),

  R: ['red','orange','yellow','leaf','sky','violet'].map((color,i) => {
    const r = 69 - 9*i;
    return line(color,10,`M${80-r} 100 a${r} ${r} 0 0 1 ${2*r} 0`);
  }).join('') + mirror(
    p('white','M7 115 C0 96 15 92 19 92 C24 77 46 76 51 95 C73 94 75 124 56 128 Q14 134 7 115') +
    group('translate(8 27) scale(.76)', face(38,106,13))) + gem(80,102,12),

  sun: Array.from({length:12}, (_,i) => group(`rotate(${i*30} 80 80)`,
    p('orange','M68 31 L76 8 Q80 1 84 8 L92 31Z'))).join('') +
    e('yellow',80,80,49) + face(80,81,24) + gloss('M44 62 Q52 46 70 42'),

  T: e('green',42,119,16,16) + e('green',89,119,16,16) +
    p('leaf','M62 121 Q9 124 6 101 Q32 107 62 84') +
    line('leaf',23,'M91 104 Q120 113 123 77') + e('leaf',124,76,29,28) +
    e('green',62,100,47,16) + p('green','M15 96 C16 20 108 20 109 96Z') +
    p('leaf','M46 48 Q63 40 81 49 L88 66 L63 80 L39 66Z M21 91 Q22 70 34 69 L54 82 L53 92Z M72 82 L91 70 Q103 72 103 91 H72Z') +
    line('#ffda78',13,'M18 100 Q63 112 106 100') + eye(130,71,6) +
    line(dark,3,'M133 85 Q140 94 149 84') + e('#ff9989',117,81,6,4) + gloss('M112 58 Q117 54 123 54'),

  U: line('ink',7,'M80 14 V122') + line('blue',12,'M80 111 V128 A17 17 0 0 1 46 128') +
    p('red','M7 95 C10 -1 150 -1 153 95 Q137 74 119 95 Q100 74 80 95 Q60 74 41 95 Q23 74 7 95') +
    p('yellow','M41 95 Q42 39 80 23 V95 Q60 74 41 95') +
    p('sky','M80 23 Q118 39 119 95 Q100 74 80 95Z') +
    gloss('M20 69 Q26 51 45 41') + e('red',80,16,7) +
    mirror(p('sky','M16 30 Q2 51 16 51 Q30 51 16 30 M29 100 Q14 121 29 121 Q44 121 29 100')),

  V: group('rotate(35 73 84)',
    p('brown','M74 63 C46 53 39 78 51 87 Q65 96 47 102 C27 116 43 149 74 149 S121 116 101 102 Q83 96 97 87 C109 78 102 53 74 63') +
    p('orange','M74 63 C46 53 42 77 54 86 Q68 97 50 103 C30 117 45 145 74 145 S118 117 98 103 Q80 97 94 86 C106 77 102 53 74 63') +
    line('#562b3e',6,'M62 20 H86 M62 30 H86') + line('brown',13,'M74 11 V78') +
    e('brown',74,16,10,11) + p('ink','M69 34 H79 L82 93 H66Z M65 114 H83 L76 145 H72Z') +
    line('#673125',3,'M56 106 q4 3 5 -3 l1 -11 M92 106 q-4 3 -5 -3 l-1 -11') +
    line('cream',2,'M72 37 L70 119 M76 37 L78 119') + line('brown',5,'M63 110 H85') +
    gloss('M43 120 Q42 113 50 110')) +
    group('rotate(32 111 98)',line('#813e39',6,'M111 41 V159') + line('#f2c378',3,'M105 44 V159') +
      line('ink',9,'M108 148 H113 M111 151 V158')),

  W: p('blue','M10 95 C10 34 78 37 103 83 Q124 107 133 74 Q110 73 108 42 Q129 42 137 58 Q143 43 154 41 Q156 65 145 74 C144 154 10 164 10 95') +
    p('white','M14 112 Q103 145 135 109 C107 150 34 154 14 112') +
    p('sky','M64 108 Q101 93 93 131 Q83 135 64 108') +
    eye(48,89,8) + e('#ff8ba5',55,102,9,4) + line(dark,4,'M16 96 Q23 107 33 97') +
    line('sky',6,'M55 39 Q54 19 40 23 M62 38 Q67 12 82 19 M58 24 L57 13') +
    gloss('M23 79 Q30 65 45 62'),

  X: line('brown',10,'M20 73 H142 M20 115 H142') +
    ['red','orange','yellow','leaf','sky','blue','violet'].map((color,i) => {
      const x = 19 + i*20;
      const h = 52 - i*4;
      return `<rect x="${x-9}" y="${85-h}" width="18" height="${2*h+18}" rx="8" fill="${paint(color)}"/>` +
        e('ink',x,73,3) + e('ink',x,115,3) +
        soft(line('#fff',3,`M${x-3} ${94-h} v6`));
    }).join('') + line('tan',8,'M54 17 L147 53 M123 9 L50 47') +
    e('red',46,14,13) + e('white',42,10,3) + e('blue',45,48,14) + e('white',41,43,3),

  Y: line('ink',4,'M74 80 C33 32 126 43 124 19 C122 5 99 7 106 22 C112 35 130 13 131 31 C134 57 57 59 69 86') +
    e('blue',92,91,51,50) + e('ink',79,94,40) + e('sky',68,99,54,51) +
    e('blue',66,97,47,44) + e('yellow',64,96,29,28) +
    p('orange','M64 72 L71 87 L88 90 L75 102 L79 118 L64 110 L49 118 L53 102 L40 90 L57 87Z') +
    gloss('M30 86 Q35 73 49 67'),

  Z: p('ink','M51 62 Q35 34 56 22 L66 29 Q72 13 82 12 L87 23 Q106 7 103 44 L110 61Z') +
    mirror(p('white','M41 61 Q12 60 15 14 Q54 18 57 54Z') +
      p('ink','M40 53 Q24 46 23 24 Q44 33 46 51Z')) +
    e('white',80,87,52,62) +
    mirror(p('ink','M79 25 L69 26 L74 60 L63 31 L54 33 L69 73 L79 59Z M34 57 L30 68 L53 63Z M28 83 L28 93 L48 92Z') +
      eye(57,78,7) + e('#ffb1ad',46,94,8,4)) +
    e('ink',80,119,45,31) + mirror(e('#201933',64,113,6,5)) +
    line('white',4,'M66 129 Q80 143 94 129')
};

// SVG fragment references resolve across the document, including repeated pictures.
let nextPicture = 0;
export function picture(letter) {
  const prefix = 'toy-' + nextPicture++ + '-';
  const paints = new Set();
  const art = portraits[letter] ? portrait(portraits[letter], prefix + 'frame') : shapes[letter];
  const drawing = art.replace(/@([a-z]+)/g, (_, color) => {
    paints.add(color);
    return 'url(#' + prefix + color + ')';
  });
  const gradients = [...paints].map(color => {
    const [top, middle, bottom] = colors[color].split(' ');
    return `<linearGradient id="${prefix}${color}" x1="25%" y1="0%" x2="50%" y2="100%">
      <stop stop-color="#${top}"/><stop offset=".46" stop-color="#${middle}"/>
      <stop offset="1" stop-color="#${bottom}"/></linearGradient>`;
  }).join('');
  return `<defs>${gradients}</defs>${drawing}`;
}
