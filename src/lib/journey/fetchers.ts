import 'server-only';
import { JOURNEY_ACCOUNTS } from '@/data/journey';
import { connectToDatabase } from '@/lib/db/mongoose';
import {
  ActivityCacheModel,
  type ActivityDay,
  type ActivitySource,
} from '@/lib/db/activity-cache.model';
import type {
  JourneyActivityData,
  MonthlyTotal,
  WeeklyRung,
} from './types';

const ONE_DAY_SEC = 86400;

export interface JourneyFetchOptions {
  forceFailGithub?: boolean;
  forceFailLeetcode?: boolean;
  /** Internal test hook to simulate an empty API payload */
  forceEmptyGithub?: boolean;
  forceEmptyLeetcode?: boolean;
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getMondayUtc(d: Date): Date {
  const copy = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  );
  const day = copy.getUTCDay();
  const diff = (day + 6) % 7;
  copy.setUTCDate(copy.getUTCDate() - diff);
  return copy;
}

function formatRangeLabel(startIso: string, endIso: string): string {
  const s = new Date(`${startIso}T00:00:00Z`);
  const e = new Date(`${endIso}T00:00:00Z`);
  const fmt = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return `${fmt.format(s)} – ${fmt.format(e)}, ${e.getUTCFullYear()}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

function formatUpdatedDate(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

async function readSourceCache(
  source: ActivitySource
): Promise<{ days: ActivityDay[]; total: number; updatedAt: string } | null> {
  try {
    await connectToDatabase();
    const doc = await ActivityCacheModel.findOne({ source }).lean();
    if (!doc || !Array.isArray(doc.days) || doc.days.length === 0) return null;
    return {
      days: doc.days.map((d) => ({ date: d.date, count: d.count })),
      total: doc.total,
      updatedAt: new Date(doc.updatedAt).toISOString(),
    };
  } catch {
    return null;
  }
}

/**
 * Persists a source's calendar separately in MongoDB ONLY when valid & non-empty.
 * Never overwrites good cached data with empty or failed results.
 */
async function writeSourceCache(
  source: ActivitySource,
  days: ActivityDay[]
): Promise<string | null> {
  if (!Array.isArray(days) || days.length === 0) return null;
  const total = days.reduce((sum, d) => sum + (Number(d.count) || 0), 0);
  const updatedAt = new Date();
  try {
    await connectToDatabase();
    await ActivityCacheModel.findOneAndUpdate(
      { source },
      {
        $set: {
          days,
          total,
          updatedAt,
        },
      },
      { upsert: true, returnDocument: 'after' }
    ).lean();
    return updatedAt.toISOString();
  } catch {
    return null;
  }
}

/**
 * Fetches GitHub contributions via official GraphQL API (one year per request).
 * Keeps GITHUB_TOKEN strictly server-side.
 */
async function fetchGitHubYear(opts?: JourneyFetchOptions): Promise<{
  days: ActivityDay[] | null;
  error?: string;
}> {
  if (opts?.forceFailGithub) {
    return { days: null, error: 'GitHub fetch failed (forced test).' };
  }
  if (opts?.forceEmptyGithub) {
    return { days: null, error: 'GitHub returned an empty response.' };
  }

  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    return {
      days: null,
      error: 'GitHub data unavailable (add GITHUB_TOKEN on the server).',
    };
  }

  const now = new Date();
  const from = new Date(now);
  from.setUTCFullYear(from.getUTCFullYear() - 1);

  const query = `
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'bhavik-portfolio',
      },
      body: JSON.stringify({
        query,
        variables: {
          login: JOURNEY_ACCOUNTS.github,
          from: from.toISOString(),
          to: now.toISOString(),
        },
      }),
      next: { revalidate: ONE_DAY_SEC },
    });

    if (!res.ok) {
      return {
        days: null,
        error: `GitHub request failed (HTTP ${res.status}).`,
      };
    }

    const json = (await res.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              weeks?: {
                contributionDays?: { date: string; contributionCount: number }[];
              }[];
            };
          };
        };
      };
      errors?: { message: string }[];
    };

    if (json.errors?.length) {
      return { days: null, error: 'GitHub GraphQL returned an error.' };
    }

    const weeks =
      json.data?.user?.contributionsCollection?.contributionCalendar?.weeks ?? [];
    const days: ActivityDay[] = [];
    for (const w of weeks) {
      for (const d of w.contributionDays ?? []) {
        if (d.date) {
          days.push({
            date: d.date,
            count: Math.max(0, Number(d.contributionCount) || 0),
          });
        }
      }
    }

    if (days.length === 0) {
      return { days: null, error: 'GitHub returned an empty calendar.' };
    }

    return { days };
  } catch {
    return { days: null, error: 'GitHub calendar temporarily unavailable.' };
  }
}

/**
 * Fetches LeetCode submission calendar via its unofficial GraphQL endpoint.
 */
