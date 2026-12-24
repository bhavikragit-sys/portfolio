export type PetId = 'cat' | 'bot' | 'bun' | 'hrs';

export type PetState =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'sleep'
  | 'chase'
  | 'fetch'
  | 'happy'
  | 'dizzy';

/**
 * Each frame is an array of equal-length strings drawn on the 32x24 dot grid:
 *   . = transparent (shows the page drafting grid directly underneath)
 *   r = primary red (#ff2b24)
 *   d = deep crimson shade (#a81a15)
 *   k = soft coral highlight (#ff6e68)
 *   w = bright ink pixel (#ece9e1)
 */
export type SpriteFrame = readonly string[];

export type BallReaction = 'bat' | 'scan' | 'nudge' | 'kick';

export interface PetDefinition {
  id: PetId;
  label: string;
  title: string;
  width: number;
  height: number;
  walkSpeed: number; // grid cells per second
  chaseSpeed: number; // grid cells per second
  hopWalk?: boolean; // bunny hops while walking/chasing
  gallopChase?: boolean; // horse gallops while chasing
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
  };
}

export const PET_TABS: readonly { id: PetId; label: string; title: string }[] = [
  { id: 'cat', label: 'CAT', title: 'Cat' },
  { id: 'bot', label: 'BOT', title: 'Robot' },
  { id: 'bun', label: 'BUN', title: 'Bunny' },
  { id: 'hrs', label: 'HRS', title: 'Horse' },
];

/* ------------------------------------------------------------------ */
/*  1. CAT — stretches, bats the ball, curls up to sleep (11x8)        */
/* ------------------------------------------------------------------ */
const CAT_IDLE_0: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rwwr.',
  '.r....rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '...r.r..r..',
  '...d.d..d..',
];
const CAT_IDLE_1: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......r..r.',
  'r.....rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '...r.r..r..',
  '...d.d..d..',
];
const CAT_STRETCH_0: SpriteFrame = [
  '..r........',
  '..r........',
  '..rr.......',
  '..rrrr..r.r',
  '...rrrrrrr.',
  '....drrrrw.',
  '....r...rr.',
  '....d....r.',
];
const CAT_STRETCH_1: SpriteFrame = [
  '.r.........',
  '.r.........',
  '..rr.......',
  '..rrrr..r.r',
  '...rrrrrrr.',
  '....drrrr..',
  '...r....rr.',
  '...d.....r.',
];
const CAT_WALK_0: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rwwr.',
  'r.....rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '..r..r..r..',
  '.d...d...d.',
];
const CAT_WALK_1: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rwwr.',
  '.r....rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '...r.r.r...',
  '...d...d...',
];
const CAT_WALK_2: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rwwr.',
  '..r...rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '...r..r.r..',
  '..d...d..d.',
];
const CAT_WALK_3: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rwwr.',
  '.r....rrrr.',
  '..r..drrrr.',
  '..rrrrrrrr.',
  '..r.r..r...',
  '..d....d...',
];
const CAT_SIT_0: SpriteFrame = [
  '.....r..r..',
  '.....rrrr..',
  '.....rwwr..',
  '.....rrrr..',
  '...rrrrrr..',
  '..rrrrrrr..',
  '.r.r..rr...',
  '..d...dd...',
];
const CAT_SIT_1: SpriteFrame = [
  '.....r..r..',
  '.....rrrr..',
  '.....r..r..',
  '.....rrrr..',
  '...rrrrrr..',
  '..rrrrrrr..',
  '.r.r..rr...',
  '..d...dd...',
];
const CAT_SLEEP_0: SpriteFrame = [
  '...........',
  '...........',
  '...........',
  '....r..r...',
  '...rrrrrr..',
  '..rrdrrrkr.',
  '.rrrrrrrrr.',
  '..ddddddd..',
];
const CAT_SLEEP_1: SpriteFrame = [
  '...........',
  '...........',
  '...........',
  '....r..r...',
  '...rrrrrr..',
  '..rrdrrrrr.',
  '.rrrrrrrrr.',
  '..ddddddd..',
];
const CAT_CHASE_0: SpriteFrame = [
  '.......r..r',
  '.......rrrr',
  '.......rwwr',
  'rr...drrrr.',
  '..rrrrrrrr.',
  '.r..r...r..',
  'd........d.',
  '...........',
];
const CAT_CHASE_1: SpriteFrame = [
  '.......r..r',
  '.......rrrr',
  '.......rwwr',
  '.rr..drrrr.',
  '..rrrrrrrr.',
  '...r.r.r...',
  '...d...d...',
  '...........',
];
const CAT_HAPPY_0: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rkrk.',
  '.r....rrrr.',
  '..r..drrrr.',
  '...rrrrrrr.',
  '...r..r.r..',
  '..d........',
];
const CAT_HAPPY_1: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rwwr.',
  'r.....rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '..r.r...r..',
  '........d..',
];
const CAT_DIZZY_0: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......rw.r.',
  '.r....rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '...r.r.r...',
  '..d..d..d..',
];
const CAT_DIZZY_1: SpriteFrame = [
  '......r..r.',
  '......rrrr.',
  '......r.wr.',
  '..r...rrrr.',
  '.r...drrrr.',
  '..rrrrrrrr.',
  '..r..r..r..',
  '...d.d.d...',
];

