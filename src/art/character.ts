// Sprite A1 Compacto: bajito y cabezón, 16x24 px por fotograma.
// Capas combinables: cuerpo/piel, ropa por piezas, bufanda, pelo, tocado, accesorios.
// Direcciones: 0 abajo, 1 izquierda, 2 derecha (espejo de izquierda), 3 arriba.
// Fotogramas de marcha: 0 quieto, 1 paso A, 2 quieto, 3 paso B.

import { Raster, shade } from './raster';

export const CW = 16, CH = 24;
export type Dir = 0 | 1 | 2 | 3;

export interface Look {
  skin: number;           // índice de SKIN
  hair: HairStyle;
  hairColor: number;      // índice de HAIR_COLORS
  top: TopStyle;
  topColor: number;       // índice de CLOTH
  legs: 'pantalon' | 'falda';
  legsColor: number;
  boots: number;          // índice de BOOTS
  neck: 'bufanda' | 'panuelo' | 'nada';
  neckColor: number;
  head: 'nada' | 'gorra' | 'casco' | 'cofia' | 'gorro' | 'panuelo';
  extra: 'nada' | 'delantal' | 'bigote' | 'brazalete' | 'mochila' | 'gafas';
  small?: boolean;        // niños
}

export type HairStyle = 'revuelto' | 'rizado' | 'melena' | 'corto' | 'coleta' | 'rapado' | 'mono';
export type TopStyle = 'chaqueta' | 'jersey' | 'mono' | 'uniforme' | 'vestido';

export const SKIN = ['#f3cfae', '#e5b48c', '#c98e63', '#9a633f', '#6b412a'];
export const HAIR_COLORS = ['#4a2f24', '#2a2022', '#7a4a2a', '#d8b76c', '#9a3c22', '#a7a29c', '#5b3b52', '#e6e0d4'];
export const CLOTH = ['#3f5a48', '#3b5374', '#b9a27c', '#6b4a33', '#7a3330', '#4b4a55', '#5b6b3a', '#8a6b9a', '#d9d4c4', '#2f3a4a', '#9a7a38'];
export const BOOTS = ['#3b2a20', '#2a2426', '#5a4030'];
export const NECK = ['#e8dcb2', '#a8562e', '#7a3330', '#3b5374', '#d9b45a', '#6b8a5a'];

export const HAIR_NAMES: Record<HairStyle, string> = {
  revuelto: 'Revuelto', rizado: 'Rizado', melena: 'Melena', corto: 'Corto', coleta: 'Coleta', rapado: 'Rapado', mono: 'Moño',
};
export const TOP_NAMES: Record<TopStyle, string> = {
  chaqueta: 'Chaqueta', jersey: 'Jersey', mono: 'Mono de trabajo', uniforme: 'Uniforme', vestido: 'Vestido',
};

const OUT = '#231a1c';

// ---------- Plantillas del cuerpo (sin pelo) ----------
// o contorno · s piel · S piel sombra · w brillo ojo · e ojo · m boca
// k bufanda · K bufanda sombra · j prenda · J prenda sombra · d botón/bolsillo
// t cinturón · p pierna · P pierna sombra · b bota · B bota sombra

const HEAD_DOWN = [
  '................',
  '................',
  '................',
  '...oooooooooo...',
  '..ossssssssssO..',
  '..ossssssssssO..',
  '..ossssssssssO..',
  '..osssssssssSo..',
  '..osswesswesSo..',
  '..osseesseesSo..',
  '..oSssssssssSo..',
  '...oSssmmssSo...',
  '....oooooooo....',
];
const HEAD_UP = [
  '................',
  '................',
  '................',
  '...oooooooooo...',
  '..ossssssssssO..',
  '..ossssssssssO..',
  '..ossssssssssO..',
  '..osssssssssSo..',
  '..osssssssssSo..',
  '..osssssssssSo..',
  '..oSssssssssSo..',
  '...oSssssssSo...',
  '....oooooooo....',
];
const HEAD_LEFT = [
  '................',
  '................',
  '................',
  '...oooooooooo...',
  '..ossssssssssO..',
  '..ossssssssssO..',
  '..ossssssssssO..',
  '..osssssssssSo..',
  '..oswessssssSo..',
  '..oseesssssSSo..',
  '.ossssssssssSo..',
  '..osmssssssSo...',
  '...ooooooooo....',
];

