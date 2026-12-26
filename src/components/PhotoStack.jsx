import { useEffect, useRef, useState } from 'react';

const PHOTOS = [
  '/photos/prashant-1.webp',
  '/photos/prashant-2.webp',
  '/photos/prashant-3.webp',
  '/photos/prashant-4.webp',
];

// Stack poses: slot 0 is the top card, slot 4 is the back of the pile.
const SLOT_POSES = [
  { transform: 'translate3d(0px, 0px, 0) rotate(-2deg) scale(1)', zIndex: 50 },
  { transform: 'translate3d(14px, 8px, 0) rotate(3.2deg) scale(0.985)', zIndex: 40 },
  { transform: 'translate3d(-12px, 14px, 0) rotate(-5deg) scale(0.97)', zIndex: 30 },
  { transform: 'translate3d(16px, 18px, 0) rotate(4.8deg) scale(0.955)', zIndex: 20 },
  { transform: 'translate3d(-4px, 24px, 0) rotate(-1.6deg) scale(0.94)', zIndex: 10 },
];

// The top card lifts out to the side before tucking back into the pile.
const FLY_POSE = { transform: 'translate3d(11%, -18%, 0) rotate(8deg) scale(1.02)', zIndex: 60 };

const SHUFFLE_EVERY_MS = 2600;
const FLY_MS = 600;
const CARD_TRANSITION = 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export default function PhotoStack() {
  const [active, setActive] = useState(0);
  const [flying, setFlying] = useState(null);
  const [inView, setInView] = useState(true);
  const [hovered, setHovered] = useState(false);
  const activeRef = useRef(0);
  const stackRef = useRef(null);

  // Only cycle while the stack is actually on screen.
  useEffect(() => {
    const el = stackRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // Pause the shuffle while the pointer rests on the photos (or off-screen).
    if (!inView || hovered || prefersReducedMotion()) return undefined;

    let settleTimer = 0;
    const tick = () => {
      const outgoing = activeRef.current;
      const next = (outgoing + 1) % PHOTOS.length;
      activeRef.current = next;

      setActive(next);
      setFlying(outgoing);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => setFlying(null), FLY_MS);
    };

    const interval = window.setInterval(tick, SHUFFLE_EVERY_MS);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(settleTimer);
      setFlying(null);
    };
  }, [inView, hovered]);

  return (
    <div
      ref={stackRef}
      role="img"
      aria-label="Prashant Parmar"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative isolate mx-auto aspect-[4/5] w-[94%] after:absolute after:-inset-4 after:content-['']"
    >
      {PHOTOS.map((src, index) => {
        const slot = (index - active + PHOTOS.length) % PHOTOS.length;
        const isFlying = flying === index;
        const pose = isFlying ? FLY_POSE : SLOT_POSES[slot];

        return (
          <figure
            key={src}
            className="polaroid absolute inset-0 flex flex-col will-change-transform"
            style={{
              transform: pose.transform,
              zIndex: pose.zIndex,
              transition: CARD_TRANSITION,
            }}
          >
            <div className="min-h-0 flex-1 overflow-hidden rounded-[4px]">
              <img
                src={src}
                alt=""
                className="h-full w-full object-cover object-center"
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={index === 0 ? 'high' : undefined}
                draggable={false}
              />
            </div>
          </figure>
        );
      })}
    </div>
  );
}
