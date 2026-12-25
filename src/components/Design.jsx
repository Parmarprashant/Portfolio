import { useCallback, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Modal from './Modal';
import Reveal from './Reveal';

const FIGMA_DESIGNS = [
  {
    id: 1,
    kicker: 'Learning platform',
    title: 'EduFusion – Learning Management Dashboard',
    description:
      'Designed a modern learning management dashboard focused on clarity and usability for both instructors and students. The interface includes assignment tracking, student performance insights, badge achievements, and integrated coding platforms. Emphasis was placed on structured layouts, visual hierarchy, and quick navigation to help users monitor progress efficiently. The design balances data density with readability, ensuring a smooth academic workflow experience.',
    image:
      'https://res.cloudinary.com/dgib19szk/image/upload/f_auto,q_auto,w_800/v1776449606/Screenshot_2026-04-17_164448_r4fau2.png',
  },
  {
    id: 2,
    kicker: 'Hotel booking',
    title: 'Urban Veins – Hotel Booking Experience',
    description:
      'Created a seamless hotel booking interface that guides users from search to room selection with minimal friction. The design highlights key information such as pricing, ratings, and amenities while maintaining a clean and visually engaging layout. A strong focus was placed on user flow—search → results → room details → checkout—to ensure intuitive navigation and decision-making.',
    image:
      'https://res.cloudinary.com/dgib19szk/image/upload/f_auto,q_auto,w_800/v1776449612/Screenshot_2026-04-17_164658_wgyr3b.png',
  },
  {
    id: 3,
    kicker: 'Streaming platform',
    title: 'AuraStream – OTT Streaming Platform UI',
    description:
      'Designed a responsive OTT streaming platform interface optimized for both desktop and mobile devices. The layout showcases featured content, categorized browsing, and personalized recommendations, along with detailed movie pages and promotional sections. Special attention was given to content discoverability, visual engagement, and cross-device consistency. The design aims to deliver an immersive and user-friendly entertainment experience.',
    image:
      'https://res.cloudinary.com/dgib19szk/image/upload/f_auto,q_auto,w_800/v1776449608/Screenshot_2026-04-17_164732_lxl9k4.png',
  },
  {
    id: 4,
    kicker: 'Mobile app',
    title: 'SplitFlow – Expense Splitting Mobile App',
    description:
      'Designed a user-friendly mobile application to simplify group expense management and bill splitting. The app allows users to create or join groups, track shared expenses, monitor balances, and settle payments seamlessly. Key features include expense categorization, real-time balance updates, activity tracking, and payment intent visualization. The design focuses on clarity, minimal cognitive load, and smooth navigation across multiple user flows—from onboarding and authentication to expense entry and settlement.',
    image:
      'https://res.cloudinary.com/dgib19szk/image/upload/f_auto,q_auto,w_800/v1776450448/Screenshot_2026-04-17_235700_dxnxj0.png',
  },
];

export default function Design() {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const selected = selectedIndex === null ? null : FIGMA_DESIGNS[selectedIndex];

  const closeDialog = useCallback(() => setSelectedIndex(null), []);

  const showPrev = () =>
    setSelectedIndex((index) =>
      index === null ? index : (index - 1 + FIGMA_DESIGNS.length) % FIGMA_DESIGNS.length
    );

  const showNext = () =>
    setSelectedIndex((index) =>
      index === null ? index : (index + 1) % FIGMA_DESIGNS.length
    );

  return (
    <section id="design" className="border-t border-line py-12 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <Reveal>
          <p className="eyebrow">Design</p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">
            Design is half the job.
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-2 lg:gap-x-8 lg:gap-y-12">
          {FIGMA_DESIGNS.map((design, index) => (
            <Reveal key={design.id} className="h-full">
              <article className="group relative flex h-full flex-col">
                <div className="media-frame aspect-[16/10] overflow-hidden">
                  <img
                    src={design.image}
                    alt={`${design.title} UI preview`}
                    className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>

                <div className="mt-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-ink-soft">{design.kicker}</p>
                    <h3 className="mt-1 font-display text-2xl leading-tight sm:text-[1.75rem]">
                      {design.title}
                    </h3>
                  </div>
                  <span
                    aria-hidden="true"
                    className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition-colors duration-200 group-hover:border-ink group-hover:bg-ink group-hover:text-paper"
                  >
                    <ArrowUpRight size={17} />
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                  {design.description}
                </p>

                <button
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Open case study: ${design.title}`}
                  className="absolute inset-0 z-10 cursor-pointer"
                />
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      <Modal
        open={selectedIndex !== null}
        onClose={closeDialog}
        labelledBy="design-dialog-title"
        maxWidth="max-w-5xl"
      >
        {selected && selectedIndex !== null ? (
          <div className="grid lg:grid-cols-12">
            <div className="border-b border-line bg-paper-2 lg:col-span-7 lg:border-b-0 lg:border-r">
              <div className="flex min-h-[240px] items-center justify-center p-4 sm:p-6">
                <img
                  src={selected.image}
                  alt={`${selected.title} full preview`}
                  className="max-h-[52vh] w-full rounded-[12px] object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-4 py-3">
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Show previous design"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-150 hover:bg-ink hover:text-paper"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <span className="text-sm tabular-nums text-ink-soft">
                  {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                  {String(FIGMA_DESIGNS.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Show next design"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-150 hover:bg-ink hover:text-paper"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="p-6 pt-16 sm:p-8 sm:pt-16 lg:col-span-5">
              <p className="text-sm font-semibold text-accent-text">UI/UX case study</p>
              <h3
                id="design-dialog-title"
                className="mt-2 font-display text-3xl leading-tight sm:text-4xl"
              >
                {selected.title}
              </h3>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
                {selected.description}
              </p>

              <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-soft">Tools</dt>
                  <dd className="text-right font-medium">Figma, Adobe Illustrator</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-soft">Platform</dt>
                  <dd className="text-right font-medium">Desktop &amp; mobile responsive</dd>
                </div>
              </dl>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
