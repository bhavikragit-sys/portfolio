'use client';

import { useEffect, useRef, useState } from 'react';
import type { JourneyActivityData } from '@/lib/journey/types';
import { EducationLog } from '@/components/interactive/EducationLog';
import { ScrollHeading } from '@/components/interactive/ScrollHeading';
import { CitySys } from '@/components/interactive/CitySys';
import styles from './Journey.module.scss';

const REFRESH_THROTTLE_MS = 2 * 60 * 1000; // max once every 2 minutes

export function JourneyClient({ data: initialData }: { data: JourneyActivityData }) {
  const [data, setData] = useState<JourneyActivityData>(initialData);
  const lastFetchRef = useRef<number>(0);
  const inFlightRef = useRef(false);

  // Keep initial SSR data visible immediately, then silently refresh from /api/activity
  // once on mount and on throttled tab focus (visibilitychange).
  useEffect(() => {
    let active = true;

    const refresh = async () => {
      const now = Date.now();
      if (inFlightRef.current) return;
      if (lastFetchRef.current > 0 && now - lastFetchRef.current < REFRESH_THROTTLE_MS) {
        return;
      }
      inFlightRef.current = true;
      lastFetchRef.current = now;
      try {
        const res = await fetch('/api/activity', { cache: 'no-store' });
        if (!res.ok) return;
        const fresh = (await res.json()) as JourneyActivityData;
        if (active && fresh && Array.isArray(fresh.weeks) && fresh.weeks.length > 0) {
          setData(fresh);
        }
      } catch {
        // Keep displaying the existing SSR/cached data silently
      } finally {
        inFlightRef.current = false;
      }
    };

    void refresh();

    const onVisChange = () => {
      if (!document.hidden) {
        void refresh();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  const formatVal = (val: number | null, label: string) =>
    val === null ? `${label}: unavailable` : `${label}: ${val}`;

  return (
    <section id="journey" className="section-block">
      <ScrollHeading mode="chars">Journey</ScrollHeading>

      <EducationLog />

      <h3 className={styles.activityHead}>Activity</h3>

      <CitySys data={data} />

      <div className="sr-only">
        <h3>Monthly activity totals</h3>
        <ul>
          {data.months.map((m) => (
            <li key={m.monthKey}>
              {m.label}: {formatVal(m.github, 'GitHub contributions')},{' '}
              {formatVal(m.leetcode, 'LeetCode submissions')}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