/* ------------------------------------------------------------------ */
/*  2. ROBOT — rolls, scans ball, powers down with blinking LED (9x8)  */
/* ------------------------------------------------------------------ */
const BOT_IDLE_0: SpriteFrame = [
  '....w....',
  '....r....',
  '..rrrrr..',
  '..rwkwr..',
  '..rrrrr..',
  '.drrrrrd.',
  '..r...r..',
  '..dd.dd..',
];
const BOT_IDLE_1: SpriteFrame = [
  '....k....',
  '....r....',
  '..rrrrr..',
  '..r.w.r..',
  '..rrrrr..',
  '.drrrrrd.',
  '..r...r..',
  '..dd.dd..',
];
const BOT_ROLL_0: SpriteFrame = [
  '....w....',
  '....r....',
  '..rrrrr..',
  '..rw.wr..',
  '..rrrrr..',
  '.drrrrrd.',
  '..drrrd..',
  '..w.d.w..',
];
const BOT_ROLL_1: SpriteFrame = [
  '....r....',
  '....r....',
  '..rrrrr..',
  '..r.wwr..',
  '..rrrrr..',
  '.drrrrrd.',
  '..drrrd..',
  '..d.w.d..',
];
const BOT_SLEEP_0: SpriteFrame = [
  '.........',
  '.........',
  '....r....',
  '..ddddd..',
  '..d.d.d..',
  '..ddddd..',
  '..d...d..',
  '..dd.dd..',
];
const BOT_SLEEP_1: SpriteFrame = [
  '.........',
  '.........',
  '....d....',
  '..ddddd..',
  '..d.d.d..',
  '..ddddd..',
  '..d...d..',
  '..dd.dd..',
];
const BOT_HAPPY_0: SpriteFrame = [
  '....w....',
  '...krk...',
  '..rrrrr..',
  '..rwwwr..',
  '..rrrrr..',
  'rdrrrrrdr',
  '..r...r..',
  '..dd.dd..',
];
const BOT_HAPPY_1: SpriteFrame = [
  '....k....',
  '....r....',
  '..rrrrr..',
  '..rk.kr..',
  '..rrrrr..',
  '.drrrrrd.',
  '..r...r..',
  '..dd.dd..',
];
const BOT_DIZZY_0: SpriteFrame = [
  '....w....',
  '....r....',
  '..rrrrr..',
  '..rw.kr..',
  '..rrrrr..',
  '.drrrrrd.',
  '..d...d..',
  '.d.....d.',
];
const BOT_DIZZY_1: SpriteFrame = [
  '....k....',
  '....r....',
  '..rrrrr..',
  '..rk.wr..',
  '..rrrrr..',
  '.drrrrrd.',
  '..d...d..',
  '..d...d..',
];

