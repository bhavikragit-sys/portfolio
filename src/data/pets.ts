export type PetId = 'cat' | 'bot' | 'bun';

export type PetState =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'sleep'
  | 'chase'
  | 'fetch'
  | 'happy'
  | 'dizzy'
  | 'startled'
  | 'dangle';

export type EmoteId = 'heart' | 'alert' | 'question' | 'zzz' | 'spark';

/**
 * Shared dot-matrix palette:
 *   . = transparent (shows the drafting grid underneath)
 *   r = primary red (#ff2b24)
 *   d = deep crimson shade (#a81a15)
 *   k = soft coral accent (#ff6e68) — inner ears, cheeks, belly warmth
 *   w = cream ink (#ece9e1) — whiskers, highlights, cotton-tail, bot cap & feet
 *   g = green LED (#35f26a) — BOT expressive visor eyes
 *   b = matte cutout (#0a0a0a) — BOT recessed screen, dark eye rims & nose
 */
export const PIXEL_COLORS: Record<string, string> = {
  r: '#ff2b24',
  d: '#a81a15',
  k: '#ff6e68',
  w: '#ece9e1',
  g: '#35f26a',
  b: '#0a0a0a',
};

/**
 * Global signature palette per pet shared across DotMatrixConsole,
 * FooterPet, PetPreloader, and all arcade.sys games.
 */
export const PET_PALETTES: Record<PetId, Record<string, string>> = {
  cat: {
    r: '#f97316', // orange tabby body
    d: '#c2410c', // deep orange shade
    h: '#fdba74', // warm peach highlight
    k: '#fda4af', // soft pink inner ear / nose
    w: '#fef08a', // bright yellow eye highlight
    c: '#ffedd5', // cream chest / paws / muzzle
    g: '#fef08a',
    b: '#0a0a0a', // matte outline / pupil
  },
  bot: {
    r: '#ece9e1', // chassis
    d: '#8d8a84', // chassis shade
    h: '#ffffff', // crisp highlight
    k: '#22d3ee', // accent
    w: '#ece9e1', // cap / feet
    g: '#22d3ee', // visor LED / core
    b: '#0a0a0a', // visor cutout
  },
  bun: {
    r: '#f5f0e6', // soft cream body
    d: '#d6cfc2', // subtle warm shade
    h: '#ffffff', // bright highlight
    k: '#fda4af', // soft inner ear / nose / blush
    w: '#ffffff', // tail / eye highlight
    g: '#fecdd3', // soft glow
    b: '#0a0a0a', // matte eye / pupil
  },
};

export function getPetColor(petId: PetId, token: string): string {
  return PET_PALETTES[petId]?.[token] ?? PIXEL_COLORS[token] ?? '#ff2b24';
}

export type SpriteFrame = readonly string[];

export type BallReaction = 'bat' | 'scan' | 'nudge';

export interface PetDefinition {
  id: PetId;
  label: string;
  title: string;
  width: number;
  height: number;
  walkSpeed: number; // grid cells per second
  chaseSpeed: number; // grid cells per second
  hopWalk?: boolean;
  ballReaction: BallReaction;
  sleepBlink?: boolean;
  frameInterval: {
    idle: number;
    walk: number;
    sit: number;
    sleep: number;
    chase: number;
    fetch: number;
    happy: number;
    dizzy: number;
    startled: number;
    dangle: number;
  };
  frames: {
    idle: readonly SpriteFrame[];
    stretch?: readonly SpriteFrame[];
    walk: readonly SpriteFrame[];
    sit: readonly SpriteFrame[];
    sleep: readonly SpriteFrame[];
    chase: readonly SpriteFrame[];
    fetch: readonly SpriteFrame[];
    happy: readonly SpriteFrame[];
    dizzy: readonly SpriteFrame[];
    startled: readonly SpriteFrame[];
    dangle: readonly SpriteFrame[];
  };
}

export const PET_TABS: readonly { id: PetId; label: string; title: string }[] = [
  { id: 'cat', label: 'CAT', title: 'Cat' },
  { id: 'bot', label: 'BOT', title: 'Robot' },
  { id: 'bun', label: 'BUN', title: 'Bunny' },
];

export const EMOTE_SPRITES: Record<EmoteId, SpriteFrame> = {
  heart: [
    '.r.r.',
    'rrrrr',
    '.rrr.',
    '..r..',
  ],
  alert: [
    '.r.',
    '.r.',
    '...',
    '.w.',
  ],
  question: [
    'www',
    '..w',
    '.w.',
    '...',
    '.r.',
  ],
  zzz: [
    'ww.',
    '.w.',
    'ww.',
  ],
  spark: [
    '.w.',
    'wrw',
    '.w.',
  ],
};

