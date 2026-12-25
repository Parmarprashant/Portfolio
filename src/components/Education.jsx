import Reveal from './Reveal';
import { education } from '../data/constants';

export default function Education() {
  return (
    <section id="education" className="border-t border-line py-12 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <Reveal>
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="eyebrow">Education</p>
              <h2 className="mt-4 font-display text-3xl leading-none sm:text-4xl lg:text-5xl">
                Where I study.
              </h2>
            </div>

            <ul className="border-t border-line lg:col-span-8">
              {education.map((edu) => (
                <li
                  key={edu.school}
                  className="grid gap-2 border-b border-line py-5 sm:grid-cols-[1fr_auto] sm:gap-6"
                >
                  <div>
                    <h3 className="font-display text-2xl leading-tight sm:text-[1.7rem]">
                      {edu.school}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-accent-text">
                      {edu.field}
                    </p>
                    <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                      {edu.detail}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-ink-soft">
                    {edu.year ?? 'Ongoing'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