async function fetchLeetCodeCalendar(opts?: JourneyFetchOptions): Promise<{
  days: ActivityDay[] | null;
  error?: string;
}> {
  if (opts?.forceFailLeetcode) {
    return { days: null, error: 'LeetCode fetch failed (forced test).' };
  }
  if (opts?.forceEmptyLeetcode) {
    return { days: null, error: 'LeetCode returned an empty response.' };
  }

  const query = `
    query userProfileCalendar($username: String!) {
      matchedUser(username: $username) {
        userCalendar {
          submissionCalendar
        }
      }
    }
  `;

  try {
    const res = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.com',
        'User-Agent': 'bhavik-portfolio',
      },
      body: JSON.stringify({
        query,
        variables: { username: JOURNEY_ACCOUNTS.leetcode },
      }),
      next: { revalidate: ONE_DAY_SEC },
    });

    if (!res.ok) {
      return {
        days: null,
        error: `LeetCode request failed (HTTP ${res.status}).`,
      };
    }

    const json = (await res.json()) as {
      data?: {
        matchedUser?: {
          userCalendar?: {
            submissionCalendar?: string;
          };
        };
      };
    };

    const rawCal = json.data?.matchedUser?.userCalendar?.submissionCalendar;
    if (!rawCal) {
      return { days: null, error: 'LeetCode submission calendar unavailable.' };
    }

    const parsed = JSON.parse(rawCal) as Record<string, number>;
    const days: ActivityDay[] = [];
    for (const [ts, count] of Object.entries(parsed)) {
      const ms = Number(ts) * 1000;
      if (!Number.isFinite(ms)) continue;
      days.push({
        date: toIsoDate(new Date(ms)),
        count: Math.max(0, Number(count) || 0),
      });
    }

    if (days.length === 0) {
      return { days: null, error: 'LeetCode returned an empty calendar.' };
    }

    days.sort((a, b) => a.date.localeCompare(b.date));
    return { days };
  } catch {
    return { days: null, error: 'LeetCode calendar temporarily unavailable.' };
  }
}

async function resolveSource(
  source: ActivitySource,
  fresh: { days: ActivityDay[] | null; error?: string }
): Promise<{
  days: ActivityDay[] | null;
  cached: boolean;
  updatedAt?: string;
  message?: string;
}> {
  // Only persist when the fetch succeeded AND returned non-empty data
  if (fresh.days && fresh.days.length > 0) {
    const savedAt = await writeSourceCache(source, fresh.days);
    return {
      days: fresh.days,
      cached: false,
      updatedAt: savedAt ?? new Date().toISOString(),
    };
  }

  // Otherwise fall back to the last good MongoDB snapshot without overwriting it
  const saved = await readSourceCache(source);
  if (saved && saved.days.length > 0) {
    return {
      days: saved.days,
      cached: true,
      updatedAt: saved.updatedAt,
      message: `Last updated ${formatUpdatedDate(saved.updatedAt)}`,
    };
  }

  return {
    days: null,
    cached: false,
    message: fresh.error ?? `${source} calendar unavailable.`,
  };
}

export async function getJourneyActivity(
  opts?: JourneyFetchOptions
): Promise<JourneyActivityData> {
  const nowIso = new Date().toISOString();

  const [ghFresh, lcFresh] = await Promise.all([
    fetchGitHubYear(opts),
    fetchLeetCodeCalendar(opts),
  ]);

  const [gh, lc] = await Promise.all([
    resolveSource('github', ghFresh),
    resolveSource('leetcode', lcFresh),
  ]);

  const today = new Date();
  const currentMonday = getMondayUtc(today);
  const startMonday = new Date(currentMonday);
  startMonday.setUTCDate(startMonday.getUTCDate() - 51 * 7);

  const ghByWeek = new Map<string, number>();
  const lcByWeek = new Map<string, number>();
  const ghByMonth = new Map<string, number>();
  const lcByMonth = new Map<string, number>();

  if (gh.days) {
    for (const d of gh.days) {
      const dt = new Date(`${d.date}T00:00:00Z`);
      const wk = toIsoDate(getMondayUtc(dt));
      const mk = d.date.slice(0, 7);
      ghByWeek.set(wk, (ghByWeek.get(wk) ?? 0) + d.count);
      ghByMonth.set(mk, (ghByMonth.get(mk) ?? 0) + d.count);
    }
  }

  if (lc.days) {
    for (const d of lc.days) {
      const dt = new Date(`${d.date}T00:00:00Z`);
      const wk = toIsoDate(getMondayUtc(dt));
      const mk = d.date.slice(0, 7);
      lcByWeek.set(wk, (lcByWeek.get(wk) ?? 0) + d.count);
      lcByMonth.set(mk, (lcByMonth.get(mk) ?? 0) + d.count);
    }
  }

  const weeks: WeeklyRung[] = [];
  for (let i = 0; i < 52; i += 1) {
    const start = new Date(startMonday);
    start.setUTCDate(start.getUTCDate() + i * 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 6);
    const ws = toIsoDate(start);
    const we = toIsoDate(end);

    weeks.push({
      weekStart: ws,
      weekEnd: we,
      label: formatRangeLabel(ws, we),
      github: gh.days ? (ghByWeek.get(ws) ?? 0) : null,
      leetcode: lc.days ? (lcByWeek.get(ws) ?? 0) : null,
    });
  }

  const monthKeys = new Set<string>();
  for (const w of weeks) monthKeys.add(w.weekStart.slice(0, 7));
  const sortedMonths = [...monthKeys].sort((a, b) => a.localeCompare(b));

  const months: MonthlyTotal[] = sortedMonths.map((mk) => ({
    monthKey: mk,
    label: formatMonthLabel(mk),
    github: gh.days ? (ghByMonth.get(mk) ?? 0) : null,
    leetcode: lc.days ? (lcByMonth.get(mk) ?? 0) : null,
  }));

  const ghTotal = gh.days ? gh.days.reduce((s, d) => s + d.count, 0) : null;
  const lcTotal = lc.days ? lc.days.reduce((s, d) => s + d.count, 0) : null;

  return {
    weeks,
    months,
    github: {
      available: Boolean(gh.days),
      cached: gh.cached,
      message: gh.message,
      total: ghTotal,
      lastUpdated: gh.updatedAt,
    },
    leetcode: {
      available: Boolean(lc.days),
      cached: lc.cached,
      message: lc.message,
      total: lcTotal,
      lastUpdated: lc.updatedAt,
    },
    fetchedAt: nowIso,
  };
}
