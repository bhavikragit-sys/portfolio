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
/*  1. CAT — chibi oversized head, whiskers & diagonal tail (15x12)   */
/* ------------------------------------------------------------------ */
const CAT_IDLE_0: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr......',
  'wwrwbrbwrww....',
  '..rkrbrkr....rr',
  'wwrrrrrrr...rr.',
  '..drrrrrd..rr..',
  '...rwwrr..rr...',
  '...rwwrrrrr....',
  '...rrrrrrd.....',
  '...rr..rr......',
  '...dd..dd......',
];
const CAT_IDLE_1: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr......',
  'wwr..r..rww..rr',
  '..rkrbrkr...rr.',
  'wwrrrrrrr..rr..',
  '..drrrrrd.rr...',
  '...rwwrr.rr....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '...rr..rr......',
  '...dd..dd......',
];
const CAT_STRETCH_0: SpriteFrame = [
  '...............',
  '....rr...rr....',
  '....rkr.rkr....',
  'ww..rrrrrrr..rr',
  '....rwbrbwr.rr.',
  'ww..rrrrrrr.r..',
  '...ddrrrrrrdr..',
  '..rwwrr...rr...',
  '..rr.......rr..',
  '..d.........d..',
  '...............',
  '...............',
];
const CAT_STRETCH_1: SpriteFrame = [
  '...............',
  '....rr...rr....',
  '....rkr.rkr..r.',
  'ww..rrrrrrr..rr',
  '....r.brb.r.rr.',
  'ww..rrrrrrr.r..',
  '...ddrrrrrrdr..',
  '..rwwrr...rr...',
  '..rr......rr...',
  '..d........d...',
  '...............',
  '...............',
];
const CAT_WALK_0: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr....r.',
  'wwrwbrbwrww.rr.',
  '..rkrbrkr..rr..',
  'wwrrrrrrr.rr...',
  '..drrrrrdrr....',
  '...rwwrrrr.....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '..rr..rr..r....',
  '..dd..dd..d....',
];
const CAT_WALK_1: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr......',
  'wwrwbrbwrww..rr',
  '..rkrbrkr...rr.',
  'wwrrrrrrr..rr..',
  '..drrrrrd.rr...',
  '...rwwrr.rr....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '...rr..rr......',
  '...dd..dd......',
];
const CAT_WALK_2: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr...rr.',
  '..rrrrrrr..rr..',
  'wwrwbrbwrwwr...',
  '..rkrbrkr.rr...',
  'wwrrrrrr.rr....',
  '..drrrrrdrr....',
  '...rwwrrrr.....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '...r..r..rr....',
  '...d..d..dd....',
];
const CAT_SIT_0: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr......',
  'wwrwbrbwrww....',
  '..rkrbrkr......',
  'wwrrrrrrr....r.',
  '..drrrrrd...rr.',
  '...rwwrr...rr..',
  '...rwwrrrrrr...',
  '...rwwrrrrd....',
  '...rrrrrrd.....',
  '...dddddd......',
];
const CAT_SIT_1: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr......',
  'wwr.brb.rww....',
  '..rkrbrkr...rr.',
  'wwrrrrrrr..rr..',
  '..drrrrrd.rr...',
  '...rwwrr..rr...',
  '...rwwrrrrr....',
  '...rwwrrrrd....',
  '...rrrrrrd.....',
  '...dddddd......',
];
const CAT_SLEEP_0: SpriteFrame = [
  '...............',
  '...............',
  '...............',
  '...............',
  '...............',
  '...rr...rr.....',
  '..rkr.r.rkr....',
  '..rrrrrrrrrr...',
  '.drbbrbbrrrrd..',
  '.rrwwrrrrrrrd..',
  '..rrrrrrrrrr...',
  '..dddddddddd...',
];
const CAT_SLEEP_1: SpriteFrame = [
  '...............',
  '...............',
  '...............',
  '...............',
  '...............',
  '...............',
  '...rr...rr.....',
  '..rkrrrrrkr....',
  '.drbbrbbrrrrd..',
  '.rrwwrrrrrrrd..',
  '..rrrrrrrrrr...',
  '..dddddddddd...',
];
const CAT_CHASE_0: SpriteFrame = [
  '...............',
  '...rr...rr.....',
  '...rkr.rkr..rr.',
  '.wwrwbrbwrwwr..',
  '...rrrrrrr.r...',
  '.wwrrrrrr.rr...',
  '...rwwrrrrr....',
  '...rrrrrrd.....',
  '..rr..rr..r....',
  '.dd........d...',
  '...............',
  '...............',
];
const CAT_CHASE_1: SpriteFrame = [
  '...............',
  '...rr...rr...r.',
  '...rkr.rkr..rr.',
  '.wwrwbrbwrwwr..',
  '...rrrrrrr.rr..',
  '.wwrrrrrrr.r...',
  '...rwwrrrrr....',
  '...rrrrrrd.....',
  '...rr..rr......',
  '...dd..dd......',
  '...............',
  '...............',
];
const CAT_HAPPY_0: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr...rr.',
  '..rrrrrrr..rr..',
  'wwrkkbkkrwwr...',
  '..rkrbrkr.rr...',
  'wwrrrrrrr.rr...',
  '..drrrrrdrr....',
  '...rwwrrrr.....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '..rr..rr..r....',
  '..dd..dd..d....',
];
const CAT_HAPPY_1: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr..rr..',
  'wwrwwbwwrwwr...',
  '..rkrbrkr.rr...',
  'wwrrrrrrr.r....',
  '..drrrrrdrr....',
  '...rwwrrrr.....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '...rr..rr......',
  '...dd..dd......',
];
const CAT_DIZZY_0: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr....r.',
  'wwrw.b.wrww.rr.',
  '..r.wbw.r..rr..',
  'wwrrrrrrr.rr...',
  '..drrrrrdrr....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '...r.r.r.r.....',
  '..d..d.d..d....',
  '...............',
];
const CAT_DIZZY_1: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr...rr.',
  '..rrrrrrr..rr..',
  'wwr.wbw.rwwr...',
  '..rw.b.wr.rr...',
  'wwrrrrrrr.rr...',
  '..drrrrrdrr....',
  '...rwwrrrr.....',
  '...rrrrrrd.....',
  '...r.r.r.r.....',
  '...d.d.d.d.....',
  '...............',
];
const CAT_STARTLED_0: SpriteFrame = [
  '..rr...rr...rr.',
  '..rkr.rkr...rr.',
  '..rrrrrrr..rr..',
  'wwrwwbwwrwwr...',
  '..rkrbrkr..r...',
  'wwrrrrrrrrrr...',
  '..drrrrrrrd....',
  '..rwwrrrrr.....',
  '..r.r...r.r....',
  '..d.d...d.d....',
  '...............',
  '...............',
];
const CAT_DANGLE_0: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr......',
  'wwrwbrbwrww....',
  '..rkrbrkr......',
  'wwrrrrrrr......',
  '..drrrrrd......',
  '...rwwrr...rr..',
  '...rwwrr..rr...',
  '...r..r..rr....',
  '..r...r..r.....',
  '..d...d..d.....',
];
const CAT_DANGLE_1: SpriteFrame = [
  '..rr...rr......',
  '..rkr.rkr......',
  '..rrrrrrr......',
  'wwr.brb.rww....',
  '..rkrbrkr......',
  'wwrrrrrrr......',
  '..drrrrrd......',
  '...rwwrr..rr...',
  '...rwwrr...rr..',
  '..r...r....r...',
  '...r..r........',
  '...d..d........',
];

