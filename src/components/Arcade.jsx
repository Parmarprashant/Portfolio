import { useState } from 'react';
import { Github } from 'lucide-react';
import Reveal from './Reveal';
import SnakeGame from '../games/SnakeGame';
import TicTacToe from '../games/TicTacToe';
import MemoryGame from '../games/MemoryGame';

const GAMES = [
  {
    id: 'snake',
    label: 'Snake',
    title: 'Snake',
    blurb:
      'Steer with arrow keys, WASD or the pad. Eat the dots, don’t bite yourself — it speeds up as you go.',
    Component: SnakeGame,
  },
  {
    id: 'tictactoe',
    label: 'Tic Tac Toe',
    title: 'Tic Tac Toe',
    blurb:
      'Play a friend, or take on a computer that never loses. Seriously — try to beat it.',
    Component: TicTacToe,
  },
  {
    id: 'memory',
    label: 'Memory',
    title: 'Memory',
    blurb:
      'Six pairs, twelve cards. Clear the board in as few moves as you can.',
    Component: MemoryGame,
  },
];

const MORE_GAMES = [
  'Rock Paper Scissors',
  'Whack-a-Mole',
  'Hangman',
  'Word Scramble',
  'Typing Speed Test',
  'Breakout Clone',
];

const GAMES_REPO = 'https://github.com/Parmarprashant/javaScript-Games';

export default function Arcade() {
  const [activeId, setActiveId] = useState('snake');
  const active = GAMES.find((game) => game.id === activeId) ?? GAMES[0];
  const ActiveGame = active.Component;

  return (
    <section id="arcade" className="border-t border-line py-12 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <Reveal>
          <p className="eyebrow">Playground</p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">
            Don&apos;t take my word for it — play.
          </h2>
        </Reveal>

        <Reveal delay={0.08} className="mt-10">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a game to play">
            {GAMES.map((game) => {
              const isActive = game.id === activeId;
              return (
                <button
                  key={game.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveId(game.id)}
                  className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink-soft hover:border-ink hover:text-ink'
                  }`}
                >
                  {game.label}
                </button>
              );
            })}
          </div>

          <div className="card mt-5 grid gap-8 p-5 sm:p-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <div className="mx-auto max-w-[430px]">
                <ActiveGame key={active.id} />
              </div>
            </div>

            <div className="flex flex-col lg:col-span-5">
              <p className="text-sm font-semibold text-accent-text">
                Playable right here
              </p>
              <h3 className="mt-2 font-display text-4xl leading-none sm:text-5xl">
                {active.title}
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-soft sm:text-base">
                {active.blurb}
              </p>

              <div className="mt-7 border-t border-line pt-5">
                <p className="text-sm font-semibold">Also in the repo</p>
                <ul className="mt-2 grid grid-cols-2 gap-x-4 text-sm text-ink-soft">
                  {MORE_GAMES.map((game) => (
                    <li key={game} className="py-1">
                      {game}
                    </li>
                  ))}
                </ul>
                <a
                  href={GAMES_REPO}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-arrow mt-2 text-sm"
                >
                  See all nine games
                  <Github size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
