'use client';

import type { JourneyActivityData } from '@/lib/journey/types';
import { EducationLog } from '@/components/interactive/EducationLog';
import { ScrollHeading } from '@/components/interactive/ScrollHeading';
import { CitySys } from '@/components/interactive/CitySys';
import styles from './Journey.module.scss';

export function JourneyClient({ data }: { data: JourneyActivityData }) {
  const formatVal = (val: number | null, label: string) =>
    val === null ? `${label}: unavailable` : `${label}: ${val}`;

  return (
    <section id="journey" className="section-block">
      <ScrollHeading mode="chars">Journey</ScrollHeading>

      <EducationLog />

      <h3 className={styles.activityHead}>Activity</h3>

      <CitySys data={data} skipHref="#contact" />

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
