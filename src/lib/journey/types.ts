export interface WeeklyRung {
  weekStart: string; // YYYY-MM-DD (UTC)
  weekEnd: string;   // YYYY-MM-DD (UTC)
  label: string;     // e.g. "Jan 5 – Jan 11, 2026"
  github: number | null;
  leetcode: number | null;
}

export interface MonthlyTotal {
  monthKey: string; // YYYY-MM
  label: string;    // e.g. "Jan 2026"
  github: number | null;
  leetcode: number | null;
}

export interface SourceStatus {
  available: boolean;
  cached: boolean;
  message?: string;
  total: number | null;
  lastUpdated?: string;
}

export interface JourneyActivityData {
  weeks: WeeklyRung[];
  months: MonthlyTotal[];
  github: SourceStatus;
  leetcode: SourceStatus;
  fetchedAt: string;
}