const BODY_DOWN = [
  '..okkkkkkkkkko..',
  '..oKkkkkkkkkKo..',
  '.oJjjkKjjjjjjJo.',
  '.oJjjkKjjdjjjJo.',
  '.oJjjkKjjjjjjJo.',
  '.osJttttttttJso.',
  '..oopppppppPoo..',
];
const BODY_UP = [
  '..okkkkkkkkkko..',
  '..oKkkkkkkkkKo..',
  '.oJjjjjkkjjjjJo.',
  '.oJjjjjkKjjjjJo.',
  '.oJjjjjjjjjjjJo.',
  '.osJttttttttJso.',
  '..oopppppppPoo..',
];
const BODY_LEFT = [
  '...okkkkkkkko...',
  '...oKkkkkkkkko..',
  '...ojjjjjjjKko..',
  '...ojjJjjjjjKo..',
  '...ojjJjjjjjo...',
  '...ottsttttto...',
  '...oppppppppo...',
];

const LEGS_FRONT = {
  stand: ['...oppPooPppo...', '...obbBooBbbo...', '...obbBooBbbo...', '...oooo..oooo...'],
  stepA: ['...oppPooPppo...', '...obbBooBbbo...', '...obbBo.oooo...', '...oooo.........'],
  stepB: ['...oppPooPppo...', '...obbBooBbbo...', '...oooo.oBbbo...', '.........oooo...'],
};
const LEGS_SIDE = {
  stand: ['....oppPPppo....', '....obbbbbbo....', '...obbbbbbbo....', '...ooooooooo....'],
  stepA: ['...oppPooPppo...', '..obbBo.oBbbo...', '..obbBo.oBbbo...', '..oooo..ooooo...'],
  stepB: ['...oPppooppPo...', '..oBbbo.obbBo...', '..oBbbo.obbBo...', '..ooooo.oooo....'],
};
const SKIRT_FRONT = ['..oJjjjjjjjjJo..', '..oojjjjjjjjoo..'];
const SKIRT_SIDE = ['...oJjjjjjjjo...', '...oojjjjjjoo...'];

// ---------- Pelo (superposición, filas 0-12) ----------
// h pelo · H sombra · g brillo · o contorno · x borrar (deja ver la piel)