/* ------------------------------------------------------------------ */
/*  1. CAT — scaled Pet redesign.html palette (14x12, floor row 25)    */
/* ------------------------------------------------------------------ */
const CAT_IDLE_0: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrwwbrrrbwrr..',
  'rrwbbrrrbbwr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rrdccccdrrrd.',
  '.rrdrrrrdrrd..',
  '.ccdddddcc....',
];
const CAT_IDLE_1: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrrrrrrrrrrr..',
  'rrddrrrrddrr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rrdccccdrrrd.',
  '.rrdrrrrdrrd..',
  '.ccdddddcc....',
];
const CAT_STRETCH_0: SpriteFrame = [
  '..............',
  '..............',
  'h.............',
  'r........h..h.',
  'r........rkkrr',
  '.r......rrrrwr',
  '.rrhhhhhrrccck',
  '..rrdrrdrrccc.',
  '..rrrrrrrrcc..',
  '.rrccccccrrc..',
  '.rr.d....rr.d.',
  '.cc.d....cc.d.',
];
const CAT_STRETCH_1: SpriteFrame = [
  '..............',
  '..............',
  '.h............',
  'r........h..h.',
  'r........rkkrr',
  '.r......rrrrdr',
  '.rrhhhhhrrccck',
  '..rrdrrdrrccc.',
  '..rrrrrrrrcc..',
  '.rrccccccrrc..',
  '.rr..d...rr..d',
  '.cc..d...cc..d',
];
const CAT_WALK_0: SpriteFrame = [
  '..............',
  '..............',
  '.h............',
  'rr.......h..h.',
  'r........rrrr.',
  '.r.......rkrr.',
  '.rrhhhhhrrrwbr',
  '..rrdrrdrrccck',
  '..rrrrrrrrccc.',
  '..rrccccccrr..',
  '..rr.d...rr.d.',
  '..cc.d...cc.d.',
];
const CAT_WALK_1: SpriteFrame = [
  '..............',
  '..............',
  '.h............',
  'rr.......h..h.',
  'r........rrrr.',
  '.r.......rkrr.',
  '.rrhhhhhrrrwbr',
  '..rrdrrdrrccck',
  '..rrrrrrrrccc.',
  '..rrccccccrr..',
  '...rrd....rrd.',
  '...ccd....ccd.',
];
const CAT_SIT_0: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrwwbrrrbwrr..',
  'rrwbbrrrbbwr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrrrd.',
  'rrrccccccrrrd.',
  'rrdccccccdrrd.',
  'cccddddddccc..',
];
const CAT_SIT_1: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrrrrrrrrrrr..',
  'rrddrrrrddrr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrrrd.',
  'rrrccccccrrrd.',
  'rrdccccccdrrd.',
  'cccddddddccc..',
];
const CAT_SLEEP_0: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '........r..r..',
  '....hhhhrrrr..',
  '..hhrrrrrrrrr.',
  '.rrrdrrrrbbrb.',
  '.rrrrrrrrcckc.',
  '..dddrrrrccc..',
  '...dddddddd...',
];
const CAT_SLEEP_1: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '....hhhhrr.r..',
  '..hhrrrrrrrrr.',
  '.rrrdrrrrbbrb.',
  '.rrrrrrrrcckc.',
  '..dddrrrrccc..',
  '...dddddddd...',
];
const CAT_CHASE_0: SpriteFrame = [
  '..............',
  '..............',
  'h.............',
  '.r.......h..h.',
  '.r.......rrrr.',
  '.rr......rkrr.',
  '..rhhhhhrrrwbr',
  '..rrdrrdrrccck',
  '..rrrrrrrrccc.',
  '.rr.ccccc.rr..',
  '.rr.......rr..',
  '.cc........cc.',
];
const CAT_CHASE_1: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '.h.......h..h.',
  'rr.......rrrr.',
  '.r.......rkrr.',
  '.rrhhhhhrrrwbr',
  '..rrdrrdrrccck',
  '..rrrrrrrrccc.',
  '..rrccccccrr..',
  '...rrd...rrd..',
  '...ccd...ccd..',
];
const CAT_HAPPY_0: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrrbrrrrbrrr..',
  'rrbrbrrbrbrr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rrdccccdrrrd.',
  '.rrdrrrrdrrd..',
  '.ccdddddcc....',
];
const CAT_HAPPY_1: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrbrbrrbrbrr..',
  'rrrbrrrrbrrr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rrdccccdrrrd.',
  '.rrdrrrrdrrd..',
  '.ccdddddcc....',
];
const CAT_DIZZY_0: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrbrbrrbrbrr..',
  'rrrbrrrrbrbr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rrdccccdrrrd.',
  '.rrdrrrrdrrd..',
  '.ccdddddcc....',
];
const CAT_DIZZY_1: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrbrbrrbrbrr..',
  'rrbrbrrrbrrr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rrdccccdrrrd.',
  '.rrdrrrrdrrd..',
  '.ccdddddcc....',
];
const CAT_STARTLED_0: SpriteFrame = [
  '.h........h...',
  'rrr......rrr..',
  'rrkrhhhhhkrr..',
  'rrrrdrrdrrrr..',
  'rrwwbrrbwwrr..',
  'rrwbwrrwbwrr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rrdccccdrrrd.',
  '.rr.cccc.rrd..',
  '.cc.dddd.cc...',
];
const CAT_DANGLE_0: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrwwbrrrbwrr..',
  'rrwbbrrrbbwr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr.r.',
  '.rr.cccc.rr.r.',
  '.rr.cccc.rr...',
  '.cc.dddd.cc...',
];
const CAT_DANGLE_1: SpriteFrame = [
  '.h........h...',
  '.rr......rr...',
  '.rkrhhhhhkr...',
  '.rrrdrrdrrr...',
  'rrrrrrrrrrrr..',
  'rrddrrrrddrr..',
  'drrcckckccrd..',
  '.ddccccccdd.r.',
  '.rrrccccrrr...',
  '.rr.cccc.rr...',
  '.rr..cc..rr...',
  '.cc..dd..cc...',
];

