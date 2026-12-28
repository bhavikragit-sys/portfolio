import { TopBar } from '@/components/layout/TopBar';
import { Hero } from '@/components/sections/Hero';
import { Projects } from '@/components/sections/Projects';
import { About } from '@/components/sections/About';
import { TakeABreak } from '@/components/interactive/TakeABreak';
import { Journey } from '@/components/sections/Journey';
import { Contact } from '@/components/sections/Contact';
import { Footer } from '@/components/sections/Footer';

// Prerendered and refreshed every 5 minutes via ISR (client also refreshes silently via /api/activity)
export const revalidate = 300;

export default function HomePage() {
  return (
    <div className="page-shell">
      <TopBar />
      <main className="layout-main">
        <Hero />
        <Projects />
        <About />
        <TakeABreak />
        <Journey />
        <Contact />
        <Footer />
      </main>
    </div>
  );
}
