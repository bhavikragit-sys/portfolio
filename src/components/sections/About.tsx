import { SITE } from '@/data/site';
import { SystemCanvas } from '@/components/interactive/SystemCanvas';
import { StackSys } from '@/components/interactive/StackSys';
import { ScrambleLink } from '@/components/interactive/ScrambleLink';
import { Magnetic } from '@/components/interactive/Magnetic';
import { ScrollHeading } from '@/components/interactive/ScrollHeading';

export function About() {
  return (
    <section id="about" className="section-block">
      <ScrollHeading mode="chars">{SITE.about.heading}</ScrollHeading>
      <SystemCanvas />
      <StackSys />
      <div style={{ marginTop: '20px' }}>
        <Magnetic>
          <ScrambleLink
            href={SITE.links.leetcode}
            className="open-link"
            external
          >
            {SITE.about.leetcodeLabel}
          </ScrambleLink>
        </Magnetic>
      </div>
    </section>
  );
}
