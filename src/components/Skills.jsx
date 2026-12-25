import { ArrowDown } from 'lucide-react';
import Reveal from './Reveal';
import { SKILL_GROUPS } from '../data/constants';

export default function Skills() {
  return (
    <section
      id="skills"
      className="border-t border-line pt-12 pb-8 sm:pt-14 sm:pb-10 lg:pt-16 lg:pb-10"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <Reveal>
          <p className="eyebrow">Skills</p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">
            What I work with.
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {SKILL_GROUPS.map((group, index) => (
            <Reveal key={group.title} delay={(index % 2) * 0.06} className="h-full">
              <article className="card flex h-full flex-col p-6 sm:p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-3xl leading-none sm:text-4xl">
                    {group.title}
                  </h3>
                  <span className="shrink-0 text-sm tabular-nums text-ink-soft">
                    {group.items.length} skills
                  </span>
                </div>

                <p className="mt-2 text-[15px] leading-relaxed text-ink-soft sm:text-base">
                  {group.blurb}
                </p>

                <ul
                  className="mt-5 flex flex-wrap gap-2"
                  aria-label={`${group.title} skills`}
                >
                  {group.items.map((skill) => (
                    <li
                      key={skill}
                      className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-sm font-medium text-ink transition-colors duration-200 hover:border-accent hover:text-accent-text"
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[15px] leading-relaxed text-ink-soft">
            <span className="font-semibold text-ink">Currently learning:</span> going deeper
            into machine learning, system design and cloud-native tooling.
          </p>
          <a href="#projects" className="link-arrow shrink-0 text-sm">
            See it in the projects
            <ArrowDown size={15} aria-hidden="true" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
