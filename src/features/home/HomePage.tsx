import { HeroSection } from '../hero/HeroSection';
import { AboutSection } from '../about/AboutSection';

/** Главная страница: hero с артом персонажа + биография и характеристики. */
export function HomePage() {
  return (
    <>
      <HeroSection />
      <AboutSection />
    </>
  );
}