/* ------------------------------------------------------------------ */
/*  2. BOT — Pet redesign.html palette (14x13, floor row 25)           */
/* ------------------------------------------------------------------ */
const BOT_IDLE_0: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbbggbbggbbbd',
  'drbbggbbggbbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '..rr....rr....',
];
const BOT_IDLE_1: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbbbbbbbbbbbd',
  'drbbggbbggbbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '..rr....rr....',
];
const BOT_WALK_0: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '..rrrrrrrrrr..',
  '..drrrbbbbbbd.',
  '..drrrbbggbbd.',
  '..drrrbbggbbd.',
  '..drrrbbbbbbd.',
  '..rrrrrrrrrr..',
  '...dddddddd...',
  '..hhrrrrrbg...',
  '..drrrdddrr...',
  '...rr...rr....',
];
const BOT_WALK_1: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '..rrrrrrrrrr..',
  '..drrrbbbbbbd.',
  '..drrrbbggbbd.',
  '..drrrbbggbbd.',
  '..drrrbbbbbbd.',
  '..rrrrrrrrrr..',
  '...dddddddd...',
  '..hhrrrrrbg...',
  '..drrrdddrr...',
  '....rrr..dd...',
];
const BOT_SLEEP_0: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbggbbbbggbbd',
  'drbbbbbbbbbbbd',
  '.rrrrrrrrrrrr.',
  '.drrrrbbrrrrd.',
  '..dddddddddd..',
  '..............',
];
const BOT_SLEEP_1: SpriteFrame = [
  '......dd......',
  '..............',
  '..............',
  '..............',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbggbbbbggbbd',
  'drbbbbbbbbbbbd',
  '.rrrrrrrrrrrr.',
  '.drrrrbbrrrrd.',
  '..dddddddddd..',
  '..............',
];
const BOT_HAPPY_0: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbbggbbggbbbd',
  'drbgbbggbbgbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '..rr....rr....',
];
const BOT_HAPPY_1: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbgbbggbbgbbd',
  'drbbggbbggbbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '..dd....dd....',
];
const BOT_DIZZY_0: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbgbggggbgbbd',
  'drbggbbbbggbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '..rr....dd....',
];
const BOT_DIZZY_1: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbggbbbbggbbd',
  'drbgbggggbgbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '..dd....rr....',
];
const BOT_STARTLED_0: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbgggbbgggbbd',
  'drbgbgbbgbgbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  'gg..rrrbg..gg.',
  '....ddddd.....',
  '..rr....rr....',
];
const BOT_DANGLE_0: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbbggbbggbbbd',
  'drbbggbbggbbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '...r....r.....',
];
const BOT_DANGLE_1: SpriteFrame = [
  '......gg......',
  '......dd......',
  '..hhhhhhhhhh..',
  '.rrrrrrrrrrrr.',
  'drbbbbbbbbbbbd',
  'drbbbbbbbbbbbd',
  'drbbggbbggbbbd',
  'drbbbbbbbbbbbd',
  '.rrrrggrgrrrr.',
  '..dddddddddd..',
  '.dr.rrrbg.rd..',
  '.gg.ddddd.gg..',
  '..d......d....',
];

