import { Navbar } from '../components/Navbar';
import { HeroSection } from '../features/hero/HeroSection';
import { AboutSection } from '../features/about/AboutSection';
import { ScheduleSection } from '../features/schedule/ScheduleSection';
import { ContactsSection } from '../features/contacts/ContactsSection';

export function HomePage() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <ScheduleSection />
        <ContactsSection />
      </main>
    </div>
  );
}
