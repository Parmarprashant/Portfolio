# Prashant Parmar — Portfolio

Personal portfolio for **Prashant Parmar**, a full-stack developer and UI/UX designer from Gandhinagar, Gujarat. Instead of the usual card-catalogue portfolio, this one tells the story through the work itself: two hackathon wins, a full-stack e-commerce platform, Figma case studies and three games you can actually play in the browser.

## What is in here

- **Hero** — profile-first intro (headline, role, bio and links). On the right (and at the top on mobile/tablet, above the intro text) is a fanned stack of four polaroid photos (`src/components/PhotoStack.jsx`, optimized WebPs in `public/photos/`) that shuffles every 2.6 s: the top card lifts away and the next photo comes forward in an endless loop. The shuffle pauses while the pointer hovers over the photo area (and when off-screen or with `prefers-reduced-motion`).
- **Projects** — a filterable project wall built to grow: **All, Full Stack, Web, App, System Design, AI & Models, Games** with live counts, "Show more" batching and friendly empty states for categories waiting on new work. Starts with 17 projects, featured ones first.
- **Hackathons** — a dedicated section for the two wins with **KisanDost**: 1st place at Sangam University and 2nd place at Ganpat University with an optimized AI model, with event photos, details and links. The pitch video auto-plays muted when you scroll to it (and pauses when it leaves the viewport). A one-time popup after the page loads announces both wins and links straight to this section.
- **Playground** — three playable builds right in the page:
  - **Snake** — canvas game with keyboard, WASD and on-screen D-pad controls, pause/resume and a best-score saved locally
  - **Tic Tac Toe** — play a friend or an unbeatable minimax computer
  - **Memory** — 12-card matching game with move counter
- **Design** — four Figma case studies with an accessible lightbox and next/previous navigation.
- **About** — the longer story, quick facts and a short personal milestone timeline. No project or education lists here — those live in their own sections.
- **Skills** — its own section right after About: Frontend, Backend & APIs, Data & AI, Cloud / Design & Tools as four cards with 39 tools, plus a "currently learning" note. Editable via `SKILL_GROUPS` in `src/data/constants.js`.
- **Certificates** — standalone section showing 4 certificates per page (2×2 on mobile, one row on desktop) with **previous / next arrow buttons** and a "Page X of Y" counter. Add more certificates in `constants.js` and the pages and arrows scale automatically; clicking one opens the viewer with its own prev/next.
- **Education** — its own section, placed second-to-last right before Contact: Swaminarayan University (Computer Engineering) and Little Flower's School (Higher Secondary, 2023–2025) from the `education` array in `constants.js`.
- **Contact** — direct email with copy-to-clipboard, social links and a validated EmailJS form.
- **Splash screen** — `src/components/FootballIntro.tsx`: a cinematic **real-3D** football intro (TypeScript / R3F + Three.js + drei / GSAP) in a seamless radial stadium dome — ink `#0C0B09` into a dusk `#171E2B` glow behind the goal with a subtle warm `#E39A57` horizon haze — using cream `#E1E0CC`, ember `#E39A57` and cobalt `#1B3BF5`. Loads the uncompressed `public/models/prashant-kick.glb` through `useGLTF` directly (no Draco / Meshopt decoder or WASM cold start, preloaded via `<link rel="preload">` in `index.html` and eagerly imported with the entry bundle): the rigged player (8,544 tris, embedded 1024² **PRASHANT 16** back decal) performs a 64-frame / 24 fps angled 3-step free-kick run-up (`Kick`, impact at frame 42, played back over 2.25 s). A preloaded frame-0 poster (31 KB WebP, desktop + portrait, preloaded in `index.html`) paints the stadium, goal, player and ball with the very first DOM frame while WebGL compiles, then hands off seamlessly to the live canvas (`opacity: 1`) on its first rendered frame. The run-up starts right after a short ~150 ms frame-0 poise beat once that first WebGL frame and the GLB are ready, with no artificial countdown wait; the `000 → 100` Anton counter is driven frame-for-frame from the clip progress and hits 100 exactly at frame-42 impact. The low rear-left 3/4 camera starts 1.15 m farther back along +Z so the full stance fits, then dollies straight forward along -Z into the original impact framing (player anchored left-of-center, crossbar above the midline) as the run-up unfolds, and eases into a subtle forward dolly after impact. `MatchBall` stays still until the boot strikes at progress `42/64 = 0.65625`, then a continuous tapered cobalt → cream comet ribbon trails it along a 3D Bézier arc that dips under the crossbar into the top-right corner; on impact the back net spring-bulges, thin cobalt/cream shockwave rings expand with an ember spark, the frame shakes ≤ 4px, and a clean radial `clip-path: circle()` reveal expands from the projected goal-impact point with a warm cream leading-edge glow and brief soft bloom into the portfolio. Almarai Skip pill, `Escape` to skip, `prefers-reduced-motion` instant bypass, **once per session** (`sessionStorage: pp-splash-seen`) in production. While running the dev server the intro always plays on refresh, and `?intro=1` (or `?splash=1`) forces a replay in any build. `<Suspense fallback={null}>` tightly wraps only `<KickPlayer />` so the stadium never waits on the GLB; `<ErrorBoundary>` + a 4.5 s model fallback guard the load, and all Three.js/GSAP resources are disposed on unmount. `Anton` / `Almarai` are loaded by the component itself.
- **Theme** — warm light and dark themes (light by default), persisted in `localStorage`, with no flash on load.
- **Music** — a looping background track (`public/meaningful_love.mp3`, 30 s) that starts at 0:05.30, plays to the end, then loops back to 0:05.30 (never 0:00). It starts automatically as soon as the intro finishes (or immediately if no intro is shown, or right away when the intro is skipped with a click/key press), giving it a ~2.4 s head start before the hackathon popup appears. If the browser blocks unmuted autoplay, it starts on the very first interaction (click, tap or key press). It pauses while the tab is hidden, fades in, and has a floating mute/play toggle whose state is remembered in `localStorage` (`pp-music-muted`).
- **Header & footer** — the header carries the wordmark, the seven section links (with active-section underline) and the theme toggle, plus a focus-trapped mobile menu. The footer is kept minimal: brand line, back-to-top and copyright — no nav links.

