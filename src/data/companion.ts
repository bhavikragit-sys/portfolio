import { STATUS_ITEMS } from './status';

export const COMPANION_LINES = {
  greetings: {
    morning: [
      'Morning! Glad you stopped by.',
      'Good morning — fresh coffee, fresh code.',
      'Hey! Starting the day early?',
      'Morning! Feel free to look around.',
    ],
    afternoon: [
      'Hey there! Good afternoon.',
      'Afternoon! Thanks for dropping in.',
      'Hi! Take a look around.',
      'Good afternoon — glad you found this place.',
    ],
    evening: [
      'Good evening! Welcome in.',
      'Evening! Still building a few things.',
      'Hey! Thanks for visiting tonight.',
      'Evening — poke around whenever you like.',
    ],
    night: [
      'Late night visit? Respect.',
      'Hey night owl — welcome in.',
      'Quiet hours, best time to browse.',
      'Still up? Feel free to explore.',
    ],
    welcomeBack: [
      'Welcome back! Good to see you again.',
      'Oh hey, you came back!',
      'Welcome back — want a quick tour?',
      'Nice to see you here again.',
    ],
  },
  sections: {
    home: [
      'Try hovering across my dots!',
      'Right here is where I hang out.',
      'Drag the dot orb when you want.',
    ],
    projects: [
      'Here is what I have built and planned.',
      'Click any card to peek inside.',
      'More builds on the way here.',
    ],
    about: [
      'My little editor — try all four tabs.',
      'Click any skill in skills.json to filter.',
      'Hit Run inside Bhavik.java if you like.',
    ],
    journey: [
      'Education first, then coding activity.',
      'Every dot on that helix is real activity.',
      'Real GitHub and LeetCode data live here.',
    ],
    contact: [
      'Drop a quick sentence if you want to chat.',
      'Pick a chip or just type your own topic.',
      'I reply to every real note by email.',
    ],
  },
  sectionsShort: {
    home: ['Hi! Tap me for a menu.'],
    projects: ['Tap any card for details.'],
    about: ['Try all four editor tabs.'],
    journey: ['Education and live activity.'],
    contact: ['Fill the sentence to say hi.'],
  },
  games: {
    brkStart: [
      'Good luck! Watch the red pixel.',
      'Ooh, Breakout time.',
      'Arrows or pointer — go for a new HI!',
    ],
    brkOver: [
      'Close one! Want another round?',
      'Nice try — hit retry anytime.',
      'Almost had it. Round two?',
    ],
    brkHighScore: [
      'New high score! Nice reflexes.',
      'Whoa, you just beat the record!',
      'Clean run — new best score!',
    ],
  },
  formTopics: {
    'an internship': [
      'Excited to hear about an internship!',
      'Always happy to chat about internships.',
      'Internships sound great — tell me more.',
    ],
    'a project': [
      'Ooh, a project! Count me curious.',
      'Love talking through new builds.',
      'Projects are my favourite topic.',
    ],
    'an idea': [
      'Ideas are how the best stuff starts.',
      'Would love to hear your idea.',
      'Always down to brainstorm an idea.',
    ],
    'java/dsa': [
      'Java and DSA — right up my alley.',
      'Happy to talk problems and patterns.',
      'Always up for a DSA chat.',
    ],
    ai: [
      'AI in web apps is what I am exploring.',
      'Love chatting about practical AI.',
      'Always curious about AI experiments.',
    ],
    custom: [
      'Good topic — go right ahead!',
      'Sounds interesting, send it over.',
      'Ready whenever you are.',
    ],
  },
  formSuccess: [
    'Got it! I will reply by email.',
    'Got it! Thanks for writing.',
    'Message landed — speak soon!',
  ],
  surprised: [
    'Whoa — gentle with the dots!',
    'Hey! That tickles a little.',
    'Okay, okay, I am wide awake!',
    'Careful, you will scatter my face!',
  ],
  workingOn: STATUS_ITEMS.map((item) => `Right now: ${item}.`),
  tour: [
    {
      id: 'home',
      line: 'Tour 1/5: This is Home — me, my games, and the 3D orb.',
    },
    {
      id: 'projects',
      line: 'Tour 2/5: Projects — click any card for the full story.',
    },
    {
      id: 'about',
      line: 'Tour 3/5: About — a mini editor with four interactive files.',
    },
    {
      id: 'journey',
      line: 'Tour 4/5: Journey — education plus real GitHub and LeetCode activity.',
    },
    {
      id: 'contact',
      line: 'Tour 5/5: Contact — fill the sentence and send a quick note.',
    },
  ],
} as const;

export function pickRandom<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)] ?? list[0]!;
}

export function buildProjectLine(
  action: 'hover' | 'open',
  title: string,
  status: string,
  firstTech?: string
): string {
  const tech = firstTech ? ` with ${firstTech}` : '';
  if (action === 'open') {
    if (status === 'planned') return `Opening ${title} — still on the roadmap.`;
    return pickRandom([
      `Opening ${title} — built${tech}.`,
      `Here is the full look at ${title}.`,
      `Let me show you how ${title} works.`,
    ]);
  }
  if (status === 'planned') {
    return pickRandom([
      `${title} is planned for next.`,
      `Sketching out ${title} soon.`,
      `${title} — coming up on my list.`,
    ]);
  }
  return pickRandom([
    `${title} — ${status}${tech}.`,
    `Click ${title} to see how it is built.`,
    `Built ${title}${tech}.`,
  ]);
}