/* ------------------------------------------------------------------ */
/*  3. BUN — Pet redesign.html palette (14x13, floor row 25)           */
/* ------------------------------------------------------------------ */
const BUN_IDLE_0: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrwbrrrrrrbwrr',
  'rrbbrrrrrrbbwr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '.rrrrwwwwrrrr.',
  '.rrdrrrrrrdr..',
  '..hhhh..dddd..',
];
const BUN_IDLE_1: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrrrrrrrrrrrrr',
  'rrbbbrrrrbbbrr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '.rrrrwwwwrrrr.',
  '.rrdrrrrrrdr..',
  '..hhhh..dddd..',
];
const BUN_HOP_0: SpriteFrame = [
  '........h..h..',
  '.......rk.kr..',
  '........rkr...',
  '........rrrr..',
  '.......rrwbrr.',
  '..hhhh.rrbbrrk',
  '.rrrrrrrrkkrr.',
  'wwrrrrrrrrrr..',
  'wwrrrrrrwwww..',
  '.wrrddrrwww...',
  '..rrddrr..rr..',
  '..hhh.....hh..',
  '..............',
];
const BUN_HOP_1: SpriteFrame = [
  '..............',
  '........h..h..',
  '.......rk.kr..',
  '........rkr...',
  '........rrrr..',
  '.......rrwbrr.',
  '..hhhh.rrbbrrk',
  '.rrrrrrrrkkrr.',
  'wwrrrrrrrrrr..',
  'wwrrrrrrwwww..',
  '.wrrddrrwww...',
  '.rr.......rr..',
  '.hh.......hh..',
];
const BUN_SIT_0: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrwbrrrrrrbwrr',
  'rrbbrrrrrrbbwr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '.rrrrwwwwrrrr.',
  'rrrrrwwwwrrrrr',
  'rrdrrrrrrrrdrr',
  '.hhhhdddddddd.',
];
const BUN_SLEEP_0: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '......hhhhh...',
  '...hhrkkkkr...',
  '..rrrrrrrrrrr.',
  '.wrrrrrrrbbrr.',
  'wwrrrrrrrrrrk.',
  '.wrrrrrrrwwr..',
  '..dddrrrrrr...',
  '...dddddddd...',
];
const BUN_SLEEP_1: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '...hhhhkkkr...',
  '..rrrrrrrrrrr.',
  '.wrrrrrrrbbrr.',
  'wwrrrrrrrrrrk.',
  '.wrrrrrrrwwr..',
  '..dddrrrrrr...',
  '...dddddddd...',
];
const BUN_HAPPY_0: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrrbrrrrrrbrrr',
  'rrbrbrrrbrbrrr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '.rrrrwwwwrrrr.',
  '.rrdrrrrrrdr..',
  '..hhhh..dddd..',
];
const BUN_DIZZY_0: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrbrbrrrbrbrrr',
  'rrrbrrrrrbrbrr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '.rrrrwwwwrrrr.',
  '.rrdrrrrrrdr..',
  '..hhhh..dddd..',
];
const BUN_DIZZY_1: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrbrbrrrbrbrrr',
  'rrbrbrrrrbrrrr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '.rrrrwwwwrrrr.',
  '.rrdrrrrrrdr..',
  '..hhhh..dddd..',
];
const BUN_STARTLED_0: SpriteFrame = [
  '.hh........hh.',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrwwbrrrbwwrrr',
  'rrwbwrrrwbrwrr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '.rrrrwwwwrrrr.',
  '..r..wwww..r..',
  '..h........d..',
];
const BUN_DANGLE_0: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrwbrrrrrrbwrr',
  'rrbbrrrrrrbbwr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '..rrrwwwwrrr..',
  '..rr..ww..rr..',
  '..hh......dd..',
];
const BUN_DANGLE_1: SpriteFrame = [
  '..hh......hh..',
  '.hkkr....rkkr.',
  '.rkkr....rkkr.',
  '..rrdhhhhdrr..',
  '.rrrrrrrrrrrr.',
  'rrrrrrrrrrrrrr',
  'rrbbbrrrrbbbrr',
  'rkkrrkkkkrrkkr',
  '..dddddddddd..',
  '..rrrwwwwrrr..',
  '..rrrwwwwrrr..',
  '...r..ww..r...',
  '...h......d...',
];