type HairSet = { down: string[]; up: string[]; left: string[] };
const HAIR: Record<HairStyle, HairSet> = {
  revuelto: {
    down: [
      '................',
      '.....o.oo..o....',
      '....ohohhoohho..',
      '..oohhhhhhhhhoo.',
      '.ohhhgghhhhhhhho',
      '.ohhgghhhhhhhhho',
      '.ohhhhhhhhhhhhho',
      '.ohhHhhhhHhhhhHo',
      '.ohHo.hhh.o.Hho.',
      '.oHo........oHo.',
    ],
    up: [
      '................',
      '.....o.oo..o....',
      '....ohohhoohho..',
      '..oohhhhhhhhhoo.',
      '.ohhhhhhhhhhhhho',
      '.ohhhhhhhhhhhhho',
      '.ohhhhHhhhhhhhho',
      '.ohhhhhhhhHhhhho',
      '.ohHhhhhhhhhhhho',
      '.ohhhhHhhhhHhhho',
      '.ohHhhhhHhhhhhHo',
      '..ohHhHhhHhHho..',
      '...oo.oo.oo.o...',
    ],
    left: [
      '................',
      '......o.oo.o....',
      '.....ohohhoho...',
      '...oohhhhhhhhoo.',
      '..ohhgghhhhhhhho',
      '.ohhhhhhhhhhhhho',
      '.ohhhhhhhhhhhhho',
      '.ohHhhHhhhhhhHho',
      '.oho...ohhhhhho.',
      '..o....ohHhhhho.',
      '.......ohHhhho..',
      '........oHhho...',
    ],
  },
  rizado: {
    down: [
      '.....oooooo.....',
      '...oohhghhhoo...',
      '..ohhhgghhhhhho.',
      '.ohhhhhhhhhhhhho',
      'ohhghhhhhhhhghho',
      'ohhhhhhhhhhhhhho',
      'ohhhHhhhHhhhHhho',
      'ohHhhHhHhhHhhHho',
      '.ohHo......oHho.',
      '.oHo........oHo.',
      '..o..........o..',
    ],
    up: [
      '.....oooooo.....',
      '...oohhghhhoo...',
      '..ohhhgghhhhhho.',
      '.ohhhhhhhhhhhhho',
      'ohhghhhhhhhhghho',
      'ohhhhhhhhhhhhhho',
      'ohhhHhhhHhhhHhho',
      'ohHhhHhHhhHhhHho',
      'ohhhhhhhhhhhhhho',
      '.ohHhhHhhHhhHho.',
      '..ohhHhhhHhhho..',
      '...oooooooooo...',
    ],
    left: [
      '.....oooooo.....',
      '...oohhghhhoo...',
      '..ohhhgghhhhhho.',
      '.ohhhhhhhhhhhhho',
      'ohhghhhhhhhhghho',
      'ohhhhhhhhhhhhhho',
      'ohhhHhhhHhhhHhho',
      '.ohHhoohHhhHhhho',
      '.oho...ohhHhhho.',
      '..o....ohHhhhho.',
      '.......ohhHhho..',
      '........ooooo...',
    ],
  },
  melena: {
    down: [
      '................',
      '....oooooooo....',
      '...ohhhhhhhho...',
      '..ohhgghhhhhho..',
      '.ohhgghhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohHo......oHho.',
      '.ohHo......oHho.',
      '.ohHo......oHho.',
      '.ohhHo....oHhho.',
      '..ooo......ooo..',
    ],
    up: [
      '................',
      '....oooooooo....',
      '...ohhhhhhhho...',
      '..ohhhhhhhhhho..',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhHhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhHhhhhhhhho.',
      '.ohhhhhhhhHhhho.',
      '.ohHhhhhhhhhhHo.',
      '.ohhhhHhhhHhhho.',
      '..oooooooooooo..',
    ],
    left: [
      '................',
      '....oooooooo....',
      '...ohhhhhhhho...',
      '..ohhgghhhhhho..',
      '.ohhgghhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhho.ohhhhhho.',
      '.oho...ohhhhhho.',
      '..o....ohhHhhho.',
      '.......ohhhHhho.',
      '.......ohHhhhho.',
      '........ooooooo.',
    ],
  },
  corto: {
    down: [
      '................',
      '................',
      '....oooooooo....',
      '...ohhhghhhho...',
      '..ohhhgghhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohHhhHhhHhho..',
      '..oho......oho..',
    ],
    up: [
      '................',
      '................',
      '....oooooooo....',
      '...ohhhhhhhho...',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhHhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhHhhhhHhho..',
      '..ohhhhhhhhhho..',
      '...oHhhhhhhHo...',
    ],
    left: [
      '................',
      '................',
      '....oooooooo....',
      '...ohhhghhhho...',
      '..ohhhgghhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohho.ohhhhho..',
      '..oo...ohhhhho..',
      '.......oHhhho...',
    ],
  },
  coleta: {
    down: [
      '................',
      '....oooooooo....',
      '...ohhhghhhho...',
      '..ohhhgghhhhho..',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohHhhhhhhhHhho.',
      '..oho......oho..',
      '..o..........o..',
    ],
    up: [
      '................',
      '....oooooooo....',
      '...ohhhhhhhho...',
      '..ohhhhhhhhhho..',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhHhhhhhho.',
      '.ohhhhHhhhhhhho.',
      '.ohhhhhoohhhhho.',
      '.ohhhhohhohhhho.',
      '..ohhhohhohhho..',
      '...ooooHHoooo...',
      '......ohho......',
      '......oHHo......',
      '.......oo.......',
    ],
    left: [
      '................',
      '....oooooooo....',
      '...ohhhghhhho...',
      '..ohhhgghhhhhoo.',
      '.ohhhhhhhhhhhhho',
      '.ohhhhhhhhhhhhHo',
      '.ohhhhhhhhhhhoHo',
      '.ohhho.ohhhhhohho',
      '.oho...ohhhhho.oHo',
      '..o....ohHhhho.oHo',
      '.......oHhhho...oo',
    ],
  },
  rapado: {
    down: [
      '................',
      '................',
      '................',
      '...oooooooooo...',
      '..oHhHhHhHhHho..',
      '..ohHhHhHhHhHo..',
    ],
    up: [
      '................',
      '................',
      '................',
      '...oooooooooo...',
      '..oHhHhHhHhHho..',
      '..ohHhHhHhHhHo..',
      '..oHhHhHhHhHho..',
      '..ohHhHhHhHhHo..',
      '..oHhHhHhHhHho..',
    ],
    left: [
      '................',
      '................',
      '................',
      '...oooooooooo...',
      '..oHhHhHhHhHho..',
      '..ohHhHhHhHhHo..',
      '.......hHhHhHo..',
      '........HhHhHo..',
    ],
  },
  mono: {
    down: [
      '.....oooooo.....',
      '....ohhghhho....',
      '....ohhhhhho....',
      '..oooohhhhoooo..',
      '..ohhhgghhhhho..',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohHhhhhhhhHhho.',
      '..oho......oho..',
    ],
    up: [
      '.....oooooo.....',
      '....ohhghhho....',
      '....ohhhHhho....',
      '..oooohhhhoooo..',
      '..ohhhhhhhhhho..',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhHhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhHhhhhhHhhho.',
      '.ohhhhhhhhhhhho.',
      '..oHhhhhhhhhHo..',
    ],
    left: [
      '.......oooooo...',
      '......ohhghhho..',
      '......ohhhhhho..',
      '...oooohhhhoo...',
      '..ohhhgghhhhho..',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhho.ohhhhhho.',
      '.oho...ohhhhho..',
      '.......oHhhho...',
    ],
  },
};