## Design direction

The goal was to avoid a template / "AI-generated" feel: no gradients, no glass panels, no pill-chip walls, no numbered section labels repeated everywhere.

- **Palette:** warm paper (`#F4F0E8`), ink (`#171411`) and a single vermilion accent (`#C93A16`)
- **Type:** Instrument Serif for display (with italic accents), Instrument Sans for body, Noto Sans Gujarati for the small "નમસ્તે" greeting
- **Texture:** drafting-paper grain, hairline rules, polaroid photo frames and editorial layouts that change rhythm from section to section
- **Copy:** first-person and specific — real teams, real hours, real results

## Adding new projects

Everything in the Projects section is driven by the `projects` array in `src/data/constants.js`.

```js
{
  title: 'New project',
  desc: 'One or two sentences about what it does and what you used.',
  tags: ['React', 'Node.js', 'MongoDB'],
  image: 'https://.../preview.png',
  category: 'Full Stack',                 // primary label
  categories: ['Full Stack', 'App'],      // optional: show under multiple filters
  github: 'https://github.com/...',
  live: 'https://...',                    // use '#' or omit if not live yet
  pinned: true,                           // optional: "Featured" + shown first
}
```

Available categories live in `PROJECT_CATEGORIES`: `Full Stack`, `Web`, `App`, `System Design`, `AI & Models`, `Games` (plus the automatic `All`). Filters with zero projects show a "More … projects are on the way" placeholder, so new categories can grow as you add work.

## Tech stack

- React 19 + Vite 7 (component is Next.js App Router-ready: `'use client'`, TypeScript, self-contained fonts/styles)
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Lucide React icons
- EmailJS (`@emailjs/browser`)
- Three.js 0.188 + `@react-three/fiber` + `@react-three/drei` + GSAP (cinematic 3D intro, eagerly imported with the entry bundle for instant first-frame startup)
- Anton + Almarai (intro typography, loaded inside `FootballIntro.tsx`)
- `public/models/prashant-kick.glb` (8,544 tris, uncompressed — no Draco/Meshopt decoder or WASM, preloaded from `index.html`)
- `public/poster/intro-poster-desktop.webp` + `intro-poster-portrait.webp` (first-frame stadium/player poster, ~31 KB each, preloaded with the GLB)

No general-purpose animation library in the page sections — reveals use a small IntersectionObserver component, and the games are plain React + Canvas. The `FootballIntro` splash is bundled eagerly and the GLB starts downloading at millisecond 0 in parallel with the JS bundle so the stadium renders on the first painted frame.

## Getting started

```bash
npm install
npm run dev        # start the dev server
npm run typecheck  # TypeScript check for the intro
npm run build      # production build
npm run preview    # preview the production build
npm run lint       # lint
```

## Contact form (EmailJS)

The form uses EmailJS with the service/template configuration in `src/components/Contact.jsx`. If you fork the project, replace the public key, service ID and template ID there with your own.

## Project structure

```text
├── public/                       # static assets (resume, favicon, manifest, sitemap)
│   ├── models/prashant-kick.glb  # uncompressed rigged player + MatchBall (Kick clip, embedded decal)
│   └── poster/                   # frame-0 desktop + portrait intro posters (instant first paint)
└── src/
    ├── App.jsx                   # theme, scroll progress, eager FootballIntro, lazy sections
    ├── index.css                 # tokens, base styles, editorial utilities
    ├── data/
    │   ├── constants.js          # projects, certificates, achievements, education
    │   └── nav.js                # navigation items
    ├── hooks/
    │   └── useDialog.js          # accessible dialog behaviour
    ├── games/
    │   ├── SnakeGame.jsx         # canvas snake
    │   ├── TicTacToe.jsx         # minimax tic tac toe
    │   └── MemoryGame.jsx        # memory match
    └── components/
        ├── Navbar.jsx, Hero.jsx, PhotoStack.jsx, FootballIntro.tsx, Footer.jsx
        ├── Projects.jsx, Hackathons.jsx, Arcade.jsx, Design.jsx
        ├── About.jsx, Skills.jsx, Certificates.jsx, Education.jsx, Contact.jsx
        ├── HackathonPopup.jsx
        └── Modal.jsx, Reveal.jsx
```

## Accessibility & performance notes

- Semantic landmarks, a skip link, visible `:focus-visible` outlines and labelled controls
- Dialogs lock background scroll, trap focus, close on Escape and restore focus to the trigger
- `prefers-reduced-motion` removes reveals, transitions and animations
- The football intro plays once per session in production (`sessionStorage: pp-splash-seen`; the dev server always replays on refresh), renders the stadium on the first painted frame, starts the run-up immediately after a ~150 ms poise beat with the counter synced to frame-42 impact, has Skip + Escape controls, uses a seamless radial stadium backdrop with capped DPR (≤ 2), and fails gracefully (ErrorBoundary + timeout fallback) if the GLB cannot load
- Sections below the fold are lazy-loaded with `React.lazy` / `Suspense`
- No horizontal overflow at 375px, 768px, 1024px and 1440px viewports
- Every interactive control in the header and arcade is at least 44×44px on mobile
