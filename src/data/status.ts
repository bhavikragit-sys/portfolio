export const STATUS_ITEMS = [
  'DSA in Java',
  'advanced React',
  'AI in web apps',
  'full-stack builds',
] as const;

export const INITIAL_STATUS = {
  label: 'run',
  hint: "tap to see what I'm on",
  nextHint: 'tap for the next one',
} as const;

export function getNagpurMood(hour24: number): string {
  if (hour24 < 5) return 'Nagpur is asleep, maybe I am too';
  if (hour24 < 12) return 'Morning in Nagpur, practising DSA';
  if (hour24 < 18) return 'Afternoon in Nagpur, building things';
  return 'Evening in Nagpur, probably debugging';
}

export function getIstHour(date: Date = new Date()): number {
  const formatted = date.toLocaleString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  });
  return Number.parseInt(formatted, 10) % 24;
}

export function formatIstClock(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });
}