// ---------- Tocados ----------
const HATS: Record<string, { down: string[]; up: string[]; left: string[] } | null> = {
  nada: null,
  gorra: {
    down: ['................', '................', '....oooooooo....', '...occcccccco...', '..occcCcccccco..', '..occcccccccco..', '.oooooooooooooo.'],
    up: ['................', '................', '....oooooooo....', '...occcccccco...', '..occcccccccco..', '..occcCccccccco.', '..occcccccccco..'],
    left: ['................', '................', '....oooooooo....', '...occcccccco...', '..occcCcccccco..', '..occcccccccco..', 'oooooooccccco...'],
  },
  casco: {
    down: ['......oooo......', '.....oyYYyo.....', '...ooooYYoooo...', '..occccccccccO..', '.occcCccccccccO.', '.occcccccccccco.', '.oooooooooooooo.'],
    up: ['................', '...oooooooooo...', '..occcccccccco..', '.occcccccccccco.', '.occcCccccccccco', '.occcccccccccco.', '.oooooooooooooo.'],
    left: ['.....oooo.......', '...ooyYYoooo....', '..occccccccco...', '.occcCccccccco..', '.occcccccccccco.', 'ooooooooooooooo.'],
  },
  cofia: {
    down: ['................', '................', '....oooooooo....', '...occcrrccco...', '..occcrrrrccco..', '..occccrrcccco..', '..oooooooooooo..'],
    up: ['................', '................', '....oooooooo....', '...occcccccco...', '..occcccccccco..', '..occcccccccco..', '..oooooooooooo..'],
    left: ['................', '................', '....oooooooo....', '...occcrrccco...', '..occcrrrrccco..', '..occccrrcccco..', '..oooooooooooo..'],
  },
  gorro: {
    down: ['....oooooooo....', '...occcccccco...', '..occcCccccccO..', '..occccccccccO..', '..occccccccccO..', '..oCcCcCcCcCco..', '..oooooooooooo..'],
    up: ['....oooooooo....', '...occcccccco...', '..occcccccccco..', '..occcCcccccco..', '..occcccccccco..', '..oCcCcCcCcCco..', '..oooooooooooo..'],
    left: ['....oooooooo....', '...occcccccco...', '..occcCcccccco..', '..occcccccccco..', '..occcccccccco..', '..oCcCcCcCcCco..', '..oooooooooooo..'],
  },
  panuelo: {
    down: ['................', '....oooooooo....', '...occcccccco...', '..occcCcccccco..', '..occcccccccco..', '..ocCcCcCcCcco..', '..oo........oo..'],
    up: ['................', '....oooooooo....', '...occcccccco...', '..occcccccccco..', '..occcCcccccco..', '..occcccccccco..', '..occcccccccco..', '...occcccccco...', '.....occco......', '......oco.......'],
    left: ['................', '....oooooooo....', '...occcccccco...', '..occcCccccccoo.', '..occcccccccocco', '..ocCcCcCcCcocco', '..oo.......o.oo.'],
  },
};