/* ------------------------------------------------------------------ */
/*  2. BOT — chunky cube, dark visor cutout, #35f26a pill eyes (12x12)*/
/* ------------------------------------------------------------------ */
const BOT_IDLE_0: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbbgbbgbbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  '.www...www..',
  '.www...www..',
];
const BOT_IDLE_1: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  '.www...www..',
  '.www...www..',
];
const BOT_WALK_0: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbbgbbgbbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  'www.....www.',
  'www.....ddd.',
];
const BOT_WALK_1: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbbgbbgbbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  '.ddd....www.',
  '.ddd...wwww.',
];
const BOT_SLEEP_0: SpriteFrame = [
  '............',
  '...wwwwww...',
  '..dddddddd..',
  '.dddddddddd.',
  '.dbbbbbbbbd.',
  '.dbbbbbbbbd.',
  '.dbggbbggbd.',
  '.dbbbbbbbbd.',
  '.dddddddddd.',
  '..dddddddd..',
  '.www...www..',
  '.ddd...ddd..',
];
const BOT_SLEEP_1: SpriteFrame = [
  '............',
  '...wwwwww...',
  '..dddddddd..',
  '.dddddddddd.',
  '.dbbbbbbbbd.',
  '.dbbbbbbbbd.',
  '.db--bb--bd.',
  '.dbbbbbbbbd.',
  '.dddddddddd.',
  '..dddddddd..',
  '.www...www..',
  '.ddd...ddd..',
];
const BOT_HAPPY_0: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbgbgbgbgr.',
  '.rbbbbbbbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  'www.....www.',
  'www.....www.',
];
const BOT_HAPPY_1: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbwbbwbbr.',
  '.rbwbwbwbwr.',
  '.rbbbbbbbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  '.www...www..',
  '.www...www..',
];
const BOT_DIZZY_0: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbgbbrbbr..',
  '.rbbgrrbgr..',
  '.rbgbbrbbr..',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  'ddd.....www.',
  'ddd.....ddd.',
];
const BOT_DIZZY_1: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbrbbgbg..',
  '.rbrrbbgbr..',
  '.rbbrbbgbg..',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  '.www....ddd.',
  '.ddd...wwww.',
];
const BOT_STARTLED_0: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbgwbbwgbr.',
  '.rbgwbbwgbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  'www.....www.',
  'ddd.....ddd.',
];
const BOT_DANGLE_0: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  '..ww...ww...',
  '..ww...ww...',
];
const BOT_DANGLE_1: SpriteFrame = [
  '...wwwwww...',
  '..rrrrrrrr..',
  '.rrrrrrrrrr.',
  '.rbbbbbbbbr.',
  '.rbbbbbbbbr.',
  '.rbbgbbgbbr.',
  '.rbbbbbbbbr.',
  '.rbbbbbbbbr.',
  '.drrrrrrrrd.',
  '..dddddddd..',
  '.ww.....ww..',
  '.ww.....ww..',
];

