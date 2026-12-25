import { ArrowUp } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line">
      <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <a
              href="#top"
              aria-label="Prashant Parmar — back to top"
              className="inline-flex min-h-11 items-center font-display text-3xl leading-none"
            >
              Prashant <span className="ml-1 italic text-accent-text">Parmar</span>
            </a>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-soft">
              Full-stack developer and UI/UX designer in Gandhinagar, Gujarat.
            </p>
          </div>

          <a href="#top" className="link-arrow self-start text-sm sm:self-auto">
            Back to top
            <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-[13px] text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Prashant Parmar. All rights reserved.</p>
          <p>Designed and built from scratch.</p>
        </div>
      </div>
    </footer>
  );
}
