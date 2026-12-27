import { SITE } from '@/data/site';
import { SystemCanvas } from '@/components/interactive/SystemCanvas';
import { ArcadeTeaser } from '@/components/arcade/ArcadeTeaser';
import { ScrollHeading } from '@/components/interactive/ScrollHeading';

export function About() {
  return (
    <section id="about" className="section-block">
      <ScrollHeading mode="chars">{SITE.about.heading}</ScrollHeading>
      <SystemCanvas />
      <ArcadeTeaser />
    </section>
  );
}
