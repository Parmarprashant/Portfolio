import { ArrowDown, Download, Play } from 'lucide-react';
import Reveal from './Reveal';
import PhotoStack from './PhotoStack';

const RESUME_URL =
  'https://drive.google.com/file/d/1tuYPCg7qN50TX6j2WXJ9uBm1uVOewMy5/view?usp=sharing';

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-36 pb-16 sm:pt-40 lg:pt-36 lg:pb-24">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="grid items-center gap-12 sm:gap-16 lg:grid-cols-12 lg:gap-14 xl:gap-16">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-ink-soft sm:text-base">
                <span className="font-gujarati text-xl leading-none text-accent-text" lang="gu">
                  નમસ્તે
                </span>
                <span aria-hidden="true">—</span>
                <span>I&apos;m Prashant, a developer &amp; designer from Gandhinagar, Gujarat.</span>
              </p>
            </Reveal>

            <Reveal delay={0.06}>
              <h1 className="mt-6 font-display text-[clamp(3.1rem,8.4vw,6.5rem)] leading-[0.95] tracking-[-0.025em]">
                <span className="sr-only">Prashant Parmar — </span>I build for the web — and{' '}
                <span className="relative inline-block italic text-accent-text">
                  sweat the details.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 300 12"
                    preserveAspectRatio="none"
                    className="absolute -bottom-1 left-0 h-2.5 w-full text-accent sm:-bottom-2 sm:h-3"
                  >
                    <path
                      d="M2 8.5C58 2.5 142 2 298 7.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-ink-soft sm:text-lg">
                I&apos;m a{' '}
                <strong className="font-semibold text-ink">Computer Engineering student</strong>{' '}
                passionate about{' '}
                <strong className="font-semibold text-ink">
                  full-stack development, AI/ML, UI/UX design, and creative problem-solving
                </strong>
                . I enjoy turning ideas into{' '}
                <strong className="font-semibold text-ink">
                  intelligent, intuitive digital experiences
                </strong>
                , exploring emerging technologies, and focusing on the details that make good
                products great. Always curious, constantly learning, and{' '}
                <strong className="font-semibold text-ink">
                  driven to build things that make an impact
                </strong>
                .
              </p>
            </Reveal>

            <Reveal delay={0.18} className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-1">
              <a href="#projects" className="btn btn-primary">
                See the work
                <ArrowDown size={16} aria-hidden="true" />
              </a>
              <a href="#arcade" className="link-arrow">
                <Play size={15} aria-hidden="true" />
                Play my games
              </a>
              <a
                href={RESUME_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="link-arrow text-ink-soft hover:text-accent-text"
              >
                <Download size={15} aria-hidden="true" />
                Résumé
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </Reveal>

            <Reveal delay={0.24}>
              <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5 text-sm text-ink-soft">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-accent" />
                  </span>
                  Open to new opportunities
                </span>
              </div>
            </Reveal>
          </div>

          <div className="order-first lg:order-none lg:col-span-5">
            <Reveal delay={0.14} className="relative mx-auto w-[84%] max-w-[440px] sm:w-[76%] lg:w-full">
              <svg
                aria-hidden="true"
                viewBox="0 0 60 60"
                className="absolute -top-11 left-0 h-10 w-10 text-accent sm:-left-2 sm:-top-12 sm:h-12 sm:w-12"
              >
                <path
                  d="M30 4v52M4 30h52M11 11l38 38M49 11L11 49"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>

              <PhotoStack />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
