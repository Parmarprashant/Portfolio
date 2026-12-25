import { useEffect, useRef, useState } from 'react';
import { Camera, Code2, Coffee, Music, Palette, Rocket, RotateCcw } from 'lucide-react';

const DECK = [
  { key: 'code', label: 'Code', Icon: Code2 },
  { key: 'palette', label: 'Palette', Icon: Palette },
  { key: 'coffee', label: 'Coffee', Icon: Coffee },
  { key: 'music', label: 'Music', Icon: Music },
  { key: 'camera', label: 'Camera', Icon: Camera },
  { key: 'rocket', label: 'Rocket', Icon: Rocket },
];

function buildDeck() {
  const cards = DECK.flatMap((item) => [
    { ...item, uid: `${item.key}-a` },
    { ...item, uid: `${item.key}-b` },
  ]);
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export default function MemoryGame() {
  const [cards, setCards] = useState(buildDeck);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
    },
    []
  );

  const won = matched.length === DECK.length;
  const locked = flipped.length === 2;

  const handleCard = (card) => {
    if (locked || won) return;
    if (flipped.includes(card.uid) || matched.includes(card.key)) return;

    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((count) => count + 1);
      const [first, second] = nextFlipped.map((uid) =>
        cards.find((item) => item.uid === uid)
      );

      if (first.key === second.key) {
        setMatched((prev) => [...prev, first.key]);
        setFlipped([]);
      } else {
        timerRef.current = window.setTimeout(() => setFlipped([]), 850);
      }
    }
  };

  const reset = () => {
    window.clearTimeout(timerRef.current);
    setCards(buildDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  };

  return (
    <div className="mx-auto w-full max-w-[420px]">
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {cards.map((card) => {
          const isShown = flipped.includes(card.uid) || matched.includes(card.key);
          const isMatched = matched.includes(card.key);
          const Icon = card.Icon;

          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCard(card)}
              disabled={isShown}
              aria-label={
                isMatched
                  ? `${card.label}, matched`
                  : isShown
                    ? card.label
                    : 'Hidden card'
              }
              className={`flex aspect-square cursor-pointer items-center justify-center rounded-[14px] border transition-all duration-200 ${
                isShown
                  ? isMatched
                    ? 'border-accent/60 bg-paper opacity-80'
                    : 'border-ink bg-paper'
                  : 'border-line bg-paper-2 hover:-translate-y-0.5 hover:border-line-strong'
              }`}
            >
              {isShown ? (
                <span className="flex flex-col items-center gap-1.5">
                  <Icon
                    size={26}
                    className={isMatched ? 'text-accent-text' : 'text-ink'}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-medium leading-none text-ink-soft">
                    {card.label}
                  </span>
                </span>
              ) : (
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-accent/45" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft" aria-live="polite">
          {won
            ? `Cleared in ${moves} moves.`
            : `${matched.length} of ${DECK.length} pairs found · ${moves} moves`}
        </p>
        <button type="button" onClick={reset} className="btn btn-outline btn-sm">
          <RotateCcw size={14} aria-hidden="true" />
          Shuffle again
        </button>
      </div>
    </div>
  );
}
