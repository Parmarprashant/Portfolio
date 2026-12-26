import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, Trophy } from 'lucide-react';
import Modal from './Modal';
import { achievements } from '../data/constants';

const SEEN_KEY = 'pp-hackathon-popup-seen';

const kisanWin = achievements.find((item) => item.id === 'su-hackathon-2026');
const convergenceWin = achievements.find((item) => item.id === 'ganpat-hackathon-2025');

/**
 * One-time welcome popup shown shortly after the portfolio loads.
 * Shown once per browser session; closing marks it as seen.
 */
export default function HackathonPopup({ ready = true }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready || typeof window === 'undefined') return undefined;

    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return undefined;
    } catch {
      /* storage unavailable — still show the popup once */
    }

    // Give the background music time to start and fade in after the intro before
    // this popup takes over the screen.
    const timer = window.setTimeout(() => {
      setOpen(true);
      try {
        window.sessionStorage.setItem(SEEN_KEY, '1');
      } catch {
        /* ignore */
      }
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [ready]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <Modal
      open={open}
      onClose={close}
      labelledBy="hackathon-popup-title"
      maxWidth="max-w-2xl"
    >
      <div className="p-6 pt-16 sm:p-8 sm:pt-16">
        <p className="eyebrow">Before you scroll</p>
        <h2
          id="hackathon-popup-title"
          className="mt-3 font-display text-4xl leading-[0.98] sm:text-5xl"
        >
          Two hackathons, <span className="italic text-accent-text">two podiums.</span>
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-soft sm:text-base">
          Quick heads-up: I recently took{' '}
          <strong className="font-semibold text-ink">1st place at Sangam University</strong>{' '}
          with KisanDost, an AI platform for Indian farmers, and{' '}
          <strong className="font-semibold text-ink">2nd place at Ganpat University</strong>{' '}
          with the same KisanDost platform and an optimized model.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <figure className="media-frame overflow-hidden">
            <img
              src={kisanWin?.heroImage}
              alt="Team VentureHack at Sangam University after winning first place"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </figure>
          <figure className="media-frame overflow-hidden">
            <img
              src={convergenceWin?.heroImage}
              alt="KisanDost at Ganpat University"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </figure>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <Trophy size={14} className="text-accent-text" aria-hidden="true" />
            KisanDost · 1st place
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Trophy size={14} className="text-accent-text" aria-hidden="true" />
            KisanDost · 2nd place
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-5">
          <a href="#hackathons" onClick={close} className="btn btn-primary">
            See the hackathons
            <ArrowDown size={16} aria-hidden="true" />
          </a>
          <button type="button" onClick={close} className="link-arrow text-sm">
            Maybe later
          </button>
        </div>
      </div>
    </Modal>
  );
}