function pad(rows: string[]): string[] {
  return rows.map((r) => (r.length >= 16 ? r.slice(0, 16) : r.padEnd(16, '.')));
}

function dirSet<T>(set: { down: T; up: T; left: T }, dir: Dir): T {
  return dir === 0 ? set.down : dir === 3 ? set.up : set.left;
}

/** Pinta un fotograma del personaje. */
export function drawCharacter(r: Raster, ox: number, oy: number, look: Look, dir: Dir, frame: number) {
  const flip = dir === 2;
  const step = frame === 1 ? 'stepA' : frame === 3 ? 'stepB' : 'stand';
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const small = !!look.small;
  const tmp = new Raster(CW, CH);

  const skin = SKIN[look.skin % SKIN.length];
  const hair = HAIR_COLORS[look.hairColor % HAIR_COLORS.length];
  const cloth = CLOTH[look.topColor % CLOTH.length];
  const legs = CLOTH[look.legsColor % CLOTH.length];
  const boots = BOOTS[look.boots % BOOTS.length];
  const neckC = look.neck === 'nada' ? cloth : NECK[look.neckColor % NECK.length];

  const pal: Record<string, string> = {
    o: OUT, O: OUT, s: skin, S: shade(skin, -0.16), w: '#fff6e0', e: '#2a1e1e', m: shade(skin, -0.3),
    k: look.neck === 'nada' ? shade(cloth, 0.08) : neckC, K: look.neck === 'nada' ? shade(cloth, -0.18) : shade(neckC, -0.2),
    j: cloth, J: shade(cloth, -0.22), d: shade(cloth, 0.35), t: look.top === 'vestido' ? shade(cloth, -0.3) : '#3a2a22',
    p: legs, P: shade(legs, -0.22), b: boots, B: shade(boots, 0.18),
  };
  if (look.top === 'mono') { pal.t = shade(cloth, -0.1); pal.d = shade(cloth, -0.35); }
  if (look.top === 'uniforme') { pal.d = '#c9b25a'; pal.t = '#2a2a30'; }
  if (look.top === 'vestido') { pal.p = skin; pal.P = shade(skin, -0.16); }

  const headY = small ? 3 : 1;          // los niños son más bajos
  const head = dir === 0 ? HEAD_DOWN : dir === 3 ? HEAD_UP : HEAD_LEFT;
  let body = dir === 0 ? BODY_DOWN : dir === 3 ? BODY_UP : BODY_LEFT;
  if (small) body = [body[0], body[2], body[4], body[5], body[6]];
  const legsT = (dir === 1 || dir === 2 ? LEGS_SIDE : LEGS_FRONT)[step];

  // Cabeza y cuerpo
  tmp.stamp(pad(head), 0, headY + bob, pal);
  const bodyY = headY + 12 + bob;
  tmp.stamp(pad(body), 0, bodyY, pal);
  // Brazos en marcha: la mano contraria se adelanta un píxel
  if ((dir === 0 || dir === 3) && step !== 'stand') {
    const hx = step === 'stepA' ? 2 : 13;
    tmp.set(hx, bodyY + body.length - 2, pal.J);
    tmp.set(hx, bodyY + body.length - 3, pal.s);
  }
  const legY = bodyY + body.length;
  tmp.stamp(pad(legsT), 0, legY, pal);
  if (look.legs === 'falda' || look.top === 'vestido') {
    const sk = dir === 1 || dir === 2 ? SKIRT_SIDE : SKIRT_FRONT;
    const spal = { ...pal, j: look.top === 'vestido' ? cloth : legs, J: shade(look.top === 'vestido' ? cloth : legs, -0.22) };
    tmp.stamp(pad(sk), 0, legY - 1, spal);
  }

  // Delantal
  if (look.extra === 'delantal') {
    const a = '#e9e2cf', A = '#c9c0a8';
    if (dir === 0) { for (let y = bodyY + 2; y < legY + 1; y++) for (let x = 5; x <= 10; x++) tmp.set(x, y, (x === 5 || x === 10) ? A : a); }
    if (dir === 1 || dir === 2) { for (let y = bodyY + 2; y < legY + 1; y++) for (let x = 4; x <= 6; x++) tmp.set(x, y, x === 6 ? A : a); }
  }
  if (look.extra === 'mochila' && dir !== 0) {
    const c = '#6b5030', C = '#4f3a22';
    if (dir === 3) { tmp.rect(4, bodyY + 2, 8, 5, c); tmp.frame(4, bodyY + 2, 8, 5, OUT); tmp.hline(5, bodyY + 4, 6, C); }
    else { tmp.rect(10, bodyY + 2, 3, 5, c); tmp.vline(13, bodyY + 2, 5, OUT); tmp.hline(10, bodyY + 7, 3, OUT); }
  }
  if (look.extra === 'brazalete') {
    if (dir === 0) tmp.set(2, bodyY + 3, '#a33a2a');
    else if (dir === 3) tmp.set(13, bodyY + 3, '#a33a2a');
    else tmp.set(6, bodyY + 3, '#a33a2a');
  }

  // Pelo
  const hs = HAIR[look.hair];
  const hairRows = pad(dirSet(hs, dir));
  const hpal = { o: OUT, h: hair, H: shade(hair, -0.25), g: shade(hair, 0.28) } as Record<string, string>;
  // Si hay tocado, el pelo se pinta pero el tocado tapa su parte superior.
  tmp.stamp(hairRows, 0, headY - 1 + bob, hpal);
  // Coleta lateral puede salir de 16 px: ya recortado por pad.

  // Bigote / gafas
  if (dir !== 3) {
    const fy = headY + 10 + bob;
    if (look.extra === 'bigote') {
      const mc = shade(hair, -0.1);
      if (dir === 0) { tmp.hline(5, fy, 6, mc); tmp.set(5, fy + 1, mc); tmp.set(10, fy + 1, mc); }
      else tmp.hline(3, fy, 4, mc);
    }
    if (look.extra === 'gafas') {
      const gy = headY + 7 + bob;
      if (dir === 0) { tmp.frame(4, gy, 4, 3, '#3a3036'); tmp.frame(8, gy, 4, 3, '#3a3036'); }
      else tmp.frame(3, gy, 4, 3, '#3a3036');
    }
  }

  // Tocado
  const hat = HATS[look.head];
  if (hat) {
    const hc = look.head === 'casco' ? '#c9a542' : look.head === 'cofia' ? '#f0ece2' : look.head === 'gorro' ? '#f2efe6' : look.head === 'panuelo' ? NECK[(look.neckColor + 1) % NECK.length] : '#5a4a3e';
    const tpal = { o: OUT, O: OUT, c: hc, C: shade(hc, -0.22), y: '#ffe28a', Y: '#fff3c4', r: '#c23a35' } as Record<string, string>;
    tmp.stamp(pad(dirSet(hat, dir)), 0, headY - 1 + bob, tpal);
  }

  r.blit(tmp, ox, oy, flip);
}