/* ------------------------------------------------------------------ */
/*  3. BUNNY — hops, nudges ball, ears flop when asleep (9x9)          */
/* ------------------------------------------------------------------ */
const BUN_IDLE_0: SpriteFrame = [
  '....r.r..',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....rwwr.',
  '..drrrrr.',
  '.wrrrrrr.',
  '..rrrrr..',
  '..d..dd..',
];
const BUN_IDLE_1: SpriteFrame = [
  '....r.r..',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....r..r.',
  '..drrrrr.',
  '.wrrrrrr.',
  '..rrrrr..',
  '..d..dd..',
];
const BUN_HOP_0: SpriteFrame = [
  '....r.r..',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....rwwr.',
  '.drrrrrr.',
  'wrrrrr...',
  '.r....r..',
  'd......d.',
];
const BUN_HOP_1: SpriteFrame = [
  '.....r.r.',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....rwwr.',
  '..drrrrr.',
  '.wrrrrrr.',
  '..r..r...',
  '..d...d..',
];
const BUN_SIT_0: SpriteFrame = [
  '....r.r..',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....rwwr.',
  '...rrrrr.',
  '.wrrrrrr.',
  '..rrrrrr.',
  '..dddddd.',
];
const BUN_SLEEP_0: SpriteFrame = [
  '.........',
  '.........',
  '.........',
  '.........',
  '..rr.rr..',
  '..drrrrr.',
  '.wrrrrkr.',
  '.rrrrrrr.',
  '..dddddd.',
];
const BUN_SLEEP_1: SpriteFrame = [
  '.........',
  '.........',
  '.........',
  '.........',
  '..rr.rr..',
  '..drrrrr.',
  '.wrrrrrr.',
  '.rrrrrrr.',
  '..dddddd.',
];
const BUN_HAPPY_0: SpriteFrame = [
  '...r...r.',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....rkkr.',
  '..drrrrr.',
  '.wrrrrrr.',
  '..r...r..',
  '..d...d..',
];
const BUN_DIZZY_0: SpriteFrame = [
  '...r..r..',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....rw.r.',
  '..drrrrr.',
  '.wrrrrrr.',
  '..rrrrr..',
  '..d..dd..',
];
const BUN_DIZZY_1: SpriteFrame = [
  '....r..r.',
  '....r.r..',
  '....r.r..',
  '....rrrr.',
  '....r.wr.',
  '..drrrrr.',
  '.wrrrrrr.',
  '..rrrrr..',
  '..d..dd..',
];

/* ------------------------------------------------------------------ */
/*  4. HORSE — trots & gallops, kicks ball, dozes standing (12x9)      */
/* ------------------------------------------------------------------ */
const HRS_IDLE_0: SpriteFrame = [
  '........r...',
  '.......rrr..',
  '.......rwrr.',
  '......krrrr.',
  '.d...drr..r.',
  'drrrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '..d.d..d.d..',
];
const HRS_IDLE_1: SpriteFrame = [
  '........r...',
  '.......rrr..',
  '.......r.rr.',
  '......krrrr.',
  '.d...drr..r.',
  '.rrrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '..d.d..d.d..',
];
const HRS_TROT_0: SpriteFrame = [
  '........r...',
  '.......rrr..',
  '.......rwrr.',
  '......krrrr.',
  '.d...drr..r.',
  'drrrrrrrrr..',
  '..rrrrrrrr..',
  '.r..r..r..r.',
  'd...d..d...d',
];
const HRS_TROT_1: SpriteFrame = [
  '........r...',
  '.......rrr..',
  '.......rwrr.',
  '......krrrr.',
  '.d...drr..r.',
  '.rrrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '...d.d.d..d.',
];
const HRS_GALLOP_0: SpriteFrame = [
  '.........r..',
  '........rrr.',
  '........rwrr',
  '.......krrrr',
  'dd...drr..r.',
  '..rrrrrrrr..',
  '..rrrrrrrr..',
  '.r..r...r.r.',
  'd..........d',
];
const HRS_GALLOP_1: SpriteFrame = [
  '.........r..',
  '........rrr.',
  '........rwrr',
  '.......krrrr',
  '.dd..drr..r.',
  '..rrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '.....d.d....',
];
// Dozes standing with slightly lowered head
const HRS_SLEEP_0: SpriteFrame = [
  '............',
  '........r...',
  '.......rrr..',
  '......drrkr.',
  '.d...drr..r.',
  '.drrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '..d.d..d.d..',
];
const HRS_SLEEP_1: SpriteFrame = [
  '............',
  '........r...',
  '.......rrr..',
  '......drrrr.',
  '.d...drr..r.',
  '.drrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '..d.d..d.d..',
];
const HRS_HAPPY_0: SpriteFrame = [
  '........r...',
  '.......rrr..',
  '.......rkrr.',
  '......krrrr.',
  '.d...drr..r.',
  'drrrrrrrrr..',
  '..rrrrrrrr..',
  '.r..r...rr..',
  'd.........d.',
];
const HRS_DIZZY_0: SpriteFrame = [
  '........r...',
  '.......rrr..',
  '.......rw.r.',
  '......krrrr.',
  '.d...drr..r.',
  'drrrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '.d..d..d..d.',
];
const HRS_DIZZY_1: SpriteFrame = [
  '........r...',
  '.......rrr..',
  '.......r.wr.',
  '......krrrr.',
  '.d...drr..r.',
  '.rrrrrrrrr..',
  '..rrrrrrrr..',
  '..r.r..r.r..',
  '..d.d..d.d..',
];

