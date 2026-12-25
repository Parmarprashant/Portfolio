import { useMemo, useState } from 'react';
import { ArrowUpRight, Github, Pin, Plus, Youtube } from 'lucide-react';
import Reveal from './Reveal';
import { PROJECT_CATEGORIES, projects } from '../data/constants';

const PAGE_SIZE = 6;

function projectCategories(project) {
  return project.categories?.length ? project.categories : [project.category];
}

function getDemoUrl(project) {
  const url = project.youtube;
  if (typeof url !== 'string' || !url.startsWith('http')) return null;
  // Hide placeholder demo links until a real video is published
  if (/demo/i.test(url)) return null;
  return url;
}

function getProjectLinks(project) {
  return {
    live: project.live && project.live !== '#' ? project.live : null,
    github: project.github && project.github !== '#' ? project.github : null,
    youtube: getDemoUrl(project),
  };
}

const CATEGORY_COUNTS = Object.fromEntries(
  PROJECT_CATEGORIES.map((category) => [
    category,
    category === 'All'
      ? projects.length
      : projects.filter((project) => projectCategories(project).includes(category)).length,
  ])
);

export default function Projects() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredProjects = useMemo(() => {
    const list = projects.filter(
      (project) =>
        activeCategory === 'All' || projectCategories(project).includes(activeCategory)
    );
    // Featured projects first, otherwise keep the order from constants.js
    return [...list].sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    );
  }, [activeCategory]);

  const visibleProjects = filteredProjects.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProjects.length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <section
      id="projects"
      className="border-t border-line pt-8 pb-12 sm:pt-10 sm:pb-14 lg:pt-10 lg:pb-16"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <Reveal>
          <p className="eyebrow">Projects</p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">
            Things I&apos;ve built and shipped.
          </h2>
        </Reveal>

        <Reveal delay={0.06} className="mt-10">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter projects by category"
            >
              {PROJECT_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleCategoryChange(category)}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-200 ${
                      isActive
                        ? 'border-ink bg-ink text-paper'
                        : 'border-line text-ink-soft hover:border-ink hover:text-ink'
                    }`}
                  >
                    {category}
                    <span
                      className={`text-[11px] tabular-nums ${
                        isActive ? 'text-paper/70' : 'text-ink-soft/70'
                      }`}
                    >
                      {CATEGORY_COUNTS[category]}
                    </span>
                  </button>
                );
              })}
            </div>

            <p
              className="shrink-0 text-sm text-ink-soft"
              aria-live="polite"
            >
              Showing {visibleProjects.length} of {filteredProjects.length}
            </p>
          </div>
        </Reveal>

        {filteredProjects.length === 0 ? (
          <Reveal className="mt-8">
            <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
              <p className="font-display text-3xl leading-tight sm:text-4xl">
                More {activeCategory} projects are on the way.
              </p>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-soft">
                I&apos;m building in this space right now. Check back soon, or get in touch
                if you&apos;d like to collaborate on something.
              </p>
              <a href="#contact" className="btn btn-primary mt-6">
                Get in touch
              </a>
            </div>
          </Reveal>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project) => {
              const categories = projectCategories(project);
              const { live, github, youtube } = getProjectLinks(project);
              const extraCategories = categories.filter(
                (category) => category !== project.category
              );

              return (
                <article
                  key={`${activeCategory}-${project.title}`}
                  className="fade-in card group flex h-full flex-col overflow-hidden"
                >
                  <div className="p-3 pb-0">
                    <figure className="media-frame aspect-[16/10] overflow-hidden">
                      <img
                        src={project.image}
                        alt={`${project.title} project preview`}
                        className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        loading="lazy"
                        decoding="async"
                      />
                    </figure>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <span className="font-semibold text-accent-text">
                        {project.category}
                      </span>
                      {extraCategories.map((category) => (
                        <span key={category} className="text-ink-soft">
                          · {category}
                        </span>
                      ))}
                      {project.pinned ? (
                        <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-ink-soft">
                          <Pin size={13} aria-hidden="true" />
                          Featured
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-2 font-display text-[1.8rem] leading-tight">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
                      {project.desc}
                    </p>
                    <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">
                      {project.tags.join(' · ')}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 pt-5">
                      {live ? (
                        <a
                          href={live}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-arrow text-sm"
                          aria-label={`${project.title} live site (opens in a new tab)`}
                        >
                          Live
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="inline-flex min-h-11 items-center text-sm text-ink-soft">
                          Live soon
                        </span>
                      )}

                      {github ? (
                        <a
                          href={github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-arrow text-sm"
                          aria-label={`${project.title} source code on GitHub (opens in a new tab)`}
                        >
                          Code
                          <Github size={14} aria-hidden="true" />
                        </a>
                      ) : null}

                      {youtube ? (
                        <a
                          href={youtube}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-arrow text-sm"
                          aria-label={`${project.title} demo video on YouTube (opens in a new tab)`}
                        >
                          Video
                          <Youtube size={15} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {hasMore ? (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="btn btn-outline"
            >
              Show more projects
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
