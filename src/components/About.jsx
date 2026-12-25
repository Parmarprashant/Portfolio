import Reveal from './Reveal';

const TIMELINE = [
  {
    year: 'High school',
    title: 'First lines of code',
    body: 'Built tiny Python programs in high school and realised I liked making things that worked.',
  },
  {
    year: '2025',
    title: 'Swaminarayan University',
    body: 'Started Computer Engineering and began learning full-stack development in earnest.',
  },
  {
    year: '2026',
    title: 'Into AI & systems',
    body: 'Going deeper into machine learning, system design and cloud-native tooling — the chapter I am writing right now.',
  },
];

export default function About() {
  return (
    <section id="about" className="border-t border-line py-12 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="eyebrow">About me</p>
              <h2 className="mt-5 max-w-2xl font-display text-4xl leading-[1.1] sm:text-5xl lg:text-[3.4rem]">
                I started out wondering how websites work. I&apos;m still asking — just with
                better tools.
              </h2>
            </Reveal>

            <Reveal delay={0.06} className="mt-7 space-y-5 text-[17px] leading-relaxed text-ink-soft sm:text-lg">
              <p>
                My coding journey began in high school with a simple curiosity about how
                websites and applications work. Now, as a second-year Computer Engineering
                student at Swaminarayan University, I&apos;m shipping full-stack products,
                learning something new with every project, and getting a little better each
                day.
              </p>
              <p>
                My foundation is in the MERN stack, but I&apos;m spending most of my time
                right now on Data Science and Machine Learning with Python, NumPy and
                Pandas — along with scalable architecture, System Design and cloud-native
                tools like Kubernetes. The goal is simple: build robust full-stack
                applications and bring AI into them to solve problems that matter.
              </p>
            </Reveal>

            <Reveal delay={0.1} className="mt-8">
              <div className="flex flex-col gap-5 rounded-[20px] border border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6">
                <div>
                  <p className="text-sm text-ink-soft">Based in</p>
                  <p className="mt-0.5 font-display text-xl leading-snug">
                    Gandhinagar, Gujarat, India
                  </p>
                </div>
                <div className="hidden h-10 w-px bg-line sm:block" aria-hidden="true" />
                <div>
                  <p className="text-sm text-ink-soft">Studying</p>
                  <p className="mt-0.5 font-display text-xl leading-snug">
                    Computer Engineering
                  </p>
                </div>
                <div className="hidden h-10 w-px bg-line sm:block" aria-hidden="true" />
                <div>
                  <p className="text-sm text-ink-soft">Focus</p>
                  <p className="mt-0.5 font-display text-xl leading-snug">
                    Full-stack · AI · Design
                  </p>
                </div>
              </div>
            </Reveal>

          </div>

          <Reveal delay={0.08} className="lg:col-span-5">
            <p className="text-sm font-semibold text-accent-text">The short version</p>
            <h3 className="mt-2 font-display text-3xl leading-none sm:text-4xl">
              How I got here.
            </h3>
            <ol className="mt-7 border-l border-line pl-6 sm:pl-7">
              {TIMELINE.map((item) => (
                <li key={`${item.year}-${item.title}`} className="relative pb-7 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-accent bg-paper sm:-left-[33px]"
                  />
                  <p className="text-sm font-semibold tabular-nums text-accent-text">
                    {item.year}
                  </p>
                  <h4 className="mt-1 font-display text-2xl leading-tight">{item.title}</h4>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">
                    {item.body}
                  </p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
