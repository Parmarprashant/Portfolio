import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { NAV_ITEMS } from '../data/nav';
import { EMAIL } from '../data/constants';

function Wordmark({ onClick, className = '' }) {
  return (
    <a
      href="#top"
      onClick={onClick}
      aria-label="Prashant Parmar — back to top"
      className={`inline-flex min-h-11 items-center font-display text-[1.5rem] leading-none tracking-tight sm:text-[1.75rem] ${className}`}
    >
      Prashant <span className="ml-1 italic text-accent-text">Parmar</span>
    </a>
  );
}

function ThemeToggle({ theme, onToggleTheme }) {
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button
      type="button"
      onClick={onToggleTheme}
      aria-label={label}
      title={label}
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-ink transition-colors duration-200 hover:border-ink hover:bg-paper-2"
    >
      {theme === 'dark' ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
    </button>
  );
}

export default function Navbar({ theme, onToggleTheme }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 16);

      const probe = window.scrollY + Math.min(window.innerHeight * 0.35, 260);
      let current = '';
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const top = el.offsetTop;
        if (probe >= top && probe < top + el.offsetHeight) {
          current = item.id;
          break;
        }
      }
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      ) {
        current = 'contact';
      }
      setActiveSection(current);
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

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;

      const container = menuRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll('a[href], button:not([disabled])')
      ).filter((el) => el.getClientRects().length > 0);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const inside = container.contains(document.activeElement);

      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const closeMenu = (restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) menuButtonRef.current?.focus();
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-all duration-300 ${
          scrolled
            ? 'border-line bg-paper/85 backdrop-blur-md'
            : 'border-transparent bg-transparent'
        }`}
      >
        <nav
          aria-label="Primary"
          className="mx-auto flex h-[76px] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10"
        >
          <Wordmark />

          <div className="hidden items-center gap-0.5 lg:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  className={`relative inline-flex min-h-11 items-center px-3 text-[15px] font-medium transition-colors duration-200 xl:px-3.5 ${
                    isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1.5 left-3 right-3 h-[2px] origin-left rounded-full bg-accent transition-transform duration-200 xl:left-3.5 xl:right-3.5 ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden min-[380px]:block">
              <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
            </div>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm font-medium text-ink transition-colors duration-200 hover:border-ink hover:bg-paper-2 lg:hidden"
            >
              <Menu size={17} aria-hidden="true" />
              Menu
            </button>
          </div>
        </nav>
      </header>

      {menuOpen && (
        <div
          id="mobile-menu"
          ref={menuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fade-in fixed inset-0 z-[110] flex flex-col overflow-y-auto bg-paper text-ink lg:hidden"
        >
          <div className="mx-auto flex h-[76px] w-full max-w-6xl shrink-0 items-center justify-between px-5 sm:px-8">
            <Wordmark onClick={() => closeMenu(false)} />
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => closeMenu(true)}
              aria-label="Close navigation menu"
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm font-medium transition-colors duration-200 hover:border-ink hover:bg-paper-2"
            >
              <X size={17} aria-hidden="true" />
              Close
            </button>
          </div>

          <nav
            aria-label="Mobile"
            className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-8 sm:px-8"
          >
            <ul className="border-t border-line">
              {NAV_ITEMS.map((item) => (
                <li key={item.id} className="border-b border-line">
                  <a
                    href={`#${item.id}`}
                    onClick={() => closeMenu(false)}
                    className="group flex min-h-[60px] items-center justify-between gap-4 py-2.5 font-display text-4xl leading-none transition-colors duration-200 hover:text-accent-text sm:text-5xl"
                  >
                    {item.label}
                    <ArrowRight
                      size={24}
                      aria-hidden="true"
                      className="shrink-0 -translate-x-1 text-ink-soft opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                    />
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 text-sm text-ink-soft">
              <a href={`mailto:${EMAIL}`} className="link-arrow text-sm">
                {EMAIL}
              </a>
              <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