export const PETS: Record<PetId, PetDefinition> = {
  cat: {
    id: 'cat',
    label: 'CAT',
    title: 'Cat',
    width: 14,
    height: 13,
    walkSpeed: 4.5,
    chaseSpeed: 12.0,
    ballReaction: 'bat',
    frameInterval: {
      idle: 0.65,
      walk: 0.16,
      sit: 0.9,
      sleep: 0.95,
      chase: 0.1,
      fetch: 0.14,
      happy: 0.16,
      dizzy: 0.16,
      startled: 0.22,
      dangle: 0.2,
    },
    frames: {
      idle: [CAT_IDLE_0, CAT_IDLE_1],
      stretch: [CAT_STRETCH_0, CAT_STRETCH_1],
      walk: [CAT_WALK_0, CAT_WALK_1],
      sit: [CAT_SIT_0, CAT_SIT_1],
      sleep: [CAT_SLEEP_0, CAT_SLEEP_1],
      chase: [CAT_CHASE_0, CAT_CHASE_1],
      fetch: [CAT_WALK_0, CAT_WALK_1],
      happy: [CAT_HAPPY_0, CAT_HAPPY_1],
      dizzy: [CAT_DIZZY_0, CAT_DIZZY_1],
      startled: [CAT_STARTLED_0],
      dangle: [CAT_DANGLE_0, CAT_DANGLE_1],
    },
  },
  bot: {
    id: 'bot',
    label: 'BOT',
    title: 'Robot',
    width: 12,
    height: 12,
    walkSpeed: 4.2,
    chaseSpeed: 10.5,
    ballReaction: 'scan',
    sleepBlink: true,
    frameInterval: {
      idle: 0.65,
      walk: 0.16,
      sit: 0.85,
      sleep: 0.72,
      chase: 0.11,
      fetch: 0.14,
      happy: 0.16,
      dizzy: 0.14,
      startled: 0.2,
      dangle: 0.22,
    },
    frames: {
      idle: [BOT_IDLE_0, BOT_IDLE_1],
      walk: [BOT_WALK_0, BOT_WALK_1],
      sit: [BOT_IDLE_0, BOT_IDLE_1],
      sleep: [BOT_SLEEP_0, BOT_SLEEP_1],
      chase: [BOT_WALK_0, BOT_WALK_1],
      fetch: [BOT_WALK_0, BOT_WALK_1],
      happy: [BOT_HAPPY_0, BOT_HAPPY_1],
      dizzy: [BOT_DIZZY_0, BOT_DIZZY_1],
      startled: [BOT_STARTLED_0],
      dangle: [BOT_DANGLE_0, BOT_DANGLE_1],
    },
  },
  bun: {
    id: 'bun',
    label: 'BUN',
    title: 'Bunny',
    width: 12,
    height: 11,
    walkSpeed: 5.0,
    chaseSpeed: 12.5,
    hopWalk: true,
    ballReaction: 'nudge',
    frameInterval: {
      idle: 0.65,
      walk: 0.18,
      sit: 0.9,
      sleep: 1.0,
      chase: 0.11,
      fetch: 0.14,
      happy: 0.16,
      dizzy: 0.16,
      startled: 0.24,
      dangle: 0.2,
    },
    frames: {
      idle: [BUN_IDLE_0, BUN_IDLE_1],
      walk: [BUN_HOP_0, BUN_HOP_1],
      sit: [BUN_SIT_0, BUN_IDLE_1],
      sleep: [BUN_SLEEP_0, BUN_SLEEP_1],
      chase: [BUN_HOP_0, BUN_HOP_1],
      fetch: [BUN_HOP_0, BUN_HOP_1],
      happy: [BUN_HAPPY_0, BUN_IDLE_0],
      dizzy: [BUN_DIZZY_0, BUN_DIZZY_1],
      startled: [BUN_STARTLED_0],
      dangle: [BUN_DANGLE_0, BUN_DANGLE_1],
    },
  },
};

export function isIstSleepTime(now: Date = new Date()): boolean {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(now);
    const hour = Number.parseInt(hourStr, 10) % 24;
    return hour >= 23 || hour < 7;
  } catch {
    return false;
  }
}
