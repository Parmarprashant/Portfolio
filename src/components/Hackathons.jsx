import { useEffect, useRef } from 'react';
import { ArrowUpRight, Github, Trophy } from 'lucide-react';
import Reveal from './Reveal';
import { achievements, projects } from '../data/constants';

const KISAN = projects.find((project) => project.title === 'KisanDost');
const KISAN_WIN = achievements.find((item) => item.id === 'su-hackathon-2026');
const CONVERGENCE_WIN = achievements.find((item) => item.id === 'ganpat-hackathon-2025');

function Bullet({ children }) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
      />
      <span>{children}</span>
    </li>
  );
}

export default function Hackathons() {
  const videoRef = useRef(null);

  // Play the Convergence Hackathon video automatically when the section is in view,
  // and pause it again once it scrolls away.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof window === 'undefined') return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    if (!('IntersectionObserver' in window)) {
      video.play().catch(() => {});
      return () => video.pause();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.35 }
    );

    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, []);

  return (
    <section id="hackathons" className="border-t border-line py-12 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <Reveal>
          <p className="eyebrow">Hackathons</p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">
            Two hackathons. Two podiums.
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Reveal delay={0.06} className="h-full">
            <article className="card flex h-full flex-col overflow-hidden">
              <div className="p-4 pb-0">
                <figure className="media-frame aspect-[16/10] bg-paper">
                  <img
                    src={KISAN_WIN.heroImage}
                    alt="Team VentureHack holding the first prize cheque at Sangam University"
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
                <figure className="media-frame mt-2.5 aspect-[16/7] bg-paper">
                  <img
                    src={KISAN_WIN.galleryImages[1] ?? KISAN_WIN.heroImage}
                    alt="Team VentureHack at the Sangam University hackathon"
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              </div>

              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-accent-text">
                    <Trophy size={14} aria-hidden="true" />
                    1st place
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Sangam University, Bhilwara</span>
                  <span aria-hidden="true">·</span>
                  <span>36-hour hackathon</span>
                </p>
                <h3 className="mt-2.5 font-display text-4xl leading-none tracking-tight">
                  KisanDost
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-soft sm:text-base">
                  An AI-powered precision agriculture platform for Indian farmers, built with
                  Team VentureHack under hackathon pressure.
                </p>
                <ul className="mt-4 space-y-2 text-[15px]">
                  <Bullet>Satellite crop monitoring for real field conditions</Bullet>
                  <Bullet>Profit prediction to help farmers plan their season</Bullet>
                  <Bullet>Multilingual support, built for users across India</Bullet>
                </ul>
                <p className="mt-4 text-sm text-ink-soft">React · Python · AI &amp; cloud</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-1 pt-4">
                  <a
                    href={KISAN.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-arrow"
                    aria-label="KisanDost live site (opens in a new tab)"
                  >
                    Visit live site
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                  <a
                    href={KISAN.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-arrow"
                    aria-label="KisanDost source code on GitHub (opens in a new tab)"
                  >
                    View the code
                    <Github size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.12} className="h-full">
            <article className="card flex h-full flex-col overflow-hidden">
              <div className="p-4 pb-0">
                <figure className="media-frame aspect-[16/10] bg-black">
                  <video
                    ref={videoRef}
                    src={CONVERGENCE_WIN.videoUrl}
                    poster={CONVERGENCE_WIN.heroImage}
                    className="h-full w-full object-cover"
                    controls
                    muted
                    playsInline
                    loop
                    preload="metadata"
                    aria-label="KisanDost stage moment at Ganpat University"
                  />
                </figure>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {CONVERGENCE_WIN.galleryImages.slice(1, 3).map((image, index) => (
                    <img
                      key={`${image}-${index}`}
                      src={image}
                      alt={
                        index === 0
                          ? 'KisanDost team at Ganpat University'
                          : 'Award moment at Ganpat University'
                      }
                      className="aspect-[16/9] w-full rounded-[10px] border border-line object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-accent-text">
                    <Trophy size={14} aria-hidden="true" />
                    2nd place
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Ganpat University, Mehsana</span>
                  <span aria-hidden="true">·</span>
                  <span>30-hour hackathon</span>
                </p>
                <h3 className="mt-2.5 font-display text-4xl leading-none tracking-tight">
                  KisanDost
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-soft sm:text-base">
                  Took the same KisanDost platform to Ganpat University with an optimized AI
                  model, and pitched it on stage in 30 hours.
                </p>
                <ul className="mt-4 space-y-2 text-[15px]">
                  <Bullet>Same KisanDost platform, upgraded with an optimized AI model</Bullet>
                  <Bullet>Refined crop-disease detection model</Bullet>
                  <Bullet>Profit prediction and regional-language support for farmers</Bullet>
                </ul>
                <p className="mt-4 text-sm text-ink-soft">React · Python · AI</p>
                <p className="mt-auto pt-4 font-display text-base italic text-ink-soft">
                  Watch the pitch and award moment above.
                </p>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