/** Hoja de sprites: 4 filas (abajo, izquierda, derecha, arriba) x 4 fotogramas. */
export function characterSheet(look: Look): Raster {
  const r = new Raster(CW * 4, CH * 4);
  for (let d = 0; d < 4; d++) for (let f = 0; f < 4; f++) drawCharacter(r, f * CW, d * CH, look, d as Dir, f);
  return r;
}

/** Retrato 32x32 (cabeza ampliada x2) para la caja A y avisos de bajas. */
export function portrait(look: Look, bg = '#3a2f2a'): Raster {
  const src = new Raster(CW, CH);
  drawCharacter(src, 0, 0, { ...look, small: false }, 0, 0);
  const r = new Raster(32, 32);
  r.rect(0, 0, 32, 32, bg);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const p = src.get(x, y);
    if (p[3]) { r.set(x * 2, y * 2 + 2, p); r.set(x * 2 + 1, y * 2 + 2, p); r.set(x * 2, y * 2 + 3, p); r.set(x * 2 + 1, y * 2 + 3, p); }
  }
  return r;
}

export const DEFAULT_LOOK: Look = {
  skin: 1, hair: 'revuelto', hairColor: 0, top: 'chaqueta', topColor: 0, legs: 'pantalon', legsColor: 3,
  boots: 0, neck: 'bufanda', neckColor: 0, head: 'nada', extra: 'nada',
};
