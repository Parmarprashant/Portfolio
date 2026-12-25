import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

const GRID = 16;
const SIZE = 480;
const CELL = SIZE / GRID;
const BEST_KEY = 'pp-snake-best';

function placeFood(snake) {
  const free = [];
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      if (!snake.some((part) => part.x === x && part.y === y)) free.push({ x, y });
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? { x: 0, y: 0 };
}

function createState() {
  const snake = [
    { x: 8, y: 8 },
    { x: 7, y: 8 },
    { x: 6, y: 8 },
  ];
  return {
    snake,
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: placeFood(snake),
    score: 0,
    gameOver: false,
  };
}

const KEY_DIRECTIONS = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

export default function SnakeGame() {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [status, setStatus] = useState('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const stored = Number(window.localStorage.getItem(BEST_KEY));
      return Number.isFinite(stored) ? stored : 0;
    } catch {
      return 0;
    }
  });

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const state = stateRef.current;
    if (!canvas || !state) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== SIZE * dpr) {
      canvas.width = SIZE * dpr;
      canvas.height = SIZE * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const styles = getComputedStyle(canvas);
    const bg = styles.getPropertyValue('--g-bg').trim() || '#ebe5da';
    const ink = styles.getPropertyValue('--g-ink').trim() || '#171411';
    const accent = styles.getPropertyValue('--g-accent').trim() || '#c93a16';
    const line = styles.getPropertyValue('--g-line').trim() || 'rgba(0,0,0,0.1)';

    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SIZE, SIZE);

    // quiet grid
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i += 1) {
      const pos = i * CELL + 0.5;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(SIZE, pos);
      ctx.stroke();
    }

    // food
    const fx = state.food.x * CELL + CELL / 2;
    const fy = state.food.y * CELL + CELL / 2;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(fx, fy, CELL * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(fx - CELL * 0.09, fy - CELL * 0.09, CELL * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // snake
    state.snake.forEach((part, index) => {
      const pad = index === 0 ? 2.5 : 4;
      const x = part.x * CELL + pad;
      const y = part.y * CELL + pad;
      const size = CELL - pad * 2;
      ctx.globalAlpha = index === 0 ? 1 : Math.max(0.45, 1 - index * 0.035);
      ctx.fillStyle = ink;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, size, size, index === 0 ? 8 : 6);
      } else {
        ctx.rect(x, y, size, size);
      }
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }, []);

  useEffect(() => {
    if (!stateRef.current) stateRef.current = createState();
    draw();
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [draw]);

  const finish = useCallback((finalScore) => {
    setStatus('over');
    setBest((current) => {
      const next = Math.max(current, finalScore);
      try {
        window.localStorage.setItem(BEST_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const step = useCallback(() => {
    const state = stateRef.current;
    if (!state || state.gameOver) return;

    state.dir = state.nextDir;
    const head = {
      x: state.snake[0].x + state.dir.x,
      y: state.snake[0].y + state.dir.y,
    };

    const hitWall =
      head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID;
    const hitSelf = state.snake.some(
      (part) => part.x === head.x && part.y === head.y
    );

    if (hitWall || hitSelf) {
      state.gameOver = true;
      finish(state.score);
      draw();
      return;
    }

    const eats = head.x === state.food.x && head.y === state.food.y;
    const nextSnake = [head, ...state.snake];
    if (!eats) nextSnake.pop();
    state.snake = nextSnake;

    if (eats) {
      state.score += 1;
      state.food = placeFood(nextSnake);
      setScore(state.score);
    }
    draw();
  }, [draw, finish]);

  useEffect(() => {
    if (status !== 'running') return undefined;

    let frameId = 0;
    let last = performance.now();
    let acc = 0;

    const frame = (now) => {
      acc += now - last;
      last = now;
      const state = stateRef.current;
      const interval = Math.max(75, 135 - (state?.score ?? 0) * 4);
      if (state && !state.gameOver && acc >= interval) {
        acc = 0;
        step();
      }
      if (stateRef.current && !stateRef.current.gameOver) {
        frameId = requestAnimationFrame(frame);
      }
    };

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [status, step]);

  const toggleGame = useCallback(() => {
    setStatus((current) => {
      if (current === 'idle' || current === 'over') {
        stateRef.current = createState();
        setScore(0);
        draw();
        return 'running';
      }
      if (current === 'running') return 'paused';
      if (current === 'paused') return 'running';
      return current;
    });
  }, [draw]);

  const steer = useCallback(
    (x, y) => {
      const state = stateRef.current;
      if (!state || state.gameOver) return;
      if (state.dir.x === -x && state.dir.y === -y) return;
      if (state.nextDir.x === -x && state.nextDir.y === -y) return;
      state.nextDir = { x, y };
      if (status === 'idle') setStatus('running');
    },
    [status]
  );

  const handleKeyDown = (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const direction = KEY_DIRECTIONS[key];
    if (direction) {
      event.preventDefault();
      if (status === 'running' || status === 'idle') steer(direction[0], direction[1]);
      return;
    }
    if (event.key === ' ' || event.code === 'Space') {
      event.preventDefault();
      toggleGame();
    }
  };

  const primaryLabel =
    status === 'idle'
      ? 'Start game'
      : status === 'running'
        ? 'Pause'
        : status === 'paused'
          ? 'Resume'
          : 'Play again';

  const primaryIcon =
    status === 'running' ? (
      <Pause size={15} aria-hidden="true" />
    ) : status === 'over' ? (
      <RotateCcw size={15} aria-hidden="true" />
    ) : (
      <Play size={15} aria-hidden="true" />
    );

  const padButton =
    'flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-150 hover:border-ink active:bg-ink active:text-paper';

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="group"
      aria-label="Snake game. Use arrow keys or W A S D to steer, and space to pause or restart."
      className="mx-auto w-full max-w-[430px] rounded-[20px] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
    >
      <div className="relative overflow-hidden rounded-[18px] border border-line bg-paper-2">
        <canvas
          ref={canvasRef}
          className="block aspect-square w-full"
          style={{
            '--g-bg': 'var(--paper-2)',
            '--g-ink': 'var(--ink)',
            '--g-accent': 'var(--accent)',
            '--g-line': 'var(--line)',
          }}
        />

        {status === 'idle' ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-paper/75 p-6 text-center backdrop-blur-[2px]">
            <p className="font-display text-4xl leading-none">Ready?</p>
            <p className="mt-2 max-w-[240px] text-sm leading-relaxed text-ink-soft">
              Hit start, then steer with arrow keys, WASD or the pad below.
            </p>
          </div>
        ) : null}

        {status === 'paused' ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-paper/80 p-6 text-center backdrop-blur-[2px]">
            <p className="font-display text-4xl leading-none">Paused</p>
            <p className="mt-2 text-sm text-ink-soft">Press space or resume to keep going.</p>
          </div>
        ) : null}

        {status === 'over' ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-paper/85 p-6 text-center backdrop-blur-[2px]">
            <p className="font-display text-4xl leading-none">Game over</p>
            <p className="mt-2 text-sm text-ink-soft">
              You scored <span className="font-semibold text-ink">{score}</span> · Best{' '}
              <span className="font-semibold text-ink">{best}</span>
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft" aria-live="polite">
          Score <span className="font-semibold text-ink">{score}</span> · Best{' '}
          <span className="font-semibold text-ink">{best}</span>
        </p>
        <button type="button" onClick={toggleGame} className="btn btn-primary btn-sm">
          {primaryIcon}
          {primaryLabel}
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="max-w-[190px] text-xs leading-relaxed text-ink-soft">
          Arrow keys / WASD to move. Space to pause.
        </p>
        <div className="grid grid-cols-3 gap-1.5" aria-label="Direction pad">
          <span aria-hidden="true" />
          <button
            type="button"
            onClick={() => steer(0, -1)}
            aria-label="Move up"
            className={padButton}
          >
            <ChevronUp size={18} aria-hidden="true" />
          </button>
          <span aria-hidden="true" />
          <button
            type="button"
            onClick={() => steer(-1, 0)}
            aria-label="Move left"
            className={padButton}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => steer(0, 1)}
            aria-label="Move down"
            className={padButton}
          >
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => steer(1, 0)}
            aria-label="Move right"
            className={padButton}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