/* ------------------------------------------------------------------ */
/*  3. BUN — tapered angled ears, belly/cheeks & cotton-tail (14x13)  */
/* ------------------------------------------------------------------ */
const BUN_IDLE_0: SpriteFrame = [
  '..rrr..rrr....',
  '..rkr..rkr....',
  '..rkr..rkr....',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrrwbbwrrr...',
  '.rrkrbrkrkr...',
  '.rrrrrrrrrr...',
  '..rrrwwrrrr...',
  '.wrrwwwwrrw...',
  '.wwrrrrrrrw...',
  '..rrrrrrrrr...',
  '...dd...dd....',
];
const BUN_IDLE_1: SpriteFrame = [
  '.rrr....rrr...',
  '..rkr..rkr....',
  '..rkr..rkr....',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrrwbbwrrr...',
  '.rrkrbrkrkr...',
  '.rrrrrrrrrr...',
  '..rrrwwrrrr...',
  '.wrrwwwwrrw...',
  '.wwrrrrrrrw...',
  '..rrrrrrrrr...',
  '...dd...dd....',
];
const BUN_HOP_0: SpriteFrame = [
  '.rrr....rrr...',
  '..rkr..rkr....',
  '...rk..kr.....',
  '..rrrrrrrr....',
  '.rrrwbbwrrr...',
  '.rrkrbrkrkr...',
  '.rrrrrrrrrr...',
  'wwrrwwwwrrr...',
  'wwrrrrrrrrr...',
  '..rr....rr....',
  '.dd......dd...',
  '..............',
  '..............',
];
const BUN_HOP_1: SpriteFrame = [
  '..............',
  '..rrr..rrr....',
  '..rkr..rkr....',
  '..rrrrrrrrr...',
  '.rrrwbbwrrr...',
  '.rrkrbrkrkr...',
  '.rrrrrrrrrr...',
  'wwrrrwwrrrr...',
  'wwrrwwwwrrr...',
  '..rrrrrrrrr...',
  '...dd...dd....',
  '..............',
  '..............',
];
const BUN_SIT_0: SpriteFrame = [
  '..rr...rr.....',
  '..rkr.rkr.....',
  '..rkr.rkr.....',
  '...rr.rr......',
  '..rrrrrrrr....',
  '.rrrwbbwrrr...',
  '.rrkrbrkrkr...',
  '.rrrrrrrrrr...',
  '.wrrrwwrrrr...',
  'wwrrwwwwrrr...',
  'wwrrrrrrrrr...',
  '..ddddddddd...',
  '..............',
];
const BUN_SLEEP_0: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..rrr...rrr...',
  '.rkrrrrrrkr...',
  '.rrrbbrbbrr...',
  'wwrrrwwrrrr...',
  'wwrrrrrrrrr...',
  '..ddddddddd...',
  '..............',
  '..............',
];
const BUN_SLEEP_1: SpriteFrame = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..rrr...rrr...',
  '.rkrrrrrrkr...',
  'wwrrbbrbbrr...',
  'wwrrwwwwrrr...',
  '..ddddddddd...',
  '..............',
  '..............',
];
const BUN_HAPPY_0: SpriteFrame = [
  '.rrr....rrr...',
  '..rkr..rkr....',
  '..rkr..rkr....',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrrkkbkrrr...',
  '.rrkrbrkrkr...',
  '.rrrrrrrrrr...',
  'wwrrwwwwrrr...',
  'wwrrrrrrrrr...',
  '..rr....rr....',
  '.dd......dd...',
  '..............',
];
const BUN_DIZZY_0: SpriteFrame = [
  '.rrr....rrr...',
  '..rkr..rkr....',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrrw.bwrrr...',
  '.rrk.b.krkr...',
  '.rrrrrrrrrr...',
  '.wrrwwwwrrw...',
  '..rrrrrrrrr...',
  '..rr....rr....',
  '.dd......dd...',
  '..............',
  '..............',
];
const BUN_DIZZY_1: SpriteFrame = [
  '..rrr..rrr....',
  '.rkr....rkr...',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrr.wbwrrr...',
  '.rrkw.wkrkr...',
  '.rrrrrrrrrr...',
  '.wrrwwwwrrw...',
  '..rrrrrrrrr...',
  '...rr..rr.....',
  '...dd..dd.....',
  '..............',
  '..............',
];
const BUN_STARTLED_0: SpriteFrame = [
  '.rrr....rrr...',
  '.rkr....rkr...',
  '..rkr..rkr....',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrrwwwrrwr...',
  '.rrkrbrkrkr...',
  '.rrrrrrrrrr...',
  'wwrrwwwwrrr...',
  '.rrrrrrrrrr...',
  '..r.r..r.r....',
  '.d..d..d..d...',
  '..............',
];
const BUN_DANGLE_0: SpriteFrame = [
  '..rrr..rrr....',
  '..rkr..rkr....',
  '..rkr..rkr....',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrrwbbwrrr...',
  '.rrkrbrkrkr...',
  '.wrrrrrrrr....',
  '..rrwwwwrr....',
  '..rrrrrrrr....',
  '..rr....rr....',
  '..dd....dd....',
  '..............',
];
const BUN_DANGLE_1: SpriteFrame = [
  '..rrr..rrr....',
  '..rkr..rkr....',
  '..rkr..rkr....',
  '...rr..rr.....',
  '..rrrrrrrr....',
  '.rrr.bb.rrr...',
  '.rrkrbrkrkr...',
  '.wrrrrrrrr....',
  '..rrwwwwrr....',
  '..rrrrrrrr....',
  '...rr..rr.....',
  '...dd..dd.....',
  '..............',
];

export const PETS: Record<PetId, PetDefinition> = {
  cat: {
    id: 'cat',
    label: 'CAT',
    title: 'Cat',
    width: 15,
    height: 12,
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
      walk: [CAT_WALK_0, CAT_WALK_1, CAT_WALK_2],
      sit: [CAT_SIT_0, CAT_SIT_1],
      sleep: [CAT_SLEEP_0, CAT_SLEEP_1],
      chase: [CAT_CHASE_0, CAT_CHASE_1],
      fetch: [CAT_WALK_0, CAT_WALK_1, CAT_WALK_2],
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
    width: 14,
    height: 13,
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
