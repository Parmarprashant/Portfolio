import { useCallback, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Modal from './Modal';
import { certificates } from '../data/constants';

// Certificates are shown in pages of 4 (one row on desktop, 2x2 on mobile).
// Add as many certificates as you like in constants.js — the arrows and
// page count update automatically.
const PAGE_SIZE = 4;

export default function Certificates() {
  const [page, setPage] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(null);

  const totalPages = Math.max(1, Math.ceil(certificates.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * PAGE_SIZE;
  const visibleCertificates = certificates.slice(start, start + PAGE_SIZE);
  const hasPrev = safePage > 0;
  const hasNext = safePage < totalPages - 1;

  const selected = selectedIndex === null ? null : certificates[selectedIndex];

  const closeDialog = useCallback(() => setSelectedIndex(null), []);

  const showPrev = () =>
    setSelectedIndex((index) =>
      index === null ? index : (index - 1 + certificates.length) % certificates.length
    );

  const showNext = () =>
    setSelectedIndex((index) =>
      index === null ? index : (index + 1) % certificates.length
    );

  const arrowClass =
    'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-150 hover:border-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-line disabled:hover:bg-paper disabled:hover:text-ink';

  return (
    <section id="certificates" className="border-t border-line py-12 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Certificates</p>
            <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
              Receipts for the learning.
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={!hasPrev}
              aria-label="Previous certificates"
              className={arrowClass}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span
              className="min-w-[76px] text-center text-sm tabular-nums text-ink-soft"
              aria-live="polite"
            >
              Page {safePage + 1} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
              disabled={!hasNext}
              aria-label="Next certificates"
              className={arrowClass}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <ul
          key={safePage}
          className="fade-in mt-8 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4"
        >
          {visibleCertificates.map((certificate, index) => {
            const globalIndex = start + index;
            return (
              <li key={certificate.id}>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(globalIndex)}
                  aria-label={`View certificate: ${certificate.title} from ${certificate.issuer}`}
                  className="group block w-full cursor-pointer text-left"
                >
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[14px] border border-line bg-[#f4efe6] p-2">
                    <img
                      src={certificate.image}
                      alt=""
                      className={`h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03] ${
                        certificate.rotate ? 'rotate-90 scale-125' : ''
                      }`}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <h3 className="mt-3 text-[15px] font-semibold leading-snug transition-colors duration-200 group-hover:text-accent-text">
                    {certificate.title}
                  </h3>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    {certificate.issuer} · {certificate.date}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <Modal
        open={selectedIndex !== null}
        onClose={closeDialog}
        labelledBy="certificate-dialog-title"
        maxWidth="max-w-4xl"
      >
        {selected && selectedIndex !== null ? (
          <div className="grid lg:grid-cols-12">
            <div className="flex items-center justify-center border-b border-line bg-[#f4efe6] p-5 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-r">
              {selected.rotate ? (
                <div className="flex aspect-square max-h-[60vh] w-full items-center justify-center overflow-hidden">
                  <img
                    src={selected.image}
                    alt={`${selected.title} certificate`}
                    className="h-full w-full rotate-90 object-contain"
                  />
                </div>
              ) : (
                <img
                  src={selected.image}
                  alt={`${selected.title} certificate`}
                  className="max-h-[58vh] w-full object-contain"
                />
              )}
            </div>

            <div className="p-6 pt-16 sm:p-8 sm:pt-16 lg:col-span-5">
              <p className="text-sm font-semibold tabular-nums text-accent-text">
                Certificate {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                {String(certificates.length).padStart(2, '0')}
              </p>
              <h3
                id="certificate-dialog-title"
                className="mt-2 font-display text-3xl leading-tight"
              >
                {selected.title}
              </h3>

              <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-soft">Issued by</dt>
                  <dd className="text-right font-medium">{selected.issuer}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-soft">Date</dt>
                  <dd className="text-right font-medium">{selected.date}</dd>
                </div>
              </dl>

              {selected.description ? (
                <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
                  {selected.description}
                </p>
              ) : null}

              <div className="mt-6 flex items-center gap-2">
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Show previous certificate"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-150 hover:bg-ink hover:text-paper"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Show next certificate"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-150 hover:bg-ink hover:text-paper"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