export const PETS: Record<PetId, PetDefinition> = {
  cat: {
    id: 'cat',
    label: 'CAT',
    title: 'Cat',
    width: 11,
    height: 8,
    walkSpeed: 4.5,
    chaseSpeed: 12.5,
    ballReaction: 'bat',
    frameInterval: {
      idle: 0.65,
      walk: 0.16,
      sit: 0.9,
      sleep: 0.95,
      chase: 0.1,
      fetch: 0.14,
      happy: 0.16,
      dizzy: 0.18,
    },
    frames: {
      idle: [CAT_IDLE_0, CAT_IDLE_1],
      stretch: [CAT_STRETCH_0, CAT_STRETCH_1],
      walk: [CAT_WALK_0, CAT_WALK_1, CAT_WALK_2, CAT_WALK_3],
      sit: [CAT_SIT_0, CAT_SIT_1],
      sleep: [CAT_SLEEP_0, CAT_SLEEP_1],
      chase: [CAT_CHASE_0, CAT_CHASE_1],
      fetch: [CAT_WALK_0, CAT_WALK_1, CAT_WALK_2, CAT_WALK_3],
      happy: [CAT_HAPPY_0, CAT_HAPPY_1],
      dizzy: [CAT_DIZZY_0, CAT_DIZZY_1],
    },
  },
  bot: {
    id: 'bot',
    label: 'BOT',
    title: 'Robot',
    width: 9,
    height: 8,
    walkSpeed: 4.2,
    chaseSpeed: 10.5,
    ballReaction: 'scan',
    sleepBlink: true,
    frameInterval: {
      idle: 0.7,
      walk: 0.14,
      sit: 0.85,
      sleep: 0.75,
      chase: 0.1,
      fetch: 0.14,
      happy: 0.18,
      dizzy: 0.18,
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
    },
  },
  bun: {
    id: 'bun',
    label: 'BUN',
    title: 'Bunny',
    width: 9,
    height: 9,
    walkSpeed: 5.0,
    chaseSpeed: 13.0,
    hopWalk: true,
    ballReaction: 'nudge',
    frameInterval: {
      idle: 0.65,
      walk: 0.18,
      sit: 0.9,
      sleep: 1.0,
      chase: 0.11,
      fetch: 0.15,
      happy: 0.16,
      dizzy: 0.18,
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
    },
  },
  hrs: {
    id: 'hrs',
    label: 'HRS',
    title: 'Horse',
    width: 12,
    height: 9,
    walkSpeed: 5.8,
    chaseSpeed: 15.0,
    gallopChase: true,
    ballReaction: 'kick',
    frameInterval: {
      idle: 0.7,
      walk: 0.16,
      sit: 0.95,
      sleep: 1.05,
      chase: 0.09,
      fetch: 0.13,
      happy: 0.16,
      dizzy: 0.18,
    },
    frames: {
      idle: [HRS_IDLE_0, HRS_IDLE_1],
      walk: [HRS_TROT_0, HRS_TROT_1],
      sit: [HRS_IDLE_0, HRS_IDLE_1],
      sleep: [HRS_SLEEP_0, HRS_SLEEP_1],
      chase: [HRS_GALLOP_0, HRS_GALLOP_1],
      fetch: [HRS_TROT_0, HRS_TROT_1],
      happy: [HRS_HAPPY_0, HRS_IDLE_0],
      dizzy: [HRS_DIZZY_0, HRS_DIZZY_1],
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
