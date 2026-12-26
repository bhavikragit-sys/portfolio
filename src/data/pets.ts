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
 * Each frame is an array of equal-length strings drawn on the dot grid:
 *   . = transparent (shows the page drafting grid directly underneath)
 *   r = primary red (#ff2b24)
 *   d = deep crimson shade (#a81a15)
 *   k = soft coral highlight (#ff6e68)
 *   w = bright ink pixel (#ece9e1)
 *   g = soft green LED (#35f26a) — used sparingly on BOT status/scan eyes
 */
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
  hopWalk?: boolean; // bunny hops while walking/chasing
  ballReaction: BallReaction;
  sleepBlink?: boolean; // robot blinks standby LED when powered down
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
/*  1. CAT — sharp ears, animated curling tail, groom & dangle (12x9) */
/* ------------------------------------------------------------------ */
const CAT_IDLE_0: SpriteFrame = [
  '.......r..r.',
  '.......rrrr.',
  '.r.....rwwr.',
  '..r....rrrr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '...r.r..r...',
  '...d.d..d...',
];
const CAT_IDLE_1: SpriteFrame = [
  '.......r..r.',
  'r......rrrr.',
  '.r.....r..r.',
  '..r....rrrr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '...r.r..r...',
  '...d.d..d...',
];
const CAT_STRETCH_0: SpriteFrame = [
  '........r..r',
  '........rrrr',
  'r.......rwwr',
  '.r...dddrrrr',
  '..rrrrrrr...',
  '...r....r...',
  '...r....r...',
  '...d....d...',
  '............',
];
const CAT_STRETCH_1: SpriteFrame = [
  '........r..r',
  '.r......rrrr',
  '..r.....rkk.',
  '..r..dddrrrr',
  '..rrrrrrr...',
  '...r...r....',
  '...r...r....',
  '...d...d....',
  '............',
];
const CAT_WALK_0: SpriteFrame = [
  '.......r..r.',
  '.r.....rrrr.',
  '..r....rwwr.',
  '..r....rrrr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '..r..r.r..r.',
  '..d..d.d..d.',
];
const CAT_WALK_1: SpriteFrame = [
  '.......r..r.',
  '..r....rrrr.',
  '..r....rwwr.',
  '..r....rrrr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '...r.r..r...',
  '...d.d..d...',
];
const CAT_WALK_2: SpriteFrame = [
  'r......r..r.',
  '.r.....rrrr.',
  '..r....rwwr.',
  '..r....rrrr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '..r..r.r..r.',
  'd....d..d..d',
];
const CAT_SIT_0: SpriteFrame = [
  '.....r..r...',
  '.....rrrr...',
  '.....rwwr...',
  '.....rrrr...',
  '....drrrr...',
  '...rrrrrr...',
  '..drrrrrr...',
  '.rrrrrrrr...',
  '.dddddddd...',
];
const CAT_SIT_1: SpriteFrame = [
  '.....r..r...',
  '.....rrrr...',
  '.....r.wr...',
  '.....rrrr...',
  '....drrrr...',
  '...rrrrrr...',
  '..drrrrrr...',
  'rrrrrrrrr...',
  '.dddddddd...',
];
const CAT_SLEEP_0: SpriteFrame = [
  '............',
  '............',
  '............',
  '....r..r....',
  '...rrrrrr...',
  '..drdrrdrd..',
  '.rrrrrrrrrr.',
  '.rrrrrrrrrr.',
  '..dddddddd..',
];
const CAT_SLEEP_1: SpriteFrame = [
  '............',
  '............',
  '............',
  '............',
  '...r..r.....',
  '..drdrrdrd..',
  '.rrrrrrrrrr.',
  '.rrrrrrrrrr.',
  '..dddddddd..',
];
const CAT_CHASE_0: SpriteFrame = [
  '........r..r',
  '........rrrr',
  'rr......rwwr',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '..rrrrrrrr..',
  '.r..r...r.r.',
  'd..........d',
  '............',
];
const CAT_CHASE_1: SpriteFrame = [
  '........r..r',
  '.r......rrrr',
  '..r.....rwwr',
  '...r..drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '..r.r..r.r..',
  '..d.d..d.d..',
  '............',
];
const CAT_HAPPY_0: SpriteFrame = [
  'r......r..r.',
  '.r.....rrrr.',
  '..r....rkkr.',
  '..r....rrrr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '..r..r..r.r.',
  '..d..d..d.d.',
];
const CAT_HAPPY_1: SpriteFrame = [
  '.r.....r..r.',
  '..r....rrrr.',
  '..r....rwwr.',
  '..r....rrrr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...rrrrrrr..',
  '...r.r..r...',
  '...d.d..d...',
];
const CAT_DIZZY_0: SpriteFrame = [
  '.......r..r.',
  'r......rrrr.',
  '.r.....rw.r.',
  '..r....r.wr.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...r.r..r...',
  '..d...d..d..',
  '............',
];
const CAT_DIZZY_1: SpriteFrame = [
  '.......r..r.',
  '.r.....rrrr.',
  '..r....r.wr.',
  '..r....rw.r.',
  '..r...drrrr.',
  '..rrrrrrrr..',
  '...r.r..r...',
  '...d..d.d...',
  '............',
];
const CAT_STARTLED_0: SpriteFrame = [
  '.r.....r..r.',
  '.r....rrrrrr',
  '..r...rwwwwr',
  '..r..rrrrrrr',
  '..rrrrrrrr..',
  '..r..r..r...',
  '..r..r..r...',
  '.d...d..d...',
  '............',
];
const CAT_DANGLE_0: SpriteFrame = [
  '....r..r....',
  '....rrrr....',
  '....rwwr....',
  '....rrrr....',
  '...drrrrd...',
  '...rrrrrr...',
  '...r.rr.r...',
  '..r..rr..r..',
  '..d..dd..d..',
];
const CAT_DANGLE_1: SpriteFrame = [
  '....r..r....',
  '....rrrr....',
  '....r.wr....',
  '....rrrr....',
  '...drrrrd...',
  '...rrrrrr...',
  '..r..rr..r..',
  '...r.rr.r...',
  '...d.dd.d...',
];

/* ------------------------------------------------------------------ */
/*  2. BOT — antenna + expressive eye matrix (••, ^^, xx, --) (10x9)  */
/* ------------------------------------------------------------------ */
const BOT_IDLE_0: SpriteFrame = [
  '....w.....',
  '....r.....',
  '..rrrrrr..',
  '..r.w.wr..',
  '..r....r..',
  '.drrrrrrd.',
  '..r.gg.r..',
  '..rr..rr..',
  '..dd..dd..',
];
const BOT_IDLE_1: SpriteFrame = [
  '....g.....',
  '....r.....',
  '..rrrrrr..',
  '..r.w.wr..',
  '..r....r..',
  '.drrrrrrd.',
  '..r....r..',
  '..rr..rr..',
  '..dd..dd..',
];
const BOT_ROLL_0: SpriteFrame = [
  '....w.....',
  '....r.....',
  '..rrrrrr..',
  '..r.w.wr..',
  '..r....r..',
  '.drrrrrrd.',
  '..drrrrd..',
  '..w.dd.w..',
  '..dd..dd..',
];
const BOT_ROLL_1: SpriteFrame = [
  '....r.....',
  '....r.....',
  '..rrrrrr..',
  '..r.w.wr..',
  '..r....r..',
  '.drrrrrrd.',
  '..drrrrd..',
  '..d.ww.d..',
  '..dd..dd..',
];
const BOT_SLEEP_0: SpriteFrame = [
  '..........',
  '....r.....',
  '..dddddd..',
  '..d----d..',
  '..d....d..',
  '..dddddd..',
  '..d.r..d..',
  '..dd..dd..',
  '..........',
];
const BOT_SLEEP_1: SpriteFrame = [
  '..........',
  '....d.....',
  '..dddddd..',
  '..d----d..',
  '..d....d..',
  '..dddddd..',
  '..d....d..',
  '..dd..dd..',
  '..........',
];
const BOT_HAPPY_0: SpriteFrame = [
  '...kwk....',
  '....r.....',
  '..rrrrrr..',
  '..rk..kr..',
  '.r.w..w.r.',
  'drrrrrrrrd',
  '..r.gg.r..',
  '..rr..rr..',
  '..dd..dd..',
];
const BOT_HAPPY_1: SpriteFrame = [
  '....g.....',
  '....r.....',
  '..rrrrrr..',
  '..rw..wr..',
  '..rk..kr..',
  '.drrrrrrd.',
  '..r.ww.r..',
  '..rr..rr..',
  '..dd..dd..',
];
const BOT_DIZZY_0: SpriteFrame = [
  '....w.....',
  '....r.....',
  '..rrrrrr..',
  '.r.w..kr..',
  '..r.k.wr..',
  '.drrrrrrd.',
  '..d.r..d..',
  '.d......d.',
  '..........',
];
const BOT_DIZZY_1: SpriteFrame = [
  '....k.....',
  '....r.....',
  '..rrrrrr..',
  '..r.k.wr..',
  '.r.w..kr..',
  '.drrrrrrd.',
  '..d..r.d..',
  '..d....d..',
  '..........',
];
const BOT_STARTLED_0: SpriteFrame = [
  '....w.....',
  '...krk....',
  '..rrrrrr..',
  '..rg..gr..',
  '..r.ww.r..',
  '.drrrrrrd.',
  '..r.rr.r..',
  '.d..dd..d.',
  '..........',
];
const BOT_DANGLE_0: SpriteFrame = [
  '....w.....',
  '....r.....',
  '..rrrrrr..',
  '..rw..wr..',
  '..r.kk.r..',
  '.drrrrrrd.',
  '..r.rr.r..',
  '.r......r.',
  '.d......d.',
];
const BOT_DANGLE_1: SpriteFrame = [
  '....g.....',
  '....r.....',
  '..rrrrrr..',
  '..r.ww.r..',
  '..r....r..',
  '.drrrrrrd.',
  '..r.rr.r..',
  '..r....r..',
  '..d....d..',
];

/* ------------------------------------------------------------------ */
/*  3. BUNNY — alternating ear tilt & hop squash/stretch (10x10)      */
/* ------------------------------------------------------------------ */
const BUN_IDLE_0: SpriteFrame = [
  '....r..r..',
  '....r..r..',
  '....r..r..',
  '....rrrr..',
  '...rrwwrr.',
  '...rrrrrr.',
  '.w.drrrr..',
  '.rrrrrrrr.',
  '..rrrrrr..',
  '..dd..dd..',
];
const BUN_IDLE_1: SpriteFrame = [
  '...r...r..',
  '....r..r..',
  '....r..r..',
  '....rrrr..',
  '...rr..rr.',
  '...rrrrrr.',
  '.w.drrrr..',
  '.rrrrrrrr.',
  '..rrrrrr..',
  '..dd..dd..',
];
const BUN_HOP_0: SpriteFrame = [
  '.....r..r.',
  '....r..r..',
  '....rrrr..',
  '...rrwwrr.',
  '...rrrrrr.',
  '.w.drrrr..',
  '.rrrrrrrr.',
  '.r.rrrr.r.',
  'd........d',
  '..........',
];
const BUN_HOP_1: SpriteFrame = [
  '..........',
  '....r..r..',
  '...r...r..',
  '...rrrrrr.',
  '..rrwwrrr.',
  '.w.rrrrrr.',
  '.rrrrrrrr.',
  '.rrrrrrrr.',
  '..dd..dd..',
  '..........',
];
const BUN_SIT_0: SpriteFrame = [
  '....r.r...',
  '....r.r...',
  '...rr.rr..',
  '...rrrrrr.',
  '...rwwrrr.',
  '..drrrrrr.',
  '.wrrrrrrr.',
  '.rrrrrrrr.',
  '..dddddd..',
  '..........',
];
const BUN_SLEEP_0: SpriteFrame = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..rr..rr..',
  '.rrrrrrdd.',
  '.wrdrdrrr.',
  '.rrrrrrrr.',
  '..dddddd..',
  '..........',
];
const BUN_SLEEP_1: SpriteFrame = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..rr..rr..',
  '.wrdrdrrr.',
  '.rrrrrrrr.',
  '..dddddd..',
  '..........',
];
const BUN_HAPPY_0: SpriteFrame = [
  '...r...r..',
  '...r...r..',
  '....r.r...',
  '...rrrrr..',
  '..rrkkrr..',
  '.w.rrrrr..',
  '..rrrrrr..',
  '.r..rr..r.',
  'd........d',
  '..........',
];
const BUN_DIZZY_0: SpriteFrame = [
  '...r...r..',
  '....r.r...',
  '....rrrr..',
  '...rw.kr..',
  '...r.kwr..',
  '.w.drrrr..',
  '.rrrrrrrr.',
  '..r.rr.r..',
  '.d..dd..d.',
  '..........',
];
const BUN_DIZZY_1: SpriteFrame = [
  '....r..r..',
  '...r...r..',
  '....rrrr..',
  '...rk.wr..',
  '...r.wkr..',
  '.w.drrrr..',
  '.rrrrrrrr.',
  '..r.rr.r..',
  '..d.dd.d..',
  '..........',
];
const BUN_STARTLED_0: SpriteFrame = [
  '...r...r..',
  '...r...r..',
  '...r...r..',
  '...rrrrr..',
  '..rrwwwrr.',
  '.w.rrrrrr.',
  '.rrrrrrrr.',
  '.r.r..r.r.',
  'd..d..d..d',
  '..........',
];
const BUN_DANGLE_0: SpriteFrame = [
  '...r..r...',
  '...r..r...',
  '...r..r...',
  '...rrrr...',
  '..rrwwrr..',
  '..drrrrd..',
  '.w.rrrr...',
  '...r..r...',
  '..r....r..',
  '..d....d..',
];
const BUN_DANGLE_1: SpriteFrame = [
  '...r..r...',
  '...r..r...',
  '...r..r...',
  '...rrrr...',
  '..rr.wrr..',
  '..drrrrd..',
  '.w.rrrr...',
  '..r....r..',
  '...r..r...',
  '...d..d...',
];

export const PETS: Record<PetId, PetDefinition> = {
  cat: {
    id: 'cat',
    label: 'CAT',
    title: 'Cat',
    width: 12,
    height: 9,
    walkSpeed: 4.5,
    chaseSpeed: 12.5,
    ballReaction: 'bat',
    frameInterval: {
      idle: 0.62,
      walk: 0.15,
      sit: 0.85,
      sleep: 0.95,
      chase: 0.095,
      fetch: 0.14,
      happy: 0.15,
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
    width: 10,
    height: 9,
    walkSpeed: 4.2,
    chaseSpeed: 10.5,
    ballReaction: 'scan',
    sleepBlink: true,
    frameInterval: {
      idle: 0.65,
      walk: 0.14,
      sit: 0.85,
      sleep: 0.72,
      chase: 0.1,
      fetch: 0.14,
      happy: 0.16,
      dizzy: 0.14,
      startled: 0.2,
      dangle: 0.22,
    },
    frames: {
      idle: [BOT_IDLE_0, BOT_IDLE_1],
      walk: [BOT_ROLL_0, BOT_ROLL_1],
      sit: [BOT_IDLE_0, BOT_IDLE_1],
      sleep: [BOT_SLEEP_0, BOT_SLEEP_1],
      chase: [BOT_ROLL_0, BOT_ROLL_1],
      fetch: [BOT_ROLL_0, BOT_ROLL_1],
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
    width: 10,
    height: 10,
    walkSpeed: 5.0,
    chaseSpeed: 13.0,
    hopWalk: true,
    ballReaction: 'nudge',
    frameInterval: {
      idle: 0.62,
      walk: 0.17,
      sit: 0.9,
      sleep: 1.0,
      chase: 0.1,
      fetch: 0.14,
      happy: 0.15,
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
