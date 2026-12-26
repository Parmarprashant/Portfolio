import { useState, useEffect, useCallback, lazy, Suspense, useRef } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Footer from './components/Footer';
import HackathonPopup from './components/HackathonPopup';
import BackgroundMusic from './components/BackgroundMusic';
import FootballIntro from './components/FootballIntro';

const About = lazy(() => import('./components/About'));
const Skills = lazy(() => import('./components/Skills'));
const Projects = lazy(() => import('./components/Projects'));
const Hackathons = lazy(() => import('./components/Hackathons'));
const Arcade = lazy(() => import('./components/Arcade'));
const Design = lazy(() => import('./components/Design'));
const Certificates = lazy(() => import('./components/Certificates'));
const Education = lazy(() => import('./components/Education'));
const Contact = lazy(() => import('./components/Contact'));

function getInitialTheme() {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function shouldShowSplash() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  // Explicit replay (?intro=1) and QA seek (?introSeek=...) always show the intro.
  if (params.get('intro') === '1' || params.get('splash') === '1' || params.has('introSeek')) return true;
  // While developing locally, always play the intro so refreshes show it.
  if (import.meta.env.DEV) return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    if (window.sessionStorage.getItem('pp-splash-seen') === '1') return false;
  } catch {
    /* sessionStorage unavailable — play on this page load */
  }
  return true;
}

export default function Portfolio() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [showSplash, setShowSplash] = useState(shouldShowSplash);
  const progressRef = useRef(null);

  const finishSplash = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;

    try {
      localStorage.setItem('pp-theme', theme);
    } catch {
      /* storage unavailable — the class toggle still works */
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#12100E' : '#F4F0E8');
  }, [theme]);

  useEffect(() => {
    const bar = progressRef.current;
    if (!bar) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  return (
    <>
      {showSplash && <FootballIntro onComplete={finishSplash} />}

      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-[130] h-[3px] origin-left scale-x-0 bg-accent"
      />

      <div className="min-h-screen bg-paper text-ink">
        <Navbar theme={theme} onToggleTheme={toggleTheme} />

        <main id="main-content">
          <Hero />

          <Suspense fallback={<div className="min-h-[40vh]" aria-hidden="true" />}>
            <About />
            <Skills />
            <Projects />
            <Hackathons />
            <Arcade />
            <Design />
            <Certificates />
            <Education />
            <Contact />
          </Suspense>
        </main>

        <HackathonPopup ready={!showSplash} />
        <BackgroundMusic active={!showSplash} />
        <Footer />
      </div>
    </>
  );
}
